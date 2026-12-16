import type { Ctx } from '../context.ts';
import { audit, requireRole, LIBRARY, actorWorkspace } from '../context.ts';
import { one, tx } from '../db/index.ts';
import { badRequest } from '../errors.ts';
import { REFERENCE_SETS, type ReferenceSet } from '../recreate/showcase.ts';
import { renderAndShoot, processImage } from '../capture/browser.ts';
import { netPolicy } from '../capture/factory.ts';
import { checkVocabulary, createManualReference, reviewEvent } from './curation.ts';
import { VIEWPORTS, offlinePage, put, canShoot } from './recreated.ts';

/**
 * Adds a reference set: outside sites as reference-only entries, and original components that use a
 * pattern seen on them. Nothing of the sites is copied. Every row starts in the review queue, and a
 * second run skips what is already there.
 */

export interface ReferenceSetRun {
  set: string;
  references: { created: string[]; existing: string[] };
  components: { created: string[]; existing: string[]; failed: { key: string; error: string }[] };
}

const REF_RESTRICTIONS = [
  'Reference only: no code, text, pictures, fonts, animations or 3D assets were copied.',
  'No open licence was found, so the design belongs to its owner.',
];

function refSourceKey(set: ReferenceSet, key: string) { return `dil-set:${set.key}/${key}`; }

async function addReference(ctx: Ctx, set: ReferenceSet, r: ReferenceSet['references'][number]) {
  const marker = refSourceKey(set, r.key);
  const found = await one(ctx.db, `SELECT id FROM "references" WHERE analysis->>'set_item'=$1 LIMIT 1`, [marker]);
  if (found) return { id: found.id as string, created: false };
  const made = await createManualReference(ctx, {
    title: r.title, url: r.url, summary: `${r.observed}\n\nOur reading: ${r.inferred}`,
    primary_world: r.primary_world, worlds: r.worlds, industries: r.industries, disciplines: r.disciplines, tags: r.tags,
    rights: {
      source_url: r.url, licence: 'No open licence found', permission_status: 'not_granted',
      attribution: `${set.credit} Notes: ${r.read_from}`, restrictions: REF_RESTRICTIONS,
    },
  });
  await ctx.db.query(`UPDATE "references" SET analysis=$2 WHERE id=$1`, [made.id, JSON.stringify({
    version: 'reference-set/1', set_item: marker, summary: r.observed,
    observed: { notes: r.observed, read_from: r.read_from }, inferred: { notes: r.inferred }, recommended: null,
    limitations: ['Notes come from reading the page text, not from a capture, so nothing was measured.'],
  })]);
  return { id: made.id, created: true };
}

