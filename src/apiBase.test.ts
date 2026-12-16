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
    'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'
  );
});

test('resolveApiBaseUrl defaults to live Hyperlift backend on Firebase Hosting static hosts', () => {
  assert.equal(
    resolveApiBaseUrl('', 'bitacorn.cfd'),
    'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'
  );
  assert.equal(
    resolveApiBaseUrl('', 'www.bitacorn.cfd'),
    'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'
  );
  assert.equal(
    resolveApiBaseUrl('', 'boss-betting-50105.web.app'),
    'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'
  );
});

test('resolveApiBaseUrl uses same-origin on localhost and Hyperlift host itself', () => {
  assert.equal(resolveApiBaseUrl('', 'localhost'), '');
  assert.equal(resolveApiBaseUrl('', '185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io'), '');
  assert.equal(resolveApiBaseUrl('', 'bitacorner.onrender.com'), '');
});
