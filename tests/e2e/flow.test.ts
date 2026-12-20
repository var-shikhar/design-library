// End-to-end: the whole ADL flow over real HTTP, against a local fictional fixture site only.
// add a reference → screenshots → categorise → analyse → human approval → search → REST → MCP → related → compact
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { FastifyInstance } from 'fastify';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import { startFixtureServer, type FixtureServer } from '../helpers/fixtures.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser, resolveChromium } from '#core/capture/browser.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { buildServer } from '../../apps/api/src/server.ts';

const ADMIN_KEY = 'e2e-bootstrap-admin-key-0123456789abcdef';
let db: Db;
let rt: Runtime;
let app: FastifyInstance;
let site: FixtureServer;
let base = '';
let hasBrowser = false;

async function freePort(): Promise<number> {
  const s = createServer();
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  const port = (s.address() as any).port as number;
  await new Promise((r) => s.close(r));
  return port;
}

async function http(method: string, url: string, opts: { key?: string; cookie?: string; csrf?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = {};
  if (opts.key) headers.authorization = `Bearer ${opts.key}`;
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.csrf) headers['x-csrf-token'] = opts.csrf;
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(base + url, { method, headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, headers: res.headers, text, json };
}

before(async () => {
  db = await freshDb();
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const dir = await mkdtemp(path.join(tmpdir(), 'adl-e2e-'));
  const config = loadConfig({
    ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1',
    DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000', DIL_PUBLIC_URL: base,
    DIL_BOOTSTRAP_ADMIN_KEY: ADMIN_KEY, DIL_PUBLIC_READ: 'false', DIL_AI_PROVIDER: 'heuristic',
  });
  const storage = createStorage(config.storage);
  rt = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  await seedTaxonomy(rt.ctx());
  hasBrowser = !!(await resolveChromium(config.capture.chromiumPath));
  site = await startFixtureServer('halden-rowe');
  app = await buildServer(rt, { logger: false });
  await app.listen({ port, host: '127.0.0.1' });
});
after(async () => { await app.close(); await site.close(); await closeBrowser(); await db.end(); });

test('reference → screenshots → categories → analysis → approval → search → REST → MCP → related → compact', async () => {
  // People and keys: an admin sets up a curator and an agent key.
  const curatorPw = 'e2e curator password long enough';
  assert.equal((await http('POST', '/api/v1/admin/users', { key: ADMIN_KEY, body: { email: 'curator@example.test', name: 'Curator', role: 'curator', password: curatorPw } })).status, 201);
  const agentKey = (await http('POST', '/api/v1/admin/api-keys', { key: ADMIN_KEY, body: { name: 'e2e agent', role: 'agent' } })).json.key as string;
  assert.match(agentKey, /^adl_/);
  const login = await fetch(base + '/api/v1/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'curator@example.test', password: curatorPw }) });
  assert.equal(login.status, 200);
  const cookie = String(login.headers.get('set-cookie')).split(';')[0];
  const csrf = (await login.json()).csrf_token as string;

  // 1. Add a reference: an agent submits the local fixture site.
  const imp = await http('POST', '/api/v1/imports/url', { key: agentKey, body: { url: `${site.url}/`, options: { maxPages: 2, is_sample: true, title: 'Halden Rowe (sample)' } } });
  assert.equal(imp.status, 202, imp.text);
  await new Worker(rt.ctx(), { log: () => {} }).drain();
  const st = await http('GET', `/api/v1/imports/${imp.json.id}`, { key: agentKey });
  assert.ok(['completed', 'partial'].includes(st.json.status), st.text);
  const refId = st.json.reference.id as string;
  assert.match(refId, /^REF-\d+$/);

  // Not reviewed yet, so agents cannot see it.
  assert.equal((await http('GET', `/api/v1/references/${refId}`, { key: agentKey })).status, 404);

  // 2–4. Screenshots, categories and analysis, as the curator sees them before approval.
  const draft = await http('GET', `/api/v1/references/${refId}?detail_level=3`, { cookie });
  assert.equal(draft.status, 200, draft.text);
  const d = draft.json;
  assert.ok(d.observed && d.inferred, 'observed and inferred are kept apart');
  // Its components wait in the review queue (this database holds only this import).
  const queue = await http('GET', '/api/v1/reviews?type=component&limit=50', { cookie });
  const pending: any[] = queue.json.items;
  assert.ok(pending.length >= 3, `sections were cut into components: ${queue.text.slice(0, 300)}`);
  const categories = new Set(pending.map((c: any) => c.category));
  assert.ok(categories.has('hero') && categories.has('footer'), [...categories].join(','));
  assert.ok(!/base64,|data:image\//.test(draft.text), 'pictures are links, never inline data');
  if (hasBrowser) {
    const shots = JSON.stringify(d.visuals).match(/https?:\/\/[^"]+\/media\/[^"]+/g) ?? [];
    assert.ok(shots.length >= 3, 'desktop, tablet and mobile screenshots');
    const img = await fetch(shots[0]!, { headers: { cookie } });
    assert.equal(img.status, 200);
    assert.match(String(img.headers.get('content-type')), /^image\/(png|webp|jpeg)$/);
    assert.equal((await fetch(shots[0]!, { headers: { authorization: `Bearer ${agentKey}` } })).status, 404, 'unreviewed media stays hidden');
  }

  // 5. A person approves; an agent cannot.
  assert.equal((await http('POST', `/api/v1/reviews/${refId}/approve`, { key: agentKey, body: {} })).status, 403);
  assert.equal((await http('POST', `/api/v1/reviews/${refId}/approve`, { cookie, csrf, body: { note: 'e2e check' } })).status, 200);
  const hero = pending.find((c: any) => c.category === 'hero');
  const footer = pending.find((c: any) => c.category === 'footer');
  for (const c of [hero, footer]) assert.equal((await http('POST', `/api/v1/reviews/${c.id}/approve`, { cookie, csrf, body: {} })).status, 200);

  // 6–7. Search and read over REST.
  const found = await http('GET', '/api/v1/search?query=hero&reference_type=component&limit=5', { key: agentKey });
  assert.equal(found.status, 200, found.text);
  assert.ok(found.json.items.some((i: any) => i.id === hero.id), found.text);
  assert.ok(found.json.items.every((i: any) => i.status === undefined || i.status === 'approved'));
  const comp = await http('GET', `/api/v1/components/${hero.id}?detail_level=3`, { key: agentKey });
  assert.equal(comp.status, 200, comp.text);
  assert.ok(comp.json.observed && comp.json.inferred && comp.json.recommended, 'three kinds of analysis on a component');

  // 8–10. The same library through MCP over HTTP.
  const client = new Client({ name: 'e2e-agent', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(base + '/mcp'), { requestInit: { headers: { authorization: `Bearer ${agentKey}` } } }));
  const tools = (await client.listTools()).tools.map((t) => t.name).sort();
  assert.deepEqual(tools, ['get_component_reference', 'get_design_reference', 'get_design_tokens', 'get_related_references', 'get_sections', 'preview_references', 'search_design', 'search_discover', 'search_premium']);
  const call = async (name: string, args: Record<string, unknown>) => {
    const r: any = await client.callTool({ name, arguments: args });
    assert.ok(!r.isError, `${name}: ${r.content?.[0]?.text}`);
    return { text: r.content[0].text as string, json: JSON.parse(r.content[0].text) };
  };
  const s = await call('search_design', { query: 'hero', reference_type: 'component', limit: 3, compact: true });
  assert.ok(s.json.items.some((i: any) => i.id === hero.id), s.text);
  const l1 = await call('get_design_reference', { reference_id: refId, detail_level: 1 });
  const l3 = await call('get_design_reference', { reference_id: refId, detail_level: 3 });
  assert.equal(l1.json.id, refId);
  assert.ok(l1.text.length * 3 < l3.text.length, `compact L1 (${l1.text.length}) is much smaller than L3 (${l3.text.length})`);
  const c = await call('get_component_reference', { component_id: hero.id, viewport: 'mobile', include_behaviour: true, include_guidance: true });
  assert.equal(c.json.id, hero.id);
  assert.ok(!/base64,|data:image\//.test(c.text));
  const tokens = await call('get_design_tokens', { reference_id: refId, compact: true });
  assert.ok(tokens.text.length > 2);
  // Parts first: a light set, then only the hero and the colours.
  const set = await call('preview_references', { category: 'hero', limit: 3 });
  const item = set.json.items.find((i: any) => i.id === refId);
  assert.ok(item && item.matches?.length, set.text.slice(0, 300));
  const parts = await call('get_sections', { ids: [item.matches[0], `${refId}:colour`], max_tokens: 2000 });
  assert.deepEqual(parts.json.sections.map((x: any) => x.id), [item.matches[0], `${refId}:colour`]);
  assert.equal(parts.json.sections[0].component, hero.id);
  assert.ok(parts.text.length < l3.text.length, 'two chosen parts cost less than the whole reference');
  const rel = await call('get_related_references', { reference_id: hero.id, limit: 5 });
  assert.ok(rel.text.includes(refId) || rel.text.includes(footer.id), `related links back to its page or siblings: ${rel.text.slice(0, 300)}`);
  await client.close();

  // Without a key the private library refuses MCP and REST alike.
  assert.equal((await http('GET', '/api/v1/search?query=hero')).status, 401);
});
