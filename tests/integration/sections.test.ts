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
import type { Runtime } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser, BrowserInspector } from '#core/capture/browser.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { createUrlImport, getImport } from '#core/services/imports.ts';
import { review, createManualReference } from '#core/services/curation.ts';
import { getDesignReference, estimateTokens } from '#core/services/retrieval.ts';
import { previewReferences, getSections, imageTokens, STYLE_PARTS } from '#core/services/sections.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// The parts-first answers: a set of references with light previews and section lists, then only the
// sections an agent asks for. Captures run only against the local fixture site.

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let hasBrowser = false;
let refId = '';
let hiddenRef = '';
let approvedComps: string[] = [];
let pendingComp = '';
const BASE = 'https://adl.test';
const curator: Actor = { id: 'curator-1', role: 'curator', kind: 'user' } as Actor;
const agent: Actor = { id: 'agent-1', role: 'agent', kind: 'api_key' } as Actor;
const as = (actor: Actor): Ctx => ({ ...ctx, actor });
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'tablet', width: 820, height: 1180 }, { name: 'mobile', width: 390, height: 844 }];

// Size limits, in estimated tokens. They keep the answers light as the code changes.
const LIMITS = { reference_overview: 600, brief_section: 350, how: 90 };

function noInlineMedia(v: unknown) {
  const s = JSON.stringify(v);
  assert.ok(!/data:image|base64,/.test(s), 'no inlined media');
  for (const m of s.matchAll(/"(?:url|image_url|thumbnail_url)":"([^"]+)"/g)) assert.ok(m[1].startsWith(`${BASE}/media/`), m[1]);
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-sections-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000', DIL_PUBLIC_URL: `${BASE}/`, DIL_PUBLIC_READ: 'true' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  await seedTaxonomy(ctx);
  site = await startFixtureServer('halden-rowe');
  hasBrowser = (await new BrowserInspector({ policy: { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5e6, maxRedirects: 3 } }).available()).ok;
  const created = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 2, is_sample: true } });
  await new Worker(ctx, { log: () => {} }).drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  refId = imp.reference.id;
  const cur = as(curator);
  await review(cur, 'reference', refId, 'approve');
  const comps = (await db.query(`SELECT id FROM components WHERE reference_id=$1 ORDER BY id`, [refId])).rows.map((r) => r.id);
  for (const c of comps.slice(0, -1)) { await review(cur, 'component', c, 'approve'); approvedComps.push(c); }
  pendingComp = comps.at(-1) ?? '';
  hiddenRef = (await createManualReference(cur, { title: 'Unreviewed sample', summary: 'Sample data for tests.', is_sample: true })).id;
});
after(async () => { await site.close(); await closeBrowser(); await db.end(); });

test('a reference set gives each reference a light preview and its section list with sizes', async (t) => {
  const out = await previewReferences(as(agent), { ids: [refId] });
  assert.ok(estimateTokens(out.how) <= LIMITS.how);
  const it = out.items[0];
  assert.equal(it.id, refId);
  noInlineMedia(out);
  assert.ok(it.image.url.startsWith(`${BASE}/media/references/${refId}/`));
  assert.equal(it.image.tokens, imageTokens(480, 300));
  assert.ok(it.style.colour > 0, JSON.stringify(it.style));
  for (const k of Object.keys(it.style)) assert.ok((STYLE_PARTS as readonly string[]).includes(k), k);
  if (!hasBrowser) return t.skip('no browser: no parts are cut');
  assert.ok(it.look.includes('type'), it.look);
  assert.ok(it.sections.length >= 3, JSON.stringify(it.sections));
  for (const s of it.sections) {
    assert.match(s.id, /^SEG-/);
    assert.ok(s.tokens > 0 && s.tokens <= LIMITS.brief_section, JSON.stringify(s));
  }
  assert.ok(estimateTokens(it) <= LIMITS.reference_overview, `overview is ${estimateTokens(it)} tokens`);
  // Repeated page chrome is listed once.
  assert.equal(it.sections.filter((s: any) => s.part === 'header').length, 1);
  const none = (await previewReferences(as(agent), { ids: [refId], preview: 'none' })).items[0];
  const svg = (await previewReferences(as(agent), { ids: [refId], preview: 'svg' })).items[0];
  const html = (await previewReferences(as(agent), { ids: [refId], preview: 'html' })).items[0];
  assert.ok(!none.look && !none.image);
  assert.match(svg.preview.svg, /^<svg [^>]*viewBox="0 0 120 \d+"/);
  assert.match(html.preview.html, /^<header/);
  assert.ok(estimateTokens(none) < estimateTokens(it) && estimateTokens(it) < estimateTokens(html) && estimateTokens(html) < estimateTokens(svg),
    'outline is the lightest preview that still shows the layout');
});

