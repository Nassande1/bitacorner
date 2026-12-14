export interface OAuthStateRecord {
  stateHash: string;
  codeVerifier: string;
  purpose: string;
  sessionBindingHash: string;
  redirectUri: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface DurableOAuthStateStore {
  putIfAbsent(record: OAuthStateRecord): Promise<boolean>;
  consume(stateHash: string): Promise<OAuthStateRecord | null>;
}

export interface OAuthStateConfig {
  clientId: string;
  redirectUris: string[];
  allowedPurposes: string[];
  ttlSeconds: number;
  clock?: () => number;
}

export interface BeginOAuthInput {
  purpose: string;
  sessionId: string;
  redirectUri: string;
  scopes: string[];
}

export interface BeginOAuthResult {
  authorizationUrl: string;
  expiresAtMs: number;
}

export interface ConsumeOAuthInput {
  state: string;
  expectedPurpose: string;
  sessionId: string;
  redirectUri: string;
}

export interface ConsumedOAuthResult {
  codeVerifier: string;
  purpose: string;
  redirectUri: string;
}

export declare function createOAuthStateService(
  config: OAuthStateConfig,
  store: DurableOAuthStateStore
): {
  begin(input: BeginOAuthInput): Promise<BeginOAuthResult>;
  consume(input: ConsumeOAuthInput): Promise<ConsumedOAuthResult | null>;
};
