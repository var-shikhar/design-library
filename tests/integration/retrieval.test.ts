import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import { startFixtureServer, type FixtureServer } from '../helpers/fixtures.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Ctx, type Actor } from '#core/context.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser, BrowserInspector } from '#core/capture/browser.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { createUrlImport, getImport } from '#core/services/imports.ts';
import { review, updateComponent, updateReference, createManualComponent, addRelation } from '#core/services/curation.ts';
import { searchDesign, getDesignReference, getComponentReference, getDesignTokens, getRelatedReferences, estimateTokens } from '#core/services/retrieval.ts';

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let hasBrowser = false;
let referenceId = '';
let approved: string[] = [];
let pending = '';
const BASE = 'https://adl.test';
const curator: Actor = { id: 'curator-1', role: 'curator', kind: 'user' } as Actor;
const agent: Actor = { id: 'agent-1', role: 'agent', kind: 'api_key' } as Actor;
const as = (actor: Actor): Ctx => ({ ...ctx, actor });
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'tablet', width: 820, height: 1180 }, { name: 'mobile', width: 390, height: 844 }];

/** Every string that looks like media must be a link on the public base, never inlined bytes. */
function assertNoInlineMedia(v: unknown) {
  const s = JSON.stringify(v);
  assert.ok(!/data:image|base64,/.test(s), 'no inlined media');
  for (const m of s.matchAll(/"(?:thumbnail_url|url)":"([^"]+)"/g)) if (/\/media\//.test(m[1])) assert.ok(m[1].startsWith(`${BASE}/media/`), m[1]);
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-retrieval-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000', DIL_PUBLIC_URL: `${BASE}/` });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  await seedTaxonomy(ctx);
  site = await startFixtureServer('halden-rowe');
  const worker = new Worker(ctx, { log: () => {} });
  hasBrowser = (await new BrowserInspector({ policy: { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5e6, maxRedirects: 3 } }).available()).ok;
  const created = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 2, is_sample: true } });
  await worker.drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  referenceId = imp.reference.id;
  const cur = as(curator);
  await updateReference(cur, referenceId, { primary_world: 'editorial', industries: ['architecture-interior'] });
  await review(cur, 'reference', referenceId, 'approve');
  const comps = (await db.query(`SELECT id, category FROM components WHERE reference_id=$1 ORDER BY id`, [referenceId])).rows;
  if (!comps.length) {
    // Without a browser no sections are cut, so the search tests run on hand-made components.
    for (const [name, category] of [['Hero', 'hero'], ['Footer', 'footer'], ['Project grid', 'galleries']]) {
      comps.push({ id: (await createManualComponent(cur, { name, category, reference_id: referenceId, is_sample: true })).id, category });
    }
  }
  for (const c of comps.slice(0, -1)) {
    await updateComponent(cur, c.id, { primary_world: 'editorial', industries: ['architecture-interior'] });
    await review(cur, 'component', c.id, 'approve');
    approved.push(c.id);
  }
  pending = comps.at(-1)!.id;
});
after(async () => { await site.close(); await closeBrowser(); await db.end(); });

test('search returns only approved, unrestricted items unless a curator asks for more', async () => {
  const r: any = await searchDesign(as(agent), { reference_type: 'component', limit: 50 });
  const ids = r.items.map((i: any) => i.id);
  assert.deepEqual([...ids].sort(), [...approved].sort());
  assert.ok(!ids.includes(pending));
  assert.equal(r.approved_only, true);
  await assert.rejects(searchDesign(as(agent), { include_unapproved: true }), /curator/);
  const all: any = await searchDesign(as(curator), { reference_type: 'component', include_unapproved: true, limit: 50 });
  const p = all.items.find((i: any) => i.id === pending);
  assert.equal(p.status, 'pending_review', 'unreviewed items are marked');
  await assert.rejects(searchDesign(as(agent), { colour: 'red' }), /Unrecognized/);
});

