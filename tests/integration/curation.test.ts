import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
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
import {
  reviewQueue, review, reviewHistory, updateReference, updateComponent, editSegments, listSegments,
  createManualReference, createManualComponent, attachImage, addRelation, removeRelation, listRelations,
} from '#core/services/curation.ts';

let db: Db;
let ctx: Ctx;
let site: FixtureServer;
let worker: Worker;
let hasBrowser = false;
let referenceId = '';
const curator: Actor = { id: 'curator-1', role: 'curator', kind: 'user' } as Actor;
const reader: Actor = { id: 'reader-1', role: 'reader', kind: 'user' } as Actor;
const as = (actor: Actor): Ctx => ({ ...ctx, actor });
const VIEWPORTS = [{ name: 'desktop', width: 1280, height: 800 }, { name: 'mobile', width: 390, height: 844 }];
const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

before(async () => {
  db = await freshDb();
  const dir = await mkdtemp(path.join(tmpdir(), 'dil-curation-'));
  const config = loadConfig({ ...process.env, DATABASE_URL: TEST_DB_URL, DIL_STORAGE_DIR: dir, DIL_ALLOW_PRIVATE_HOSTS: '127.0.0.1', DIL_CAPTURE_POLITENESS_MS: '0', DIL_CAPTURE_TIMEOUT_MS: '15000' });
  ctx = { db, storage: createStorage(config.storage), config, actor: SYSTEM };
  await seedTaxonomy(ctx);
  site = await startFixtureServer('halden-rowe');
  worker = new Worker(ctx, { log: () => {} });
  hasBrowser = (await new BrowserInspector({ policy: { allowPrivateHosts: ['127.0.0.1'], timeoutMs: 10000, maxBytes: 5e6, maxRedirects: 3 } }).available()).ok;
  const created = await createUrlImport(ctx, { url: `${site.url}/`, options: { viewports: VIEWPORTS, maxPages: 1, is_sample: true } });
  await worker.drain();
  const imp = await getImport(ctx, created.id);
  assert.equal(imp.status, 'completed', JSON.stringify(imp.error));
  referenceId = imp.reference.id;
});
after(async () => { await site.close(); await closeBrowser(); await db.end(); });

test('the review queue lists what waits for a person, best first, and only curators see it', async () => {
  await assert.rejects(reviewQueue(as(reader)), /curator/i);
  const q = await reviewQueue(as(curator), { limit: 100 });
  assert.ok(q.items.some((i: any) => i.type === 'reference' && i.id === referenceId));
  assert.ok(q.total >= 1);
  const scores = q.items.map((i: any) => (i.quality == null ? -1 : Number(i.quality)));
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a), 'ordered by quality');
  assert.match(q.note, /never approve/);
  const onlyRefs = await reviewQueue(as(curator), { type: 'reference' });
  assert.ok(onlyRefs.items.every((i: any) => i.type === 'reference'));
});

test('review actions follow the allowed transitions, keep a history and need a note to send back', async () => {
  await assert.rejects(review(as(curator), 'reference', referenceId, 'revise'), /note/);
  await assert.rejects(review(as(curator), 'reference', referenceId, 'restore'), (e: any) => e.status === 409);
  await assert.rejects(review(as(curator), 'thing', referenceId, 'approve'), /reference or component/);
  await assert.rejects(review(as(reader), 'reference', referenceId, 'approve'), /curator/i);

  const sent = await review(as(curator), 'reference', referenceId, 'revise', 'Title needs the studio name');
  assert.equal(sent.status, 'needs_revision');
  const ok = await review(as(curator), 'reference', referenceId, 'approve');
  assert.equal(ok.from, 'needs_revision');
  assert.equal(ok.status, 'approved');
  const again = await review(as(curator), 'reference', referenceId, 'reverify');
  assert.equal(again.status, 'reverification_required');
  await review(as(curator), 'reference', referenceId, 'approve');

  const hist = await reviewHistory(as(curator), 'reference', referenceId);
  assert.deepEqual(hist.map((h: any) => h.to_status), ['needs_revision', 'approved', 'reverification_required', 'approved']);
  assert.equal(hist[0].note, 'Title needs the studio name');
  assert.equal(hist[0].actor, 'curator-1');
  const audits = (await db.query(`SELECT action FROM audit_log WHERE target_id=$1 AND action LIKE 'reference.%'`, [referenceId])).rows.map((r) => r.action);
  assert.ok(audits.includes('reference.approve') && audits.includes('reference.revise'));
});

