import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig, type Config } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { ANONYMOUS, SYSTEM, type Actor, type Ctx } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { createManualReference, createManualComponent, review, addRelation } from '#core/services/curation.ts';
import { createApiKey } from '#core/services/auth.ts';
import { createMcpServer } from '../../apps/mcp/src/tools.ts';
import { buildServer } from '../../apps/api/src/server.ts';

let db: Db;
let config: Config;
let ctx: Ctx;
let client: Client;
let refId = '';
let heroId = '';
let altId = '';
let pendingId = '';
const curator: Actor = { id: 'curator-1', kind: 'user', role: 'curator' } as Actor;

async function connect(actor: Actor) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = createMcpServer({ ...ctx, actor });
  await server.connect(a);
  const c = new Client({ name: 'test-agent', version: '1.0.0' });
  await c.connect(b);
  return c;
}
async function call(c: Client, name: string, args: Record<string, unknown>) {
  const r: any = await c.callTool({ name, arguments: args });
  return { error: !!r.isError, text: r.content[0].text as string, json: r.isError ? null : JSON.parse(r.content[0].text) };
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-mcp-'));
  config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_PUBLIC_URL: 'https://adl.test', DIL_PUBLIC_READ: 'true' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  await seedTaxonomy(ctx);
  const cur = { ...ctx, actor: curator };
  refId = (await createManualReference(cur, { title: 'Sample studio site', summary: 'Sample data for tests: a quiet editorial studio site.', primary_world: 'editorial', industries: ['architecture-interior'], is_sample: true })).id;
  await review(cur, 'reference', refId, 'approve');
  const make = (name: string, category: string, extra: Record<string, unknown> = {}) =>
    createManualComponent(cur, { name, category, reference_id: refId, primary_world: 'editorial', industries: ['architecture-interior'], is_sample: true,
      guidance: { structure: ['Large serif headline over a full-width image'], accessibility: ['Headline is the page h1'] }, ...extra });
  heroId = (await make('Editorial hero', 'hero', { description: 'Sample: oversized serif headline with a project photograph' })).id;
  altId = (await make('Split hero', 'hero', { variation: 'split', description: 'Sample: text left, image right' })).id;
  pendingId = (await make('Unreviewed footer', 'footer')).id;
  for (const id of [heroId, altId]) await review(cur, 'component', id, 'approve');
  await addRelation(cur, { from_type: 'component', from_id: heroId, to_type: 'component', to_id: altId, relation: 'alternative' });
  client = await connect(ANONYMOUS);
});
after(async () => { await client.close(); await db.end(); });

test('lists exactly the nine read-only tools, with instructions', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), ['get_component_reference', 'get_design_reference', 'get_design_tokens', 'get_related_references', 'get_sections', 'preview_references', 'search_design', 'search_discover', 'search_premium']);
  for (const t of tools) {
    assert.equal(t.annotations?.readOnlyHint, true, t.name);
    assert.equal(t.annotations?.destructiveHint, false, t.name);
    assert.ok(t.description && t.description.length > 20);
  }
  const search = tools.find((t) => t.name === 'search_design')!;
  for (const p of ['query', 'reference_type', 'category', 'design_world', 'industry', 'tags', 'limit', 'compact']) assert.ok(p in (search.inputSchema.properties ?? {}), p);
  assert.match(client.getInstructions() ?? '', /preview_references/);
});

test('search_discover finds Discover cards by their style note, compact by default', async () => {
  const { addLinkOut } = await import('#core/services/discover.ts');
  const card = await addLinkOut({ ...ctx, actor: curator }, { name: 'Sample dark shop', url: 'https://sample-shop.example/', description: 'Sample data for tests: a link-out card.', tags: ['lapa-ninja'] }, { inspect: false });
  await review({ ...ctx, actor: curator }, 'reference', card.id, 'approve');
  const style = { line: 'Online shop · dark theme · serif type (Canela) · mood: moody, editorial (inferred)', kind: 'online shop', theme: 'dark', fonts: ['Canela'], type_style: 'serif', motion: [], built_with: null, length: null, image_led: null, mood: 'moody, editorial', checked_at: '2026-12-19T00:00:00Z' };
  await db.query(`UPDATE "references" SET analysis = jsonb_set(coalesce(analysis, '{}'::jsonb), '{style}', $2::jsonb) WHERE id=$1`, [card.id, JSON.stringify(style)]);
  const hit = await call(client, 'search_discover', { query: 'dark serif' });
  assert.equal(hit.error, false, hit.text);
  assert.equal(hit.json.total, 1);
  assert.deepEqual(Object.keys(hit.json.items[0]).sort(), ['id', 'name', 'style', 'url']);
  assert.equal(hit.json.items[0].style, style.line);
  const full = await call(client, 'search_discover', { query: 'canela', compact: false });
  assert.equal(full.json.items[0].style.theme, 'dark');
  assert.ok(!full.json.items[0].tags.includes('link-out'));
  const miss = await call(client, 'search_discover', { query: 'dark sans' });
  assert.equal(miss.json.total, 0);
  const still = await call(client, 'search_discover', { motion: true });
  assert.equal(still.json.total, 0);
  await db.query(`UPDATE "references" SET analysis = jsonb_set(analysis, '{style,motion}', '["GSAP animation"]'::jsonb) WHERE id=$1`, [card.id]);
  const moving = await call(client, 'search_discover', { motion: true });
  assert.equal(moving.json.total, 1);
});

