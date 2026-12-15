import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  buildSignInReturnUrl,
  createGoogleSignInStateStore,
  verifyGoogleIdToken,
} from './googleSignInAuth.ts';

function signTestJwt(
  payload: Record<string, unknown>,
  privateKey: crypto.KeyObject,
  kid = 'test-key-1'
): string {
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }), 'utf8').toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'), privateKey);
  return `${headerB64}.${payloadB64}.${sig.toString('base64url')}`;
}

test('Google sign-in state store enforces single-use state and builds form_post OIDC URL', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-signin-test-'));
  try {
    const store = createGoogleSignInStateStore({ stateDir: tmpDir });
    const prepared = store.prepareSignIn({
      clientId: 'client-123.apps.googleusercontent.com',
      redirectUri: 'https://bitacorner.onrender.com/auth/callback',
      returnOrigin: 'https://bitacorn.cfd/some/path',
    });

    const authUrl = new URL(prepared.authorizationUrl);
    assert.equal(authUrl.origin, 'https://accounts.google.com');
    assert.equal(authUrl.pathname, '/o/oauth2/v2/auth');
    assert.equal(authUrl.searchParams.get('response_type'), 'id_token');
    assert.equal(authUrl.searchParams.get('response_mode'), 'form_post');
    assert.equal(authUrl.searchParams.get('redirect_uri'), 'https://bitacorner.onrender.com/auth/callback');
    assert.equal(authUrl.searchParams.get('nonce'), prepared.nonce);

    const consumed = store.consumeSignInState(prepared.state);
    assert.ok(consumed);
    assert.equal(consumed.nonce, prepared.nonce);
    assert.equal(consumed.returnOrigin, 'https://bitacorn.cfd');

    // Replay attempt must fail closed
    assert.equal(store.consumeSignInState(prepared.state), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('verifyGoogleIdToken verifies RSA signature, aud, iss, exp, and nonce', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = publicKey.export({ format: 'jwk' }) as Record<string, unknown>;
  jwk.kid = 'kid-1';
  jwk.use = 'sig';
  jwk.alg = 'RS256';

  const nowSec = 1_765_000_000;
  const token = signTestJwt(
    {
      iss: 'https://accounts.google.com',
      aud: 'client-abc',
      sub: 'user-999',
      email: 'user@example.com',
      email_verified: true,
      nonce: 'nonce-xyz',
      iat: nowSec - 10,
      exp: nowSec + 300,
    },
    privateKey,
    'kid-1'
  );

  const verified = await verifyGoogleIdToken({
    idToken: token,
    expectedClientId: 'client-abc',
    expectedNonce: 'nonce-xyz',
    nowSec,
    getJwks: async () => [jwk],
  });
  assert.equal(verified.sub, 'user-999');
  assert.equal(verified.email_verified, true);

  await assert.rejects(
    verifyGoogleIdToken({
      idToken: token,
      expectedClientId: 'client-abc',
      expectedNonce: 'wrong-nonce',
      nowSec,
      getJwks: async () => [jwk],
    }),
    /nonce mismatch/
  );

  await assert.rejects(
    verifyGoogleIdToken({
      idToken: token,
      expectedClientId: 'other-client',
      expectedNonce: 'nonce-xyz',
      nowSec,
      getJwks: async () => [jwk],
    }),
    /audience mismatch/
  );
});

test('buildSignInReturnUrl puts token or error in URL fragment for cookieless handoff', () => {
  assert.equal(
    buildSignInReturnUrl('https://bitacorn.cfd', { idToken: 'a.b.c' }),
    'https://bitacorn.cfd/#bc_gsi_token=a.b.c'
  );
  assert.equal(
    buildSignInReturnUrl('https://bitacorn.cfd', { errorCode: 'access_denied' }),
    'https://bitacorn.cfd/#bc_auth_error=access_denied'
  );
});
