import { createHash } from 'node:crypto';
import type { Ctx } from '../context.ts';
import { LIBRARY } from '../context.ts';
import type { Queryable } from '../db/index.ts';
import { one } from '../db/index.ts';
import { DilError, notFound } from '../errors.ts';
import { PLACEHOLDER_SVG } from '../recreate/html.ts';
import { getComponent } from './components.ts';

/**
 * Live previews: a component's stored code drawn as a page of its own, for a sandboxed frame in the
 * portal. It needs no screenshots and no file storage, so it works on hosts without a browser engine.
 *
 * The page carries no scripts and loads nothing from outside: styles are inlined, pictures are a
 * data: placeholder, and the route that serves it adds a policy that forbids scripts, forms and
 * outside requests, and puts the page in a sandbox even when it is opened on its own.
 */

/**
 * The policy for a preview page. Nothing may run or load except inline styles and data: pictures.
 * The sandbox keeps the page's origin (but never scripts) so the portal can measure how tall the
 * component is and size its frame to fit; with no script able to run, the page itself can do nothing.
 */
export const PREVIEW_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-same-origin";

export async function saveSharedStylesheet(db: Queryable, key: string, css: string, meta: { source_url?: string; licence?: string; attribution?: string }) {
  const sha = createHash('sha256').update(css).digest('hex');
  const r = await one(db,
    `INSERT INTO shared_stylesheets (key, css, sha256, source_url, licence, attribution) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (key) DO UPDATE SET css=EXCLUDED.css, sha256=EXCLUDED.sha256, source_url=EXCLUDED.source_url,
       licence=EXCLUDED.licence, attribution=EXCLUDED.attribution, updated_at=now()
       WHERE shared_stylesheets.sha256 <> EXCLUDED.sha256
     RETURNING key`,
    [key, css, sha, meta.source_url ?? null, meta.licence ?? null, meta.attribution ?? null]);
  return r ? 'saved' : 'unchanged';
}

/** Every class name used in a piece of markup. */
export function classesOf(html: string): Set<string> {
  const out = new Set<string>();
  for (const m of html.matchAll(/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    for (const c of (m[1] ?? m[2] ?? '').split(/\s+/)) if (c) out.add(c);
  }
  return out;
}

/** The index just past the block that opens at `start` (which must be a "{"), or -1. */
function blockEnd(css: string, start: number): number {
  let depth = 0;
  for (let i = start; i < css.length; i++) {
    const ch = css[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '"' || ch === "'") { const j = css.indexOf(ch, i + 1); if (j < 0) return -1; i = j; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return i + 1;
  }
  return -1;
}

const unescape = (s: string) => s.replace(/\\(.)/g, '$1');

/**
 * Drops utility rules whose class the markup never uses, so a frame gets a few kilobytes instead of a
 * kit's whole build. Only the top-level rules inside `@layer utilities` are touched; everything else
 * (theme variables, base styles, @property) is kept. If the stylesheet has a shape it does not expect,
 * it returns the stylesheet unchanged.
 */
export function purgeUtilities(css: string, used: Set<string>): string {
  const at = css.indexOf('@layer utilities{');
  if (at < 0) return css;
  const open = at + '@layer utilities'.length;
  const end = blockEnd(css, open);
  if (end < 0) return css;
  const body = css.slice(open + 1, end - 1);
  const kept: string[] = [];
  let i = 0;
  while (i < body.length) {
    const brace = body.indexOf('{', i);
    if (brace < 0) break;
    const close = blockEnd(body, brace);
    if (close < 0) return css;
    const selector = body.slice(i, brace).trim();
    const rule = body.slice(i, close);
    const first = /\.((?:\\.|[\w-])+)/.exec(selector);
    // Rules without a class (or at-rules) stay; class rules stay when their class is used.
    if (!first || selector.startsWith('@') || used.has(unescape(first[1]!))) kept.push(rule);
    i = close;
  }
  return `${css.slice(0, open)}{${kept.join('')}}${css.slice(end)}`;
}

const page = (body: string, css = '', bodyStyle = 'margin:0') => `<!doctype html><html lang="en"><head><meta charset="utf-8">`
  + `<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Preview</title>`
  + (css ? `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>` : '')
  + `</head><body style="${bodyStyle}">${body}</body></html>`;

/** A background colour from a query string or a manifest: six hex digits only, so it can never carry anything else. */
export function previewBackground(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const m = /^#?([0-9a-fA-F]{6})$/.exec(v.trim());
  return m ? `#${m[1]!.toLowerCase()}` : null;
}

const NOTHING = page('<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f3ef;'
  + 'background-image:repeating-linear-gradient(0deg,transparent 0 79px,#e2dfd8 79px 80px)">'
  + '<p style="font:600 64px/1.1 system-ui,sans-serif;letter-spacing:-0.03em;color:#6f6d67;margin:0;text-align:center">No code to show for this item yet.</p></div>');

/** Keeps unstyled markup readable: pictures and icons at a sensible size, system type. */
const UNSTYLED_GUARD = 'body{font:16px/1.5 system-ui,sans-serif;color:#1f1f1d;padding:16px}'
  + 'img,video{max-width:100%;height:auto}svg{width:1.5em;height:1.5em;max-width:100%}';

/** The preview page for one component, and whether everyone may see it (so it can be cached). */
export async function componentPreview(ctx: Ctx, id: string, opts: { background?: string | null } = {}): Promise<{ html: string; public: boolean }> {
  // A draft reads as missing to someone who may not see it, rather than as forbidden.
  const c: any = await getComponent(ctx, id).catch((e) => {
    throw e instanceof DilError && e.status === 403 ? notFound('Component', id) : e;
  });
  const isPublic = c.status === 'approved' && !c.restricted && (c.workspace_id ?? LIBRARY) === LIBRARY;
  const impl = c.manifest?.implementation;
  if (!impl?.html || typeof impl.html !== 'string') return { html: NOTHING, public: isPublic };
  let css = '';
  if (typeof impl.stylesheet === 'string') {
    const row = await one(ctx.db, 'SELECT css FROM shared_stylesheets WHERE key=$1', [impl.stylesheet]);
    if (row) css = purgeUtilities(row.css, classesOf(impl.html));
  }
  // A kit component whose stylesheet is not stored yet would draw unstyled, with icons stretched to the
  // full width. Keep it readable until the stylesheet arrives.
  if (!css && (typeof impl.stylesheet === 'string' || impl.styling === 'tailwind')) css = UNSTYLED_GUARD;
  const placeholder = `data:image/svg+xml;base64,${Buffer.from(PLACEHOLDER_SVG).toString('base64')}`;
  const body = impl.html
    // Remove anything that could run or load, even though the policy already forbids it.
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(src|poster)="placeholder\.svg"/g, `$1="${placeholder}"`)
    // Dialogs open with a script, which never runs here, so the preview shows them open.
    .replace(/<dialog(?![^>]*\sopen)/gi, '<dialog open');
  // A small element (a button, a toggle) is centred on the background it was designed for, or on the
  // one the person picked. A full section keeps its own layout, with the picked colour behind it.
  const layout = impl.preview?.layout === 'center' ? 'center' : 'page';
  const bg = previewBackground(opts.background) ?? previewBackground(impl.preview?.background);
  if (layout === 'center') {
    return {
      html: page(`<div style="min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:32px">${body}</div>`,
        css, `margin:0;background:${bg ?? '#f5f5f4'}`),
      public: isPublic,
    };
  }
  return { html: page(body, css, bg ? `margin:0;background:${bg}` : 'margin:0'), public: isPublic };
}