test('rejecting a source rejects its unreviewed components and flags approved ones, and blocks approving them', async (t) => {
  const comps = (await db.query('SELECT id FROM components WHERE reference_id=$1 ORDER BY id', [referenceId])).rows;
  if (comps.length < 2) return t.skip('no browser: no components were cut');
  await review(as(curator), 'component', comps[0].id, 'approve');
  const r = await review(as(curator), 'reference', referenceId, 'reject', 'Testing the cascade');
  const byId = Object.fromEntries(r.cascaded.map((c: any) => [c.id, c.to]));
  assert.equal(byId[comps[0].id], 'reverification_required', 'approved work is flagged, not dropped');
  assert.equal(byId[comps[1].id], 'rejected');
  await assert.rejects(review(as(curator), 'component', comps[0].id, 'approve'), /restore the reference/);
  // Put things back for the tests that follow.
  await review(as(curator), 'reference', referenceId, 'restore');
  for (const c of comps) {
    const s = (await db.query('SELECT status FROM components WHERE id=$1', [c.id])).rows[0].status;
    if (s === 'rejected') await review(as(curator), 'component', c.id, 'restore');
  }
  await review(as(curator), 'component', comps[0].id, 'approve');
});

test('metadata edits are checked against the taxonomy, keep measured evidence, and restricting is for admins', async (t) => {
  await assert.rejects(updateReference(as(curator), referenceId, { industries: ['not-a-real-industry'] }), /Unknown industries/);
  await assert.rejects(updateReference(as(curator), referenceId, { primary_world: 'atlantis' }), /Unknown design worlds/);
  await assert.rejects(updateReference(as(curator), referenceId, { restricted: true }), /admin/i);
  await assert.rejects(updateReference(as(curator), referenceId, { colour: 'red' }));
  const ref = await updateReference(as(curator), referenceId, { primary_world: 'editorial', industries: ['architecture-interior'], tags: ['studio-site'] });
  assert.equal(ref.primary_world, 'editorial');
  assert.deepEqual(ref.industries, ['architecture-interior']);

  const comp = (await db.query(`SELECT * FROM components WHERE reference_id=$1 AND status='pending_review' ORDER BY id LIMIT 1`, [referenceId])).rows[0];
  if (!comp) return t.skip('no browser: no components were cut');
  await assert.rejects(updateComponent(as(curator), comp.id, { analysis: { observed: {} } }), /measured evidence/);
  await assert.rejects(updateComponent(as(curator), comp.id, { category: 'spaceship' }), /Unknown component category/);
  const after = await updateComponent(as(curator), comp.id, {
    name: 'Studio hero', variation: 'split', interactions: ['hover'],
    analysis: { inferred: { ...comp.analysis.inferred, mood: 'quiet and architectural' } },
  });
  assert.equal(after.version, comp.version + 1);
  assert.equal(after.name, 'Studio hero');
  assert.deepEqual(after.analysis.observed, comp.analysis.observed, 'measured evidence is untouched');
  assert.equal(after.analysis.inferred.mood, 'quiet and architectural');
  assert.equal(after.analysis.curated.by, 'curator-1');

  // Restricting a source as an admin restricts what was cut from it too.
  await updateReference(as({ ...curator, role: 'admin' } as Actor), referenceId, { restricted: true });
  const restricted = (await db.query('SELECT bool_and(restricted) AS all FROM components WHERE reference_id=$1', [referenceId])).rows[0].all;
  assert.equal(restricted, true);
  await updateReference(as({ ...curator, role: 'admin' } as Actor), referenceId, { restricted: false });
});

