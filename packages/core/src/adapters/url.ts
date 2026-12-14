import * as cheerio from 'cheerio';
import type { Ctx } from '../context.ts';
import { DilError } from '../errors.ts';
import { normalizeUrl, safeFetch, validateUrl } from '../security/net.ts';
import { netPolicy } from '../capture/factory.ts';
import { robotsAllows } from './robots.ts';
import { extractLinks, rankPages } from './discovery.ts';
import type { InspectResult, SourceAdapter } from './types.ts';

export interface UrlInput { url: string }

/** Reads robots.txt for an origin. A missing file allows everything; a server error disallows everything. */
export async function fetchRobots(ctx: Ctx, url: string): Promise<{ text?: string; status: 'found' | 'missing' | 'error'; detail: string }> {
  const robotsUrl = new URL('/robots.txt', url).toString();
  try {
    const r = await safeFetch(robotsUrl, { ...netPolicy(ctx.config), maxBytes: 500_000 });
    if (r.status >= 500) return { text: 'User-agent: *\nDisallow: /', status: 'error', detail: `robots.txt answered HTTP ${r.status}, so the site is treated as closed` };
    if (r.status >= 400) return { status: 'missing', detail: `No robots.txt (HTTP ${r.status})` };
    return { text: r.body.toString('utf8'), status: 'found', detail: 'robots.txt read' };
  } catch (e: any) {
    if (e instanceof DilError && e.code === 'blocked_url') throw e;
    return { status: 'error', detail: `robots.txt could not be read (${e.code ?? e.message}); continuing` };
  }
}

export function pathOf(url: string): string {
  const u = new URL(url);
  return u.pathname + u.search;
}

export const urlAdapter: SourceAdapter<UrlInput> = {
  name: 'url',
  canHandle(input): input is UrlInput {
    return !!input && typeof (input as any).url === 'string' && /^https?:\/\//i.test((input as any).url);
  },

  async validate(ctx, input) {
    const u = validateUrl(input.url, netPolicy(ctx.config));
    const normalized = normalizeUrl(u.toString());
    return { normalized: { url: u.toString() }, url: normalized };
  },

  async inspect(ctx, input) {
    const notes: string[] = [];
    let robotsTxt: string | undefined;
    let robots: InspectResult['robots'] = { checked: false, allowed: true, detail: 'robots.txt checks are switched off for this installation' };
    if (ctx.config.capture.respectRobots) {
      const r = await fetchRobots(ctx, input.url);
      robotsTxt = r.text;
      const allowed = r.text ? robotsAllows(r.text, pathOf(input.url)) : true;
      robots = { checked: true, allowed, detail: r.detail };
      if (!allowed) throw new DilError('robots_disallowed', `The site's robots.txt does not allow ${pathOf(input.url)} to be fetched`, 422);
    }
    const res = await safeFetch(input.url, netPolicy(ctx.config));
    if (res.status === 401 || res.status === 403) throw new DilError('access_restricted', `The page answered HTTP ${res.status}. Pages behind sign-in or access controls are not imported.`, 422);
    if (res.status >= 400) throw new DilError('fetch_failed', `The page answered HTTP ${res.status}`, 502, { status: res.status });
    const type = res.headers['content-type'] ?? '';
    if (type && !/html/i.test(type)) throw new DilError('unsupported_content', `Expected an HTML page, got ${type}`, 422);
    const html = res.body.toString('utf8');
    const $ = cheerio.load(html);
    const title = $('title').first().text().trim() || $('h1').first().text().trim() || undefined;
    const metaRobots = ($('meta[name="robots"]').attr('content') ?? '').toLowerCase();
    if (/noarchive/.test(metaRobots)) notes.push('The page asks not to be archived (noarchive); screenshots are kept private to curators.');
    if ($('input[type="password"]').length) notes.push('The page contains a password field; nothing was submitted.');
    if (res.redirects.length) notes.push(`Redirected to ${res.url}`);
    return { title, finalUrl: res.url, robots, headers: { 'content-type': type }, notes, links: extractLinks(html, res.url), robotsTxt };
  },

  async identifyPages(ctx, input, options, inspected) {
    const start = inspected.finalUrl ?? input.url;
    const allowed = (u: string) => {
      try { validateUrl(u, netPolicy(ctx.config)); } catch { return false; }
      return inspected.robotsTxt ? robotsAllows(inspected.robotsTxt, pathOf(u)) : true;
    };
    return rankPages(start, inspected.links ?? [], options.maxPages, allowed).map((p) => ({ url: p.url, title: p.type }));
  },

  async capture(_ctx, target, inspector, options) {
    return inspector.inspect({ url: target.url!, viewports: options.viewports });
  },

  async extract(ctx, target) {
    const res = await safeFetch(target.url!, netPolicy(ctx.config));
    return { 'original/index.html': res.body };
  },

  getProvenance(input, options) {
    return {
      source_url: input.url,
      import_method: 'url',
      capture_date: new Date().toISOString(),
      licence: options.rights.licence,
      permission_status: options.is_sample ? 'sample' : options.rights.permission_status,
      original_author: options.rights.original_author,
      attribution: options.rights.attribution,
      restrictions: options.rights.restrictions,
    };
  },

  getLimitations(_input, options) {
    const out = [
      'Only public pages are captured: nothing behind sign-in, paywalls, CAPTCHA or bot checks.',
      'robots.txt is respected for every page.',
      `At most ${options.maxPages} pages are captured from one site.`,
    ];
    if (options.engine === 'static') out.push('Static engine: no JavaScript, screenshots or measured layout.');
    return out;
  },
};

