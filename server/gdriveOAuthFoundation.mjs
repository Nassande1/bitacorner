import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Isolated Google Drive OAuth state + PKCE primitives.
 * No provider calls, tokens, network requests, or production store are included.
 * Keep this module on the server; do not bundle it into browser code.
 */

/** @typedef {{ stateHash: string, codeVerifier: string, purpose: string, sessionBindingHash: string, redirectUri: string, createdAtMs: number, expiresAtMs: number }} OAuthStateRecord */
/** @typedef {{ putIfAbsent(record: OAuthStateRecord): Promise<boolean>, consume(stateHash: string): Promise<OAuthStateRecord | null> }} DurableOAuthStateStore */
/** @typedef {{ clientId: string, redirectUris: string[], allowedPurposes: string[], ttlSeconds: number, clock?: () => number }} OAuthStateConfig */
/** @typedef {{ purpose: string, sessionId: string, redirectUri: string, scopes: string[] }} BeginOAuthInput */
/** @typedef {{ authorizationUrl: string, expiresAtMs: number }} BeginOAuthResult */
/** @typedef {{ state: string, expectedPurpose: string, sessionId: string, redirectUri: string }} ConsumeOAuthInput */

const GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const STATE_BYTES = 32;
const VERIFIER_BYTES = 32;
const MIN_TTL_SECONDS = 60;
const MAX_TTL_SECONDS = 600;
const BASE64URL_TOKEN = /^[A-Za-z0-9_-]{43}$/;
const HEX_SHA256 = /^[a-f0-9]{64}$/;

/** @param {string} value @returns {string} */
function sha256Hex(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** @param {import("node:buffer").Buffer} bytes @returns {string} */
function base64url(bytes) {
  return bytes.toString("base64url");
}

/** @param {string} left @param {string} right @returns {boolean} */
function constantTimeStringEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** @param {unknown} value @param {string} label */
function requireNonEmptyString(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    throw new TypeError(`Invalid ${label}`);
  }
}

/** @param {string} uri */
function validateHttpsRedirectUri(uri) {
  requireNonEmptyString(uri, "redirect URI");
  /** @type {URL} */
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    throw new TypeError("Invalid redirect URI");
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.hash !== "" ||
    parsed.href !== uri
  ) {
    throw new TypeError("Redirect URI must be a canonical HTTPS URL without credentials or fragment");
  }
}

/** @param {OAuthStateRecord | null} record @returns {boolean} */
function validateRecordShape(record) {
  return Boolean(
    record &&
      typeof record === "object" &&
      typeof record.stateHash === "string" && HEX_SHA256.test(record.stateHash) &&
      typeof record.codeVerifier === "string" && BASE64URL_TOKEN.test(record.codeVerifier) &&
      typeof record.purpose === "string" && record.purpose.length > 0 &&
      typeof record.sessionBindingHash === "string" && HEX_SHA256.test(record.sessionBindingHash) &&
      typeof record.redirectUri === "string" &&
      Number.isSafeInteger(record.createdAtMs) &&
      Number.isSafeInteger(record.expiresAtMs)
  );
}

/**
 * Creates an OAuth state/PKCE service backed only by an injected durable store.
 * The store MUST provide durable, atomic insert-if-absent and atomic
 * delete-and-return consume operations across all server instances.
 * @param {OAuthStateConfig} config
 * @param {DurableOAuthStateStore} store
 */