test('section boundaries can be corrected; unreviewed components are rebuilt and approved ones are protected', async (t) => {
  const segs = await listSegments(as(curator), referenceId);
  assert.ok(segs.length >= 3);
  const rename = await editSegments(as(curator), referenceId, { op: 'rename', segment_id: segs[0].id, label: 'Top bar' });
  assert.equal(rename.segments[0].label, 'Top bar');
  await assert.rejects(editSegments(as(curator), referenceId, { op: 'recategorize', segment_id: segs[1].id, category: 'spaceship' }), /Unknown component category/);

  if (!hasBrowser) return t.skip('no browser: no inspected layout to split or crop');
  // An approved component blocks changes to its section.
  const approved = (await db.query(`SELECT c.id, c.segment_id FROM components c WHERE c.reference_id=$1 AND c.status='approved' LIMIT 1`, [referenceId])).rows[0];
  if (approved?.segment_id) {
    await assert.rejects(editSegments(as(curator), referenceId, { op: 'delete', segment_id: approved.segment_id }), (e: any) => e.status === 409 && /archive that component/.test(e.message));
  }

  // Merge two neighbouring sections that each have an unreviewed component.
  const withPending = (await db.query(
    `SELECT s.id, s.component_id, s.ordinal FROM segments s JOIN components c ON c.id = s.component_id
      WHERE s.reference_id=$1 AND s.status='active' AND c.status='pending_review' AND s.parent_id IS NULL ORDER BY s.ordinal LIMIT 2`, [referenceId])).rows;
  assert.equal(withPending.length, 2, 'two unreviewed components to merge');
  const merged = await editSegments(as(curator), referenceId, { op: 'merge', segment_ids: withPending.map((s) => s.id), label: 'Story block' });
  assert.deepEqual(merged.removed_components.sort(), withPending.map((s) => s.component_id).sort());
  assert.equal(merged.created_components.length, 1, 'one component for the merged section');
  const mseg = merged.segments.find((s: any) => s.origin === 'merged');
  assert.ok(mseg && mseg.dom_path.includes(','));
  for (const id of merged.removed_components) {
    assert.equal((await db.query('SELECT count(*)::int AS n FROM components WHERE id=$1', [id])).rows[0].n, 0, 'old component is gone');
    assert.equal((await db.query('SELECT count(*)::int AS n FROM artifacts WHERE owner_id=$1', [id])).rows[0].n, 0, 'and its pictures');
  }
  const newComp = (await db.query('SELECT * FROM components WHERE id=$1', [merged.created_components[0].id])).rows[0];
  assert.equal(newComp.status, 'pending_review');
  assert.equal(newComp.segment_id, mseg.id);

  // Splitting the merged section gives back its parts.
  const split = await editSegments(as(curator), referenceId, { op: 'split', segment_id: mseg.id });
  const parts = split.segments.filter((s: any) => s.origin === 'split');
  assert.equal(parts.length, 2);
  assert.deepEqual(split.removed_components, [newComp.id]);
  assert.equal(split.created_components.length, 2);

  // Restoring an original retires its replacement and revives both originals.
  const restored = await editSegments(as(curator), referenceId, { op: 'restore', segment_id: withPending[0].id });
  const statuses = Object.fromEntries((await db.query('SELECT id, status FROM segments WHERE id = ANY($1)', [[...withPending.map((s) => s.id), mseg.id]])).rows.map((r) => [r.id, r.status]));
  assert.equal(statuses[withPending[0].id], 'active');
  assert.equal(statuses[withPending[1].id], 'active');
  assert.equal(statuses[mseg.id], 'superseded');
  const partStatus = (await db.query('SELECT status FROM segments WHERE id = ANY($1)', [parts.map((p: any) => p.id)])).rows.map((r) => r.status);
  assert.deepEqual(partStatus, ['superseded', 'superseded'], 'the split parts are retired too, so nothing is covered twice');
  assert.equal(restored.created_components.length, 2);

  // Recategorising rebuilds the component under its new category; deleting removes it.
  const target = (await db.query(`SELECT s.id FROM segments s JOIN components c ON c.id=s.component_id WHERE s.reference_id=$1 AND s.status='active' AND c.status='pending_review' LIMIT 1`, [referenceId])).rows[0];
  const recat = await editSegments(as(curator), referenceId, { op: 'recategorize', segment_id: target.id, category: 'call-to-action' });
  assert.equal(recat.created_components[0].category ?? (await db.query('SELECT category FROM components WHERE id=$1', [recat.created_components[0].id])).rows[0].category, 'call-to-action');
  const del = await editSegments(as(curator), referenceId, { op: 'delete', segment_id: target.id });
  assert.equal(del.removed_components.length, 1);
  assert.equal(del.segments[0].status, 'deleted');
  assert.ok((await db.query(`SELECT count(*)::int AS n FROM audit_log WHERE action LIKE 'segment.%'`)).rows[0].n >= 6);
});

