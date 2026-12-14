import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import { startFixtureServer, type FixtureServer } from '../helpers/fixtures.ts';
import { makeZip, TINY_PNG } from '../helpers/zip.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Ctx, type Actor } from '#core/context.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser, BrowserInspector } from '#core/capture/browser.ts';
import { createUrlImport, createBulkImport, createSitemapImport, createUploadImport, createRepositoryImport, getImport, listImports, cancelImport, retryImport } from '#core/services/imports.ts';

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let worker: Worker;
let hasBrowser = false;
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'mobile', width: 390, height: 844 }];
const isPng = (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
const quiet = () => {};

before(async () => {
  db = await freshDb();
  await db.query(`INSERT INTO design_worlds (slug, name, summary) VALUES ('editorial-luxury','Editorial luxury','test')`).catch(() => {});
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-imports-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  site = await startFixtureServer('halden-rowe');
  worker = new Worker(ctx, { log: quiet });
  hasBrowser = (await new BrowserInspector({ policy: { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5e6, maxRedirects: 3 } }).available()).ok;
});
after(async () => { await site.close(); await closeBrowser(); await db.end(); });

test('a fixture site imports end to end: stage records, pages, screenshots, provenance', async () => {
  const created = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 3, is_sample: true } });
  assert.equal(created.status, 'queued');
  assert.deepEqual(created.stages.map((s: any) => s.stage), ['validate', 'inspect', 'identify_pages', 'capture', 'analyse', 'ai_review', 'rights', 'components', 'ready_for_review']);
  await worker.drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  for (const s of imp.stages) assert.equal(s.status, 'completed', `stage ${s.stage}`);
  assert.equal(imp.job.status, 'done');

  const inspect = imp.stages.find((s: any) => s.stage === 'inspect');
  assert.equal(inspect.detail.robots.checked, true);
  const chosen = imp.stages.find((s: any) => s.stage === 'identify_pages').detail.pages.map((p: any) => new URL(p.url).pathname);
  assert.deepEqual(chosen, ['/', '/projects', '/studio'], 'journal is disallowed by robots.txt and left out');

  const ref = imp.reference;
  assert.match(ref.id, /^REF-\d{4}$/);
  assert.equal(ref.status, 'pending_review');
  assert.equal(ref.is_sample, true);
  assert.equal(ref.title, 'Halden & Rowe — Architects');

  const pages = (await db.query('SELECT * FROM pages WHERE reference_id=$1 ORDER BY ordinal', [ref.id])).rows;
  assert.equal(pages.length, 3);
  assert.equal(pages[1].title, 'Projects — Halden & Rowe');
  for (const p of pages) {
    assert.ok(p.html_key, 'sanitized snapshot stored');
    const html = (await ctx.storage.get(p.html_key)).toString();
    assert.ok(!/<script/i.test(html));
    assert.ok(p.inspection.nodes > 10);
  }
  const captures = (await db.query('SELECT c.* FROM captures c JOIN pages p ON p.id=c.page_id WHERE p.reference_id=$1', [ref.id])).rows;
  assert.equal(captures.length, 6, 'two viewports for each of three pages');
  if (hasBrowser) {
    assert.equal(ref.capture.engine, 'browser');
    for (const c of captures) {
      assert.ok(c.screenshot_key, `screenshot for ${c.viewport}`);
      assert.ok(isPng(await ctx.storage.get(c.screenshot_key)));
    }
    assert.ok(pages[0].inspection.browser_verified > 0, 'hover or focus verified in the browser');
  } else {
    assert.equal(ref.capture.engine, 'static');
    assert.match(ref.capture.engine_note, /Fell back/);
  }
  const prov = (await db.query(`SELECT * FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [ref.id])).rows[0];
  assert.equal(prov.permission_status, 'sample');
  assert.equal(prov.reconstruction_status, 'reference_only');
  assert.equal(prov.source_url, `${site.url}/`);
  const kinds = (await db.query(`SELECT kind, count(*)::int AS n FROM artifacts WHERE owner_id=$1 GROUP BY kind`, [ref.id])).rows;
  const byKind = Object.fromEntries(kinds.map((k) => [k.kind, k.n]));
  assert.equal(byKind.page_snapshot, 3);
  assert.equal(byKind.inspection, 3);
  assert.ok(!byKind.original_source, 'no originals kept without authorised reuse');
  const audit = (await db.query(`SELECT action FROM audit_log WHERE target_id IN ($1,$2)`, [ref.id, created.id])).rows.map((r) => r.action);
  for (const a of ['import.created', 'reference.created', 'reference.pending_review', 'import.completed']) assert.ok(audit.includes(a), a);
});

test('the same site is not imported twice unless asked', async () => {
  const dup = await createUrlImport(ctx, { url: `${site.url}`, options: { viewports: VIEWPORTS, engine: 'static', maxPages: 1 } });
  await worker.drain();
  const imp = await getImport(ctx, dup.id);
  assert.equal(imp.status, 'failed');
  assert.equal(imp.error.code, 'duplicate');
  assert.match(imp.error.details.reference_id, /^REF-/);
  assert.equal(imp.job.status, 'failed');
  assert.equal(imp.job.attempts, 1, 'not retried');
  assert.deepEqual(imp.stages.map((s: any) => s.status), ['failed', ...Array(8).fill('skipped')]);
});

test('robots.txt and the address guard are respected', async () => {
  const blocked = await createUrlImport(ctx, { url: `${site.url}/journal`, options: { engine: 'static', allow_duplicate: true } });
  await worker.drain();
  const imp = await getImport(ctx, blocked.id);
  assert.equal(imp.status, 'failed');
  assert.equal(imp.error.code, 'robots_disallowed');

  const strict = { ...ctx, config: { ...ctx.config, security: { allowPrivateHosts: [] } } };
  await assert.rejects(createUrlImport(strict, { url: `${site.url}/` }), (e: any) => e.code === 'blocked_url');
  await assert.rejects(createUrlImport(ctx, { url: 'file:///etc/passwd' }), (e: any) => e.code === 'blocked_url');
  await assert.rejects(createUrlImport(ctx, { url: 'http://169.254.169.254/latest/meta-data/' }), (e: any) => e.code === 'blocked_url');
});

test('readers cannot import, and agents only see their own imports', async () => {
  const reader: Actor = { id: 'USR-9001', kind: 'user', role: 'reader' };
  const agent: Actor = { id: 'KEY-9001', kind: 'api_key', role: 'agent' };
  await assert.rejects(createUrlImport({ ...ctx, actor: reader }, { url: `${site.url}/` }), (e: any) => e.code === 'forbidden');
  const own = await createUrlImport({ ...ctx, actor: agent }, { url: `${site.url}/studio`, options: { engine: 'static', allow_duplicate: true, maxPages: 1 } });
  const list = await listImports({ ...ctx, actor: agent });
  assert.deepEqual(list.items.map((i: any) => i.id), [own.id]);
  assert.ok((await listImports(ctx)).total >= 4);
  await assert.rejects(getImport({ ...ctx, actor: agent }, list.items[0].id === own.id ? (await listImports(ctx)).items.find((i: any) => i.id !== own.id).id : own.id), (e: any) => e.code === 'not_found');
  await worker.drain();
  const done = await getImport(ctx, own.id);
  assert.equal(done.reference.status, 'pending_review', 'agent submissions wait for review');
});

test('a bulk list fans out into child imports and reports rows it left out', async () => {
  const csv = `url,title,worlds\n${site.url}/projects,Projects page,editorial-luxury\nnot a url,,\n${site.url}/projects,again,\nhttp://10.0.0.5/,,`;
  const bulk = await createBulkImport(ctx, { csv, options: { engine: 'static', maxPages: 1, allow_duplicate: true, viewports: VIEWPORTS } });
  await worker.drain();
  const imp = await getImport(ctx, bulk.id);
  assert.equal(imp.status, 'completed');
  const discover = imp.stages.find((s: any) => s.stage === 'discover').detail;
  assert.equal(discover.found, 1);
  const reasons = discover.skipped.map((s: any) => `${s.url} => ${s.reason}`);
  assert.equal(reasons.length, 3, reasons.join('\n'));
  assert.ok(reasons.some((r: string) => /^not a url => /.test(r)));
  assert.ok(reasons.some((r: string) => /Listed twice/.test(r)));
  assert.ok(reasons.some((r: string) => /^http:\/\/10\.0\.0\.5\/ => .*private|reserved/.test(r)));
  assert.equal(imp.children.length, 1);
  assert.equal(imp.children[0].status, 'completed');
  const ref = (await db.query('SELECT title, worlds FROM "references" WHERE id=$1', [imp.children[0].reference_id])).rows[0];
  assert.equal(ref.title, 'Projects page');
  assert.deepEqual(ref.worlds, ['editorial-luxury']);
});

