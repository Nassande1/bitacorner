import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveApiBaseUrl } from './apiBase.ts';

test('resolveApiBaseUrl respects explicit VITE_API_BASE_URL when configured', () => {
  assert.equal(
    resolveApiBaseUrl('https://custom-api.example.com/', 'bitacorn.cfd'),
    'https://custom-api.example.com'
  );
});

test('resolveApiBaseUrl ignores malformed or JSON VITE_API_BASE_URL values', () => {
  assert.equal(
    resolveApiBaseUrl('{ "firebase_application_id": "123" }', 'ais-dev-test.europe-west2.run.app'),
    ''
  );
  assert.equal(
    resolveApiBaseUrl('{ "firebase_application_id": "123" }', 'bitacorn.cfd'),
    ''
  );
  assert.equal(
    resolveApiBaseUrl('{ "firebase_application_id": "123" }', 'bitacorner-f09a3-webapp.web.app'),
    'https://bitacorn.cfd'
  );
});

test('resolveApiBaseUrl defaults to live custom backend on Firebase Hosting static hosts', () => {
  assert.equal(
    resolveApiBaseUrl('', 'bitacorner-f09a3-webapp.web.app'),
    'https://bitacorn.cfd'
  );
  assert.equal(
    resolveApiBaseUrl('', 'bitacorner-f09a3.firebaseapp.com'),
    'https://bitacorn.cfd'
  );
});

test('resolveApiBaseUrl uses same-origin on localhost, bitacorn.cfd, and Hyperlift host itself', () => {
  assert.equal(resolveApiBaseUrl('', 'localhost'), '');
  assert.equal(resolveApiBaseUrl('', 'bitacorn.cfd'), '');
  assert.equal(resolveApiBaseUrl('', 'www.bitacorn.cfd'), '');
  assert.equal(resolveApiBaseUrl('', '185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'), '');
  assert.equal(resolveApiBaseUrl('', 'bitacorner.onrender.com'), '');
});
