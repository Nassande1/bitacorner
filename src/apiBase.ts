/// <reference types="vite/client" />

const DEFAULT_BACKEND_URL = 'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io';

const STATIC_FIREBASE_HOST_SUFFIXES = ['.web.app', '.firebaseapp.com'];
const STATIC_CUSTOM_HOSTS = new Set(['bitacorn.cfd', 'www.bitacorn.cfd']);

function parseValidHttpOrigin(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return '';
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
      return parsed.origin;
    }
  } catch {
    // Ignore malformed URL values (e.g. accidental JSON pasted into env var)
  }
  return '';
}

export function resolveApiBaseUrl(
  envBase?: string,
  hostname?: string
): string {
  const validEnv = parseValidHttpOrigin(envBase);
  if (validEnv) return validEnv;

  const host = (hostname || '').trim().toLowerCase();
  if (
    STATIC_CUSTOM_HOSTS.has(host) ||
    STATIC_FIREBASE_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  ) {
    return DEFAULT_BACKEND_URL;
  }
  return '';
}

export function getApiBaseUrl(): string {
  const envBase = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
    ?.VITE_API_BASE_URL;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  return resolveApiBaseUrl(envBase, hostname);
}

export function apiUrl(routePath: string): string {
  const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${getApiBaseUrl()}${cleanPath}`;
}

let lastWarmAttemptMs = 0;
let activeWarmPromise: Promise<boolean> | null = null;
const WARM_COOLDOWN_MS = 45_000;

export async function warmBackendHealth(force = false): Promise<boolean> {
  if (typeof fetch !== 'function') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  const now = Date.now();
  if (!force && activeWarmPromise) {
    return activeWarmPromise;
  }
  if (!force && now - lastWarmAttemptMs < WARM_COOLDOWN_MS) {
    return true;
  }

  lastWarmAttemptMs = now;
  activeWarmPromise = (async () => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer =
      controller && typeof window !== 'undefined'
        ? window.setTimeout(() => controller.abort(), 45_000)
        : null;
    try {
      const res = await fetch(apiUrl('/api/health'), {
        method: 'GET',
        cache: 'no-store',
        signal: controller?.signal,
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      if (timer !== null && typeof window !== 'undefined') {
        window.clearTimeout(timer);
      }
      activeWarmPromise = null;
    }
  })();

  return activeWarmPromise;
}
