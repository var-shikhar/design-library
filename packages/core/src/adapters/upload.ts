import * as cheerio from 'cheerio';
import { posix } from 'node:path';
import { DilError } from '../errors.ts';
import { readZip } from './zip.ts';
import type { SourceAdapter } from './types.ts';

/** An uploaded file, already stored. The original bytes never run: HTML is rendered with JavaScript off. */
export interface UploadInput { upload_key: string; filename: string; media_type: string; size: number }

export type UploadKind = 'html' | 'zip' | 'png' | 'jpeg' | 'webp' | 'pdf';

export const UPLOAD_MAX_BYTES = 25_000_000;
const ASSET_INLINE_MAX = 2_000_000;

/** Decides the kind from the bytes themselves, never from the file name alone. */
export function sniffUpload(buf: Buffer, filename = ''): UploadKind {
  if (buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) || buf.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x05, 0x06]))) return 'zip';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  const head = buf.subarray(0, 2048).toString('utf8').replace(/^﻿/, '').trimStart().toLowerCase();
  if (head.startsWith('<!doctype html') || head.startsWith('<html') || (/\.x?html?$/i.test(filename) && head.startsWith('<'))) return 'html';
  throw new DilError('bad_upload', 'Upload an HTML file, a ZIP of a static site, a PNG, JPEG or WebP screenshot, or a PDF', 415);
}

export const MEDIA_TYPES: Record<UploadKind, string> = {
  html: 'text/html', zip: 'application/zip', png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp', pdf: 'application/pdf',
};

/** Width and height from a PNG or JPEG header, when they can be read. */
export function imageSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.subarray(1, 4).toString('latin1') === 'PNG' && buf.length > 24) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let p = 2;
    while (p + 9 < buf.length) {
      if (buf[p] !== 0xff) { p++; continue; }
      const marker = buf[p + 1];
      const len = buf.readUInt16BE(p + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: buf.readUInt16BE(p + 5), width: buf.readUInt16BE(p + 7) };
      p += 2 + len;
    }
  }
  return undefined;
}

const ASSET_TYPES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

function resolveLocal(fromFile: string, ref: string): string | null {
  if (!ref || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) return null; // absolute, protocol-relative, data: or fragment
  const clean = ref.split(/[?#]/)[0];
  const joined = clean.startsWith('/') ? clean.slice(1) : posix.join(posix.dirname(fromFile), clean);
  const norm = posix.normalize(joined);
  return norm.startsWith('..') ? null : norm;
}

function dataUri(path: string, files: Map<string, Buffer>): string | null {
  const buf = files.get(path);
  const type = ASSET_TYPES[posix.extname(path).toLowerCase()];
  if (!buf || !type || buf.length > ASSET_INLINE_MAX) return null;
  return `data:${type};base64,${buf.toString('base64')}`;
}

function inlineCssUrls(css: string, cssPath: string, files: Map<string, Buffer>): string {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, _q, ref) => {
    const local = resolveLocal(cssPath, ref.trim());
    const uri = local ? dataUri(local, files) : null;
    return uri ? `url("${uri}")` : m;
  });
}

/**
 * Makes one HTML file of a static-site upload self-contained: local stylesheets become <style>
 * blocks and local images become data URIs, so the page renders with no network access at all.
 * Scripts are removed later by the inspector's sanitizer and never run.
 */
export function inlineAssets(html: string, htmlPath: string, files: Map<string, Buffer>): { html: string; missing: string[] } {
  const $ = cheerio.load(html);
  const missing: string[] = [];
  $('link[rel~="stylesheet"][href]').each((_i, el) => {
    const href = $(el).attr('href')!;
    const local = resolveLocal(htmlPath, href);
    if (!local) return;
    const css = files.get(local);
    if (!css) { missing.push(local); return; }
    $(el).replaceWith(`<style data-from="${local.replace(/"/g, '')}">${inlineCssUrls(css.toString('utf8'), local, files).replace(/<\/style/gi, '<\\/style')}</style>`);
  });
  $('style').each((_i, el) => {
    if ($(el).attr('data-from')) return;
    $(el).text(inlineCssUrls($(el).text(), htmlPath, files));
  });
  $('img[src], source[src]').each((_i, el) => {
    const local = resolveLocal(htmlPath, $(el).attr('src')!);
    if (!local) return;
    const uri = dataUri(local, files);
    if (uri) $(el).attr('src', uri);
    else missing.push(local);
    $(el).removeAttr('srcset');
  });
  return { html: $.html(), missing: [...new Set(missing)] };
}

