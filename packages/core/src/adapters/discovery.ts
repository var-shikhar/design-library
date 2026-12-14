import * as cheerio from 'cheerio';
import { badRequest } from '../errors.ts';
import { normalizeUrl } from '../security/net.ts';

/** Same-origin page links from an HTML document, without fragments, in document order. */
export function extractLinks(html: string, base: string): string[] {
  const $ = cheerio.load(html);
  const origin = new URL(base).origin;
  const out = new Set<string>();
  $('a[href]').each((_i, el) => {
    try {
      const u = new URL($(el).attr('href')!, base);
      u.hash = '';
      if (u.origin === origin) out.add(u.toString());
    } catch { /* ignore malformed hrefs */ }
  });
  return [...out];
}

const SKIP_EXT = /\.(pdf|zip|gz|jpe?g|png|gif|webp|avif|svg|ico|mp4|webm|mp3|wav|css|js|json|xml|txt|woff2?|ttf|otf|docx?|xlsx?|pptx?)$/i;
/** Pages behind sign-in or that change state are never captured. */
const SKIP_PATH = /(^|\/)(sign-?in|log-?in|log-?out|sign-?out|sign-?up|register|account|cart|checkout|basket|admin|wp-admin|auth|oauth|password|reset)(\/|$)/i;
/** Page kinds that usually show a site's design range, best first. */
const PREFERRED: [RegExp, string][] = [
  [/(^|\/)(pricing|plans)(\/|$)/i, 'pricing'],
  [/(^|\/)(products?|features?|platform|solutions?)(\/|$)/i, 'product'],
  [/(^|\/)(about|studio|company|team|people|barristers)(\/|$)/i, 'about'],
  [/(^|\/)(work|projects?|case-studies|portfolio|practice-areas)(\/|$)/i, 'portfolio'],
  [/(^|\/)(docs?|documentation|guides?)(\/|$)/i, 'docs'],
  [/(^|\/)(blog|journal|news|articles?)(\/|$)/i, 'editorial'],
  [/(^|\/)(contact)(\/|$)/i, 'contact'],
];

export function pageTypeOf(url: string): string {
  const path = new URL(url).pathname;
  if (path === '/' || path === '') return 'home';
  for (const [re, kind] of PREFERRED) if (re.test(path)) return kind;
  return 'other';
}

/**
 * Chooses up to `max` pages: the start page first, then one page per preferred kind (shallow paths
 * first), then other shallow pages. Assets, sign-in and account pages are left out.
 */
export function rankPages(start: string, links: string[], max: number, allowed: (url: string) => boolean = () => true): { url: string; type: string; reason: string }[] {
  const startNorm = normalizeUrl(start);
  const chosen: { url: string; type: string; reason: string }[] = [{ url: start, type: pageTypeOf(start), reason: 'start page' }];
  const seen = new Set([startNorm]);
  const candidates = links
    .map((l) => { try { return { url: l, norm: normalizeUrl(l) }; } catch { return null; } })
    .filter((c): c is { url: string; norm: string } => !!c)
    .filter((c) => {
      const u = new URL(c.url);
      return !SKIP_EXT.test(u.pathname) && !SKIP_PATH.test(u.pathname) && u.search.length < 60;
    });
  const depth = (u: string) => new URL(u).pathname.split('/').filter(Boolean).length;
  const usedTypes = new Set<string>([pageTypeOf(start)]);
  const ordered = [...candidates].sort((a, b) => depth(a.url) - depth(b.url));
  for (const pass of ['preferred', 'other'] as const) {
    for (const c of ordered) {
      if (chosen.length >= max) return chosen;
      if (seen.has(c.norm)) continue;
      const type = pageTypeOf(c.url);
      if (pass === 'preferred' && (type === 'other' || usedTypes.has(type))) continue;
      if (!allowed(c.url)) { seen.add(c.norm); continue; }
      seen.add(c.norm);
      usedTypes.add(type);
      chosen.push({ url: c.url, type, reason: pass === 'preferred' ? `first ${type} page` : 'shallow same-site page' });
    }
  }
  return chosen;
}

/** Reads <loc> entries from a sitemap or sitemap index. */
export function parseSitemap(xml: string): { urls: string[]; sitemaps: string[] } {
  const $ = cheerio.load(xml, { xml: true });
  const urls: string[] = [];
  const sitemaps: string[] = [];
  $('urlset > url > loc').each((_i, el) => { urls.push($(el).text().trim()); });
  $('sitemapindex > sitemap > loc').each((_i, el) => { sitemaps.push($(el).text().trim()); });
  return { urls: urls.filter(Boolean), sitemaps: sitemaps.filter(Boolean) };
}

export interface BulkRow { url: string; title?: string; worlds?: string[]; tags?: string[] }

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const listOf = (v: unknown): string[] | undefined => {
  if (Array.isArray(v)) return v.map(String).map((s) => s.trim()).filter(Boolean);
  if (typeof v === 'string' && v.trim()) return v.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
  return undefined;
};

/** CSV with a header row (url required; title, worlds, tags optional; lists split on ; or |). */
export function parseBulkCsv(csv: string): BulkRow[] {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  if (!lines.length) return [];
  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = header.includes('url');
  const col = (name: string) => header.indexOf(name);
  return (hasHeader ? lines.slice(1) : lines).map((line, i) => {
    const cells = splitCsvLine(line);
    const url = hasHeader ? cells[col('url')] : cells[0];
    if (!url) throw badRequest(`Row ${i + (hasHeader ? 2 : 1)} has no URL`);
    return {
      url,
      title: hasHeader && col('title') >= 0 ? cells[col('title')] || undefined : undefined,
      worlds: hasHeader && col('worlds') >= 0 ? listOf(cells[col('worlds')]) : undefined,
      tags: hasHeader && col('tags') >= 0 ? listOf(cells[col('tags')]) : undefined,
    };
  });
}

/** JSON: an array of URL strings or of objects with url and optional title, worlds and tags. */
export function parseBulkJson(json: string): BulkRow[] {
  let data: unknown;
  try { data = JSON.parse(json); } catch { throw badRequest('The JSON could not be parsed'); }
  if (!Array.isArray(data)) throw badRequest('The JSON must be an array');
  return data.map((item, i) => {
    if (typeof item === 'string') return { url: item };
    if (item && typeof item === 'object' && typeof (item as any).url === 'string') {
      const o = item as Record<string, unknown>;
      return { url: String(o.url), title: typeof o.title === 'string' ? o.title : undefined, worlds: listOf(o.worlds), tags: listOf(o.tags) };
    }
    throw badRequest(`Item ${i + 1} needs a url`);
  });
}
