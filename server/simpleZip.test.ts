import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildZipFromDirectory } from './simpleZip.ts';

test('buildZipFromDirectory creates valid PK zip including dotfiles and honoring exclusions', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-zip-test-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'index.html'), '<html>ok</html>', 'utf8');
    fs.writeFileSync(path.join(tmpDir, '.htaccess'), 'RewriteEngine On\n', 'utf8');
    fs.mkdirSync(path.join(tmpDir, 'assets', 'aistudio'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'assets', 'app.js'), 'console.log(1);', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'assets', 'aistudio', 'skip.jpg'), 'secret', 'utf8');

    const zipBuf = buildZipFromDirectory(tmpDir, { excludePrefixes: ['assets/aistudio'] });
    assert.equal(zipBuf.readUInt32LE(0), 0x04034b50);
    const asText = zipBuf.toString('latin1');
    assert.ok(asText.includes('index.html'));
    assert.ok(asText.includes('.htaccess'));
    assert.ok(asText.includes('assets/app.js'));
    assert.ok(!asText.includes('skip.jpg'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
