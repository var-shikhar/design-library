import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Actor } from '#core/context.ts';
import type { Runtime } from '#core/bootstrap.ts';
import { buildServer } from '../../apps/api/src/server.ts';

// Motion levels, sample sites (from a fixture folder and from an empty one), /agents.md and the short top of
// /llms.txt. The fixture sample is made up; nothing here reaches another website.

const FIXTURE = fileURLToPath(new URL('../fixtures/samples/', import.meta.url));
const EMPTY = fileURLToPath(new URL('../fixtures/no-samples-here/', import.meta.url));

let db: Db;
let rt: Runtime;
let withSamples: FastifyInstance;
let noSamples: FastifyInstance;
const H = { host: 'lib.test' };

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-samples-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_CAPTURE_ENGINE: 'static', DIL_PUBLIC_READ: 'true' });
  const storage = createStorage(config.storage);
  rt = { config, db, storage, ctx: (actor: Actor = SYSTEM) => ({ db, storage, config, actor }), close: async () => {} };
  noSamples = await buildServer(rt, { samplesDir: EMPTY, webDist: dir });
  // The samples are read at start, so the server built last decides which folder is in use; tests below rebuild as needed.
});
after(async () => { await noSamples.close(); await withSamples?.close(); await db.end(); });

test('GET /api/v1/premium?motion=calm keeps calm pieces, and every listing names the motion level', async () => {
  const r = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium?motion=calm' })).json();
  assert.ok(r.total >= 5 && r.items.length === r.total, `${r.total} calm pieces`);
  assert.ok(r.items.every((it: any) => it.motion === 'calm'));
  const law = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium?need=website%20for%20a%20law%20firm&limit=5' })).json();
  assert.equal(law.motion_asked, 'calm');
  assert.ok(law.items.every((it: any) => it.motion === 'calm'));
  const pub = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium?need=pub%20night%20website&limit=5' })).json();
  assert.ok(pub.items.every((it: any) => it.motion === 'bold'));
  const list = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium' })).json();
  assert.ok(list.items.every((it: any) => ['calm', 'moderate', 'bold'].includes(it.motion)));
  assert.deepEqual(list.motion.map((m: any) => m.id), ['calm', 'moderate', 'bold']);
  assert.deepEqual(list.samples, []);
  const flat = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium?flat=1' })).json();
  assert.ok(flat.items.every((it: any) => typeof it.motion === 'string'));
  const cat = (await noSamples.inject({ method: 'GET', url: '/api/v1/premium/catalogue?format=json' })).json();
  assert.equal(cat.by_motion.reduce((n: number, m: any) => n + m.count, 0), cat.total);
});

test('with no sample folders, the samples list is empty and nothing breaks', async () => {
  const r = await noSamples.inject({ method: 'GET', url: '/api/v1/premium/samples' });
  assert.equal(r.statusCode, 200);
  assert.equal(r.json().total, 0);
  assert.deepEqual(r.json().items, []);
  assert.equal((await noSamples.inject({ method: 'GET', url: '/api/v1/premium/samples/law-office' })).statusCode, 404);
  assert.equal((await noSamples.inject({ method: 'GET', url: '/samples/law-office/' })).statusCode, 404);
  const md = await noSamples.inject({ method: 'GET', url: '/api/v1/premium/catalogue', headers: H });
  assert.ok(!md.body.includes('## Sample sites by industry'));
  const llms = await noSamples.inject({ method: 'GET', url: '/llms.txt', headers: H });
  assert.equal(llms.statusCode, 200);
  assert.ok(llms.body.includes('none yet'));
});

test('with the fixture, the samples list, one sample, the industry filter and the sample page work', async () => {
  withSamples = await buildServer(rt, { samplesDir: FIXTURE, webDist: EMPTY });
  const list = (await withSamples.inject({ method: 'GET', url: '/api/v1/premium/samples', headers: H })).json();
  assert.equal(list.total, 1);
  const s = list.items[0];
  assert.equal(s.id, 'law-office');
  assert.equal(s.motion_level, 'calm');
  assert.equal(s.url, 'http://lib.test/samples/law-office/');
  assert.deepEqual(s.pieces_used, ['proof-wall', 'front-page']);
  assert.equal((await withSamples.inject({ method: 'GET', url: '/api/v1/premium/samples?industry=law' })).json().total, 1);
  assert.equal((await withSamples.inject({ method: 'GET', url: '/api/v1/premium/samples?industry=pub' })).json().total, 0);
  const one = (await withSamples.inject({ method: 'GET', url: '/api/v1/premium/samples/law-office', headers: H })).json();
  assert.equal(one.sections.length, 3);
  assert.equal(one.sections[1].piece_detail.context_url, 'http://lib.test/api/v1/premium/proof-wall/context');
  assert.deepEqual(one.pieces.map((p: any) => p.key), ['proof-wall', 'front-page']);
  for (const url of ['/api/v1/premium/samples/nope', '/api/v1/premium/samples/..%2F..%2Fpackage', '/samples/no-json/']) {
    assert.equal((await withSamples.inject({ method: 'GET', url })).statusCode, 404, url);
  }
  const page = await withSamples.inject({ method: 'GET', url: '/samples/law-office/' });
  assert.equal(page.statusCode, 200);
  assert.match(String(page.headers['content-type']), /^text\/html/);
  assert.match(page.body, /Fixture &amp; Partners/);
  assert.match(String(page.headers['content-security-policy']), /sandbox allow-scripts/);
  const bare = await withSamples.inject({ method: 'GET', url: '/samples/law-office' });
  assert.equal(bare.statusCode, 301);
  assert.equal(bare.headers.location, '/samples/law-office/');
  const cat = await withSamples.inject({ method: 'GET', url: '/api/v1/premium/catalogue', headers: H });
  assert.ok(cat.body.includes('## Sample sites by industry (1)'));
  const llms = await withSamples.inject({ method: 'GET', url: '/llms.txt', headers: H });
  assert.ok(llms.body.includes('## Sample sites by industry (1)'));
  assert.ok(llms.body.includes('Law firm (calm)'));
  const premium = (await withSamples.inject({ method: 'GET', url: '/api/v1/premium' })).json();
  assert.equal(premium.samples[0].id, 'law-office');
});

test('GET /agents.md is a plain Markdown agent guide, and llms.txt starts short and points to it', async () => {
  const r = await noSamples.inject({ method: 'GET', url: '/agents.md', headers: H });
  assert.equal(r.statusCode, 200);
  assert.match(String(r.headers['content-type']), /^text\/markdown/);
  assert.match(r.body, /^# Design Library: guide for coding agents/);
  for (const want of ['## Search and filters', '`motion`', '`industry`', '## Totals and paging', '## One piece by key', '## Sample sites', '## Using a piece as a section',
    'DEMO.vscroll', '## MCP', 'http://lib.test/mcp', 'search_premium', '## REST examples', 'curl "http://lib.test/api/v1/premium/catalogue"']) assert.ok(r.body.includes(want), want);
  const llms = (await noSamples.inject({ method: 'GET', url: '/llms.txt', headers: H })).body;
  const top = llms.slice(0, llms.indexOf('The long index follows'));
  assert.ok(top.split('\n').length < 40, `the top block is ${top.split('\n').length} lines`);
  const cat = top.indexOf('/api/v1/premium/catalogue'), sam = top.indexOf('/api/v1/premium/samples'), guide = top.indexOf('/agents.md');
  assert.ok(cat > 0 && cat < sam && sam < guide, 'catalogue, then samples, then the agent guide');
  assert.ok(guide < llms.indexOf('## Premium pieces'));
});
