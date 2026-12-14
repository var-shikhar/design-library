import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { one, type Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { LocalStorage } from '#core/storage/index.ts';
import { SYSTEM, ANONYMOUS, type Ctx, type Actor } from '#core/context.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { listTerms, upsertTerm, deleteTerm, listWorlds, getWorld, upsertWorld, deleteWorld } from '#core/services/taxonomy.ts';
import { listKnowledge, upsertKnowledge, getKnowledge } from '#core/services/knowledge.ts';
import { freshDb } from '../helpers/db.ts';

let db: Db;
let base: Omit<Ctx, 'actor'>;
const as = (actor: Actor): Ctx => ({ ...base, actor });
const curator: Actor = { id: 'USR-T1', kind: 'user', role: 'curator' };
const agent: Actor = { id: 'KEY-T1', kind: 'api_key', role: 'agent' };

before(async () => {
  db = await freshDb();
  base = { db, storage: new LocalStorage(await mkdtemp(path.join(os.tmpdir(), 'dil-tx-'))), config: loadConfig({}) };
});
after(async () => { await db.end(); });

test('seed loads 16 worlds, all terms and knowledge, and is idempotent', async () => {
  const first = await seedTaxonomy(as(SYSTEM));
  assert.equal(first.worlds, 16);
  assert.ok(first.terms > 50);
  assert.ok(first.knowledge >= 25);
  const again = await seedTaxonomy(as(SYSTEM));
  assert.equal(again.worlds + again.terms + again.knowledge, 0);
  assert.equal(again.skipped, first.worlds + first.terms + first.knowledge);
});

test('seed does not overwrite curator edits unless asked', async () => {
  const w = await getWorld(as(ANONYMOUS), 'editorial');
  await upsertWorld(as(curator), { ...w, description: 'Curated description' });
  await seedTaxonomy(as(SYSTEM));
  assert.equal((await getWorld(as(ANONYMOUS), 'editorial')).description, 'Curated description');
  await seedTaxonomy(as(SYSTEM), { overwrite: true });
  assert.notEqual((await getWorld(as(ANONYMOUS), 'editorial')).description, 'Curated description');
});

test('worlds list with counts and detail with knowledge', async () => {
  const worlds = await listWorlds(as(ANONYMOUS));
  assert.equal(worlds.length, 16);
  assert.ok(worlds.every((w) => w.reference_count === 0));
  const w = await getWorld(as(ANONYMOUS), 'brutalist-experimental');
  assert.ok(w.characteristics.signals);
  await assert.rejects(getWorld(as(ANONYMOUS), 'nope'), { code: 'not_found' });
});

test('terms are editable by curators only, and every change is audited', async () => {
  await assert.rejects(upsertTerm(as(agent), { kind: 'industry', slug: 'space', name: 'Space' }), { code: 'forbidden' });
  await upsertTerm(as(curator), { kind: 'industry', slug: 'space', name: 'Space and aerospace' });
  assert.ok((await listTerms(as(ANONYMOUS), 'industry')).some((t) => t.slug === 'space'));
  const log = await one(db, `select * from audit_log where action='taxonomy.create' and target_id='industry/space'`);
  assert.equal(log.actor, 'USR-T1');
  await deleteTerm(as(curator), 'industry', 'space');
  await assert.rejects(deleteTerm(as(curator), 'industry', 'space'), { code: 'not_found' });
  await assert.rejects(upsertTerm(as(curator), { kind: 'industry', slug: 'Bad Slug', name: 'x' }));
});

test('a term or world in use cannot be deleted', async () => {
  await assert.rejects(deleteTerm(as(curator), 'industry', 'architecture-interior'), { code: 'conflict' });
  await assert.rejects(deleteWorld(as(curator), 'editorial'), { code: 'forbidden' });
  const admin: Actor = { id: 'USR-A', kind: 'user', role: 'admin' };
  await upsertWorld(as(admin), { slug: 'temp-world', name: 'Temp', description: 'Temporary', related: ['editorial'] });
  await deleteWorld(as(admin), 'temp-world');
});

test('knowledge: readers see approved only; curators can add and filter', async () => {
  const anti = await listKnowledge(as(ANONYMOUS), { kind: 'anti_pattern' });
  assert.ok(anti.length >= 10);
  await upsertKnowledge(as(curator), { kind: 'pattern', slug: 'draft-pattern', name: 'Draft', category: 'layout', summary: 'Not yet reviewed', status: 'pending_review' });
  await assert.rejects(getKnowledge(as(ANONYMOUS), 'pattern', 'draft-pattern'), { code: 'not_found' });
  assert.ok(await getKnowledge(as(curator), 'pattern', 'draft-pattern'));
  const hits = await listKnowledge(as(ANONYMOUS), { q: 'gradient hero' });
  assert.ok(hits.some((h) => h.slug === 'generic-ai-layout'));
});
