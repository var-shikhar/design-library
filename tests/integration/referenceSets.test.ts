import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, ANONYMOUS, type Actor, type Ctx } from '#core/context.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { addReferenceSet } from '#core/services/referenceSets.ts';
import { getComponentReference } from '#core/services/retrieval.ts';
import { REFERENCE_SETS } from '#core/recreate/showcase.ts';

// The reference set is data held in the code. Nothing here reaches another website.

let db: Db;
let ctx: (a?: Actor) => Ctx;
before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-set-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true' });
  ctx = (actor: Actor = SYSTEM) => ({ db, storage: createStorage(config.storage), config, actor });
  await seedTaxonomy(ctx());
});
after(async () => { await db.end(); });

test('the showcase set adds reference-only entries and original components as drafts, once', async () => {
  const set = REFERENCE_SETS['showcase-reel']!;
  const run = await addReferenceSet(ctx(), 'showcase-reel');
  assert.equal(run.references.created.length, set.references.length);
  assert.equal(run.components.created.length, set.components.length);
  assert.deepEqual(run.components.failed, []);

  const refs = (await db.query(`SELECT r.id, r.status, p.permission_status, p.reconstruction_status, p.restrictions FROM "references" r
     JOIN provenance_records p ON p.owner_type='reference' AND p.owner_id=r.id`)).rows;
  assert.equal(refs.length, set.references.length);
  assert.ok(refs.every((r) => r.status === 'pending_review' && r.permission_status === 'not_granted' && r.reconstruction_status === 'reference_only'));
  assert.ok(refs.every((r) => r.restrictions.some((x: string) => /no code/i.test(x))));

  const comps = (await db.query(`SELECT id, status, reconstruction_status, reference_id FROM components`)).rows;
  assert.ok(comps.every((c) => c.status === 'pending_review' && c.reconstruction_status === 'human_authored' && c.reference_id));
  const rel = (await db.query(`SELECT count(*)::int AS n FROM relations WHERE relation='uses_pattern'`)).rows[0];
  assert.equal(rel.n, set.components.length);

  // Original code with lorem text, no scripts and no outside addresses.
  for (const c of set.components) {
    assert.doesNotMatch(c.html, /<script|https?:\/\/|@import|url\(/i, c.key);
    assert.match(c.html, /lorem/i, c.key);
  }
  const l3 = await getComponentReference(ctx(), { component_id: comps[0]!.id, detail_level: 3 }) as any;
  assert.match(l3.implementation.html, /<style>/);

  // Drafts stay hidden from the public.
  await assert.rejects(getComponentReference(ctx(ANONYMOUS), { component_id: comps[0]!.id, detail_level: 2 }));

  const again = await addReferenceSet(ctx(), 'showcase-reel');
  assert.equal(again.references.created.length, 0);
  assert.equal(again.components.created.length, 0);
  assert.equal(again.components.existing.length, set.components.length);
});

test('the premium motion set adds ten original, script-free motion components as drafts', async () => {
  const set = REFERENCE_SETS['premium-motion']!;
  assert.equal(set.components.length, 10);
  const run = await addReferenceSet(ctx(), 'premium-motion', { shoot: false });
  assert.deepEqual(run.components.failed, []);
  assert.equal(run.components.created.length, 10);
  for (const c of set.components) {
    assert.doesNotMatch(c.html, /<script|https?:\/\/|@import|\bon[a-z]+\s*=/i, c.key);
    for (const m of c.html.matchAll(/url\(([^)]*)\)/g)) assert.match(m[1]!, /^#[\w-]+$/, `${c.key}: only local filter references`);
    assert.match(c.html, /lorem/i, c.key);
    assert.match(c.html, /prefers-reduced-motion/, c.key);
    assert.ok(c.tags.includes('premium'), c.key);
  }
  const rows = (await db.query(`SELECT status, tags FROM components WHERE manifest->>'set_item' LIKE 'dil-set:premium-motion/%'`)).rows;
  assert.equal(rows.length, 10);
  assert.ok(rows.every((r) => r.status === 'pending_review' && r.tags.includes('premium')));
  const again = await addReferenceSet(ctx(), 'premium-motion', { shoot: false });
  assert.equal(again.components.created.length, 0);
});
