import { DilError } from '../errors.ts';
import { normalizeUrl, safeFetch, validateUrl } from '../security/net.ts';
import { netPolicy } from '../capture/factory.ts';
import { parseBulkCsv, parseBulkJson, parseSitemap, type BulkRow } from './discovery.ts';
import { fetchRobots, pathOf } from './url.ts';
import { robotsAllows } from './robots.ts';
import type { ExpandedItem, ProvenanceInfo, SourceAdapter } from './types.ts';

const BULK_MAX = 200;

const notCapturing = {
  async identifyPages() { return []; },
  async capture(): Promise<never> { throw new DilError('internal', 'List sources expand into child imports and do not capture pages'); },
  async extract() { return {}; },
};

function listProvenance(method: string, url: string | undefined, options: any): ProvenanceInfo {
  return {
    source_url: url, import_method: method, capture_date: new Date().toISOString(), licence: options.rights.licence,
    permission_status: options.is_sample ? 'sample' : options.rights.permission_status, restrictions: options.rights.restrictions,
  };
}

export interface BulkInput { urls?: string[]; csv?: string; json?: string }

/** Turns rows into valid, de-duplicated child items, reporting every row it leaves out and why. */
function checkRows(ctxPolicy: Parameters<typeof validateUrl>[1], rows: BulkRow[], limit: number) {
  const items: ExpandedItem[] = [];
  const skipped: { url: string; reason: string }[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    let norm: string;
    try {
      validateUrl(row.url, ctxPolicy);
      norm = normalizeUrl(row.url);
    } catch (e: any) {
      skipped.push({ url: row.url.slice(0, 300), reason: e.message ?? 'invalid URL' });
      continue;
    }
    if (seen.has(norm)) { skipped.push({ url: row.url, reason: 'Listed twice' }); continue; }
    seen.add(norm);
    if (items.length >= limit) { skipped.push({ url: row.url, reason: `Over the limit of ${limit}` }); continue; }
    items.push({ url: row.url, title: row.title, worlds: row.worlds, tags: row.tags });
  }
  return { items, skipped };
}

export const bulkAdapter: SourceAdapter<BulkInput> = {
  name: 'bulk',
  canHandle(input): input is BulkInput {
    return !!input && (Array.isArray((input as any).urls) || typeof (input as any).csv === 'string' || typeof (input as any).json === 'string');
  },
  async validate(_ctx, input) {
    const rows = [
      ...(input.urls ?? []).map((url) => ({ url })),
      ...(input.csv ? parseBulkCsv(input.csv) : []),
      ...(input.json ? parseBulkJson(input.json) : []),
    ];
    if (!rows.length) throw new DilError('bad_request', 'The list has no URLs');
    return { normalized: input, title: `Bulk list of ${rows.length}` };
  },
  async inspect(_ctx, input) {
    return { robots: { checked: false, allowed: true, detail: 'Checked for each URL in its own import' }, notes: [`${(input.urls?.length ?? 0)} URLs, ${input.csv ? 'a CSV' : 'no CSV'}, ${input.json ? 'a JSON list' : 'no JSON'}`] };
  },
  async expand(ctx, input) {
    const rows = [
      ...(input.urls ?? []).map((url) => ({ url })),
      ...(input.csv ? parseBulkCsv(input.csv) : []),
      ...(input.json ? parseBulkJson(input.json) : []),
    ];
    return checkRows(netPolicy(ctx.config), rows, BULK_MAX);
  },
  ...notCapturing,
  getProvenance(_input, options) { return listProvenance('bulk', undefined, options); },
  getLimitations() { return [`At most ${BULK_MAX} URLs per list. Each URL becomes its own import with its own checks.`]; },
};

export interface SitemapInput { url: string; limit: number }

export const sitemapAdapter: SourceAdapter<SitemapInput> = {
  name: 'sitemap',
  canHandle(input): input is SitemapInput {
    return !!input && typeof (input as any).url === 'string' && /sitemap/i.test((input as any).url);
  },
  async validate(ctx, input) {
    const u = validateUrl(input.url, netPolicy(ctx.config));
    return { normalized: { url: u.toString(), limit: input.limit ?? 20 }, url: normalizeUrl(u.toString()), title: `Sitemap of ${u.host}` };
  },
  async inspect(ctx, input) {
    const robots = ctx.config.capture.respectRobots ? await fetchRobots(ctx, input.url) : undefined;
    return {
      robots: { checked: !!robots, allowed: true, detail: robots?.detail ?? 'robots.txt checks are switched off' },
      robotsTxt: robots?.text,
      notes: [],
    };
  },
  async expand(ctx, input) {
    const policy = netPolicy(ctx.config);
    const host = new URL(input.url).host;
    const urls: string[] = [];
    const queue = [input.url];
    let fetched = 0;
    while (queue.length && fetched < 5 && urls.length < input.limit * 3) {
      const next = queue.shift()!;
      fetched++;
      const res = await safeFetch(next, { ...policy, maxBytes: Math.min(policy.maxBytes, 10_000_000) });
      if (res.status >= 400) throw new DilError('fetch_failed', `The sitemap answered HTTP ${res.status}`, 502);
      const parsed = parseSitemap(res.body.toString('utf8'));
      urls.push(...parsed.urls);
      for (const s of parsed.sitemaps) if (new URL(s, next).host === host) queue.push(new URL(s, next).toString());
    }
    const robots = ctx.config.capture.respectRobots ? (await fetchRobots(ctx, input.url)).text : undefined;
    const skipped: { url: string; reason: string }[] = [];
    const rows: BulkRow[] = [];
    for (const u of urls) {
      let parsed: URL;
      try { parsed = new URL(u); } catch { skipped.push({ url: u.slice(0, 300), reason: 'Not a URL' }); continue; }
      if (parsed.host !== host) { skipped.push({ url: u, reason: 'On another host than the sitemap' }); continue; }
      if (robots && !robotsAllows(robots, pathOf(u))) { skipped.push({ url: u, reason: 'Disallowed by robots.txt' }); continue; }
      rows.push({ url: u });
    }
    const checked = checkRows(policy, rows, input.limit);
    return { items: checked.items, skipped: [...skipped, ...checked.skipped] };
  },
  ...notCapturing,
  getProvenance(input, options) { return listProvenance('sitemap', input.url, options); },
  getLimitations(input) { return [`Only same-host URLs, at most ${input.limit}, are imported. Each one becomes its own import.`]; },
};

/** Declared so the contract is complete; these sources arrive in later milestones and say so plainly. */
function notYet(name: string, milestone: string): SourceAdapter<any> {
  return {
    name,
    canHandle(_input: unknown): _input is any { return false; },
    async validate() { throw new DilError('not_supported', `${name} imports are not available yet (planned for ${milestone})`, 501); },
    async inspect(): Promise<never> { throw new DilError('not_supported', `${name} imports are not available yet`, 501); },
    ...notCapturing,
    getProvenance(_i, options) { return listProvenance(name, undefined, options); },
    getLimitations() { return [`${name} imports are not available yet (planned for ${milestone}).`]; },
  };
}

export const repositoryAdapter = notYet('repository', 'milestone 5, component extraction');
export const apiAdapter = notYet('api', 'a later release: needs an official, authorised API per provider');