test('a sitemap import keeps to its host and to robots.txt', async () => {
  const sm = await createSitemapImport(ctx, { url: `${site.url}/sitemap.xml`, limit: 10, options: { engine: 'static', maxPages: 1, allow_duplicate: true } });
  await worker.drain();
  const imp = await getImport(ctx, sm.id);
  assert.equal(imp.status, 'completed');
  const d = imp.stages.find((s: any) => s.stage === 'discover').detail;
  assert.equal(d.found, 3);
  const reasons = d.skipped.map((s: any) => s.reason);
  assert.ok(reasons.includes('Disallowed by robots.txt'));
  assert.ok(reasons.includes('On another host than the sitemap'));
  assert.equal(imp.child_summary.completed, 3);
});

test('uploads: HTML runs no scripts, a ZIP site is self-contained, a screenshot is kept as is, other files are refused', async () => {
  const html = `<!doctype html><html><head><title>Upload test</title><style>h1{color:rgb(10, 20, 30)}</style></head><body><h1 id="t">Static</h1><script>document.getElementById('t').textContent='ran'</script></body></html>`;
  const up = await createUploadImport(ctx, { filename: 'page.html', body: Buffer.from(html) }, { viewports: VIEWPORTS, engine: 'static' });
  assert.equal(up.input.upload_key, undefined, 'storage keys stay internal');
  const zip = makeZip({
    'site/index.html': `<!doctype html><html><head><title>Zip home</title><link rel="stylesheet" href="css/site.css"></head><body><h1>Home</h1><img src="img/a.png" alt="a"></body></html>`,
    'site/about.html': `<!doctype html><html><head><title>Zip about</title></head><body><h1>About</h1></body></html>`,
    'site/css/site.css': 'h1{font-size:40px}',
    'site/img/a.png': TINY_PNG,
  }, { deflate: true });
  const z = await createUploadImport(ctx, { filename: 'site.zip', body: zip }, { viewports: VIEWPORTS, engine: 'static' });
  const shot = await createUploadImport(ctx, { filename: 'shot.png', body: TINY_PNG }, { viewports: VIEWPORTS });
  await assert.rejects(createUploadImport(ctx, { filename: 'tool.exe', body: Buffer.from('MZ\x90\x00binary') }), (e: any) => e.code === 'bad_upload');
  await worker.drain();

  const a = await getImport(ctx, up.id);
  assert.equal(a.status, 'completed', JSON.stringify(a.error));
  const page = (await db.query('SELECT * FROM pages WHERE reference_id=$1', [a.reference_id])).rows[0];
  const snapshot = (await ctx.storage.get(page.html_key)).toString();
  assert.match(snapshot, /Static/);
  assert.ok(!snapshot.includes('<script'));
  const orig = (await db.query(`SELECT kind FROM artifacts WHERE owner_id=$1 AND kind='original_upload'`, [a.reference_id])).rows;
  assert.equal(orig.length, 1);

  const b = await getImport(ctx, z.id);
  assert.equal(b.status, 'completed', JSON.stringify(b.error));
  assert.equal(b.reference.title, 'Zip home');
  const zpages = (await db.query('SELECT title, inspection FROM pages WHERE reference_id=$1 ORDER BY ordinal', [b.reference_id])).rows;
  assert.deepEqual(zpages.map((p) => p.title), ['Zip home', 'Zip about']);
  const ins = JSON.parse((await ctx.storage.get((await db.query(`SELECT storage_key FROM artifacts WHERE owner_id=$1 AND kind='inspection' ORDER BY path LIMIT 1`, [b.reference_id])).rows[0].storage_key)).toString());
  assert.match(ins.css, /font-size:\s*40px/, 'the archive stylesheet was applied');

  const c = await getImport(ctx, shot.id);
  assert.equal(c.status, 'completed', JSON.stringify(c.error));
  const cap = (await db.query('SELECT c.* FROM captures c JOIN pages p ON p.id=c.page_id WHERE p.reference_id=$1', [c.reference_id])).rows[0];
  assert.deepEqual([cap.engine, cap.width, cap.height], ['upload', 2, 2]);
  assert.ok(isPng(await ctx.storage.get(cap.screenshot_key)));
});