test('manual references and components start in review with provenance, and images are checked by their bytes', async () => {
  await assert.rejects(createManualReference(as(reader), { title: 'x' }), /curator/i);
  const ref = await createManualReference(as(curator), {
    title: 'Print catalogue spread', summary: 'A scanned spread', primary_world: 'swiss-international',
    rights: { permission_status: 'owned', original_author: 'Studio' },
  });
  assert.equal(ref.status, 'pending_review');
  const prov = (await db.query(`SELECT * FROM provenance_records WHERE owner_type='reference' AND owner_id=$1`, [ref.id])).rows[0];
  assert.equal(prov.import_method, 'manual');
  assert.equal(prov.permission_status, 'owned');

  const comp = await createManualComponent(as(curator), {
    name: 'Index list', category: 'content-sections', reference_id: ref.id,
    guidance: { structure: ['Numbered rows with a hairline between them'], avoid: ['Card shadows'] },
    rights: { permission_status: 'owned' },
  });
  const row = (await db.query('SELECT * FROM components WHERE id=$1', [comp.id])).rows[0];
  assert.equal(row.source_type, 'manual');
  assert.equal(row.reconstruction_status, 'human_authored');
  assert.equal(row.status, 'pending_review');
  assert.equal(row.analysis.observed, null, 'nothing is presented as measured');
  assert.deepEqual(row.analysis.recommended.avoid, ['Card shadows']);
  await assert.rejects(createManualComponent(as(curator), { name: 'x', category: 'spaceship' }), /Unknown component category/);

  await assert.rejects(attachImage(as(curator), 'component', comp.id, { filename: 'evil.png', body: Buffer.from('<svg onload=alert(1)>') }), (e: any) => e.status === 415);
  await assert.rejects(attachImage(as(curator), 'component', comp.id, { filename: 'x.png', body: Buffer.alloc(11_000_000) }), (e: any) => e.status === 413);
  const img = await attachImage(as(curator), 'component', comp.id, { filename: 'shot.bin', body: PNG_1x1 }, { viewport: 'desktop' });
  assert.match(img.key, new RegExp(`^components/${comp.id}/preview-desktop\\.`));
  assert.ok((await ctx.storage.get(img.key)).length > 0);
  if (hasBrowser) {
    assert.match(img.key, /\.webp$/, 'converted to WebP');
    assert.ok(img.thumbnail_key);
  }
  const state = await attachImage(as(curator), 'component', comp.id, { filename: 'hover.png', body: PNG_1x1 }, { viewport: 'state', label: 'hover' });
  assert.match(state.key, /state-hover\./);
  const kinds = (await db.query('SELECT kind FROM artifacts WHERE owner_id=$1 ORDER BY kind', [comp.id])).rows.map((r) => r.kind);
  assert.ok(kinds.includes('preview') && kinds.includes('state'));
});

test('curators add and remove links, kept apart from automatic ones', async () => {
  const a = await createManualComponent(as(curator), { name: 'Hero A', category: 'hero' });
  const b = await createManualComponent(as(curator), { name: 'Hero B', category: 'hero', variation: 'centred' });
  await assert.rejects(addRelation(as(curator), { from_type: 'component', from_id: a.id, to_type: 'component', to_id: a.id, relation: 'related' }), /itself/);
  await assert.rejects(addRelation(as(curator), { from_type: 'component', from_id: a.id, to_type: 'component', to_id: 'CMP-NOPE', relation: 'related' }), (e: any) => e.status === 404);
  await assert.rejects(addRelation(as(curator), { from_type: 'component', from_id: a.id, to_type: 'reference', to_id: referenceId, relation: 'variation_of' }), /two components/);
  await assert.rejects(addRelation(as(curator), { from_type: 'component', from_id: a.id, to_type: 'component', to_id: b.id, relation: 'extracted_from' }));
  const rel = await addRelation(as(curator), { from_type: 'component', from_id: b.id, to_type: 'component', to_id: a.id, relation: 'variation_of', note: 'Centred take on A' });
  assert.equal(rel.origin, 'curator');
  const fromA = await listRelations(as(curator), 'component', a.id);
  assert.deepEqual(fromA.map((r: any) => [r.relation, r.direction, r.other_id]), [['variation_of', 'in', b.id]]);
  await removeRelation(as(curator), rel.id);
  assert.equal((await listRelations(as(curator), 'component', a.id)).length, 0);
  await assert.rejects(removeRelation(as(curator), rel.id), (e: any) => e.status === 404);
});
