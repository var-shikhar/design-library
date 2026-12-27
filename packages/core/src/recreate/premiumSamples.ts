/**
 * Sample sites by industry: whole example websites (a restaurant, a pub, a car dealer, a law firm…) built from
 * Premium pieces, so an agent sees which pieces and which motion level suit a scenario, and which sections stay
 * plain. Each sample lives in apps/web/public/samples/<id>/ with index.html, thumb.jpg and sample.json:
 *
 *   {"id","title","industry","business","visitor_goal","motion_level":"calm|moderate|bold","why_this_level",
 *    "palette":[hex…],"type","sections":[{"name","purpose","piece":"<premium key>"|null,"patterns":[ids],"how"}],
 *    "avoid":[…],"pieces_used":[keys]}
 *
 * Every sample.json is read and checked once at start: its id must match its folder, every piece key must be a
 * Premium piece and every pattern id a Premium pattern. A folder without sample.json is ignored; a sample that
 * fails the check is left out and named in `errors` (and on stderr), so one bad file never stops the server.
 * Folder names are checked against a strict pattern before any path is built from them.
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { PREMIUM_DEMOS, premiumDemoUrl } from './premiumDemos.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { BUSINESS_NEIGHBOURS, businessGroupsIn } from './premiumBusiness.ts';
import { premiumMotionLeaning, type PremiumMotionLevel } from './premiumMotion.ts';

/** Where the sample sites live in this repository (apps/web/public/samples). */
export const PREMIUM_SAMPLES_DIR = fileURLToPath(new URL('../../../../apps/web/public/samples/', import.meta.url));

const ID = /^[a-z0-9][a-z0-9-]{0,59}$/;
const text = (max: number) => z.string().trim().min(1).max(max);

const SectionSchema = z.object({
  name: text(120),
  purpose: text(600),
  piece: z.string().max(60).nullable(),
  patterns: z.array(z.string().max(60)).max(12).default([]),
  how: text(1200),
});

const SampleSchema = z.object({
  id: z.string().regex(ID, 'id must be lower-case letters, digits and dashes'),
  title: text(160),
  industry: text(80),
  business: text(400),
  visitor_goal: text(400),
  motion_level: z.enum(['calm', 'moderate', 'bold']),
  why_this_level: text(1200),
  palette: z.array(z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'palette colours are hex, e.g. #1f2a44')).min(1).max(16),
  type: text(400),
  sections: z.array(SectionSchema).min(1).max(40),
  avoid: z.array(text(400)).max(30).default([]),
  pieces_used: z.array(z.string().max(60)).max(40).default([]),
  /** The field the sample belongs to (e.g. "law", "salon"), so an agent can see every variant of one field. */
  field: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, 'field is lower-case letters, digits and dashes').optional(),
  /** What sets this variant apart from others in its field, in a few words (e.g. "calm single page"). */
  variant: text(120).optional(),
  /** When to choose this variant over the others in its field. */
  choose_when: text(400).optional(),
  /** The site's pages, first is the home page; each file sits in the sample's folder. Absent means one page. */
  pages: z.array(z.object({
    file: z.string().regex(/^[a-z0-9][a-z0-9-]{0,40}\.html$/, 'a page file is a plain name ending in .html'),
    title: text(80),
    purpose: text(400),
  })).min(1).max(12).optional(),
});

export type PremiumSampleSection = z.infer<typeof SectionSchema>;
export interface PremiumSample extends z.infer<typeof SampleSchema> {
  /** The sample's page, e.g. /samples/law-firm/. */
  url: string;
  /** Its picture, or null when the folder has no thumb.jpg. */
  thumb: string | null;
}

/**
 * Checks one parsed sample.json for the folder it came from. Throws an Error naming every problem; returns the
 * sample with its url and thumb. `pieces_used` also gains any piece a section uses but the list left out.
 */