test('Level 1 cards are small, link to media and never inline it', async () => {
  const r: any = await searchDesign(as(agent), { query: 'editorial architecture', limit: 10 });
  assert.ok(r.items.length >= 2);
  for (const it of r.items) {
    assert.ok(it.id && it.type && it.name && typeof it.relevance === 'number');
    assert.ok(!('why' in it), 'compact by default');
    assert.ok(estimateTokens(it) < 120, `card ${it.id} is small`);
  }
  assertNoInlineMedia(r);
  if (hasBrowser) assert.ok(r.items.some((i: any) => i.thumbnail_url?.startsWith(`${BASE}/media/`)));
  const full: any = await searchDesign(as(agent), { query: 'editorial architecture', compact: false });
  assert.ok(full.items[0].why.length > 0);
  assert.match(full.hint, /detail_level 2/);
});

test('ranking is deterministic: exact category first, then world and industry, quality and the id', async () => {
  const hero = (await db.query(`SELECT id FROM components WHERE id = ANY($1) AND category='hero'`, [approved])).rows[0]?.id;
  const q = { query: 'hero', reference_type: 'any', limit: 20 };
  const a: any = await searchDesign(as(agent), q);
  const b: any = await searchDesign(as(agent), q);
  assert.deepEqual(a.items.map((i: any) => i.id), b.items.map((i: any) => i.id), 'same order every time');
  if (hero) assert.equal(a.items[0].id, hero, 'the hero component leads a search for hero');
  // A query that names a world prefers items filed under it over the rest.
  const w: any = await searchDesign(as(agent), { query: 'editorial', reference_type: 'any', limit: 50, compact: false });
  const firstOther = w.items.findIndex((i: any) => i.world !== 'editorial');
  const lastEditorial = w.items.map((i: any) => i.world).lastIndexOf('editorial');
  if (firstOther !== -1) assert.ok(lastEditorial < firstOther, 'editorial items come before others');
  // Filters are strict.
  const cat: any = await searchDesign(as(agent), { category: 'footer' });
  assert.ok(cat.items.every((i: any) => i.category === 'footer'));
  const none: any = await searchDesign(as(agent), { reference_type: 'component', industry: 'healthcare' });
  assert.equal(none.total, 0);
});

test('paging and token budgets keep answers inside the caller context', async () => {
  const p1: any = await searchDesign(as(agent), { reference_type: 'any', limit: 2 });
  assert.equal(p1.items.length, 2);
  assert.equal(p1.next_offset, 2);
  const p2: any = await searchDesign(as(agent), { reference_type: 'any', limit: 2, offset: 2 });
  assert.ok(!p2.items.some((i: any) => p1.items.map((x: any) => x.id).includes(i.id)));
  const big: any = await searchDesign(as(agent), { reference_type: 'any', limit: 50, compact: false });
  const small: any = await searchDesign(as(agent), { reference_type: 'any', limit: 50, compact: false, max_tokens: 300 });
  assert.ok(big.items.length > small.items.length);
  assert.equal(small.truncated, true);
  assert.ok(estimateTokens(small.items) <= 300);
});

test('each detail level adds to the last, and observed, inferred and recommended stay apart', async () => {
  const id = approved[0];
  const l1: any = await getDesignReference(as(agent), id, 1);
  const l2: any = await getDesignReference(as(agent), id, 2);
  const l3: any = await getDesignReference(as(agent), id, 3);
  assert.equal(l1.level, 1);
  assert.ok(!('observed' in l1) && !('visuals' in l1));
  assert.ok(estimateTokens(l1) < estimateTokens(l2) && estimateTokens(l2) < estimateTokens(l3));
  assert.ok(!('recommended' in l2), 'guidance waits for level 3');
  if (hasBrowser) {
    assert.ok(l2.visuals.previews.desktop.startsWith(`${BASE}/media/components/${id}/`));
    assert.ok(l2.observed.typography);
    assert.ok(l3.observed.measurements);
    assert.ok(l3.recommended.avoid.length > 0);
    assert.ok(l3.provenance.permission_status);
  }
  assertNoInlineMedia([l1, l2, l3]);
  await assert.rejects(getDesignReference(as(agent), pending, 2), (e: any) => e.status === 404, 'unreviewed reads as missing');
  const forCurator: any = await getDesignReference(as(curator), pending, 1);
  assert.equal(forCurator.status, 'pending_review');
  const ref: any = await getDesignReference(as(agent), referenceId, 2);
  assert.equal(ref.type, 'reference');
  assert.deepEqual(ref.components.map((c: any) => c.id).sort(), [...approved].sort(), 'only approved components are listed');
  await assert.rejects(getDesignReference(as(agent), 'not an id!', 1), /Not a library id/);
});

