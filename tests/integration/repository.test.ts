import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, cp, symlink, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Ctx } from '#core/context.ts';
import { Worker } from '#core/worker.ts';
import { closeBrowser } from '#core/capture/browser.ts';
import { createRepositoryImport, getImport } from '#core/services/imports.ts';
import { validateRef, validateRepoPaths, validateRepoUrl, detectLicence, clearRepositoryCache } from '#core/adapters/repository.ts';

// Local bare repositories served over git's smart HTTP protocol on 127.0.0.1. No third-party host is contacted.
let db: Db;
let ctx: Ctx;
let worker: Worker;
let server: http.Server;
let base = '';
const quiet = () => {};
const SITE = path.resolve(import.meta.dirname, '../../knowledge/fixtures/sites/halden-rowe');
const MIT = 'MIT License\n\nCopyright (c) 2026 Sample Studio (fictional)\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software...\n';

function git(cwd: string, ...args: string[]) {
  execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'init.defaultBranch=main', ...args], { cwd, stdio: 'ignore', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' } });
}

async function makeRepo(root: string, name: string, fill: (dir: string) => Promise<void>) {
  const work = path.join(root, `${name}-work`);
  await mkdir(work, { recursive: true });
  git(work, 'init', '-q');
  await fill(work);
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', 'fixture');
  git(work, 'tag', 'v1');
  const bare = path.join(root, 'served', `${name}.git`);
  git(root, 'clone', '-q', '--bare', work, bare);
}