test('a temporary failure is retried with backoff, and a failed import can be retried by hand', async () => {
  let pageHits = 0;
  const flaky = http.createServer((req, res) => {
    if (req.url === '/robots.txt') { res.writeHead(404); res.end(); return; }
    pageHits++;
    if (pageHits === 1) { res.writeHead(503); res.end('busy'); return; }
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<!doctype html><html><head><title>Flaky</title></head><body><h1>Back again</h1></body></html>');
  });
  await new Promise<void>((r) => flaky.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(flaky.address() as any).port}/`;
  try {
    const imp = await createUrlImport(ctx, { url, options: { engine: 'static', maxPages: 1 } });
    await worker.drain();
    let state = await getImport(ctx, imp.id);
    assert.equal(state.status, 'queued');
    assert.equal(state.error.will_retry, true);
    assert.equal(state.job.status, 'queued');
    await db.query(`UPDATE jobs SET run_at=now() WHERE payload->>'import_id'=$1`, [imp.id]);
    await worker.drain();
    state = await getImport(ctx, imp.id);
    assert.equal(state.status, 'completed');
    assert.equal(state.attempts, 2);
    assert.equal(state.reference.title, 'Flaky');

    // A hard failure (HTTP 404 is final) can be run again once the page exists.
    const missing = await createUrlImport(ctx, { url: `${site.url}/nowhere`, options: { engine: 'static', allow_duplicate: true } });
    await worker.drain();
    assert.equal((await getImport(ctx, missing.id)).status, 'failed');
    const again = await retryImport(ctx, missing.id);
    assert.equal(again.status, 'queued');
    await worker.drain();
    assert.equal((await getImport(ctx, missing.id)).status, 'failed');
    await assert.rejects(retryImport(ctx, imp.id), (e: any) => e.code === 'conflict');
  } finally {
    await new Promise((r) => flaky.close(r));
  }
});

test('a queued import can be cancelled, and unsupported sources say so', async () => {
  const imp = await createUrlImport(ctx, { url: `${site.url}/projects`, options: { engine: 'static', allow_duplicate: true } });
  const c = await cancelImport(ctx, imp.id);
  assert.equal(c.status, 'cancelled');
  assert.equal(c.job.status, 'cancelled');
  await worker.drain();
  assert.equal((await getImport(ctx, imp.id)).status, 'cancelled');
  await assert.rejects(cancelImport(ctx, imp.id), (e: any) => e.code === 'conflict');
  await assert.rejects(createRepositoryImport(ctx, { url: 'http://example.com/repo.git' }), (e: any) => e.code === 'bad_request');
});

test('the long-running worker picks up jobs from notifications', async () => {
  const w = new Worker(ctx, { log: quiet, pollMs: 60_000, concurrency: 2 });
  await w.start();
  try {
    const imp = await createUrlImport(ctx, { url: `${site.url}/studio`, options: { engine: 'static', allow_duplicate: true, maxPages: 1 } });
    const deadline = Date.now() + 15_000;
    let status = '';
    while (Date.now() < deadline) {
      status = (await getImport(ctx, imp.id)).status;
      if (status === 'completed' || status === 'failed') break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.equal(status, 'completed');
  } finally {
    await w.stop();
  }
});
