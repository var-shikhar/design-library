import type { Ctx } from '../context.ts';
import { audit, actorWorkspace, LIBRARY } from '../context.ts';
import { one, many } from '../db/index.ts';
import { DilError } from '../errors.ts';
import { importOptions, type ImportOptions } from '../domain/schemas.ts';
import { normalizeUrl } from '../security/net.ts';
import { sha256 } from '../storage/index.ts';
import { chooseInspector, type ChosenInspector } from '../capture/factory.ts';
import type { PageInspection } from '../capture/types.ts';
import { adapterFor } from '../adapters/index.ts';
import { pageTypeOf } from '../adapters/discovery.ts';
import type { InspectResult, PageTarget, SourceAdapter } from '../adapters/types.ts';
import { enqueue } from '../queue/index.ts';
import { buildComponents, sourceTypeFor } from './components.ts';
import { analyseReference, reviewReference, type Prepared } from './analyse.ts';

/**
 * The staged import pipeline. Each stage writes a row in import_stages, so the portal and API can
 * show exactly where an import is and why it stopped. A retry runs the stages again from the start;
 * every stage is written to be safe to repeat (it reuses the source and reference, and replaces pages).
 */

export const CAPTURE_STAGES = ['validate', 'inspect', 'identify_pages', 'capture', 'analyse', 'ai_review', 'rights', 'components', 'ready_for_review'] as const;
export const LIST_STAGES = ['validate', 'inspect', 'discover', 'fan_out'] as const;
export const IMPORT_JOB = 'import.run';

export function stagesFor(method: string): readonly string[] {
  return method === 'bulk' || method === 'sitemap' ? LIST_STAGES : CAPTURE_STAGES;
}

/** Errors worth another try: network trouble and timeouts. Everything else is final. */
const RETRYABLE = new Set(['fetch_failed', 'timeout', 'internal', 'engine_unavailable']);
export function isRetryable(e: unknown): boolean {
  if (e instanceof DilError && (e.details as any)?.status >= 400 && (e.details as any)?.status < 500) return false; // the site answered no
  if (e instanceof DilError) return RETRYABLE.has(e.code) || (e.status >= 500 && e.code !== 'not_supported');
  return true; // unexpected errors (a crashed browser, a dropped connection) get another try
}

export class ImportCancelled extends Error {}

