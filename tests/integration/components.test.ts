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
import { createUrlImport, getImport } from '#core/services/imports.ts';
import { getComponent, rebuildComponents } from '#core/services/components.ts';
import { buildComponents, inferVariation } from '#core/pipeline/components.ts';

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let worker: Worker;
let hasBrowser = false;
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'tablet', width: 820, height: 1180 }, { name: 'mobile', width: 390, height: 844 }];
const isWebp = (b: Buffer) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
const isPng = (b: Buffer) => b.subarray(1, 4).toString('latin1') === 'PNG';
const webpWidth = (b: Buffer) => {
  const chunk = b.subarray(12, 16).toString('latin1');
  if (chunk === 'VP8X') return 1 + b.readUIntLE(24, 3);
  if (chunk === 'VP8L') return 1 + (b.readUInt32LE(21) & 0x3fff);
  return b.readUInt16LE(26) & 0x3fff; // VP8
};
const reader: Actor = { id: 'reader-1', role: 'reader' } as Actor;
let referenceId = '';

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-components-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  site = await startFixtureServer('halden-rowe');
  worker = new Worker(ctx, { log: () => {} });
  hasBrowser = (await new BrowserInspector({ policy: { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5e6, maxRedirects: 3 } }).available()).ok;
});
after(async () => { await site.close(); await closeBrowser(); await db.end(); });

test('an import cuts its sections into component references with crops, a breakdown and links', async () => {
  const created = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 3, is_sample: true } });
  await worker.drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  const stage = imp.stages.find((s: any) => s.stage === 'components');
  assert.equal(stage.status, 'completed');
  referenceId = imp.reference.id;

  const comps = (await db.query('SELECT * FROM components WHERE reference_id=$1 ORDER BY id', [referenceId])).rows;
  assert.ok(comps.length >= 3, `expected several components, got ${comps.length}`);
  assert.ok(comps.length <= 8, 'capped per reference');
  assert.deepEqual(stage.detail.created.map((c: any) => c.id), comps.map((c) => c.id));
  for (const c of comps) {
    assert.equal(c.status, 'pending_review', 'nothing is approved by the importer');
    assert.equal(c.reconstruction_status, 'reference_only');
    assert.equal(c.source_type, 'website');
    assert.equal(c.is_sample, true);
    assert.ok(c.segment_id, 'linked to its section');
    assert.equal(c.analysis.version, 'breakdown/1');
    for (const k of ['observed', 'inferred', 'recommended']) assert.ok(c.analysis[k], `${c.id} has ${k}`);
    assert.ok(c.analysis.recommended.avoid.some((a: string) => /Copying the original/.test(a)));
    assert.ok(c.description.length > 10);
    assert.equal(typeof c.scores.total, 'number');
    assert.match(c.scores.note, /never approve/);
  }
  // The header and footer repeat on all three pages but become one component each.
  for (const cat of ['header', 'footer']) assert.ok(comps.filter((c) => c.category === cat).length <= 1, `one ${cat}`);

  // No source text is copied into the component: headings and copy of the sections stay out.
  const segs = (await db.query('SELECT text_summary FROM segments WHERE component_id IS NOT NULL')).rows;
  const stored = JSON.stringify(comps.map((c) => [c.name, c.description, c.analysis]));
  for (const s of segs) {
    const phrase = s.text_summary.replace(/\s+/g, ' ').trim().split(' ').slice(0, 5).join(' ');
    if (phrase.split(' ').length >= 4) assert.ok(!stored.includes(phrase), `source text "${phrase}" leaked into a component`);
  }

  const first = comps[0];
  const detail = await getComponent(ctx, first.id);
  assert.equal(detail.provenance.permission_status, 'sample');
  assert.equal(detail.provenance.reconstruction_status, 'reference_only');
  assert.equal(detail.provenance.source_url, `${site.url}/`);
  const rel = detail.relations.map((r: any) => `${r.relation}:${r.type}`);
  assert.ok(rel.includes('extracted_from:reference'));
  assert.ok(rel.includes('same_source:component'));
  assert.ok(rel.includes('uses_tokens:token_set'));
  const tokens = (await db.query('SELECT * FROM component_tokens WHERE component_id=$1', [first.id])).rows;
  assert.equal(tokens.length, 1);

  if (hasBrowser) {
    assert.equal(first.analysis.observed.responsive.viewports.length, 3, 'measured at three widths');
    const previews = detail.media.filter((m: any) => m.kind === 'preview');
    assert.deepEqual(previews.map((m: any) => m.variant).sort(), ['desktop', 'mobile', 'tablet']);
    for (const m of previews) {
      const buf = await ctx.storage.get(m.storage_key);
      assert.ok(m.media_type === 'image/webp' ? isWebp(buf) : isPng(buf), `${m.path} is an image`);
    }
    const thumb = detail.media.find((m: any) => m.kind === 'thumbnail');
    assert.ok(thumb && first.thumbnail_key === thumb.storage_key);
    const tb = await ctx.storage.get(thumb.storage_key);
    if (thumb.media_type === 'image/webp') assert.ok(webpWidth(tb) <= 480, 'thumbnail is small');
    const ref = (await db.query('SELECT thumbnail_key FROM "references" WHERE id=$1', [referenceId])).rows[0];
    assert.ok(ref.thumbnail_key, 'the reference has a thumbnail too');
    assert.equal(stage.detail.limitations.length, 0, JSON.stringify(stage.detail.limitations));
  } else {
    assert.ok(stage.detail.limitations.some((l: string) => /No screenshots/.test(l)));
  }
});