export function parseSample(raw: unknown, folder: string, opts: { hasThumb?: boolean; hasFile?: (file: string) => boolean } = {}): PremiumSample {
  const r = SampleSchema.safeParse(raw);
  if (!r.success) throw new Error(`samples/${folder}/sample.json: ${r.error.issues.map((i) => `${i.path.join('.') || '(root)'} ${i.message}`).join('; ')}`);
  const s = r.data;
  const problems: string[] = [];
  if (s.id !== folder) problems.push(`id "${s.id}" must match its folder "${folder}"`);
  if (s.pages) {
    if (s.pages[0]!.file !== 'index.html') problems.push('pages must start with index.html');
    if (new Set(s.pages.map((pg) => pg.file)).size !== s.pages.length) problems.push('pages repeat a file');
    for (const pg of s.pages) if (opts.hasFile && !opts.hasFile(pg.file)) problems.push(`pages "${pg.file}" is missing from the folder`);
  }
  const keys = new Set(PREMIUM_DEMOS.map((d) => d.key));
  const pats = new Set(PREMIUM_PATTERNS.map((p) => p.id));
  s.sections.forEach((sec, i) => {
    if (sec.piece !== null && !keys.has(sec.piece)) problems.push(`sections.${i}.piece "${sec.piece}" is not a Premium piece`);
    for (const p of sec.patterns) if (!pats.has(p)) problems.push(`sections.${i}.patterns "${p}" is not a Premium pattern`);
  });
  for (const k of s.pieces_used) if (!keys.has(k)) problems.push(`pieces_used "${k}" is not a Premium piece`);
  if (problems.length) throw new Error(`samples/${folder}/sample.json: ${problems.join('; ')}`);
  const used = [...new Set([...s.pieces_used, ...s.sections.map((x) => x.piece).filter((k): k is string => !!k)])];
  return { ...s, pieces_used: used, url: `/samples/${s.id}/`, thumb: opts.hasThumb ? `/samples/${s.id}/thumb.jpg` : null };
}

export interface SampleLoad { samples: PremiumSample[]; errors: string[]; dir: string }

/** Reads and checks every sample under `dir` (default apps/web/public/samples). A missing folder gives empty lists. */
export function loadPremiumSamples(dir: string = PREMIUM_SAMPLES_DIR): SampleLoad {
  const out: SampleLoad = { samples: [], errors: [], dir };
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (!ID.test(name)) continue; // only plain folder names; never a path built from anything else
    const folder = join(dir, name);
    try { if (!statSync(folder).isDirectory()) continue; } catch { continue; }
    const file = join(folder, 'sample.json');
    if (!existsSync(file)) continue;
    try {
      if (!existsSync(join(folder, 'index.html'))) throw new Error(`samples/${name}: index.html is missing`);
      const raw = JSON.parse(readFileSync(file, 'utf8'));
      out.samples.push(parseSample(raw, name, { hasThumb: existsSync(join(folder, 'thumb.jpg')), hasFile: (f) => existsSync(join(folder, f)) }));
    } catch (e) {
      out.errors.push(e instanceof SyntaxError ? `samples/${name}/sample.json: not valid JSON (${e.message})` : (e as Error).message);
    }
  }
  return out;
}

let current: SampleLoad | null = null;

/** Point the library at another samples folder (tests do this with a fixture); the next read loads it. */
export function usePremiumSamplesDir(dir?: string): SampleLoad {
  current = loadPremiumSamples(dir);
  for (const e of current.errors) process.stderr.write(`[premium samples] left out: ${e}\n`);
  return current;
}

/** The samples, loaded once from the current folder. */
export function premiumSamples(): PremiumSample[] {
  return (current ?? usePremiumSamplesDir()).samples;
}

/** The folder the current samples come from (for serving a sample's own page). */
export const premiumSamplesDir = (): string => (current ?? usePremiumSamplesDir()).dir;

export const premiumSampleById = (id: string): PremiumSample | undefined => (ID.test(id) ? premiumSamples().find((s) => s.id === id) : undefined);

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1).map((w) => (w.endsWith('ies') ? `${w.slice(0, -3)}y` : /[^s]s$/.test(w) ? w.slice(0, -1) : w));
// Generic place words ("yoga studio", "medical centre", "law firm") say nothing about the field, so they never decide a match.
const SKIP = new Set(['an', 'the', 'and', 'for', 'of', 'a', 'website', 'site', 'web', 'page', 'sample', 'design', 'my', 'our', 'studio', 'centre', 'center', 'practice', 'firm', 'company', 'house', 'place', 'local', 'small']);

/** How well a sample fits a few words about a business: industry counts most, then title, id and business. */
export function sampleMatchScore(s: PremiumSample, query: string): number {
  const q = words(query).filter((w) => !SKIP.has(w));
  if (!q.length) return 0;
  const strong = new Set([...words(s.industry), ...words(s.id.replace(/-/g, ' '))]);
  const mid = new Set(words(s.title));
  const weak = words(`${s.business} ${s.visitor_goal}`).join(' ');
  let score = 0;
  for (const w of q) {
    if (strong.has(w)) score += 5;
    else if (mid.has(w)) score += 3;
    else if (w.length >= 3 && weak.includes(w)) score += 1;
  }
  return score;
}