test('search_premium finds our own motion pieces by need, with a when-to-use guide', async () => {
  const r = await call(client, 'search_premium', { need: 'scroll effect for a project list' });
  assert.equal(r.error, false, r.text);
  const keys = r.json.items.map((i: any) => i.key);
  assert.ok(keys.includes('genie-scroll'), keys.join(','));
  for (const i of r.json.items) {
    assert.match(i.url, /^\/demos\/[a-z-]+\.html$/);
    for (const f of ['trigger', 'use_for', 'sections', 'avoid_when', 'phone_cost']) assert.ok(f in i.guide, f);
  }
  const logos = await call(client, 'search_premium', { need: 'client logos' });
  assert.equal(logos.json.items[0].key, 'cylinder-carousel');
  const light = await call(client, 'search_premium', { section: 'hero', phone: 'light', limit: 23 });
  assert.ok(light.json.items.length > 0 && light.json.items.every((i: any) => i.guide.phone_cost === 'light'));
  const drag = await call(client, 'search_premium', { trigger: 'drag', limit: 23 });
  assert.ok(drag.json.items.every((i: any) => i.guide.trigger.includes('drag')));
});

test('search_premium with a key returns that piece as Markdown with its code; results carry steps and frames', async () => {
  const r: any = await client.callTool({ name: 'search_premium', arguments: { key: 'price-ladder' } });
  assert.ok(!r.isError, r.content[0].text);
  const md = r.content[0].text as string;
  assert.match(md, /^# Price ladder/);
  for (const want of ['https://adl.test/demos/price-ladder.html', '## What happens', '## Credit', 'https://linear.app/pricing', '### demos/js/price-ladder.js']) assert.ok(md.includes(want), want);
  const missing: any = await client.callTool({ name: 'search_premium', arguments: { key: 'no-such-piece' } });
  assert.ok(missing.isError);
  assert.match(missing.content[0].text, /^not_found/);
  const found = await call(client, 'search_premium', { need: 'pricing' });
  assert.ok(found.json.items.every((i: any) => i.steps.length >= 3 && i.frames.length === 4));
});

test('search_premium filters by motion, ranks by the business, and lists sample sites', async () => {
  const { usePremiumSamplesDir } = await import('#core/recreate/premiumSamples.ts');
  const calm = await call(client, 'search_premium', { motion: 'calm' });
  assert.equal(calm.error, false, calm.text);
  assert.ok(calm.json.total >= 5 && calm.json.items.every((i: any) => i.motion === 'calm'));
  assert.deepEqual(calm.json.motion_levels.map((m: any) => m.id), ['calm', 'moderate', 'bold']);
  const law = await call(client, 'search_premium', { need: 'website for a law firm', limit: 5 });
  assert.equal(law.json.motion_asked, 'calm');
  assert.ok(law.json.items.every((i: any) => i.motion === 'calm'));
  const bad = await call(client, 'search_premium', { motion: 'loud' });
  assert.ok(bad.error);

  usePremiumSamplesDir(new URL('../fixtures/no-samples-here/', import.meta.url).pathname);
  const none = await call(client, 'search_premium', { samples: true });
  assert.equal(none.json.total, 0);
  assert.deepEqual(none.json.items, []);
  const noSample = await call(client, 'search_premium', { industry: 'law firm' });
  assert.equal(noSample.json.sample, null);
  assert.ok(noSample.json.pieces.length > 0 && noSample.json.pieces.every((i: any) => i.motion === 'calm'));

  usePremiumSamplesDir(new URL('../fixtures/samples/', import.meta.url).pathname);
  const list = await call(client, 'search_premium', { samples: true });
  assert.equal(list.json.total, 1);
  assert.equal(list.json.items[0].id, 'law-office');
  assert.equal(list.json.items[0].url, 'https://adl.test/samples/law-office/');
  const best = await call(client, 'search_premium', { industry: 'law' });
  assert.equal(best.json.sample.id, 'law-office');
  assert.equal(best.json.sample.sections.length, 3);
  assert.deepEqual(best.json.pieces.map((i: any) => i.key).sort(), ['front-page', 'proof-wall']);
  const md: any = await client.callTool({ name: 'search_premium', arguments: { catalogue: true } });
  assert.ok((md.content[0].text as string).includes('## Sample sites by industry (1)'));
  usePremiumSamplesDir(new URL('../fixtures/no-samples-here/', import.meta.url).pathname);
});

test('search_premium gives the design skill, ranks the real samples by industry and carries credit_line', async () => {
  const { usePremiumSamplesDir } = await import('#core/recreate/premiumSamples.ts');
  const skill: any = await client.callTool({ name: 'search_premium', arguments: { design_skill: true } });
  assert.ok(!skill.isError, skill.content[0].text);
  const md = skill.content[0].text as string;
  for (const want of ['# Design like a designer', '## 1. ', '## 6. Alter each reference', '## 8. Make it complete', '## 9. Critique before you finish', 'https://adl.test/api/v1/premium/section-guide', 'https://adl.test/api/v1/premium/site-checklist']) assert.ok(md.includes(want), want);
  // The site checklist: all fields, or one field with industry.
  const all: any = await client.callTool({ name: 'search_premium', arguments: { site_checklist: true } });
  assert.ok(!all.isError, all.content[0].text);
  assert.match(all.content[0].text, /^# What a complete site needs/);
  assert.ok(all.content[0].text.includes('## By field') && all.content[0].text.includes('(`shop`)'));
  const salon: any = await client.callTool({ name: 'search_premium', arguments: { site_checklist: true, industry: 'hair salon' } });
  const st = salon.content[0].text as string;
  assert.ok(st.includes('### Hair and beauty salon (`salon`)') && !st.includes('## By field') && st.includes('href="#"'), st.slice(0, 300));
  const { tools } = await client.listTools();
  const sp = tools.find((t) => t.name === 'search_premium')!;
  assert.ok('design_skill' in (sp.inputSchema.properties ?? {}));
  assert.ok('site_checklist' in (sp.inputSchema.properties ?? {}));
  assert.match(client.getInstructions() ?? '', /site_checklist/);
  assert.match(sp.description ?? '', /design skill first/);
  assert.match(client.getInstructions() ?? '', /design_skill/);

  usePremiumSamplesDir(); // the real samples folder: law firm, restaurant, pub, car
  try {
    const ranked = await call(client, 'search_premium', { samples: true, industry: 'music festival' });
    assert.equal(ranked.error, false, ranked.text);
    assert.equal(ranked.json.items[0].id, 'pub', ranked.text.slice(0, 400));
    assert.ok(ranked.json.items.every((it: any, i: number) => it.rank === i + 1 && typeof it.reason === 'string' && it.reason.length > 5));
    assert.ok(ranked.json.items[0].score > ranked.json.items[ranked.json.items.length - 1].score);
    assert.equal(ranked.json.total, ranked.json.items.length);
    const fest = await call(client, 'search_premium', { industry: 'festival' });
    assert.equal(fest.json.sample, null);
    assert.equal(fest.json.nearest_sample.id, 'pub');
    assert.ok(fest.json.pieces.every((p: any) => typeof p.credit_line === 'string'));
    const need = await call(client, 'search_premium', { need: 'pricing', limit: 2 });
    assert.ok(need.json.items.every((i: any) => /^Idea: .+ Our own code and art, Design Library\.$/.test(i.credit_line)));
  } finally { usePremiumSamplesDir(new URL('../fixtures/no-samples-here/', import.meta.url).pathname); }
});

test('preview_references and get_sections give parts first', async () => {
  const set = await call(client, 'preview_references', { ids: [refId, pendingId.replace('CMP', 'REF')] });
  assert.equal(set.error, false, set.text);
  assert.equal(set.json.items[0].id, refId);
  assert.match(set.json.how, /get_sections/);
  const none = await call(client, 'get_sections', { ids: [`${refId}:colour`] });
  assert.equal(none.error, false, none.text);
  assert.equal(none.json.sections.length, 0);
  assert.equal(none.json.missing[0].id, `${refId}:colour`);
  const bad = await call(client, 'get_sections', { ids: ['not a section'] });
  assert.equal(bad.error, true);
  assert.match(bad.text, /^bad_request/);
});

test('search_design returns compact approved cards only', async () => {
  const r = await call(client, 'search_design', { query: 'editorial hero for an architecture studio', limit: 5 });
  assert.equal(r.error, false, r.text);
  const ids = r.json.items.map((i: any) => i.id);
  assert.equal(ids[0] === heroId || ids[0] === altId, true, r.text);
  assert.ok(!ids.includes(pendingId), 'unreviewed items never reach agents');
  assert.ok(!/base64|data:image/.test(r.text));
  assert.equal(r.json.approved_only, true);
  const filtered = await call(client, 'search_design', { reference_type: 'component', category: 'footer' });
  assert.equal(filtered.json.items.length, 0);
});

test('get_design_reference and get_component_reference open one item', async () => {
  const l1 = await call(client, 'get_design_reference', { reference_id: heroId, detail_level: 1 });
  const l3 = await call(client, 'get_design_reference', { reference_id: heroId, detail_level: 3 });
  assert.equal(l1.json.id, heroId);
  assert.ok(l3.text.length > l1.text.length, 'deeper levels carry more');
  const comp = await call(client, 'get_component_reference', { component_id: heroId, include_guidance: true });
  assert.equal(comp.error, false, comp.text);
  assert.ok(comp.text.includes('Large serif headline'));
  const hidden = await call(client, 'get_design_reference', { reference_id: pendingId });
  assert.equal(hidden.error, true);
  assert.match(hidden.text, /^not_found/);
  const world = await call(client, 'get_design_reference', { reference_id: 'editorial', detail_level: 2 });
  assert.equal(world.error, false, world.text);
});

test('get_design_tokens and get_related_references', async () => {
  const tokens = await call(client, 'get_design_tokens', { reference_id: refId, token_type: 'colour' });
  assert.ok(tokens.error === false || /not_found/.test(tokens.text), tokens.text);
  const rel = await call(client, 'get_related_references', { reference_id: heroId, relationship_type: 'alternative' });
  assert.equal(rel.error, false, rel.text);
  assert.ok(rel.json.items.some((i: any) => i.id === altId), rel.text);
  const bad = await call(client, 'get_related_references', { reference_id: heroId, relationship_type: 'nonsense' });
  assert.equal(bad.error, true);
});

test('a curator connection may ask for unapproved items; an anonymous one may not', async () => {
  const anon = await call(client, 'search_design', { query: 'footer' });
  assert.ok(!anon.json.items.some((i: any) => i.id === pendingId));
  const cur = await connect(curator);
  const hidden = await call(cur, 'get_design_reference', { reference_id: pendingId, detail_level: 1 });
  assert.equal(hidden.error, false, hidden.text);
  await cur.close();
});

test('MCP over HTTP uses the caller\'s API key', async () => {
  const rt: Runtime = { config: { ...config, publicRead: false }, db, storage: ctx.storage, ctx: (actor: Actor = SYSTEM) => ({ ...ctx, config: { ...config, publicRead: false }, actor }), close: async () => {} };
  const app = await buildServer(rt);
  try {
    const key = (await createApiKey(ctx, { name: 'mcp agent', role: 'agent' })).key;
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } };
    assert.equal((await app.inject({ method: 'POST', url: '/mcp', headers, payload: init })).statusCode, 401, 'private library needs a key');
    const ok = await app.inject({ method: 'POST', url: '/mcp', headers: { ...headers, authorization: `Bearer ${key}` }, payload: init });
    assert.equal(ok.statusCode, 200, ok.body);
    assert.equal(ok.json().result.serverInfo.name, 'agent-design-library');
    const callRes = await app.inject({ method: 'POST', url: '/mcp', headers: { ...headers, authorization: `Bearer ${key}` },
      payload: { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_design', arguments: { query: 'hero', limit: 3 } } } });
    assert.equal(callRes.statusCode, 200, callRes.body);
    const items = JSON.parse(callRes.json().result.content[0].text).items;
    assert.ok(items.some((i: any) => i.id === heroId), callRes.body);
    assert.equal((await app.inject({ method: 'GET', url: '/mcp', headers: { authorization: `Bearer ${key}` } })).statusCode, 405);
  } finally { await app.close(); }
});

test('search_premium gives the catalogue, filters by type and says how many match', async () => {
  const cat: any = await client.callTool({ name: 'search_premium', arguments: { catalogue: true } });
  assert.ok(!cat.isError, cat.content[0].text);
  const md = cat.content[0].text as string;
  for (const want of ['# Premium catalogue', '## By type', '## Every piece', '`record-wall`', 'https://adl.test/api/v1/premium/<key>/context']) assert.ok(md.includes(want), want);
  const cards = await call(client, 'search_premium', { type: 'card' });
  assert.equal(cards.error, false, cards.text);
  assert.ok(cards.json.total >= 5 && cards.json.shown === cards.json.items.length);
  assert.ok(cards.json.items.every((i: any) => i.types.includes('card')));
  const need = await call(client, 'search_premium', { need: 'card design for a product list', limit: 2 });
  assert.ok(need.json.total > 2 && need.json.shown === 2 && need.json.next_offset === 2, need.text.slice(0, 200));
  assert.ok(['card', 'product-showcase'].some((t) => need.json.items[0].types.includes(t)));
  assert.match(need.json.more, /offset=2/);
  assert.ok(need.json.types.some((t: any) => t.id === 'card'));
});
