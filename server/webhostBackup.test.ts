import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkWebhostBackupHealth,
  getWebhostBackupConfig,
  isAllowedWebhostBackupUrl,
  sanitizeBackupFileName,
  uploadJsonBackupToWebhost,
} from './webhostBackup.ts';

test('isAllowedWebhostBackupUrl accepts https public URLs and blocks private, loopback, http, and credentialed URLs', () => {
  assert.equal(isAllowedWebhostBackupUrl('https://bitacorn.cfd/backup-api/bitacorner-backup.php').ok, true);
  assert.equal(isAllowedWebhostBackupUrl('http://bitacorn.cfd/backup.php').ok, false);
  assert.equal(isAllowedWebhostBackupUrl('https://127.0.0.1/backup.php').ok, false);
  assert.equal(isAllowedWebhostBackupUrl('https://localhost/backup.php').ok, false);
  assert.equal(isAllowedWebhostBackupUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(isAllowedWebhostBackupUrl('https://192.168.1.5/backup.php').ok, false);
  assert.equal(isAllowedWebhostBackupUrl('https://user:pass@bitacorn.cfd/backup.php').ok, false);
});

test('sanitizeBackupFileName permits safe JSON and video names and rejects traversal or scripts', () => {
  assert.equal(sanitizeBackupFileName('bitacorner-user-abc123.json'), 'bitacorner-user-abc123.json');
  assert.equal(sanitizeBackupFileName('vid_1234abcd.mp4'), 'vid_1234abcd.mp4');
  assert.equal(sanitizeBackupFileName('../evil.json'), null);
  assert.equal(sanitizeBackupFileName('sub/file.json'), null);
  assert.equal(sanitizeBackupFileName('shell.php'), null);
  assert.equal(sanitizeBackupFileName('bad file name.json'), null);
});

test('getWebhostBackupConfig requires valid https URL and strong token length', () => {
  assert.equal(getWebhostBackupConfig({}).configured, false);
  assert.equal(
    getWebhostBackupConfig({
      WEBHOST_BACKUP_URL: 'https://bitacorn.cfd/backup-api/bitacorner-backup.php',
      WEBHOST_BACKUP_TOKEN: 'short',
    }).configured,
    false
  );
  const valid = getWebhostBackupConfig({
    WEBHOST_BACKUP_URL: 'https://bitacorn.cfd/backup-api/bitacorner-backup.php',
    WEBHOST_BACKUP_TOKEN: 'a_very_long_secure_token_12345',
  });
  assert.equal(valid.configured, true);
  assert.equal(valid.host, 'bitacorn.cfd');
});

test('checkWebhostBackupHealth and uploadJsonBackupToWebhost send Bearer auth and parse responses cleanly', async () => {
  const cfg = getWebhostBackupConfig({
    WEBHOST_BACKUP_URL: 'https://bitacorn.cfd/backup-api/bitacorner-backup.php',
    WEBHOST_BACKUP_TOKEN: 'a_very_long_secure_token_12345',
  });

  const seen: Array<{ url: string; method: string; auth: string | null; fileName: string | null }> = [];
  const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    seen.push({
      url: String(input),
      method: init?.method || 'GET',
      auth: headers.get('authorization'),
      fileName: headers.get('x-bitacorner-filename'),
    });
    if ((init?.method || 'GET') === 'GET') {
      return new Response(JSON.stringify({ ok: true, writable: true, fileCount: 3, freeBytes: 1024000 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: true, bytes: 42, storedAt: '2026-12-19T00:00:00Z' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const health = await checkWebhostBackupHealth(cfg, mockFetch);
  assert.equal(health.reachable, true);
  assert.equal(health.writable, true);
  assert.equal(health.fileCount, 3);

  const uploaded = await uploadJsonBackupToWebhost({
    config: cfg,
    fileName: 'bitacorner-manifest.json',
    payload: { hello: 'world' },
    kind: 'manifest',
    fetchImpl: mockFetch,
  });
  assert.equal(uploaded.ok, true);
  assert.equal(uploaded.bytes, 42);
  assert.equal(seen[0].auth, 'Bearer a_very_long_secure_token_12345');
  assert.equal(seen[1].fileName, 'bitacorner-manifest.json');
});