/** Samples that fit an industry word, best first; every sample when the word is empty. */
export function findPremiumSamples(industry?: string): PremiumSample[] {
  const all = premiumSamples();
  if (!industry?.trim()) return all;
  return all.map((s) => ({ s, n: sampleMatchScore(s, industry) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.s);
}

/** One sample with how well it fits a brief, and why, in plain words. */
export interface RankedSample { sample: PremiumSample; score: number; fit: 'industry' | 'kin' | 'motion' | 'none'; reason: string }

/** The motion level a kind of business usually wants, for when the brief's words set none. */
const GROUP_LEVEL: Record<string, PremiumMotionLevel> = { law: 'calm', finance: 'calm', health: 'calm', public: 'calm', corporate: 'calm', nonprofit: 'calm', education: 'calm', wellness: 'calm',
  food: 'moderate', travel: 'moderate', retail: 'moderate', property: 'moderate', creative: 'moderate', tech: 'moderate',
  nightlife: 'bold', music: 'bold', games: 'bold', fashion: 'bold', launch: 'bold', auto: 'bold' };

/**
 * Every sample ranked by how well it fits a brief, closest first. Industry fit comes before motion: the words of the
 * industry itself, then the same kind of business (a festival and a pub's live music), then a close kind (a music
 * festival is nearer to a pub than to a car launch), and only then the same motion level as a tie-breaker.
 */
export function rankPremiumSamples(query: string, opts: { leaning?: PremiumMotionLevel | null } = {}): RankedSample[] {
  const asked = businessGroupsIn(query);
  const leaning = opts.leaning ?? premiumMotionLeaning(query) ?? (asked.length ? GROUP_LEVEL[asked[0]!] ?? null : null);
  return premiumSamples().map((s): RankedSample => {
    // The kind of business comes from the sample's field, industry, id and title, not its longer business text,
    // where passing words (insurers, public health) would give it kinds it is not.
    const own = businessGroupsIn(`${s.field ?? ''} ${s.industry} ${s.id.replace(/-/g, ' ')} ${s.title}`);
    const words = sampleMatchScore(s, query);
    const same = asked.filter((g) => own.includes(g));
    const kin = asked.flatMap((g) => (BUSINESS_NEIGHBOURS[g] ?? []).map((n, i) => ({ g, n, i }))).filter((x) => own.includes(x.n));
    const level = leaning && s.motion_level === leaning ? 3 : 0;
    const score = words * 10 + (same.length ? 20 : 0) + (kin.length ? 8 - Math.min(...kin.map((x) => x.i)) : 0) + level;
    const why: string[] = [];
    let fit: RankedSample['fit'] = 'none';
    if (words >= 5) { fit = 'industry'; why.push(`its industry (${s.industry}) matches the brief`); }
    else if (same.length) { fit = 'industry'; why.push(`the same kind of business (${same.join(', ')})`); }
    else if (kin.length) { fit = 'kin'; const k = kin.sort((a, b) => a.i - b.i)[0]!; why.push(`no sample for ${k.g} yet; ${s.industry} is the closest kind of business (${k.g} is near ${k.n})`); }
    else if (words) { fit = 'kin'; why.push('some words of the brief appear in its business'); }
    if (level) { if (fit === 'none') fit = 'motion'; why.push(`the same motion level (${s.motion_level})`); }
    if (fit === 'none') why.push(`no industry fit; motion level ${s.motion_level}`);
    return { sample: s, score, fit, reason: `${why.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) };
  }).sort((a, b) => b.score - a.score || a.sample.id.localeCompare(b.sample.id));
}

/** A sample's short form for lists. */
export function sampleSummary(s: PremiumSample, origin = '') {
  const o = origin.replace(/\/+$/, '');
  return { id: s.id, title: s.title, industry: s.industry, field: s.field ?? null, variant: s.variant ?? null, choose_when: s.choose_when ?? null,
    pages: (s.pages ?? [{ file: 'index.html', title: 'Home', purpose: 'The whole site on one page.' }]).map((pg) => ({ ...pg, url: `${o}${s.url}${pg.file === 'index.html' ? '' : pg.file}` })),
    motion_level: s.motion_level, visitor_goal: s.visitor_goal, pieces_used: s.pieces_used,
    url: `${o}${s.url}`, thumb: s.thumb ? `${o}${s.thumb}` : null, detail_url: `${o}/api/v1/premium/samples/${s.id}` };
}

/** A sample in full, with each section's piece linked to its page and its Copy for AI context. */
export function sampleDetail(s: PremiumSample, origin = '') {
  const o = origin.replace(/\/+$/, '');
  const piece = (key: string) => {
    const d = PREMIUM_DEMOS.find((x) => x.key === key)!;
    return { key, title: d.title, url: `${o}${premiumDemoUrl(key)}`, context_url: `${o}/api/v1/premium/${key}/context` };
  };
  return {
    ...s, url: `${o}${s.url}`, thumb: s.thumb ? `${o}${s.thumb}` : null,
    sections: s.sections.map((sec) => ({ ...sec, piece_detail: sec.piece ? piece(sec.piece) : null })),
    pieces: s.pieces_used.map(piece),
  };
}
