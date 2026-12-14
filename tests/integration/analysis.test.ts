import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { freshDb, TEST_DB_URL } from '../helpers/db.ts';
import { startFixtureServer, type FixtureServer } from '../helpers/fixtures.ts';
import { startFakeAi, sampleModelReview, type FakeAi } from '../helpers/fake-ai.ts';
import type { Db } from '#core/db/index.ts';
import { loadConfig, type Config } from '#core/config.ts';
import { createStorage } from '#core/storage/index.ts';
import { SYSTEM, type Ctx } from '#core/context.ts';
import { Worker } from '#core/worker.ts';
import { seedTaxonomy } from '#core/seed.ts';
import { createUrlImport, getImport } from '#core/services/imports.ts';
import { reanalyseReference, aiStatus } from '#core/services/analysis.ts';
import { analyseReference, reviewReference } from '#core/pipeline/analyse.ts';

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let fake: FakeAi;
let refId = '';
const quiet = () => {};
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }];

function withAi(ai: Partial<Config['ai']>): Ctx {
  return { ...ctx, config: { ...ctx.config, ai: { ...ctx.config.ai, ...ai } } };
}

async function importSite(c: Ctx, options: Record<string, unknown> = {}) {
  const created = await createUrlImport(c, { url: `${site.url}/`, options: { engine: 'static', viewports: VIEWPORTS, maxPages: 2, is_sample: true, allow_duplicate: true, ...options } });
  const w = new Worker(c, { log: quiet });
  await w.drain();
  await w.stop();
  return getImport(c, created.id);
}

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-analysis-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_AI_PROVIDER: 'heuristic' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  await seedTaxonomy(ctx);
  site = await startFixtureServer('halden-rowe');
  fake = await startFakeAi();
});
after(async () => { await site.close(); await fake.close(); await db.end(); });

test('an import runs analysis: segments, observed tokens, suggestions and scores, without approving anything', async () => {
  const imp = await importSite(ctx);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  const st = Object.fromEntries(imp.stages.map((s: any) => [s.stage, s]));
  assert.equal(st.analyse.status, 'completed');
  assert.equal(st.ai_review.status, 'completed');
  assert.equal(st.ai_review.detail.provider, 'heuristic');
  refId = imp.reference.id;

  const ref = (await db.query('SELECT * FROM "references" WHERE id=$1', [refId])).rows[0];
  assert.equal(ref.status, 'pending_review', 'scores never approve');
  assert.deepEqual(ref.worlds, [], 'curated worlds are left for a curator');
  assert.deepEqual(ref.industries, []);
  assert.ok(ref.summary.length > 20, 'an automatic summary fills an empty summary');

  const a = ref.analysis;
  assert.equal(a.version, 'analysis/1');
  assert.ok(a.observed.tokens.colours.length > 0);
  assert.ok(a.observed.tokens.families.length > 0);
  assert.ok(a.observed.segments.count > 0);
  assert.ok(Array.isArray(a.observed.accessibility.checks));
  assert.ok(Array.isArray(a.inferred.classification.worlds));
  // Interactions are kept apart by how they were found.
  for (const i of a.observed.interactions.observed) assert.notEqual(i.level, 'inferred');
  for (const i of a.inferred.interactions) assert.equal(i.level, 'inferred');
  assert.equal(a.review.source, 'rules');
  assert.ok(a.recommended.improvements.length + a.recommended.do_not_copy.length > 0);
  assert.equal(a.ai.provider, 'heuristic');

  const sc = ref.scores;
  assert.deepEqual(Object.keys(sc.criteria).sort(), ['craft', 'originality', 'responsive', 'reusability', 'usability', 'visual_quality']);
  assert.ok(sc.total >= 0 && sc.total <= 100);
  assert.equal(Number(ref.quality), sc.total);
  assert.equal(Object.values(sc.weights).reduce((x: number, y: any) => x + y, 0), 100);
  assert.equal(sc.criteria.visual_quality.method, 'estimated');
  assert.match(sc.note, /does not approve/);

  const segs = (await db.query(`SELECT * FROM segments WHERE reference_id=$1 ORDER BY page_id, ordinal`, [refId])).rows;
  assert.ok(segs.length >= 3);
  assert.ok(segs.every((s: any) => s.origin === 'detected' && s.dom_path && Number(s.confidence) > 0));
  assert.ok(segs.some((s: any) => ['navigation', 'header', 'hero', 'footer'].includes(s.category)), segs.map((s: any) => s.category).join(','));
  const toks = (await db.query(`SELECT * FROM token_sets WHERE owner_type='reference' AND owner_id=$1`, [refId])).rows;
  assert.equal(toks.length, 1);
  assert.equal(toks[0].observed, true);
  assert.equal(toks[0].is_sample, true);
  assert.equal(toks[0].id, a.token_set_id);
});

