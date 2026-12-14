import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LocalStorage, assertSafeKey, sha256 } from '#core/storage/index.ts';

test('assertSafeKey rejects traversal and absolute keys', () => {
  for (const k of ['../x', 'a/../../b', '/etc/passwd', 'a//b', 'a\\b', '']) assert.throws(() => assertSafeKey(k), undefined, k);
  assert.equal(assertSafeKey('refs/REF-0001/desktop.png'), 'refs/REF-0001/desktop.png');
});

test('LocalStorage round-trips bytes with a SHA-256', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dil-st-'));
  try {
    const s = new LocalStorage(dir);
    const put = await s.put('a/b.txt', 'hello', 'text/plain');
    assert.equal(put.sha256, sha256('hello'));
    assert.equal((await s.get('a/b.txt')).toString(), 'hello');
    assert.equal(await s.exists('a/b.txt'), true);
    await s.remove('a/b.txt');
    assert.equal(await s.exists('a/b.txt'), false);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