test('a set can be found by the part wanted; matching parts are named', async (t) => {
  if (!hasBrowser) return t.skip('no browser: no parts are cut');
  const out = await previewReferences(as(agent), { category: 'hero' });
  const it = out.items.find((i: any) => i.id === refId);
  assert.ok(it, JSON.stringify(out));
  assert.ok(it.matches?.length >= 1);
  const listed = new Set(it.sections.map((s: any) => s.id));
  assert.ok(it.matches.every((m: string) => listed.has(m) || /^SEG-/.test(m)));
  const one = await previewReferences(as(agent), { category: 'hero', limit: 1 });
  assert.equal(one.items.length, 1);
  const nothing = await previewReferences(as(agent), { category: 'pricing' });
  assert.deepEqual(nothing.items, []);
});

test('sections come back only as asked, in order, inside the budget', async (t) => {
  if (!hasBrowser) return t.skip('no browser: no parts are cut');
  const it = (await previewReferences(as(agent), { ids: [refId] })).items[0];
  const hero = it.sections.find((s: any) => s.part === 'hero');
  const ask = [hero.id, `${refId}:colour`, `${refId}:typography`];
  const out = await getSections(as(agent), { ids: ask });
  assert.deepEqual(out.sections.map((s: any) => s.id), ask);
  assert.equal(out.references[refId].sample, true);
  noInlineMedia(out);
  const h = out.sections[0];
  assert.equal(h.part, 'hero');
  assert.ok(estimateTokens(h) <= LIMITS.brief_section);
  if (h.component) {
    assert.ok(h.observed, 'measured facts are labelled observed');
    assert.ok(!('recommended' in h), 'guidance waits for detail=full');
    const full = (await getSections(as(agent), { ids: [hero.id], detail: 'full' })).sections[0];
    assert.ok(full.recommended && estimateTokens(full) > estimateTokens(h));
    assert.ok(full.images.desktop.url.startsWith(`${BASE}/media/components/`));
  }
  assert.ok(Array.isArray(out.sections[1].observed));
  // The listed size is what the section costs.
  assert.equal(estimateTokens(h), hero.tokens);
  // A tight budget keeps what fits and names the rest with their sizes.
  const tight = await getSections(as(agent), { ids: [`${refId}:colour`, hero.id], max_tokens: 200 });
  assert.ok(tight.tokens <= 200);
  assert.deepEqual(tight.sections.map((s: any) => s.id), [`${refId}:colour`]);
  assert.equal(tight.left_out?.[0].id, hero.id);
  assert.ok(tight.left_out![0].tokens > 0);
});

test('unknown, re-cut and hidden sections are reported, never shown', async (t) => {
  const out = await getSections(as(agent), { ids: ['SEG-99999', `${refId}:nonsense`, `${hiddenRef}:colour`] });
  assert.equal(out.sections.length, 0);
  assert.deepEqual(out.missing!.map((m) => m.id), ['SEG-99999', `${refId}:nonsense`, `${hiddenRef}:colour`]);
  await assert.rejects(getSections(as(agent), { ids: ['DROP TABLE'] }));
  const hidden = await previewReferences(as(agent), { ids: [hiddenRef, refId] });
  assert.deepEqual(hidden.items.map((i: any) => i.id), [refId]);
  assert.equal(hidden.missing?.[0].id, hiddenRef);
  if (!hasBrowser || !pendingComp) return t.skip('no browser: no parts are cut');
  const seg = (await db.query(`SELECT id FROM segments WHERE component_id=$1 OR id=(SELECT segment_id FROM components WHERE id=$1)`, [pendingComp])).rows[0]?.id;
  if (!seg) return;
  const forAgent = (await getSections(as(agent), { ids: [seg] })).sections[0];
  assert.ok(!forAgent.component, 'an unreviewed component is not shown to agents');
  const forCurator = (await getSections(as(curator), { ids: [seg] })).sections[0];
  assert.equal(forCurator.component, pendingComp);
});

test('a reference at level 2 leaves the long interaction list for level 3', async () => {
  const l2: any = await getDesignReference(as(agent), refId, 2);
  const l3: any = await getDesignReference(as(agent), refId, 3);
  assert.ok(!l2.observed || !('interactions' in l2.observed));
  assert.match(l2.next, /overview/);
  if (hasBrowser) assert.ok(l3.observed.interactions);
});

test('the REST routes serve the set, one overview and the chosen sections', async () => {
  const rt: Runtime = { config: ctx.config, db, storage: ctx.storage, ctx: (actor: Actor = SYSTEM) => ({ ...ctx, actor }), close: async () => {} };
  const app = await buildServer(rt);
  try {
    const set = await app.inject({ method: 'GET', url: `/api/v1/previews?ids=${refId}&preview=html` });
    assert.equal(set.statusCode, 200, set.body);
    assert.equal(set.json().items[0].id, refId);
    const one = await app.inject({ method: 'GET', url: `/api/v1/references/${refId}/overview` });
    assert.equal(one.statusCode, 200, one.body);
    const secs = await app.inject({ method: 'GET', url: `/api/v1/sections?ids=${refId}:colour&max_tokens=500` });
    assert.equal(secs.statusCode, 200, secs.body);
    assert.equal(secs.json().sections[0].part, 'colour');
    const bad = await app.inject({ method: 'GET', url: '/api/v1/sections?ids=nope' });
    assert.equal(bad.statusCode, 400);
  } finally { await app.close(); }
});