interface RunState {
  ctx: Ctx;
  importId: string;
  method: string;
  adapter: SourceAdapter;
  input: any;
  options: ImportOptions;
  hints: { worlds?: string[]; tags?: string[] };
  normalizedUrl?: string;
  inspected?: InspectResult;
  targets?: (PageTarget & { pageType?: string })[];
  sourceId?: string;
  referenceId?: string;
  partial: boolean;
  createdBy: string;
  prepared?: Prepared | null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function errorJson(e: unknown) {
  if (e instanceof DilError) return { code: e.code, message: e.message, details: e.details ?? null };
  return { code: 'internal', message: e instanceof Error ? e.message : String(e) };
}

async function setStage(ctx: Ctx, importId: string, stage: string, status: string, detail?: unknown, error?: unknown) {
  await ctx.db.query(
    `UPDATE import_stages SET status=$3,
       started_at = CASE WHEN $3='running' THEN now() ELSE started_at END,
       finished_at = CASE WHEN $3 IN ('completed','skipped','failed','cancelled') THEN now() ELSE finished_at END,
       detail = CASE WHEN $4::jsonb IS NULL THEN detail ELSE $4::jsonb END,
       error = $5::jsonb
     WHERE import_id=$1 AND stage=$2`,
    [importId, stage, status, detail === undefined ? null : JSON.stringify(detail), error === undefined ? null : JSON.stringify(error)],
  );
}

async function assertNotCancelled(ctx: Ctx, importId: string) {
  const r = await one(ctx.db, 'SELECT status FROM imports WHERE id=$1', [importId]);
  if (!r || r.status === 'cancelled') throw new ImportCancelled();
}

// ---------------------------------------------------------------- stages

async function stageValidate(s: RunState) {
  const v = await s.adapter.validate(s.ctx, s.input);
  s.input = v.normalized;
  s.normalizedUrl = v.url;
  if (s.normalizedUrl && s.method === 'url' && !s.options.allow_duplicate) {
    const dup = await one(s.ctx.db,
      `SELECT r.id FROM "references" r JOIN sources src ON src.id = r.source_id
       WHERE src.normalized_url=$1 AND r.status <> 'archived' AND r.import_id IS DISTINCT FROM $2
         AND r.workspace_id = (SELECT workspace_id FROM imports WHERE id=$2) LIMIT 1`,
      [s.normalizedUrl, s.importId]);
    if (dup) throw new DilError('duplicate', `This site is already in the library as ${dup.id}`, 409, { reference_id: dup.id });
  }
  return { normalized_url: s.normalizedUrl ?? null, method: s.method };
}

async function ensureReference(s: RunState) {
  const ctx = s.ctx;
  const imp = await one(ctx.db, 'SELECT source_id, reference_id FROM imports WHERE id=$1', [s.importId]);
  const title = (s.options.title ?? s.inspected?.title ?? (s.input.url ? new URL(s.input.url).host : s.input.filename ?? 'Untitled import')).slice(0, 200);
  const rightsJson = JSON.stringify(s.options.rights);
  if (imp.source_id) {
    s.sourceId = imp.source_id;
    await ctx.db.query('UPDATE sources SET title=$2, rights=$3 WHERE id=$1', [s.sourceId, title, rightsJson]);
  } else {
    const src = await one(ctx.db,
      `INSERT INTO sources (kind, url, normalized_url, title, import_method, rights) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [s.method === 'upload' ? 'file' : s.method === 'repository' ? 'repository' : 'url', s.input.url ?? null, s.normalizedUrl ?? null, title, s.method, rightsJson]);
    s.sourceId = src.id;
  }
  if (imp.reference_id) {
    s.referenceId = imp.reference_id;
    await ctx.db.query(`UPDATE "references" SET title=$2, status='analysing', updated_at=now() WHERE id=$1`, [s.referenceId, title]);
  } else {
    const ref = await one(ctx.db,
      `INSERT INTO "references" (source_id, import_id, title, url, status, is_sample, worlds, tags)
       VALUES ($1,$2,$3,$4,'analysing',$5,$6,$7) RETURNING id`,
      [s.sourceId, s.importId, title, s.inspected?.finalUrl ?? s.input.url ?? s.options.source_url ?? null, s.options.is_sample, s.hints.worlds ?? [], s.hints.tags ?? []]);
    s.referenceId = ref.id;
    await audit(ctx.db, ctx.actor, 'reference.created', 'reference', ref.id, { import_id: s.importId, method: s.method });
    if (s.options.note) {
      await ctx.db.query('INSERT INTO review_events (target_type, target_id, from_status, to_status, actor, note) VALUES ($1,$2,$3,$4,$5,$6)',
        ['reference', ref.id, 'discovered', 'analysing', ctx.actor.id, `Note from the sender: ${s.options.note}`]);
    }
  }
  await ctx.db.query('UPDATE imports SET source_id=$2, reference_id=$3, updated_at=now() WHERE id=$1', [s.importId, s.sourceId, s.referenceId]);
}

async function stageInspect(s: RunState) {
  s.inspected = await s.adapter.inspect(s.ctx, s.input, s.options);
  if (stagesFor(s.method) === CAPTURE_STAGES) await ensureReference(s);
  return {
    title: s.inspected.title ?? null, final_url: s.inspected.finalUrl ?? null, robots: s.inspected.robots, notes: s.inspected.notes,
    links_found: s.inspected.links?.length ?? 0, reference_id: s.referenceId ?? null,
  };
}

async function stageIdentify(s: RunState) {
  const targets = await s.adapter.identifyPages(s.ctx, s.input, s.options, s.inspected!);
  if (!targets.length) throw new DilError('no_pages', 'No pages could be identified for capture', 422);
  s.targets = targets.map((t) => ({ ...t, pageType: t.url ? pageTypeOf(t.url) : undefined }));
  return { pages: s.targets.map((t) => ({ url: t.url ?? null, title: t.title ?? null, page_type: t.pageType ?? null })) };
}

async function putArtifact(s: RunState, kind: string, path: string, body: Buffer | string, mediaType: string, variant?: string, existingKey?: string) {
  const key = existingKey ?? `references/${s.referenceId}/${path}`;
  let size: number;
  let digest: string;
  if (existingKey) {
    const buf = typeof body === 'string' ? Buffer.from(body) : body;
    size = buf.length;
    digest = sha256(buf);
  } else {
    const r = await s.ctx.storage.put(key, body, mediaType);
    size = r.size;
    digest = r.sha256;
  }
  await s.ctx.db.query(
    `INSERT INTO artifacts (owner_type, owner_id, kind, path, media_type, storage_key, size, sha256, variant)
     VALUES ('reference',$1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (owner_type, owner_id, path) DO UPDATE SET kind=EXCLUDED.kind, media_type=EXCLUDED.media_type,
       storage_key=EXCLUDED.storage_key, size=EXCLUDED.size, sha256=EXCLUDED.sha256, variant=EXCLUDED.variant, created_at=now()`,
    [s.referenceId, kind, path, mediaType, key, size, digest, variant ?? null]);
  return key;
}

function summarise(ins: PageInspection) {
  let nodes = 0;
  const walk = (n: any) => { nodes++; for (const c of n.children ?? []) walk(c); };
  walk(ins.root);
  return {
    engine: ins.engine, title: ins.title, lang: ins.lang ?? null, final_url: ins.finalUrl, nodes,
    interactions: ins.interactions.length, browser_verified: ins.interactions.filter((i) => i.method === 'browser-verified').length,
    media_queries: ins.mediaQueries.length, custom_properties: Object.keys(ins.customProperties).length,
    fonts: ins.fonts.map((f) => f.family).slice(0, 20), stylesheets: ins.stylesheets, limitations: ins.limitations, timings: ins.timings,
  };
}

async function stageCapture(s: RunState) {
  const ctx = s.ctx;
  // A retry replaces the pages from the earlier attempt (captures cascade).
  await ctx.db.query('DELETE FROM pages WHERE reference_id=$1', [s.referenceId]);
  await ctx.db.query(`DELETE FROM artifacts WHERE owner_type='reference' AND owner_id=$1 AND path LIKE 'pages/%'`, [s.referenceId]);
  let chosen: ChosenInspector | undefined;
  let currentPage = '';
  const shotKeys: Record<string, string> = {};
  const screenshot = async (vp: string, png: Buffer) => {
    const path = `pages/${currentPage}/${vp}.png`;
    const key = await putArtifact(s, 'screenshot', path, png, 'image/png', vp);
    shotKeys[vp] = key;
    return key;
  };
  const captured: any[] = [];
  const failures: { page: string; error: unknown }[] = [];
  const limitations = new Set<string>();
  let lastFetchAt = 0;
  for (const [i, t] of s.targets!.entries()) {
    await assertNotCancelled(ctx, s.importId);
    const page = await one(ctx.db, 'INSERT INTO pages (reference_id, url, title, ordinal) VALUES ($1,$2,$3,$4) RETURNING id', [s.referenceId, t.url ?? null, t.title ?? null, i]);
    currentPage = page.id;
    try {
      if (t.imageOnly) {
        const buf = await ctx.storage.get(t.imageOnly.key);
        await putArtifact(s, 'screenshot', `pages/${page.id}/upload${t.imageOnly.mediaType === 'image/png' ? '.png' : t.imageOnly.mediaType === 'image/jpeg' ? '.jpg' : '.webp'}`, buf, t.imageOnly.mediaType, 'upload', t.imageOnly.key);
        await ctx.db.query(`INSERT INTO captures (page_id, viewport, width, height, engine, screenshot_key, detail) VALUES ($1,'upload',$2,$3,'upload',$4,$5)`,
          [page.id, t.imageOnly.width ?? 0, t.imageOnly.height ?? 0, t.imageOnly.key, JSON.stringify({ note: 'Screenshot supplied by the importer' })]);
        await ctx.db.query('UPDATE pages SET inspection=$2 WHERE id=$1', [page.id, JSON.stringify({ engine: 'upload', screenshot_only: true, limitations: ['Screenshot only: there is no DOM to inspect.'] })]);
        limitations.add('Screenshot only: there is no DOM to inspect.');
        captured.push({ page: page.id, engine: 'upload', viewports: ['upload'] });
        continue;
      }
      if (t.documentOnly) {
        const buf = await ctx.storage.get(t.documentOnly.key);
        await putArtifact(s, 'document', `pages/${page.id}/document.pdf`, buf, t.documentOnly.mediaType, undefined, t.documentOnly.key);
        await ctx.db.query('UPDATE pages SET inspection=$2 WHERE id=$1', [page.id, JSON.stringify({ engine: 'none', document_only: true, limitations: ['PDF stored as a reference; not rendered or analysed.'] })]);
        limitations.add('PDF stored as a reference; not rendered or analysed.');
        captured.push({ page: page.id, engine: 'none', viewports: [] });
        continue;
      }
      if (!chosen) chosen = await chooseInspector(ctx.config, s.options.engine, screenshot);
      if (t.url && lastFetchAt && ctx.config.capture.politenessMs > 0) {
        const wait = ctx.config.capture.politenessMs - (Date.now() - lastFetchAt);
        if (wait > 0) await sleep(wait);
      }
      for (const k of Object.keys(shotKeys)) delete shotKeys[k];
      lastFetchAt = Date.now();
      const ins = await s.adapter.capture(ctx, t, chosen.inspector, s.options);
      const htmlKey = await putArtifact(s, 'page_snapshot', `pages/${page.id}/snapshot.html`, ins.html, 'text/html');
      if (ins.css) await putArtifact(s, 'page_css', `pages/${page.id}/styles.css`, ins.css, 'text/css');
      await putArtifact(s, 'inspection', `pages/${page.id}/inspection.json`, JSON.stringify(ins), 'application/json');
      const summary = { ...summarise(ins), page_type: t.pageType ?? null, missing_assets: t.missingAssets ?? [] };
      await ctx.db.query('UPDATE pages SET html_key=$2, title=$3, url=coalesce($4, url), inspection=$5 WHERE id=$1',
        [page.id, htmlKey, ins.title, /^https?:/.test(ins.finalUrl) ? ins.finalUrl : null, JSON.stringify(summary)]);
      for (const vp of ins.viewports) {
        await ctx.db.query('INSERT INTO captures (page_id, viewport, width, height, engine, screenshot_key, detail) VALUES ($1,$2,$3,$4,$5,$6,$7)',
          [page.id, vp.name, vp.width, vp.height, ins.engine, vp.screenshotKey ?? null, JSON.stringify({ document_height: vp.documentHeight ?? null, horizontal_overflow: vp.horizontalOverflow ?? null })]);
      }
      for (const l of ins.limitations) limitations.add(l);
      if (t.missingAssets?.length) limitations.add(`Some files referred to by the upload were not in it: ${t.missingAssets.slice(0, 5).join(', ')}`);
      captured.push({ page: page.id, engine: ins.engine, viewports: ins.viewports.map((v) => v.name), screenshots: ins.viewports.filter((v) => v.screenshotKey).length });
    } catch (e) {
      if (e instanceof ImportCancelled) throw e;
      // The start page must work; later pages may fail without sinking the import.
      if (i === 0) throw e;
      await ctx.db.query('DELETE FROM pages WHERE id=$1', [page.id]);
      failures.push({ page: t.url ?? t.title ?? `#${i}`, error: errorJson(e) });
    }
  }
  if (failures.length) s.partial = true;
  const engine = chosen ? chosen.inspector.name : captured[0]?.engine ?? 'none';
  const pageTypes = [...new Set(s.targets!.map((t) => t.pageType).filter(Boolean))] as string[];
  await ctx.db.query(
    `UPDATE "references" SET capture=$2, captured_at=now(), page_types=$3, updated_at=now() WHERE id=$1`,
    [s.referenceId, JSON.stringify({ engine, engine_note: chosen?.note ?? null, pages: captured.length, viewports: s.options.viewports.map((v) => v.name), limitations: [...limitations], failures }), pageTypes]);
  return { engine, engine_note: chosen?.note ?? null, pages: captured, failures };
}

const REUSE_OK = new Set(['granted', 'owned', 'public_licence', 'sample']);

async function stageRights(s: RunState) {
  const ctx = s.ctx;
  const p = { ...s.adapter.getProvenance(s.input, s.options), ...(s.inspected?.provenance ?? {}) };
  const canReuse = s.options.rights.authorised_reuse && REUSE_OK.has(p.permission_status);
  const kept: string[] = [];
  if (s.method === 'upload') {
    const buf = await ctx.storage.get(s.input.upload_key);
    await putArtifact(s, 'original_upload', `upload/${String(s.input.filename).replace(/[^\w.-]+/g, '_').slice(0, 120) || 'file'}`, buf, s.input.media_type, undefined, s.input.upload_key);
    kept.push('the uploaded file (private to curators)');
  }
  if (canReuse && s.method !== 'upload') {
    for (const t of s.targets ?? []) {
      if (!t.url && !t.sourcePath) continue;
      const files = await s.adapter.extract(ctx, t, s.input);
      if (t.url) {
        const slug = new URL(t.url).pathname.replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'home';
        for (const [path, body] of Object.entries(files)) await putArtifact(s, 'original_source', `${path.replace(/index\.html$/, `${slug}.html`)}`, body, 'text/html');
        kept.push(t.url);
      } else {
        for (const [path, body] of Object.entries(files)) await putArtifact(s, 'original_source', `repo/${path}`, body, /\.css$/i.test(path) ? 'text/css' : 'text/html');
        if (Object.keys(files).length) kept.push(t.sourcePath!);
      }
    }
  }
  const reconstruction = canReuse ? 'original_authorised' : 'reference_only';
  const restrictions = [...p.restrictions];
  if (!canReuse) restrictions.push('Original code and assets are not kept or reused; only screenshots and a written design breakdown are kept as visual references.');
  if (s.inspected?.notes.some((n) => /noarchive/.test(n))) restrictions.push('The site asks not to be archived; screenshots stay private to curators.');
  await ctx.db.query(
    `INSERT INTO provenance_records (owner_type, owner_id, source_url, capture_date, import_method, original_author, licence, permission_status,
       asset_ownership, reconstruction_status, attribution, restrictions, updated_at)
     VALUES ('reference',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now())
     ON CONFLICT (owner_type, owner_id) DO UPDATE SET source_url=EXCLUDED.source_url, capture_date=EXCLUDED.capture_date,
       import_method=EXCLUDED.import_method, original_author=EXCLUDED.original_author, licence=EXCLUDED.licence,
       permission_status=EXCLUDED.permission_status, asset_ownership=EXCLUDED.asset_ownership,
       reconstruction_status=EXCLUDED.reconstruction_status, attribution=EXCLUDED.attribution, restrictions=EXCLUDED.restrictions, updated_at=now()`,
    [s.referenceId, p.source_url ?? null, p.capture_date, p.import_method, p.original_author ?? null, p.licence, p.permission_status,
      s.options.rights.owner ?? null, reconstruction, p.attribution ?? null, JSON.stringify(restrictions)]);
  const restricted = p.permission_status === 'not_granted' || restrictions.some((r) => /private to curators/.test(r));
  await ctx.db.query('UPDATE "references" SET restricted=$2 WHERE id=$1', [s.referenceId, restricted]);
  return { permission_status: p.permission_status, licence: p.licence, reconstruction_status: reconstruction, originals_kept: kept, restricted, limitations: s.adapter.getLimitations(s.input, s.options) };
}

async function stageReady(s: RunState) {
  await s.ctx.db.query(`UPDATE "references" SET status='pending_review', updated_at=now() WHERE id=$1`, [s.referenceId]);
  await audit(s.ctx.db, s.ctx.actor, 'reference.pending_review', 'reference', s.referenceId!, { import_id: s.importId });
  return { reference_id: s.referenceId, status: 'pending_review' };
}

async function stageDiscover(s: RunState) {
  const r = await s.adapter.expand!(s.ctx, s.input, s.options);
  (s as any).expanded = r;
  return { found: r.items.length, skipped: r.skipped.slice(0, 200), skipped_count: r.skipped.length };
}

async function stageFanOut(s: RunState) {
  const ctx = s.ctx;
  const { items } = (s as any).expanded as { items: { url: string; title?: string; worlds?: string[]; tags?: string[] }[] };
  const existing = await many(ctx.db, `SELECT id, input->>'url' AS url FROM imports WHERE parent_id=$1`, [s.importId]);
  const have = new Map(existing.map((e) => [normalizeUrl(e.url), e.id]));
  const children: string[] = [];
  for (const item of items) {
    const known = have.get(normalizeUrl(item.url));
    if (known) { children.push(known); continue; }
    const opts = { ...s.options, title: item.title ?? undefined };
    const id = await createImportRow(ctx, 'url', { url: item.url, hints: { worlds: item.worlds, tags: item.tags } }, opts, s.createdBy, s.importId);
    children.push(id);
  }
  return { children };
}

async function stageAnalyse(s: RunState) {
  if (!s.options.analyse) return { skipped: true, reason: 'analysis turned off for this import' };
  const r = await analyseReference(s.ctx, s.referenceId!);
  s.prepared = r.prepared;
  return r.detail;
}

async function stageComponents(s: RunState) {
  if (!s.options.analyse) return { skipped: true, reason: 'analysis turned off for this import' };
  if (!s.options.components) return { skipped: true, reason: 'component extraction turned off for this import' };
  try {
    const r = await buildComponents(s.ctx, s.referenceId!, { sourceType: sourceTypeFor(s.method) });
    return { created: r.created, skipped_sections: r.skipped.length, removed_stale: r.removed_stale, reference_thumbnail: r.reference_thumbnail, limitations: r.limitations };
  } catch (e) {
    if (e instanceof ImportCancelled) throw e;
    // The reference is still worth reviewing without components; a curator can rebuild them later.
    s.partial = true;
    return { created: [], error: errorJson(e) };
  }
}

async function stageAiReview(s: RunState) {
  if (!s.options.analyse) return { skipped: true, reason: 'analysis turned off for this import' };
  return (await reviewReference(s.ctx, s.referenceId!, s.prepared)).detail;
}

const HANDLERS: Record<string, (s: RunState) => Promise<unknown>> = {
  validate: stageValidate, inspect: stageInspect, identify_pages: stageIdentify, capture: stageCapture,
  analyse: stageAnalyse, ai_review: stageAiReview,
  rights: stageRights, components: stageComponents, ready_for_review: stageReady, discover: stageDiscover, fan_out: stageFanOut,
};

// ---------------------------------------------------------------- rows and running

/** Inserts the import, its stage rows and its job. Used by the service and by list imports for their children. */
export async function createImportRow(ctx: Ctx, method: string, input: unknown, options: ImportOptions, createdBy: string, parentId?: string): Promise<string> {
  // A child import lands in its parent's workspace (a database trigger makes sure of it).
  const row = await one(ctx.db, 'INSERT INTO imports (method, input, options, created_by, parent_id, workspace_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
    [method, JSON.stringify(input), JSON.stringify(options), createdBy, parentId ?? null, actorWorkspace(ctx.actor) ?? LIBRARY]);
  const stages = stagesFor(method);
  for (const [i, st] of stages.entries()) await ctx.db.query('INSERT INTO import_stages (import_id, stage, ordinal) VALUES ($1,$2,$3)', [row.id, st, i]);
  await enqueue(ctx.db, IMPORT_JOB, { import_id: row.id }, { maxAttempts: 3 });
  return row.id;
}

export interface RunResult { status: 'completed' | 'partial' | 'failed' | 'cancelled' | 'queued' | 'skipped'; error?: unknown }

/**
 * Runs one import. `finalAttempt` says whether the queue will try again after a failure:
 * on a retryable error with attempts left the import goes back to queued and the error is re-thrown.
 */
export async function runImport(ctx: Ctx, importId: string, opts: { finalAttempt?: boolean } = {}): Promise<RunResult> {
  const imp = await one(ctx.db, 'SELECT * FROM imports WHERE id=$1', [importId]);
  if (!imp) throw new DilError('not_found', `Import ${importId} was not found`, 404);
  if (['completed', 'partial', 'cancelled', 'failed'].includes(imp.status)) return { status: 'skipped' };
  const started = await ctx.db.query(`UPDATE imports SET status='running', attempts=attempts+1, error=NULL, updated_at=now() WHERE id=$1 AND status IN ('queued','running') RETURNING id`, [importId]);
  if (!started.rowCount) return { status: 'skipped' };
  await ctx.db.query(`UPDATE import_stages SET status='pending', started_at=NULL, finished_at=NULL, error=NULL, detail='{}' WHERE import_id=$1`, [importId]);

  const options = importOptions.parse(imp.options ?? {});
  const s: RunState = {
    ctx, importId, method: imp.method, adapter: adapterFor(imp.method), input: { ...imp.input }, options,
    hints: imp.input?.hints ?? {}, partial: false, createdBy: imp.created_by ?? ctx.actor.id,
  };
  delete s.input.hints;
  const stages = stagesFor(imp.method);
  let current = '';
  try {
    for (const st of stages) {
      await assertNotCancelled(ctx, importId);
      current = st;
      await setStage(ctx, importId, st, 'running');
      const detail = await HANDLERS[st](s) as any;
      await setStage(ctx, importId, st, detail?.skipped ? 'skipped' : 'completed', detail ?? {});
    }
    const status = s.partial ? 'partial' : 'completed';
    await ctx.db.query('UPDATE imports SET status=$2, updated_at=now() WHERE id=$1', [importId, status]);
    await audit(ctx.db, ctx.actor, `import.${status}`, 'import', importId, { reference_id: s.referenceId ?? null });
    return { status };
  } catch (e) {
    if (e instanceof ImportCancelled) {
      await ctx.db.query(`UPDATE import_stages SET status='cancelled', finished_at=now() WHERE import_id=$1 AND status IN ('pending','running')`, [importId]);
      if (s.referenceId) await ctx.db.query(`UPDATE "references" SET status='discovered', updated_at=now() WHERE id=$1 AND status='analysing'`, [s.referenceId]);
      return { status: 'cancelled' };
    }
    const err = errorJson(e);
    await setStage(ctx, importId, current, 'failed', undefined, err);
    const retry = isRetryable(e) && !opts.finalAttempt;
    if (retry) {
      await ctx.db.query(`UPDATE imports SET status='queued', error=$2, updated_at=now() WHERE id=$1 AND status <> 'cancelled'`, [importId, JSON.stringify({ ...err, will_retry: true })]);
      if (s.referenceId) await ctx.db.query(`UPDATE "references" SET status='queued', updated_at=now() WHERE id=$1 AND status='analysing'`, [s.referenceId]);
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { retryable: true });
    }
    await ctx.db.query(`UPDATE import_stages SET status='skipped', finished_at=now() WHERE import_id=$1 AND status='pending'`, [importId]);
    await ctx.db.query(`UPDATE imports SET status='failed', error=$2, updated_at=now() WHERE id=$1 AND status <> 'cancelled'`, [importId, JSON.stringify(err)]);
    if (s.referenceId) await ctx.db.query(`UPDATE "references" SET status='discovered', updated_at=now() WHERE id=$1 AND status IN ('analysing','queued')`, [s.referenceId]);
    await audit(ctx.db, ctx.actor, 'import.failed', 'import', importId, { stage: current, error: err });
    return { status: 'failed', error: err };
  }
}
