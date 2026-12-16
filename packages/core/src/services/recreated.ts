import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import type { Ctx } from '../context.ts';
import { audit, requireRole, LIBRARY, actorWorkspace } from '../context.ts';
import { one, tx } from '../db/index.ts';
import { badRequest, DilError } from '../errors.ts';
import { SOURCE_KITS } from '../recreate/sources.ts';
import { detectLicence } from '../adapters/repository.ts';
import { slug } from '../domain/schemas.ts';
import { recreateHtml, cleanStylesheet, PLACEHOLDER_SVG } from '../recreate/html.ts';
import { renderAndShoot, processImage, closeBrowser, BrowserInspector } from '../capture/browser.ts';
import { netPolicy } from '../capture/factory.ts';
import { checkVocabulary, reviewEvent } from './curation.ts';
import { saveSharedStylesheet } from './preview.ts';

/**
 * Our own copy of an openly licensed UI example, kept as a draft component with code.
 *
 * The caller hands over the example's HTML and stylesheet as untrusted text. This service always runs
 * the recreate step itself, so what is stored never holds the source's words, pictures, logos, links or
 * scripts, whoever called it: text becomes lorem ipsum, pictures one neutral placeholder, logos plain
 * shapes, links point nowhere, and scripts and outside files are removed. The markup and classes stay,
 * because the source's licence allows reuse, and the licence, attribution and every change are recorded.
 * The component starts in review and is never approved here.
 */

export const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

const REUSE = ['public_licence', 'granted', 'owned', 'sample'] as const;