test('a component reference can be narrowed to one width and leave out behaviour or guidance', async (t) => {
  if (!hasBrowser) return t.skip('no browser: no previews');
  const id = approved[0];
  const m: any = await getComponentReference(as(agent), { component_id: id, viewport: 'mobile', include_guidance: false, include_behaviour: false });
  assert.deepEqual(Object.keys(m.visuals.previews), ['mobile']);
  assert.ok(!('recommended' in m) && !('behaviour' in m));
  const full: any = await getComponentReference(as(agent), { component_id: id });
  assert.ok(Object.keys(full.visuals.previews).length >= 2);
  assert.ok(full.recommended);
  await assert.rejects(getComponentReference(as(agent), { component_id: referenceId }), /CMP-/);
});

test('tokens come compact or in full, by type, for a reference or a component', async (t) => {
  if (!hasBrowser) return t.skip('no browser: no measured tokens');
  const compact: any = await getDesignTokens(as(agent), { reference_id: referenceId });
  assert.equal(compact.observed, true);
  assert.ok(compact.tokens.colour.length <= 8);
  assert.ok(!compact.css);
  const full: any = await getDesignTokens(as(agent), { reference_id: referenceId, compact: false });
  assert.match(full.css, /:root/);
  assert.ok(estimateTokens(full) > estimateTokens(compact));
  const colourOnly: any = await getDesignTokens(as(agent), { reference_id: referenceId, token_type: 'color' });
  assert.deepEqual(Object.keys(colourOnly.tokens), ['colour']);
  const forComp: any = await getDesignTokens(as(agent), { reference_id: approved[0] });
  assert.equal(forComp.token_set_id, compact.token_set_id);
  await assert.rejects(getDesignTokens(as(agent), { reference_id: pending }), (e: any) => e.status === 404);
});

test('related items: curator links first, hidden items left out', async () => {
  const [a, b] = approved;
  await addRelation(as(curator), { from_type: 'component', from_id: b, to_type: 'component', to_id: a, relation: 'alternative', note: 'Quieter option' });
  await addRelation(as(curator), { from_type: 'component', from_id: pending, to_type: 'component', to_id: a, relation: 'related' });
  const r: any = await getRelatedReferences(as(agent), { reference_id: a, limit: 20 });
  assert.equal(r.items[0].origin, 'curator');
  assert.equal(r.items[0].id, b);
  assert.ok(!r.items.some((i: any) => i.id === pending), 'unreviewed items stay hidden from agents');
  const only: any = await getRelatedReferences(as(agent), { reference_id: a, relationship_type: 'alternative' });
  assert.deepEqual(only.items.map((i: any) => i.relation), ['alternative']);
  const forCurator: any = await getRelatedReferences(as(curator), { reference_id: a, limit: 20 });
  assert.ok(forCurator.items.some((i: any) => i.id === pending && i.status === 'pending_review'));
  const world: any = await getRelatedReferences(as(agent), { reference_id: 'editorial' });
  assert.ok(world.items.length >= 1);
});

test('patterns, anti-patterns and worlds are found the same way', async () => {
  const ap: any = await searchDesign(as(agent), { query: 'generic layout', reference_type: 'anti_pattern' });
  assert.ok(ap.items.length >= 1);
  assert.ok(ap.items.every((i: any) => i.type === 'anti_pattern'));
  const k: any = await getDesignReference(as(agent), ap.items[0].id, 2);
  assert.ok(k.guidance);
  const w: any = await searchDesign(as(agent), { query: 'swiss', reference_type: 'world' });
  assert.equal(w.items[0].id, 'swiss-international');
  const w3: any = await getDesignReference(as(agent), 'editorial', 3);
  assert.equal(w3.type, 'world');
  assert.ok(w3.examples.length >= 1);
});
