import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { designWorldInput, urlImportInput, manifestV1, searchQuery, segmentEdit } from '#core/domain/schemas.ts';

test('all 16 seeded design worlds pass the schema', async () => {
  const worlds = JSON.parse(await readFile(new URL('../../knowledge/taxonomy/worlds.json', import.meta.url), 'utf8'));
  const list = Array.isArray(worlds) ? worlds : worlds.worlds;
  assert.equal(list.length, 16);
  for (const w of list) designWorldInput.parse(w);
});

test('url import input applies defaults and rejects junk', () => {
  const v = urlImportInput.parse({ url: 'https://example.com' });
  assert.ok(v.options);
  assert.throws(() => urlImportInput.parse({ url: 42 }));
});

test('search query caps limits', () => {
  assert.throws(() => searchQuery.parse({ q: 'x', limit: 100000 }));
});

test('segment edit is a discriminated set of actions', () => {
  assert.ok(segmentEdit.parse({ op: 'rename', segment_id: 'SEG-0001', label: 'Hero' }));
  assert.throws(() => segmentEdit.parse({ op: 'explode', segment_id: 'SEG-0001' }));
});

test('manifest requires a component id pattern', () => {
  const r = manifestV1.safeParse({ schema_version: '1.0', id: 'nope' });
  assert.equal(r.success, false);
});