test('analysis can be turned off for an import; both stages are marked skipped', async () => {
  const imp = await importSite(ctx, { analyse: false });
  assert.equal(imp.status, 'completed');
  const st = Object.fromEntries(imp.stages.map((s: any) => [s.stage, s.status]));
  assert.equal(st.analyse, 'skipped');
  assert.equal(st.ai_review, 'skipped');
  const n = (await db.query('SELECT count(*)::int AS n FROM segments WHERE reference_id=$1', [imp.reference.id])).rows[0].n;
  assert.equal(n, 0);
});

test('re-analysis keeps pages that a curator has corrected', async () => {
  const seg = (await db.query(`SELECT id, page_id FROM segments WHERE reference_id=$1 ORDER BY ordinal LIMIT 1`, [refId])).rows[0];
  await db.query(`UPDATE segments SET origin='manual', label='Corrected by curator' WHERE id=$1`, [seg.id]);
  const before = (await db.query('SELECT id FROM segments WHERE page_id=$1 ORDER BY id', [seg.page_id])).rows.map((r: any) => r.id);
  const r = await analyseReference(ctx, refId);
  assert.ok((r.prepared!.pages.length) >= 1);
  const after = (await db.query('SELECT id FROM segments WHERE page_id=$1 ORDER BY id', [seg.page_id])).rows.map((r: any) => r.id);
  assert.deepEqual(after, before);
  const label = (await db.query('SELECT label FROM segments WHERE id=$1', [seg.id])).rows[0].label;
  assert.equal(label, 'Corrected by curator');
  const tokCount = (await db.query(`SELECT count(*)::int AS n FROM token_sets WHERE owner_type='reference' AND owner_id=$1`, [refId])).rows[0].n;
  assert.equal(tokCount, 1, 're-analysis updates the observed token set rather than adding another');
});

test('a configured model writes the review, inside the vocabulary, and a second run uses the cache', async () => {
  fake.requests.length = 0;
  fake.respond = () => ({ status: 200, body: { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(sampleModelReview('editorial')) } }] } });
  const c = withAi({ provider: 'openai-compatible', endpoint: `${fake.url}/v1`, model: 'local-test-model', apiKey: 'secret-test-key', maxRetries: 0 });
  const r1 = await reviewReference(c, refId);
  assert.equal(r1.outcome!.provider, 'openai-compatible');
  assert.equal(r1.outcome!.cached, false);
  assert.equal(fake.requests.length, 1);
  const sent = JSON.stringify(fake.requests[0].body);
  assert.ok(!sent.includes('secret-test-key'), 'the key travels only in the header');
  assert.equal(fake.requests[0].headers.authorization, 'Bearer secret-test-key');
  assert.match(sent, /untrusted/i);

  const ref = (await db.query('SELECT analysis, summary, worlds FROM "references" WHERE id=$1', [refId])).rows[0];
  assert.equal(ref.analysis.review.source, 'model');
  assert.deepEqual(ref.analysis.review.worlds.map((w: any) => w.slug), ['editorial']);
  assert.ok(ref.analysis.ai.notes.some((n: string) => /made-up-world/.test(n)));
  assert.deepEqual(ref.worlds, [], 'model labels stay suggestions');
  assert.equal(ref.summary, sampleModelReview().summary, 'an automatic summary is replaced by the newer automatic one');

  const r2 = await reviewReference(c, refId);
  assert.equal(r2.outcome!.cached, true);
  assert.equal(fake.requests.length, 1, 'the cached answer is reused');
});