test('rebuilding keeps existing and approved components and adds nothing twice', async () => {
  const before = (await db.query('SELECT id FROM components WHERE reference_id=$1 ORDER BY id', [referenceId])).rows.map((r) => r.id);
  await db.query(`UPDATE components SET status='approved' WHERE id=$1`, [before[0]]);
  const r = await buildComponents(ctx, referenceId);
  assert.equal(r.created.length, 0);
  assert.ok(r.skipped.some((s) => /already has component/.test(s.reason)));
  const after = (await db.query('SELECT id, status FROM components WHERE reference_id=$1 ORDER BY id', [referenceId])).rows;
  assert.deepEqual(after.map((x) => x.id), before);
  assert.equal(after[0].status, 'approved');
  const sameSource = (await db.query(`SELECT count(*)::int AS n FROM relations WHERE relation='same_source'`)).rows[0].n;
  assert.equal(sameSource, before.length * (before.length - 1), 'one link each way, no duplicates');

  // The queued job does the same for curators; readers may not ask for it.
  await assert.rejects(rebuildComponents({ ...ctx, actor: reader }, referenceId), (e: any) => e.code === 'forbidden');
  const q = await rebuildComponents(ctx, referenceId);
  assert.equal(q.status, 'queued');
  await worker.drain();
  assert.equal((await db.query('SELECT count(*)::int AS n FROM components WHERE reference_id=$1', [referenceId])).rows[0].n, before.length);

  // Only approved, unrestricted components are open to readers.
  assert.equal((await getComponent({ ...ctx, actor: reader }, before[0])).id, before[0]);
  await assert.rejects(getComponent({ ...ctx, actor: reader }, before[1]), (e: any) => e.code === 'forbidden');
});

test('component extraction can be turned off, and the static engine gives breakdowns without pictures', async () => {
  const off = await createUrlImport(ctx, { url: `${site.url}/studio`, options: { engine: 'static', maxPages: 1, allow_duplicate: true, components: false } });
  const stat = await createUrlImport(ctx, { url: `${site.url}/projects`, options: { engine: 'static', maxPages: 1, allow_duplicate: true, viewports: VIEWPORTS } });
  await worker.drain();
  const a = await getImport(ctx, off.id);
  assert.equal(a.status, 'completed');
  assert.equal(a.stages.find((s: any) => s.stage === 'components').status, 'skipped');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM components WHERE reference_id=$1', [a.reference.id])).rows[0].n, 0);

  const b = await getImport(ctx, stat.id);
  assert.equal(b.status, 'completed', JSON.stringify(b.error));
  const comps = (await db.query('SELECT id, thumbnail_key, analysis FROM components WHERE reference_id=$1', [b.reference.id])).rows;
  assert.ok(comps.length >= 1);
  for (const c of comps) {
    assert.equal(c.thumbnail_key, null);
    assert.ok(c.analysis.limitations.some((l: string) => /static engine/.test(l)));
  }
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM artifacts WHERE owner_type='component' AND owner_id = ANY($1)`, [comps.map((c) => c.id)])).rows[0].n, 0);
});

test('the same kind of section from another reference is linked as similar', async (t) => {
  if (!hasBrowser) return t.skip('no browser: variations need measured layouts');
  const again = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 1, allow_duplicate: true } });
  await worker.drain();
  const imp = await getImport(ctx, again.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  const hero = (await db.query(`SELECT id, variation FROM components WHERE reference_id=$1 AND category='hero'`, [imp.reference.id])).rows[0];
  assert.equal(hero.variation, 'split');
  const firstHero = (await db.query(`SELECT id FROM components WHERE reference_id=$1 AND category='hero' AND variation='split'`, [referenceId])).rows[0];
  const links = (await db.query(`SELECT from_id, to_id FROM relations WHERE relation='similar'`)).rows.map((r) => `${r.from_id}>${r.to_id}`);
  assert.ok(links.includes(`${hero.id}>${firstHero.id}`) && links.includes(`${firstHero.id}>${hero.id}`));
  assert.equal(imp.stages.find((s: any) => s.stage === 'components').detail.created.find((c: any) => c.id === hero.id).variation, 'split');
});

test('variations are named only when the measurements say so', () => {
  const base: any = { observed: { layout: { columns: { desktop: 2 }, size: { desktop: { w: 1200, h: 600 } }, alignment: 'left' }, content: { images: 1, headings: 1 } } };
  assert.equal(inferVariation('hero', base)?.slug, 'split');
  assert.equal(inferVariation('hero', { observed: { ...base.observed, layout: { ...base.observed.layout, columns: { desktop: 1 }, alignment: 'centred' } } } as any)?.slug, 'centred');
  assert.equal(inferVariation('galleries', { observed: { ...base.observed, layout: { ...base.observed.layout, columns: { desktop: 3 } }, content: { images: 6, headings: 0 } } } as any)?.slug, 'media-grid');
  assert.equal(inferVariation('footer', base), null);
});