/** Puts index.html first, then shallow pages, then the rest. */
export function orderHtmlEntries(names: string[]): string[] {
  const html = names.filter((n) => /\.html?$/i.test(n));
  const depth = (n: string) => n.split('/').length;
  return html.sort((a, b) => {
    const ai = /(^|\/)index\.html?$/i.test(a) ? 0 : 1;
    const bi = /(^|\/)index\.html?$/i.test(b) ? 0 : 1;
    return depth(a) - depth(b) || ai - bi || a.localeCompare(b);
  });
}

export const uploadAdapter: SourceAdapter<UploadInput> = {
  name: 'upload',
  canHandle(input): input is UploadInput {
    return !!input && typeof (input as any).upload_key === 'string';
  },

  async validate(ctx, input) {
    if (!(await ctx.storage.exists(input.upload_key))) throw new DilError('bad_upload', 'The uploaded file is missing from storage', 422);
    const buf = await ctx.storage.get(input.upload_key);
    if (buf.length > UPLOAD_MAX_BYTES) throw new DilError('bad_upload', `Uploads are limited to ${UPLOAD_MAX_BYTES} bytes`, 413);
    const kind = sniffUpload(buf, input.filename);
    return { normalized: { ...input, media_type: MEDIA_TYPES[kind], size: buf.length }, title: input.filename };
  },

  async inspect(ctx, input) {
    const buf = await ctx.storage.get(input.upload_key);
    const kind = sniffUpload(buf, input.filename);
    const notes = [`Uploaded ${kind.toUpperCase()} file "${input.filename.slice(0, 200)}" (${buf.length} bytes)`];
    let title: string | undefined;
    if (kind === 'zip') {
      const files = readZip(buf);
      const pages = orderHtmlEntries([...files.keys()]);
      notes.push(`${files.size} files in the archive, ${pages.length} HTML pages`);
      if (!pages.length) throw new DilError('bad_upload', 'The archive has no HTML pages', 422);
      title = cheerio.load(files.get(pages[0])!.toString('utf8'))('title').first().text().trim() || undefined;
    } else if (kind === 'html') {
      title = cheerio.load(buf.toString('utf8'))('title').first().text().trim() || undefined;
    }
    return { title, robots: { checked: false, allowed: true, detail: 'Not applicable to uploaded files' }, notes };
  },

  async identifyPages(ctx, input, options) {
    const buf = await ctx.storage.get(input.upload_key);
    const kind = sniffUpload(buf, input.filename);
    if (kind === 'html') return [{ html: buf.toString('utf8'), title: input.filename }];
    if (kind === 'png' || kind === 'jpeg' || kind === 'webp') {
      const size = imageSize(buf);
      return [{ imageOnly: { key: input.upload_key, mediaType: MEDIA_TYPES[kind], width: size?.width, height: size?.height }, title: input.filename }];
    }
    if (kind === 'pdf') return [{ documentOnly: { key: input.upload_key, mediaType: MEDIA_TYPES.pdf }, title: input.filename }];
    const files = readZip(buf);
    return orderHtmlEntries([...files.keys()]).slice(0, options.maxPages).map((name) => {
      const { html, missing } = inlineAssets(files.get(name)!.toString('utf8'), name, files);
      return { html, title: name, missingAssets: missing };
    });
  },

  async capture(_ctx, target, inspector, options) {
    return inspector.inspect({ html: target.html!, viewports: options.viewports });
  },

  async extract() {
    // For uploads the original files are the upload itself; the pipeline keeps it as an artifact.
    return {};
  },

  getProvenance(input, options) {
    return {
      import_method: 'upload',
      source_url: options.source_url,
      capture_date: new Date().toISOString(),
      licence: options.rights.licence,
      permission_status: options.is_sample ? 'sample' : options.rights.permission_status,
      original_author: options.rights.original_author,
      attribution: options.rights.attribution ?? `Uploaded file ${input.filename}`,
      restrictions: options.rights.restrictions,
    };
  },

  getLimitations(input) {
    const out = ['Uploaded HTML is rendered with JavaScript switched off and no network access to outside hosts.'];
    if (/\.zip$/i.test(input.filename)) out.push('Only local stylesheets and images in the archive are used; remote assets are not fetched.');
    if (/\.(png|jpe?g|webp)$/i.test(input.filename)) out.push('A screenshot has no DOM, so components and tokens can only be described visually.');
    if (/\.pdf$/i.test(input.filename)) out.push('PDFs are stored as references only; pages are not rendered or analysed.');
    return out;
  },
};

