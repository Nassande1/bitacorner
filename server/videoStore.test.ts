import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveWritableVideoStorageDir } from './videoStore.ts';

test('resolveWritableVideoStorageDir uses configured dir when writable and falls back cleanly when blocked', () => {
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-vstore-test-'));
  const goodDir = path.join(tmpBase, 'good-videos');
  const fallbackDir = path.join(tmpBase, 'fallback-videos');
  const fileBlockingDir = path.join(tmpBase, 'not-a-dir');

  try {
    fs.writeFileSync(fileBlockingDir, 'blocked', 'utf8');

    const chosenGood = resolveWritableVideoStorageDir(goodDir, fallbackDir);
    assert.equal(chosenGood, path.resolve(goodDir));
    assert.equal(fs.existsSync(goodDir), true);

    const unwritableCandidate = path.join(fileBlockingDir, 'nested', 'videos');
    const chosenFallback = resolveWritableVideoStorageDir(unwritableCandidate, fallbackDir);
    assert.equal(chosenFallback, path.resolve(fallbackDir));
    assert.equal(fs.existsSync(fallbackDir), true);
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
});