async function addComponent(ctx: Ctx, set: ReferenceSet, c: ReferenceSet['components'][number], refId: string | undefined, shoot: boolean | undefined) {
  const marker = refSourceKey(set, `component/${c.key}`);
  const found = await one(ctx.db, `SELECT id FROM components WHERE manifest->>'set_item'=$1 LIMIT 1`, [marker]);
  if (found) return { id: found.id as string, created: false };
  await checkVocabulary(ctx.db, { category: c.category, primary_world: c.primary_world, interactions: c.interactions });
  const source = set.references.find((r) => r.key === c.pattern_from);
  const limitations = ['Text is lorem ipsum and pictures are a placeholder, so lengths and crops are only indicative.'];

  const shots: { name: string; png: Buffer }[] = [];
  const skip = shoot === false ? 'Preview pictures were not requested.' : await canShoot(ctx);
  if (skip) limitations.push(skip);
  else {
    const page = offlinePage(`<!doctype html><html><head><meta charset="utf-8"><title>${c.name}</title></head><body style="margin:0">${c.html}</body></html>`, '');
    for (const vp of VIEWPORTS) {
      try {
        const r = await renderAndShoot(page, { width: vp.width, height: vp.height }, { policy: netPolicy(ctx.config), chromiumPath: ctx.config.capture.chromiumPath, fullPage: true });
        if (r.full) shots.push({ name: vp.name, png: r.full });
      } catch (e) {
        limitations.push(`The ${vp.name} picture could not be made: ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`);
      }
    }
  }

  const analysis = {
    version: 'pattern/1', summary: c.description, observed: null,
    inferred: { pattern: c.pattern, seen_on: source?.title ?? c.pattern_from },
    recommended: { ...c.guidance, measurements: {} }, limitations,
  };
  const manifest = {
    set_item: marker,
    implementation: { frameworks: ['html'], styling: 'css', entry: { html: 'component.html' }, requires: [], html: c.html },
    pattern: { idea: c.pattern, seen_on: source ? { title: source.title, url: source.url ?? null } : null },
    changes: ['Written from scratch for this library: our own markup, colours and type, lorem ipsum text and a placeholder picture.'],
    excluded: ['Anything from the site that showed the pattern: its code, text, pictures, fonts, colours, animations and 3D assets.'],
  };
  const id = await tx(ctx.db, async (q) => {
    const row = await one(q,
      `INSERT INTO components (name, description, category, variation, primary_world, interactions, tags, frameworks, status, reconstruction_status,
         is_sample, manifest, analysis, source_type, reference_id, workspace_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'{html}','pending_review','human_authored',false,$8,$9,'manual',$10,$11) RETURNING id`,
      [c.name, c.description, c.category, c.variation ?? null, c.primary_world, c.interactions, c.tags,
        JSON.stringify(manifest), JSON.stringify(analysis), refId ?? null, actorWorkspace(ctx.actor) ?? LIBRARY]);
    const cid = row!.id as string;
    await q.query(
      `INSERT INTO provenance_records (owner_type, owner_id, source_url, capture_date, import_method, licence, permission_status,
         reconstruction_status, attribution, restrictions)
       VALUES ('component',$1,NULL,now(),'manual','Original work for this library','owned','human_authored',$2,$3)`,
      [cid, `Original component. The pattern idea was seen on ${source?.title ?? c.pattern_from}; nothing of that site was copied.`,
        JSON.stringify(['Do not restyle this to look like the site that showed the pattern.'])]);
    if (refId) {
      await q.query(`INSERT INTO relations (from_type, from_id, to_type, to_id, relation, origin, note) VALUES ('component',$1,'reference',$2,'uses_pattern','curator',$3)
                     ON CONFLICT DO NOTHING`, [cid, refId, c.pattern]);
    }
    await reviewEvent(q, ctx, 'component', cid, 'discovered', 'pending_review', `Original component using a pattern from ${source?.title ?? c.pattern_from}`);
    await audit(q, ctx.actor, 'component.created', 'component', cid, { method: 'reference-set', set: set.key, pattern_from: c.pattern_from });
    return cid;
  });

  await put(ctx, id, 'code', 'component.html', Buffer.from(c.html + '\n'), 'text/html', null);
  for (const s of shots) {
    const img = await processImage(s.png, { maxWidth: 1600, maxHeight: 2400 }, ctx.config.capture.chromiumPath);
    if (!img) continue;
    const ext = img.mediaType === 'image/webp' ? 'webp' : 'png';
    await put(ctx, id, 'preview', `preview-${s.name}.${ext}`, img.data, img.mediaType, s.name);
    if (s.name === 'desktop') {
      const th = await processImage(s.png, { maxWidth: 480, maxHeight: 900 }, ctx.config.capture.chromiumPath);
      if (th) {
        const key = await put(ctx, id, 'thumbnail', `thumbnail.${th.mediaType === 'image/webp' ? 'webp' : 'png'}`, th.data, th.mediaType, null);
        await ctx.db.query('UPDATE components SET thumbnail_key=$2 WHERE id=$1', [id, key]);
      }
    }
  }
  return { id, created: true };
}

export async function addReferenceSet(ctx: Ctx, setKey: string, opts: { shoot?: boolean } = {}): Promise<ReferenceSetRun> {
  requireRole(ctx.actor, 'curator');
  const set = REFERENCE_SETS[setKey];
  if (!set) throw badRequest(`Unknown reference set: ${setKey}`);
  const run: ReferenceSetRun = { set: set.name, references: { created: [], existing: [] }, components: { created: [], existing: [], failed: [] } };
  const refIds = new Map<string, string>();
  for (const r of set.references) {
    const out = await addReference(ctx, set, r);
    refIds.set(r.key, out.id);
    (out.created ? run.references.created : run.references.existing).push(out.id);
  }
  for (const c of set.components) {
    try {
      const out = await addComponent(ctx, set, c, refIds.get(c.pattern_from), opts.shoot);
      (out.created ? run.components.created : run.components.existing).push(out.id);
    } catch (e) {
      run.components.failed.push({ key: c.key, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
    }
  }
  await audit(ctx.db, ctx.actor, 'reference_set.added', 'source', set.key, {
    references: run.references.created.length, components: run.components.created.length, failed: run.components.failed.length,
  });
  return run;
}