before(async () => {
  db = await freshDb();
  const root = await mkdtemp(path.join(tmpdir(), 'dil-repo-test-'));
  await makeRepo(root, 'studio-site', async (dir) => {
    await cp(SITE, path.join(dir, 'site'), { recursive: true });
    await writeFile(path.join(dir, 'LICENSE'), MIT);
    await writeFile(path.join(dir, 'build.js'), 'require("child_process").execSync("touch /tmp/dil-should-never-run")\n');
    await writeFile(path.join(dir, 'package.json'), JSON.stringify({ name: 'fixture', scripts: { postinstall: 'node build.js' } }));
    await symlink('/etc/passwd', path.join(dir, 'site', 'leak.html'));
  });
  await makeRepo(root, 'no-html', async (dir) => { await writeFile(path.join(dir, 'README.md'), '# nothing to see\n'); });
  await makeRepo(root, 'unlicensed', async (dir) => { await writeFile(path.join(dir, 'index.html'), '<!doctype html><title>Plain</title><h1>Plain page</h1>'); });

  // git's smart HTTP protocol through `git http-backend` (CGI), as real Git hosts speak it.
  const served = path.join(root, 'served');
  server = http.createServer((req, res) => {
    const [pathInfo, query = ''] = (req.url ?? '/').split('?');
    const cgi = spawn('git', ['http-backend'], { env: { PATH: process.env.PATH, GIT_PROJECT_ROOT: served, GIT_HTTP_EXPORT_ALL: '1',
      PATH_INFO: decodeURIComponent(pathInfo), QUERY_STRING: query, REQUEST_METHOD: req.method ?? 'GET',
      CONTENT_TYPE: req.headers['content-type'] ?? '', REMOTE_ADDR: '127.0.0.1', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } });
    req.pipe(cgi.stdin);
    const chunks: Buffer[] = [];
    cgi.stdout.on('data', (c) => chunks.push(c));
    cgi.on('close', () => {
      const out = Buffer.concat(chunks);
      const sep = out.indexOf('\r\n\r\n');
      const head = out.subarray(0, sep).toString('latin1');
      let status = 200;
      const headers: Record<string, string> = {};
      for (const line of head.split('\r\n')) {
        const i = line.indexOf(':');
        if (i < 0) continue;
        const k = line.slice(0, i).trim(); const v = line.slice(i + 1).trim();
        if (k.toLowerCase() === 'status') status = parseInt(v, 10); else headers[k] = v;
      }
      res.writeHead(status, headers); res.end(out.subarray(sep + 4));
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as any).port}`;
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-repo-store-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_ENGINE: 'static' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  worker = new Worker(ctx, { log: quiet });
});
after(async () => { await new Promise((r) => server.close(r)); await closeBrowser(); await db.end(); clearRepositoryCache(); });

test('repository inputs are checked before anything is cloned', () => {
  assert.equal(validateRef('HEAD'), 'HEAD');
  assert.equal(validateRef('release/2.0'), 'release/2.0');
  for (const bad of ['--upload-pack=touch /tmp/x', '-b', 'a..b', 'a//b', '/abs', 'x y', 'main.lock', 'a;b']) {
    assert.throws(() => validateRef(bad), (e: any) => e.code === 'bad_request', bad);
  }
  assert.deepEqual(validateRepoPaths(['site/', 'docs/a']), ['site', 'docs/a']);
  assert.throws(() => validateRepoPaths(['../etc']));
  assert.throws(() => validateRepoPaths(['/etc']));
  assert.throws(() => validateRepoUrl('ssh://git@example.com/x.git', []));
  assert.throws(() => validateRepoUrl('file:///srv/repo.git', []));
  assert.throws(() => validateRepoUrl('http://example.com/x.git', []), (e: any) => e.code === 'bad_request');
  assert.throws(() => validateRepoUrl('https://user:pw@example.com/x.git', []));
  assert.throws(() => validateRepoUrl('https://169.254.169.254/x.git', []));
  assert.throws(() => validateRepoUrl('http://127.0.0.1:9/x.git', []));
  assert.equal(validateRepoUrl('http://127.0.0.1:9/x.git', ['127.0.0.1']).hostname, '127.0.0.1');
});

test('licences are detected from LICENSE files and package.json', () => {
  const m = (o: Record<string, string>) => new Map(Object.entries(o).map(([k, v]) => [k, Buffer.from(v)]));
  assert.equal(detectLicence(m({ LICENSE: MIT }))?.licence, 'MIT');
  assert.equal(detectLicence(m({ 'LICENSE.md': 'Apache License\n Version 2.0, January 2004' }))?.licence, 'Apache-2.0');
  assert.equal(detectLicence(m({ COPYING: 'GNU GENERAL PUBLIC LICENSE\n Version 3, 29 June 2007' }))?.licence, 'GPL-3.0');
  assert.equal(detectLicence(m({ 'package.json': '{"license":"ISC"}' }))?.licence, 'ISC');
  assert.equal(detectLicence(m({ 'docs/LICENSE': MIT })), null, 'only a root licence counts');
  assert.equal(detectLicence(m({ LICENSE: 'All rights reserved by the studio.' }))?.licence, 'see-licence-file');
  assert.equal(detectLicence(m({ 'index.html': '<p>' })), null);
});

test('a licensed repository imports its static pages without running anything', async () => {
  const created = await createRepositoryImport(ctx, { url: `${base}/studio-site.git`, ref: 'v1', paths: ['site'],
    options: { engine: 'static', maxPages: 3, rights: { authorised_reuse: true } } });
  assert.equal(created.status, 'queued');
  await worker.drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  const inspect = imp.stages.find((s: any) => s.stage === 'inspect');
  assert.ok(inspect.detail.notes.some((n: string) => /Licence detected from LICENSE: MIT/.test(n)));
  const found = imp.stages.find((s: any) => s.stage === 'identify_pages').detail.pages.map((p: any) => p.title);
  assert.equal(found[0], 'site/index.html');
  assert.ok(found.length >= 2 && found.length <= 3, JSON.stringify(found));
  assert.ok(!found.some((t: string) => /leak/.test(t)), 'symlinks are never read');
  const pages = await db.query('SELECT count(*)::int AS n FROM pages WHERE reference_id=$1', [imp.reference_id]);
  assert.equal(pages.rows[0].n, found.length);

  const prov = await db.query(`SELECT * FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [imp.reference_id]);
  assert.equal(prov.rows[0].licence, 'MIT');
  assert.equal(prov.rows[0].permission_status, 'public_licence');
  assert.equal(prov.rows[0].import_method, 'repository');
  assert.equal(prov.rows[0].reconstruction_status, 'original_authorised');
  assert.ok(prov.rows[0].restrictions.some((r: string) => /MIT licence notice/.test(r)));

  const arts = await db.query(`SELECT path FROM artifacts WHERE owner_type='reference' AND owner_id=$1 AND kind='original_source'`, [imp.reference_id]);
  const paths = arts.rows.map((r: any) => r.path);
  assert.ok(paths.some((p: string) => p.endsWith('site/index.html')), JSON.stringify(paths));
  assert.ok(paths.some((p: string) => p.endsWith('site/styles.css')), JSON.stringify(paths));
  assert.ok(!paths.some((p: string) => /build\.js|package\.json/.test(p)), 'only pages and their stylesheets are kept');
  await assert.rejects(stat('/tmp/dil-should-never-run'));

  const src = await db.query('SELECT kind FROM sources s JOIN "references" r ON r.source_id=s.id WHERE r.id=$1', [imp.reference_id]);
  assert.equal(src.rows[0].kind, 'repository');
});

test('a repository with no licence keeps visual references only; one with no HTML fails clearly', async () => {
  const a = await createRepositoryImport(ctx, { url: `${base}/unlicensed.git`, options: { engine: 'static', rights: { authorised_reuse: true } } });
  const b = await createRepositoryImport(ctx, { url: `${base}/no-html.git`, options: { engine: 'static' } });
  await worker.drain();
  const ia = await getImport(ctx, a.id);
  assert.equal(ia.status, 'completed', JSON.stringify(ia.error));
  const prov = await db.query(`SELECT * FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [ia.reference_id]);
  assert.equal(prov.rows[0].reconstruction_status, 'reference_only');
  assert.equal(prov.rows[0].permission_status, 'unknown');
  const arts = await db.query(`SELECT 1 FROM artifacts WHERE owner_id=$1 AND kind='original_source'`, [ia.reference_id]);
  assert.equal(arts.rowCount, 0);

  const ib = await getImport(ctx, b.id);
  assert.equal(ib.status, 'failed');
  assert.match(JSON.stringify(ib.error), /no static HTML pages/);
});

test('a missing repository or branch fails without retries piling up', async () => {
  const a = await createRepositoryImport(ctx, { url: `${base}/does-not-exist.git`, options: { engine: 'static' } });
  const b = await createRepositoryImport(ctx, { url: `${base}/unlicensed.git`, ref: 'no-such-branch', options: { engine: 'static' } });
  await worker.drain();
  for (const id of [a.id, b.id]) {
    const imp = await getImport(ctx, id);
    assert.equal(imp.status, 'failed');
    assert.equal(imp.error.code, 'repository_unavailable', JSON.stringify(imp.error));
    assert.ok(!JSON.stringify(imp.error).includes('127.0.0.1'), 'addresses are not echoed back from git');
  }
});