export const recreatedInput = z.object({
  name: z.string().trim().min(1).max(200),
  category: slug,
  variation: slug.optional(),
  description: z.string().max(2000).default(''),
  primary_world: slug.optional(),
  worlds: z.array(slug).max(8).default([]),
  tags: z.array(slug).max(30).default([]),
  html: z.string().min(1).max(300_000),
  css: z.string().max(1_000_000).optional(),
  styling: z.enum(['tailwind', 'css']).default('css'),
  requires: z.array(z.object({
    kind: z.enum(['css', 'npm', 'font']),
    name: z.string().max(100),
    version: z.string().max(40).optional(),
  }).strict()).max(10).default([]),
  rights: z.object({
    licence: z.string().trim().min(1).max(200),
    permission_status: z.enum(REUSE),
    attribution: z.string().trim().min(1).max(500),
    original_author: z.string().max(200).optional(),
    source_url: z.string().max(2048).regex(/^https?:\/\//i, 'source_url should be an http or https address'),
  }).strict(),
  source: z.object({
    name: z.string().max(100),
    repository: z.string().max(2048).regex(/^https?:\/\//i).optional(),
    path: z.string().max(300).optional(),
    commit: z.string().max(64).optional(),
  }).strict(),
  /** What the source holds that the copy leaves out, for the record. */
  excluded: z.array(z.string().max(300)).max(20).default([]),
  is_sample: z.boolean().default(false),
}).strict();
export type RecreatedInput = z.infer<typeof recreatedInput>;

export interface RecreatedResult {
  id: string;
  status: 'pending_review' | 'exists';
  previews: string[];
  code_bytes: number;
  changes: string[];
  limitations: string[];
}

/** The markup inside <body>, which is what an agent copies. */
function bodyMarkup(html: string): string {
  const m = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html);
  return (m ? m[1] : html).replace(/\n\s*\n+/g, '\n').trim();
}

/** A page that renders with no network: the stylesheet inline and the placeholder as a data URI. */
export function offlinePage(html: string, css: string): string {
  const placeholder = `data:image/svg+xml;base64,${Buffer.from(PLACEHOLDER_SVG).toString('base64')}`;
  return html
    .replace(/<link rel="stylesheet" href="component\.css">/, () => `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`)
    .replace(/(src|poster)="placeholder\.svg"/g, `$1="${placeholder}"`)
    // Dialogs open with a script, which never runs here, so the picture shows them open.
    .replace(/<dialog(?![^>]*\sopen)/gi, '<dialog open');
}

export async function put(ctx: Ctx, id: string, kind: string, path: string, data: Buffer, mediaType: string, variant: string | null) {
  const key = `components/${id}/${path}`;
  const r = await ctx.storage.put(key, data, mediaType);
  await ctx.db.query(
    `INSERT INTO artifacts (owner_type, owner_id, kind, path, media_type, storage_key, size, sha256, variant)
     VALUES ('component',$1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (owner_type, owner_id, path) DO UPDATE SET kind=EXCLUDED.kind, media_type=EXCLUDED.media_type,
       storage_key=EXCLUDED.storage_key, size=EXCLUDED.size, sha256=EXCLUDED.sha256, variant=EXCLUDED.variant, created_at=now()`,
    [id, kind, path, mediaType, key, r.size, r.sha256, variant]);
  return key;
}

/** Can this server take screenshots? Only with the browser engine and a working Chromium. */
export async function canShoot(ctx: Ctx): Promise<string | null> {
  if (ctx.config.capture.engine === 'static') return 'The browser engine is off on this server, so there are no preview pictures.';
  const ok = await new BrowserInspector({ policy: netPolicy(ctx.config), chromiumPath: ctx.config.capture.chromiumPath }).available();
  return ok.ok ? null : `No preview pictures: ${ok.reason}`;
}

export async function importRecreatedComponent(ctx: Ctx, raw: unknown, opts: { shoot?: boolean } = {}): Promise<RecreatedResult> {
  requireRole(ctx.actor, 'curator');
  const v = recreatedInput.parse(raw);
  await checkVocabulary(ctx.db, { category: v.category, primary_world: v.primary_world, worlds: v.worlds });

  // The same source example is kept once; a second run reports the existing draft.
  const existing = await one(ctx.db,
    `SELECT c.id FROM provenance_records p JOIN components c ON c.id = p.owner_id
      WHERE p.owner_type='component' AND p.source_url=$1 AND c.reconstruction_status='original_authorised' LIMIT 1`, [v.rights.source_url]);
  if (existing) return { id: existing.id, status: 'exists', previews: [], code_bytes: 0, changes: [], limitations: [] };

  const recreated = recreateHtml(v.html, { stylesheet: v.css ? 'component.css' : undefined, title: v.name });
  const cleaned = v.css ? cleanStylesheet(v.css) : { css: '', removed: [] };
  const changes = [...recreated.changes, ...(cleaned.removed.length ? ['removed outside fonts and files from the stylesheet'] : [])];
  const snippet = bodyMarkup(recreated.html);
  if (!snippet) throw badRequest('The example has no markup left after the recreate step');

  const limitations: string[] = [
    'Text is lorem ipsum and pictures are a placeholder, so lengths and image crops are only indicative.',
    'Behaviour that needed the source\'s scripts is not included.',
  ];
  const shots: { name: string; png: Buffer }[] = [];
  const skip = opts.shoot === false ? 'Preview pictures were not requested.' : await canShoot(ctx);
  if (skip) limitations.push(skip);
  else {
    const page = offlinePage(recreated.html, cleaned.css);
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
    version: 'recreated/1',
    summary: v.description || `${v.name}, recreated from ${v.source.name} with placeholder text and pictures.`,
    observed: null, inferred: null,
    recommended: { measurements: {} },
    limitations,
  };
  const manifest = {
    implementation: { frameworks: ['html'], styling: v.styling, entry: { html: 'component.html' }, requires: v.requires, html: snippet },
    source: v.source, changes, excluded: v.excluded,
  };

  const id = await tx(ctx.db, async (c) => {
    const row = await one(c,
      `INSERT INTO components (name, description, category, variation, primary_world, worlds, tags, frameworks, status, reconstruction_status,
         is_sample, manifest, analysis, source_type, workspace_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'{html}','pending_review','original_authorised',$8,$9,$10,'repository',$11) RETURNING id`,
      [v.name, v.description, v.category, v.variation ?? null, v.primary_world ?? null, v.worlds, v.tags, v.is_sample,
        JSON.stringify(manifest), JSON.stringify(analysis), actorWorkspace(ctx.actor) ?? LIBRARY]);
    const cid = row!.id as string;
    for (const d of v.requires) {
      await c.query(`INSERT INTO dependencies (component_id, kind, name, version, required) VALUES ($1,$2,$3,$4,true)`, [cid, d.kind, d.name, d.version ?? null]);
    }
    await c.query(
      `INSERT INTO provenance_records (owner_type, owner_id, source_url, capture_date, import_method, original_author, licence, permission_status,
         reconstruction_status, attribution, restrictions)
       VALUES ('component',$1,$2,now(),'repository',$3,$4,$5,'original_authorised',$6,$7)`,
      [cid, v.rights.source_url, v.rights.original_author ?? null, v.rights.licence, v.rights.permission_status, v.rights.attribution,
        JSON.stringify(v.excluded)]);
    await reviewEvent(c, ctx, 'component', cid, 'discovered', 'pending_review', `Recreated from ${v.source.name}: ${changes.join('; ')}`);
    await audit(c, ctx.actor, 'component.recreated', 'component', cid, { source: v.rights.source_url, licence: v.rights.licence, changes });
    return cid;
  });

  // Files after the row exists: the code an agent copies, and the pictures a reviewer checks.
  await put(ctx, id, 'code', 'component.html', Buffer.from(snippet + '\n'), 'text/html', null);
  const previews: string[] = [];
  for (const s of shots) {
    const img = await processImage(s.png, { maxWidth: 1600, maxHeight: 2400 }, ctx.config.capture.chromiumPath);
    if (!img) continue;
    const ext = img.mediaType === 'image/webp' ? 'webp' : 'png';
    previews.push(await put(ctx, id, 'preview', `preview-${s.name}.${ext}`, img.data, img.mediaType, s.name));
    if (s.name === 'desktop') {
      const th = await processImage(s.png, { maxWidth: 480, maxHeight: 900 }, ctx.config.capture.chromiumPath);
      if (th) {
        const key = await put(ctx, id, 'thumbnail', `thumbnail.${th.mediaType === 'image/webp' ? 'webp' : 'png'}`, th.data, th.mediaType, null);
        await ctx.db.query('UPDATE components SET thumbnail_key=$2 WHERE id=$1', [id, key]);
      }
    }
  }
  return { id, status: 'pending_review', previews, code_bytes: Buffer.byteLength(snippet), changes, limitations };
}

export { closeBrowser };

export interface PilotRun {
  source: string;
  licence_found: string;
  created: { id: string; name: string; previews: number }[];
  existing: { id: string; name: string }[];
  failed: { path: string; error: string }[];
  /** The kit's stylesheet, kept once for live previews: saved, unchanged or none. */
  stylesheet?: 'saved' | 'unchanged' | 'none';
}

/**
 * Copies a kit's pilot list from its files (a repository checkout read into memory). The kit's own
 * licence file must name the licence we expect, or nothing is copied. Every item becomes a draft.
 */
export async function runKitPilot(ctx: Ctx, kitKey: string, files: Map<string, Buffer>, opts: { shoot?: boolean; limit?: number } = {}): Promise<PilotRun> {
  requireRole(ctx.actor, 'curator');
  const kit = SOURCE_KITS[kitKey];
  if (!kit) throw badRequest(`Unknown source kit: ${kitKey}`);
  const found = detectLicence(files);
  if (!found || found.licence.toUpperCase() !== kit.licence.toUpperCase()) {
    throw new DilError('licence_mismatch', `${kit.name}'s licence file should say ${kit.licence}, but it says ${found?.licence ?? 'nothing we recognise'}. Nothing was copied.`, 422);
  }
  const css = kit.stylesheet ? files.get(kit.stylesheet)?.toString('utf8') : undefined;
  const run: PilotRun = { source: kit.name, licence_found: found.licence, created: [], existing: [], failed: [], stylesheet: 'none' };
  // The kit's compiled stylesheet is kept once, so live previews can draw every component without pictures.
  if (css) {
    run.stylesheet = await saveSharedStylesheet(ctx.db, kit.key, cleanStylesheet(css).css,
      { source_url: kit.fileUrl(kit.stylesheet!), licence: kit.licence, attribution: kit.attribution });
  }
  for (const item of kit.pilot.slice(0, opts.limit ?? kit.pilot.length)) {
    const html = files.get(item.path);
    if (!html) { run.failed.push({ path: item.path, error: 'not in the repository' }); continue; }
    try {
      const r = await importRecreatedComponent(ctx, {
        name: item.name, category: item.category, variation: item.variation, tags: item.tags,
        description: `${item.name}, recreated from ${kit.name} with placeholder text, pictures and logos.`,
        primary_world: kit.primary_world, html: html.toString('utf8'), css, styling: kit.styling, requires: kit.requires,
        rights: { licence: kit.licence, permission_status: 'public_licence', attribution: kit.attribution, original_author: kit.original_author, source_url: kit.fileUrl(item.path) },
        source: { name: kit.name, repository: kit.repository, path: item.path },
        excluded: kit.excluded,
      }, { shoot: opts.shoot });
      if (r.status === 'exists') run.existing.push({ id: r.id, name: item.name });
      else run.created.push({ id: r.id, name: item.name, previews: r.previews.length });
    } catch (e) {
      run.failed.push({ path: item.path, error: e instanceof Error ? e.message.slice(0, 200) : String(e) });
    }
  }
  // Point every copied component at the kit's stylesheet, the ones from an earlier run too.
  const ids = [...run.created, ...run.existing].map((x) => x.id);
  if (css && ids.length) {
    await ctx.db.query(
      `UPDATE components SET manifest = jsonb_set(manifest, '{implementation,stylesheet}', to_jsonb($2::text))
        WHERE id = ANY($1) AND manifest ? 'implementation' AND (manifest->'implementation'->>'stylesheet') IS DISTINCT FROM $2`, [ids, kit.key]);
  }
  await audit(ctx.db, ctx.actor, 'kit.pilot', 'source', kit.key, { created: run.created.length, existing: run.existing.length, failed: run.failed.length, stylesheet: run.stylesheet });
  return run;
}

export interface KitStylesRun { kit: string; stylesheet: 'saved' | 'kept' | 'missing_file'; linked: number }

/**
 * Makes sure every component copied from a kit can be drawn as designed. For each kit that ships a
 * bundled stylesheet: store it when none is stored yet (a newer one from a pilot run is kept), then
 * point each component from that kit's repository that has no stylesheet at it. Safe to run on every
 * start: it only fills gaps and never changes a component's code.
 */
export async function ensureKitStyles(ctx: Ctx, dir: URL = new URL('../../kits/', import.meta.url)): Promise<KitStylesRun[]> {
  const runs: KitStylesRun[] = [];
  for (const kit of Object.values(SOURCE_KITS)) {
    if (!kit.bundled) continue;
    const have = await one(ctx.db, 'SELECT 1 AS ok FROM shared_stylesheets WHERE key=$1', [kit.key]);
    let stylesheet: KitStylesRun['stylesheet'] = 'kept';
    if (!have) {
      let css: string;
      try { css = await readFile(new URL(kit.bundled, dir), 'utf8'); } catch { runs.push({ kit: kit.key, stylesheet: 'missing_file', linked: 0 }); continue; }
      await saveSharedStylesheet(ctx.db, kit.key, cleanStylesheet(css).css,
        { source_url: kit.stylesheet ? kit.fileUrl(kit.stylesheet) : kit.repository, licence: kit.licence, attribution: kit.attribution });
      stylesheet = 'saved';
    }
    const r = await ctx.db.query(
      `UPDATE components SET manifest = jsonb_set(manifest, '{implementation,stylesheet}', to_jsonb($1::text))
        WHERE manifest ? 'implementation' AND manifest->'source'->>'repository' = $2
          AND manifest->'implementation'->>'styling' = $3
          AND (manifest->'implementation'->>'stylesheet') IS NULL`, [kit.key, kit.repository, kit.styling]);
    const linked = r.rowCount ?? 0;
    if (stylesheet === 'saved' || linked) await audit(ctx.db, ctx.actor, 'kit.styles', 'source', kit.key, { stylesheet, linked });
    runs.push({ kit: kit.key, stylesheet, linked });
  }
  return runs;
}
