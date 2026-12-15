import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveApiBaseUrl } from './apiBase.ts';

test('resolveApiBaseUrl respects explicit VITE_API_BASE_URL when configured', () => {
  assert.equal(
    resolveApiBaseUrl('https://custom-api.example.com/', 'bitacorn.cfd'),
    'https://custom-api.example.com'
  );
});

test('resolveApiBaseUrl defaults to live Render backend on Firebase Hosting static hosts', () => {
  assert.equal(resolveApiBaseUrl('', 'bitacorn.cfd'), 'https://bitacorner.onrender.com');
  assert.equal(resolveApiBaseUrl('', 'www.bitacorn.cfd'), 'https://bitacorner.onrender.com');
  assert.equal(resolveApiBaseUrl('', 'boss-betting-50105.web.app'), 'https://bitacorner.onrender.com');
});

test('resolveApiBaseUrl uses same-origin on localhost and Render host itself', () => {
  assert.equal(resolveApiBaseUrl('', 'localhost'), '');
  assert.equal(resolveApiBaseUrl('', 'bitacorner.onrender.com'), '');
});