test('a curated summary is never replaced by an automatic one', async () => {
  await db.query(`UPDATE "references" SET summary='Written by a curator.' WHERE id=$1`, [refId]);
  await reviewReference(ctx, refId);
  const ref = (await db.query('SELECT summary, analysis FROM "references" WHERE id=$1', [refId])).rows[0];
  assert.equal(ref.summary, 'Written by a curator.');
  assert.equal(ref.analysis.review.source, 'rules');
});

test('a failing model never fails the import; the rule-based review is kept and the error recorded', async () => {
  fake.respond = () => ({ status: 500, body: { error: 'model is down' } });
  const c = withAi({ provider: 'openai-compatible', endpoint: `${fake.url}/v1`, model: 'local-test-model', maxRetries: 1 });
  const imp = await importSite(c);
  assert.equal(imp.status, 'completed');
  const st = imp.stages.find((s: any) => s.stage === 'ai_review');
  assert.equal(st.status, 'completed');
  assert.equal(st.detail.fallback, true);
  assert.equal(st.detail.error.code, 'ai_http');
  const ref = (await db.query('SELECT analysis FROM "references" WHERE id=$1', [imp.reference.id])).rows[0];
  assert.equal(ref.analysis.review.source, 'rules');
  assert.equal(ref.analysis.ai.fallback, true);

  const noKey = await reviewReference(withAi({ provider: 'anthropic', apiKey: undefined }), imp.reference.id);
  assert.equal(noKey.outcome!.error!.code, 'ai_not_configured');
});

test('curators can queue re-analysis; readers cannot; AI status never shows the key', async () => {
  const reader = { ...ctx, actor: { id: 'u1', kind: 'user', role: 'reader' } } as Ctx;
  await assert.rejects(reanalyseReference(reader, refId), (e: any) => e.code === 'forbidden');
  await assert.rejects(reanalyseReference(ctx, 'REF-999999'), (e: any) => e.code === 'not_found');
  const q = await reanalyseReference(ctx, refId, { review: false });
  assert.equal(q.status, 'queued');
  const w = new Worker(ctx, { log: quiet });
  assert.equal(await w.drain(), 1);
  await w.stop();
  const job = (await db.query('SELECT status FROM jobs WHERE id=$1', [q.job_id])).rows[0];
  assert.equal(job.status, 'done');
  const s = aiStatus(withAi({ provider: 'anthropic', apiKey: 'very-secret' }));
  assert.equal(s.key_set, true);
  assert.ok(!JSON.stringify(s).includes('very-secret'));
});

test('scoring weights come from settings and are normalised to 100', async () => {
  await db.query(`INSERT INTO settings (key, value) VALUES ('scoring.weights', $1) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`,
    [JSON.stringify({ reference: { visual_quality: 50, originality: 50, craft: 0, usability: 0, responsive: 0, reusability: 0 } })]);
  await analyseReference(ctx, refId);
  const sc = (await db.query('SELECT scores FROM "references" WHERE id=$1', [refId])).rows[0].scores;
  assert.equal(sc.weights.visual_quality, 50);
  assert.equal(sc.weights.craft, 0);
  const expected = Math.round((sc.criteria.visual_quality.score * 5 + sc.criteria.originality.score * 5) * 10) / 10;
  assert.equal(sc.total, expected);
  await db.query(`DELETE FROM settings WHERE key='scoring.weights'`);
});