export function createOAuthStateService(config, store) {
  if (!config || typeof config !== "object") throw new TypeError("Missing configuration");
  if (!store || typeof store.putIfAbsent !== "function" || typeof store.consume !== "function") {
    throw new TypeError("A durable atomic state store is required");
  }
  requireNonEmptyString(config.clientId, "OAuth client ID");
  if (!Array.isArray(config.redirectUris) || config.redirectUris.length === 0) {
    throw new TypeError("At least one registered redirect URI is required");
  }
  for (const uri of config.redirectUris) validateHttpsRedirectUri(uri);
  if (new Set(config.redirectUris).size !== config.redirectUris.length) {
    throw new TypeError("Duplicate redirect URI configuration");
  }
  if (!Array.isArray(config.allowedPurposes) || config.allowedPurposes.length === 0) {
    throw new TypeError("At least one explicit OAuth purpose is required");
  }
  for (const purpose of config.allowedPurposes) requireNonEmptyString(purpose, "OAuth purpose");
  if (new Set(config.allowedPurposes).size !== config.allowedPurposes.length) {
    throw new TypeError("Duplicate OAuth purpose configuration");
  }
  if (!Number.isInteger(config.ttlSeconds) || config.ttlSeconds < MIN_TTL_SECONDS || config.ttlSeconds > MAX_TTL_SECONDS) {
    throw new RangeError(`TTL must be between ${MIN_TTL_SECONDS} and ${MAX_TTL_SECONDS} seconds`);
  }
  const clock = config.clock ?? Date.now;
  if (typeof clock !== "function") throw new TypeError("Invalid clock");
  const redirects = new Set(config.redirectUris);
  const purposes = new Set(config.allowedPurposes);

  /** @param {BeginOAuthInput} input */
  async function begin(input) {
    if (!input || typeof input !== "object") throw new TypeError("Invalid OAuth request");
    requireNonEmptyString(input.purpose, "OAuth purpose");
    requireNonEmptyString(input.sessionId, "server session ID");
    requireNonEmptyString(input.redirectUri, "redirect URI");
    if (!purposes.has(input.purpose)) throw new TypeError("OAuth purpose is not allowed");
    if (!redirects.has(input.redirectUri)) throw new TypeError("Redirect URI is not registered exactly");
    if (!Array.isArray(input.scopes) || input.scopes.length === 0 || input.scopes.some((scope) => typeof scope !== "string" || scope.length === 0 || /\s/.test(scope))) {
      throw new TypeError("Explicit OAuth scopes are required");
    }
    const scopes = [...new Set(input.scopes)];
    if (scopes.length !== input.scopes.length) throw new TypeError("Duplicate OAuth scopes are not allowed");

    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) throw new Error("Clock is unavailable");
    const expiresAtMs = now + config.ttlSeconds * 1000;
    if (!Number.isSafeInteger(expiresAtMs)) throw new Error("Expiry is out of range");
    const sessionBindingHash = sha256Hex(input.sessionId);
    /** @type {string | undefined} */
    let state;
    /** @type {string | undefined} */
    let verifier;
    let stored = false;

    // Retry a vanishingly unlikely collision without ever overwriting state.
    for (let attempt = 0; attempt < 3 && !stored; attempt += 1) {
      state = base64url(randomBytes(STATE_BYTES));
      verifier = base64url(randomBytes(VERIFIER_BYTES));
      const record = {
        stateHash: sha256Hex(state),
        codeVerifier: verifier,
        purpose: input.purpose,
        sessionBindingHash,
        redirectUri: input.redirectUri,
        createdAtMs: now,
        expiresAtMs,
      };
      try {
        stored = await store.putIfAbsent(record);
      } catch {
        throw new Error("OAuth state could not be stored");
      }
      if (typeof stored !== "boolean") throw new Error("OAuth state store failed closed");
    }
    if (!stored || !state || !verifier) throw new Error("OAuth state could not be stored");

    const challenge = base64url(createHash("sha256").update(verifier, "ascii").digest());
    const url = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
    url.searchParams.set("client_id", config.clientId);
    url.searchParams.set("redirect_uri", input.redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", scopes.join(" "));
    url.searchParams.set("state", state);
    url.searchParams.set("code_challenge", challenge);
    url.searchParams.set("code_challenge_method", "S256");
    return Object.freeze({ authorizationUrl: url.toString(), expiresAtMs });
  }

  /**
   * Atomically consumes state before checking bindings, so failed/mismatched
   * callbacks cannot be retried with the same state. Returns a verifier only
   * for a valid, unexpired, same-session, same-purpose, exact-redirect match.
   * @param {ConsumeOAuthInput} input
   */
  async function consume(input) {
    if (!input || typeof input !== "object" || !BASE64URL_TOKEN.test(input.state ?? "")) return null;
    if (typeof input.expectedPurpose !== "string" || !purposes.has(input.expectedPurpose)) return null;
    if (typeof input.sessionId !== "string" || input.sessionId.length === 0) return null;
    if (typeof input.redirectUri !== "string" || !redirects.has(input.redirectUri)) return null;
    const now = clock();
    if (!Number.isSafeInteger(now) || now < 0) return null;

    /** @type {OAuthStateRecord | null} */
    let record;
    try {
      // Store must atomically delete-and-return by hash, including expired rows.
      record = await store.consume(sha256Hex(input.state));
    } catch {
      return null;
    }
    if (!validateRecordShape(record)) return null;
    const ttlMs = config.ttlSeconds * 1000;
    if (
      !constantTimeStringEqual(record.stateHash, sha256Hex(input.state)) ||
      !constantTimeStringEqual(record.sessionBindingHash, sha256Hex(input.sessionId)) ||
      record.purpose !== input.expectedPurpose ||
      record.redirectUri !== input.redirectUri ||
      record.createdAtMs > now ||
      record.expiresAtMs <= now ||
      record.expiresAtMs <= record.createdAtMs ||
      record.expiresAtMs - record.createdAtMs > ttlMs
    ) return null;
    return Object.freeze({ codeVerifier: record.codeVerifier, purpose: record.purpose, redirectUri: record.redirectUri });
  }

  return Object.freeze({ begin, consume });
}
