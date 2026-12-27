/**
 * Premium search: find the pieces that really fit a need, say how many there are, and say so plainly when none do.
 *
 * How a query is read:
 * 1. Phrases and words that name a type ("cards", "pricing", "before and after") or a canonical section ("team",
 *    "timetable", "get in touch") become concepts. Other content words become concepts too and must be found in a
 *    piece's own strong text. Words that only name a business (law, dentist, pub, festival…) are context: they set
 *    the motion leaning and can match what a piece is for (use_for), but never make a piece match on their own.
 *    Filler (website, design, nice, family…) and trigger words (scroll, click, drag, hover) only rank.
 * 2. The head of the query is the part before the first "for", "with", "of"…: "card design for a product list" asks
 *    for cards, and "a product list" only ranks them. With no content word in the head, the rest is the head.
 * 3. Strong evidence: a piece's types (main type counts most), its canonical sections (first counts most), and the
 *    query words in its title, keywords or own section names. Weak evidence: its summary, use_for sentence,
 *    interaction line and pattern keywords. A piece counts toward `total` only with strong evidence for the head.
 *    Weak-only pieces come after the strong ones, marked `weak: true`, and only when the strong ones fit in one page.
 * 4. A query that names only a business ("website for a family dental clinic", "music festival") answers with the
 *    pieces whose use_for or keywords name that kind of business, at a fitting motion level; when fewer than five
 *    do, every piece of the fitting level counts (calm for a clinic, bold for a pub).
 * 5. When few or no pieces fit, `suggest` names the nearest type, section and motion filters and the closest sample
 *    site, and `more` says it in a sentence.
 */

import { PREMIUM_DEMOS, PREMIUM_GUIDE, premiumDemoUrl, type PremiumTrigger } from './premiumDemos.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { PREMIUM_TYPES, findPremiumType, premiumTypeIndex, premiumTypesOf } from './premiumTypes.ts';
import { MOTION_CONTEXT, findPremiumMotion, premiumMotionLeaning, premiumMotionOf, premiumMotionPick, premiumMotionRank, type PremiumMotionLevel } from './premiumMotion.ts';
import { PREMIUM_SECTIONS, findPremiumSection, premiumSectionIndex, premiumSectionsOf } from './premiumSections.ts';
import { findPremiumSamples, premiumSamples } from './premiumSamples.ts';

export interface PremiumSearchOptions { trigger?: string; section?: string; phone?: string; pattern?: string; type?: string; motion?: string; limit?: number; offset?: number }

/** What to try when few or no pieces fit: the nearest filters and sample, and the same in one sentence. */
export interface PremiumSuggest {
  text: string;
  types: { id: string; name: string; count: number }[];
  sections: { id: string; name: string; count: number }[];
  motion: PremiumMotionLevel | null;
  sample: { id: string; title: string; industry: string; url: string } | null;
}

/** Paging facts that come with every search: how many pieces fit in all, how many are in this answer, and how to get the rest. */
export interface PremiumPageInfo {
  /** How many pieces really fit (strong evidence for the main words, or the filters alone). Weak matches are not counted. */
  total: number;
  /** How many items are in this answer, weak ones included. */
  shown: number;
  /** How many of the shown items are weak matches (only when the strong ones fit in one page). */
  weak_shown: number;
  offset: number;
  next_offset: number | null;
  /** A plain hint on how to get the rest, or what to try when few or none fit. */
  more: string;
  /** The types the query words asked for (e.g. "card design" asks for card). */
  types_asked: string[];
  /** The canonical sections the query words asked for (e.g. "timetable" asks for schedule). */
  sections_asked: string[];
  /** The motion level the query's business leans to (calm for "law firm", bold for "pub night"), or null. */
  motion_asked: 'calm' | 'bold' | null;
  /** Content words no piece has in its strong text; they were left out of the match. */
  unmatched_words: string[];
  /** The nearest filters and sample when few (under 3) or none fit, or when no fitting piece has the motion level asked; else null. */
  suggest: PremiumSuggest | null;
}

// ---------------------------------------------------------------------------------------------------------------
// Words

const STOP = new Set(['a', 'an', 'i', 'of', 'to', 'in', 'on', 'my', 'we', 'it', 'is', 'be', 'or', 'me', 'us', 'the', 'and', 'for', 'with', 'that', 'this', 'which',
  'where', 'want', 'need', 'needs', 'something', 'like', 'some', 'any', 'can', 'you', 'our', 'your', 'their', 'show', 'shows', 'showing', 'make', 'build', 'create',
  'looking', 'find', 'get', 'use', 'using', 'from', 'by', 'as', 'at', 'into', 'about', 'should', 'would', 'will', 'has', 'have', 'its', 'are', 'there', 'one', 'all']);
/** Words that say nothing about which piece: the medium, generic praise, the size of the business. */
const FILLER = new Set(['website', 'websites', 'site', 'sites', 'web', 'page', 'pages', 'homepage', 'home', 'design', 'designs', 'designed', 'ui', 'ux', 'component', 'components',
  'section', 'sections', 'effect', 'effects', 'animation', 'animations', 'animated', 'motion', 'interactive', 'interaction', 'element', 'elements', 'block', 'blocks',
  'layout', 'idea', 'ideas', 'nice', 'cool', 'modern', 'premium', 'beautiful', 'clean', 'simple', 'elegant', 'fancy', 'best', 'good', 'great', 'unique', 'new', 'family',
  'local', 'small', 'big', 'little', 'firm', 'firms', 'night', 'nights', 'office', 'offices', 'practice', 'company', 'companies', 'business', 'businesses', 'brand',
  'brands', 'service', 'online', 'professional', 'part', 'thing', 'things', 'kind', 'type', 'style', 'look', 'feel', 'way']);
/** Trigger words: they rank pieces with that trigger first but never decide what fits. */
const TRIGGER_WORDS: Record<string, PremiumTrigger> = { scroll: 'scroll', scrolling: 'scroll', scrolls: 'scroll', click: 'click', clicks: 'click', clicking: 'click', tap: 'click',
  drag: 'drag', dragging: 'drag', hover: 'cursor', hovering: 'cursor' };
/** Words that split the head of a query from what qualifies it. */
const SPLIT = new Set(['for', 'with', 'of', 'in', 'on', 'to', 'that', 'which', 'where', 'featuring', 'showing', 'like', 'from']);

/**
 * Kinds of business, for matching what a piece is for. A query word in a group is context, not a concept; a piece
 * whose use_for, keywords, title or section names hold any word of that group fits the business.
 */
export const BUSINESS_GROUPS: Record<string, string[]> = {
  law: ['law', 'lawyer', 'legal', 'attorney', 'solicitor', 'notary', 'barrister', 'court'],
  finance: ['accountant', 'accounting', 'tax', 'finance', 'financial', 'bank', 'banking', 'insurance', 'insurer', 'fintech', 'investment', 'wealth'],
  health: ['clinic', 'doctor', 'dentist', 'dental', 'medical', 'hospital', 'healthcare', 'health', 'pharmacy', 'therapy', 'therapist', 'physio'],
  public: ['government', 'council', 'public service', 'civic'],
  corporate: ['corporate', 'b2b', 'enterprise', 'consulting', 'consultancy', 'saas'],
  nonprofit: ['nonprofit', 'charity', 'ngo'],
  nightlife: ['pub', 'bar', 'club', 'nightclub', 'nightlife', 'night out', 'party', 'cocktail', 'brewery', 'drinks'],
  music: ['music', 'musician', 'band', 'gig', 'concert', 'dj', 'rave', 'festival', 'audio', 'event', 'events'],
  games: ['games', 'gaming', 'esports'],
  launch: ['launch'],
  food: ['restaurant', 'cafe', 'coffee', 'food', 'bakery', 'bistro', 'dining', 'chef', 'kitchen', 'eatery'],
  travel: ['hotel', 'travel', 'resort', 'tourism', 'hospitality'],
  retail: ['retail', 'boutique', 'shop', 'store'],
  fashion: ['fashion', 'clothing', 'apparel', 'beauty', 'cosmetics', 'jewellery', 'jewelry'],
  auto: ['automobile', 'automotive', 'car', 'dealer', 'dealership', 'vehicle', 'garage', 'motor'],
  education: ['school', 'education', 'course', 'university', 'college', 'academy', 'learning'],
  creative: ['studio', 'agency', 'designer', 'photographer', 'photography', 'architecture', 'architect', 'interiors', 'artist'],
  tech: ['tech', 'ai', 'software', 'app', 'developer', 'startup'],
  property: ['real estate', 'property', 'realtor'],
};
const MOOD = new Set([...MOTION_CONTEXT.calm, ...MOTION_CONTEXT.bold].filter((w) => !w.includes(' ')));

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const stem = (w: string) => (w.length <= 3 ? w : w.endsWith('ies') ? `${w.slice(0, -3)}y` : /(ses|xes|ches|shes)$/.test(w) ? w.slice(0, -2)
  : w.endsWith('ing') && w.length > 5 ? w.slice(0, -3) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A word (or phrase) as a whole word in text, with common endings: card -> cards, colour -> colours, pric -> price, pricing. */
const wordRe = (w: string) => { const s = stem(w); return new RegExp(`\\b${esc(s)}(?:${s === w ? 's|es|ies|ed|ing|er|ers' : 'e|es|s|ed|ing|y|ies|er|ers'})?\\b`); };
const phraseRe = (p: string) => new RegExp(`\\b${esc(p)}(?:s|es)?\\b`);
const has = (text: string, w: string) => (w.includes(' ') ? phraseRe(w) : wordRe(w)).test(text);
/** Business words match only as the word or its plural ("car" is not "care", "bar" is not "bare"). */
const hasExact = (text: string, w: string) => new RegExp(`\\b${esc(w.endsWith('y') ? w.slice(0, -1) : w)}(?:${w.endsWith('y') ? 'y|ies' : 's|es'})?\\b`).test(text);

function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length]![b.length]!;
}

// ---------------------------------------------------------------------------------------------------------------
// Reading the query

interface Concept { words: string[]; types: string[]; sections: string[]; head: boolean }
interface Reading {
  concepts: Concept[];
  triggers: PremiumTrigger[];
  groups: string[];
  businessWords: string[];
  leaning: 'calm' | 'bold' | null;
  /** Any word left that is not stop or filler (content, context, trigger or mood). */
  anyWord: boolean;
}

const TYPE_TERMS = () => PREMIUM_TYPES.flatMap((t) => [t.id.replace(/-/g, ' '), t.name.toLowerCase(), ...t.synonyms].map((w) => ({ id: t.id, w: clean(w) })));
const SECTION_TERMS = () => PREMIUM_SECTIONS.flatMap((s) => [s.id.replace(/-/g, ' '), s.name.toLowerCase(), ...s.synonyms].map((w) => ({ id: s.id, w: clean(w) })));
/** Type synonyms that read as a business in a query ("coffee shop"), so they never ask for a type. */
const TYPE_SKIP = new Set(['shop', 'ecommerce', 'e commerce', 'fun', 'play', 'data', 'words', 'title', 'options', 'scene', 'impact']);

function readQuery(query: string): Reading {
  const text = clean(query);
  const leaning = premiumMotionLeaning(query);
  if (!text) return { concepts: [], triggers: [], groups: [], businessWords: [], leaning, anyWord: false };
  const types = TYPE_TERMS().filter((t) => !TYPE_SKIP.has(t.w));
  const sections = SECTION_TERMS();
  const groupPhrases = Object.entries(BUSINESS_GROUPS).flatMap(([g, ws]) => ws.filter((w) => w.includes(' ')).map((w) => ({ g, w })));
  // Tokens: phrases (type, section or business) first, longest first, each kept as one token.
  type Tok = { w: string; types: Set<string>; sections: Set<string>; group?: string };
  const phrases = [...new Set([...types, ...sections].map((x) => x.w).filter((w) => w.includes(' ')))].sort((a, b) => b.length - a.length);
  let rest = ` ${text} `;
  const marks: { at: number; tok: Tok }[] = [];
  const take = (p: string, tok: Tok) => {
    let i = rest.indexOf(` ${p} `);
    while (i >= 0) {
      marks.push({ at: i, tok });
      rest = `${rest.slice(0, i + 1)}${'\u0000'.repeat(p.length)}${rest.slice(i + 1 + p.length)}`;
      i = rest.indexOf(` ${p} `);
    }
  };
  for (const p of phrases) take(p, { w: p, types: new Set(types.filter((t) => t.w === p).map((t) => t.id)), sections: new Set(sections.filter((s) => s.w === p).map((s) => s.id)) });
  for (const { g, w } of groupPhrases) take(w, { w, types: new Set(), sections: new Set(), group: g });
  // Single words, in place.
  const re = /[a-z0-9]+/g;
  for (let m = re.exec(rest); m; m = re.exec(rest)) {
    const w = m[0];
    marks.push({ at: m.index, tok: { w, types: new Set(types.filter((t) => !t.w.includes(' ') && stem(t.w) === stem(w)).map((t) => t.id)), sections: new Set(sections.filter((s) => !s.w.includes(' ') && s.w === w).map((s) => s.id)) } });
  }
  marks.sort((a, b) => a.at - b.at);

  const concepts: Concept[] = [];
  const triggers: PremiumTrigger[] = [];
  const groups = new Set<string>();
  const businessWords: string[] = [];
  let anyWord = false;
  let head = true;
  for (const { tok } of marks) {
    const w = tok.w;
    if (!w.includes(' ') && SPLIT.has(w)) { if (concepts.some((c) => c.head)) head = false; continue; }
    if (tok.group) { groups.add(tok.group); businessWords.push(w); anyWord = true; continue; }
    if (tok.types.size || tok.sections.size) {
      anyWord = true;
      const sig = [...tok.types].sort().join(',') + '|' + [...tok.sections].sort().join(',');
      const same = concepts.find((c) => [...c.types].sort().join(',') + '|' + [...c.sections].sort().join(',') === sig);
      if (same) { same.words.push(w); same.head ||= head; } else concepts.push({ words: [w], types: [...tok.types], sections: [...tok.sections], head });
      // A section or type word can also name a business (e.g. "events"): it still counts for the business.
      for (const [g, ws] of Object.entries(BUSINESS_GROUPS)) if (ws.includes(w)) groups.add(g);
      continue;
    }
    if (STOP.has(w) || w.length < 2) continue;
    if (TRIGGER_WORDS[w]) { triggers.push(TRIGGER_WORDS[w]!); anyWord = true; continue; }
    const g = Object.entries(BUSINESS_GROUPS).find(([, ws]) => ws.some((x) => !x.includes(' ') && stem(x) === stem(w)));
    if (g) { groups.add(g[0]); businessWords.push(w); anyWord = true; continue; }
    if (MOOD.has(w) || MOOD.has(stem(w))) { anyWord = true; continue; }
    if (FILLER.has(w)) continue;
    anyWord = true;
    concepts.push({ words: [w], types: [], sections: [], head });
  }
  // With no concept in the head ("scroll effect for a project list"), the rest is the head.
  if (!concepts.some((c) => c.head)) for (const c of concepts) c.head = true;
  return { concepts, triggers, groups: [...groups], businessWords, leaning, anyWord };
}

// ---------------------------------------------------------------------------------------------------------------
// Scoring one piece

interface Facts {
  key: string;
  types: string[];
  sections: string[];
  motion: PremiumMotionLevel;
  title: string;
  strongText: string;
  weakText: string;
  /** Title, keywords and section names: where a business word counts most. */
  subjectText: string;
  useFor: string;
  weakSubjectText: string;
  /** The piece's first free-text section name: where it fits best, in its own words. */
  firstRaw: string;
}

function factsOf(key: string): Facts {
  const d = PREMIUM_DEMOS.find((x) => x.key === key)!;
  const g = PREMIUM_GUIDE[key]!;
  const pats = g.patterns.map((id) => PREMIUM_PATTERNS.find((p) => p.id === id)).filter((p) => !!p);
  return {
    key, types: premiumTypesOf(key), sections: premiumSectionsOf(key), motion: premiumMotionOf(key),
    title: clean(d.title),
    strongText: clean([d.title, ...g.keywords, ...g.sections, ...pats.map((p) => p.name)].join(' · ')),
    weakText: clean([d.summary, g.use_for, d.interaction, ...pats.flatMap((p) => p.keywords)].join(' · ')),
    subjectText: clean([d.title, ...g.keywords, ...g.sections].join(' · ')),
    useFor: clean(g.use_for),
    weakSubjectText: clean(d.summary),
    firstRaw: clean(g.sections[0] ?? ''),
  };
}

interface Hit { strong: boolean; weak: boolean; score: number; why: string[] }

function conceptHit(c: Concept, f: Facts): Hit {
  let score = 0;
  const why: string[] = [];
  const t = c.types.find((id) => f.types.includes(id));
  if (t) { const main = f.types[0] === t; score += main ? 5 : 3; why.push(`type ${t}${main ? ' (main)' : ''}`); }
  const si = Math.min(...c.sections.map((id) => f.sections.indexOf(id)).filter((i) => i >= 0), 99);
  if (si < 99) { score += si === 0 ? 3 : si === 1 ? 2 : 1; why.push(`section ${f.sections[si]}`); }
  const textWords = c.words.filter((w) => has(f.strongText, w));
  for (const w of textWords) score += has(f.title, w) ? 3 : 2;
  if (c.words.some((w) => has(f.firstRaw, w))) score += 1;
  if (textWords.length) why.push(`words: ${textWords.join(', ')}`);
  const strong = !!t || si < 99 || textWords.length > 0;
  const weak = !strong && c.words.some((w) => has(f.weakText, w));
  if (weak) score += 1;
  return { strong, weak, score, why };
}

/** Business words too ambiguous to match in a piece's text ("bar" is also a progress bar, "course" is also "of course"). */
const SUBJECT_SKIP = new Set(['bar', 'band', 'course', 'app', 'tech', 'ai', 'store', 'learning']);

/**
 * How well a piece fits the business the query names: 2 when a business word of the query itself is in its title,
 * keywords, section names or use_for; 1 when another word for that kind of business is in its title, keywords or
 * section names. A word for that kind of business only in use_for or the summary is weak (it does not count).
 */
function subjectFit(r: Reading, f: Facts): { score: number; weak: boolean; groups: string[] } {
  const own = r.businessWords.filter((w) => !SUBJECT_SKIP.has(w));
  if (own.some((w) => hasExact(f.subjectText, w) || hasExact(f.useFor, w))) return { score: 2, weak: false, groups: r.groups.filter((g) => BUSINESS_GROUPS[g]!.some((w) => own.includes(w))) };
  const sib = (text: string) => r.groups.filter((g) => BUSINESS_GROUPS[g]!.some((w) => !SUBJECT_SKIP.has(w) && hasExact(text, w)));
  const strong = sib(f.subjectText);
  if (strong.length) return { score: 1, weak: false, groups: strong };
  const weak = sib(`${f.useFor} ${f.weakSubjectText}`);
  return { score: weak.length ? 0.5 : 0, weak: weak.length > 0, groups: weak };
}

// ---------------------------------------------------------------------------------------------------------------
// The search

const ORDER = { light: 0, medium: 1, heavy: 2 } as const;

/** Keep the pieces the filters allow. A section filter matches a canonical id, name or synonym, or a free-text section name. */
function filterPool(opts: PremiumSearchOptions) {
  const typeFilter = opts.type ? (findPremiumType(opts.type)?.id ?? opts.type.toLowerCase()) : '';
  const motionFilter = opts.motion ? (findPremiumMotion(opts.motion) ?? opts.motion.toLowerCase()) : '';
  const secWord = opts.section?.trim().toLowerCase() ?? '';
  const secId = secWord ? findPremiumSection(secWord)?.id : undefined;
  return PREMIUM_DEMOS.map((d) => d.key).filter((key) => {
    const g = PREMIUM_GUIDE[key]!;
    if (opts.trigger && !g.trigger.includes(opts.trigger as PremiumTrigger)) return false;
    if (secWord && !(secId ? premiumSectionsOf(key).includes(secId) : g.sections.some((s) => s.includes(secWord)))) return false;
    if (opts.phone && ORDER[g.phone_cost] > (ORDER[opts.phone as keyof typeof ORDER] ?? 2)) return false;
    if (opts.pattern && !g.patterns.includes(opts.pattern)) return false;
    if (typeFilter && !premiumTypesOf(key).includes(typeFilter)) return false;
    if (motionFilter && premiumMotionOf(key) !== motionFilter) return false;
    return true;
  });
}

interface Ranked { key: string; f: Facts; strong: boolean; weak: boolean; score: number; tier: number; pick: number; subject: number; why: string[]; order: number }

function rank(query: string, opts: PremiumSearchOptions) {
  const r = readQuery(query);
  const pool = filterPool(opts);
  const facts = pool.map(factsOf);
  const libOrder = new Map(PREMIUM_DEMOS.map((d, i) => [d.key, i]));
  const tierOf = (m: PremiumMotionLevel) => (r.leaning ? premiumMotionRank(r.leaning, m) : 0);
  const pickOf = (k: string) => (r.leaning ? premiumMotionPick(r.leaning, k) : 0);
  // Content words no piece in the whole library has as strong evidence are left out (they would only empty the answer).
  const all = PREMIUM_DEMOS.map((d) => factsOf(d.key));
  const dead = r.concepts.filter((c) => !c.types.length && !c.sections.length && !all.some((f) => conceptHit(c, f).strong));
  let concepts = r.concepts.filter((c) => !dead.includes(c));
  if (concepts.length && !concepts.some((c) => c.head)) for (const c of concepts) c.head = true;
  const unmatched = dead.flatMap((c) => c.words);
  // A sample site for the business (e.g. the pub sample for "pub night") vouches for the pieces it uses.
  const sample = r.businessWords.length ? findPremiumSamples(r.businessWords.join(' '))[0] : undefined;
  const sampleKeys = new Set(sample?.pieces_used ?? []);
  const subjectOf = (f: Facts) => subjectFit(r, f).score + (sampleKeys.has(f.key) ? 1 : 0);
  const subjectWhy = (f: Facts) => { const s = subjectFit(r, f); return [...(s.score ? [`${s.weak ? 'may fit' : 'fits'} the business (${s.groups.join(', ')})`] : []), ...(sampleKeys.has(f.key) ? [`used by the ${sample!.industry} sample`] : [])]; };
  const base = (f: Facts): Omit<Ranked, 'strong' | 'weak' | 'score' | 'why'> => ({ key: f.key, f, tier: tierOf(f.motion), pick: pickOf(f.key), subject: subjectOf(f), order: libOrder.get(f.key)! });

  let mode: 'filter' | 'words' | 'business' | 'none';
  let ranked: Ranked[];
  if (concepts.length) {
    mode = 'words';
    const heads = concepts.filter((c) => c.head);
    const quals = concepts.filter((c) => !c.head);
    const need = heads.length <= 2 ? 1 : Math.ceil(heads.length / 2);
    ranked = facts.map((f) => {
      const hh = heads.map((c) => conceptHit(c, f));
      const qh = quals.map((c) => conceptHit(c, f));
      const covered = hh.filter((h) => h.strong).length;
      const b = base(f);
      let score = hh.reduce((n, h) => n + h.score, 0) + covered * 2 + qh.reduce((n, h) => n + h.score / 2 + (h.strong ? 1 : 0), 0);
      score += r.triggers.filter((t) => PREMIUM_GUIDE[f.key]!.trigger.includes(t)).length * 2;
      score += b.subject * 2;
      if (r.leaning) score += b.tier === 0 ? 2 : 0;
      const strong = covered >= need;
      const weak = !strong && (covered > 0 || hh.some((h) => h.weak) || qh.some((h) => h.strong));
      const why = [...hh, ...qh].flatMap((h) => h.why);
      why.push(...subjectWhy(f));
      return { ...b, strong, weak, score, why };
    });
    ranked.sort((a, b) => Number(b.strong) - Number(a.strong) || Number(a.tier === 2) - Number(b.tier === 2) || b.score - a.score || a.pick - b.pick || a.order - b.order);
  } else if (r.groups.length || r.leaning) {
    mode = 'business';
    const fits = (x: { tier: number }) => x.tier < 2;
    // Fewer than five fits at the level the business leans to: every piece of that level counts.
    const fill = r.leaning && facts.map(base).filter((x) => x.subject >= 1 && x.tier === 0).length < 5;
    ranked = facts.map((f) => {
      const b = base(f);
      const bySubject = b.subject >= 1 && fits(b);
      const byLevel = !!fill && f.motion === r.leaning;
      const strong = bySubject || byLevel;
      const weak = !strong && (r.leaning ? fits(b) : subjectFit(r, f).weak);
      const why = [...(b.subject ? subjectWhy(f) : []), ...(r.leaning && b.tier === 0 ? [`motion ${f.motion} fits a ${r.leaning} business`] : [])];
      return { ...b, strong, weak, score: b.subject * 3 + (b.tier === 0 ? 2 : 0), why };
    });
    ranked.sort((a, b) => Number(b.strong) - Number(a.strong) || a.tier - b.tier || b.subject - a.subject || a.pick - b.pick || a.order - b.order);
  } else if (r.anyWord || unmatched.length) {
    mode = 'none';
    ranked = facts.map((f) => ({ ...base(f), strong: false, weak: false, score: 0, why: [] }));
  } else {
    mode = 'filter';
    ranked = facts.map((f) => ({ ...base(f), strong: true, weak: false, score: 0, why: [] }));
  }
  return { r, concepts, unmatched, mode, ranked, pool };
}

/**
 * Find pieces by need. The answer is the page of results as an array (best first), each with `weak` (false for a
 * real fit) and `why` (the evidence), with the paging facts on it: total (real fits only), shown, weak_shown,
 * offset, next_offset, more, types_asked, sections_asked, motion_asked, unmatched_words and suggest.
 */
export function searchPremium(query: string, opts: PremiumSearchOptions = {}) {
  const { r, concepts, unmatched, mode, ranked } = rank(query, opts);
  const strong = ranked.filter((x) => x.strong);
  const weak = ranked.filter((x) => !x.strong && x.weak);
  const total = strong.length;
  const limit = Math.max(1, Math.floor(opts.limit ?? 5));
  const offset = Math.max(0, Math.floor(opts.offset ?? 0));
  const page = strong.slice(offset, offset + limit);
  // Weak matches only fill the first page when every real fit is already on it.
  const filler = offset === 0 && total < limit ? weak.slice(0, limit - page.length) : [];
  const rows = [...page, ...filler];
  const shown = rows.length;
  const next = offset + page.length < total ? offset + page.length : null;
  const typesAsked = [...new Set(concepts.flatMap((c) => c.types))];
  const sectionsAsked = [...new Set(concepts.flatMap((c) => c.sections))];

  const fewFits = mode !== 'filter' && total < 3;
  const offLevel = mode === 'words' && !!r.leaning && total > 0 && !strong.some((x) => x.f.motion === r.leaning);
  const suggest = fewFits || offLevel ? makeSuggest(query, opts, { r, typesAsked, sectionsAsked, unmatched, total, weakKeys: weak.map((x) => x.key), offLevel }) : null;

  let more: string;
  if (total === 0) more = `Nothing fits${mode === 'none' && !weak.length ? '' : ' strongly'}.${filler.length ? ` The ${filler.length} shown ${filler.length === 1 ? 'is a weak match' : 'are weak matches'} (weak: true), not counted in total.` : ''} ${suggest?.text ?? ''} Or browse by type in the catalogue (GET /api/v1/premium/catalogue, or search_premium with catalogue true).`.replace(/\s+/g, ' ').trim();
  else if (next === null) more = `${offset >= total ? `Offset ${offset} is past the end: ${total} fit in all.` : `That is all ${total} that fit.`}${filler.length ? ` ${filler.length} weak ${filler.length === 1 ? 'match follows' : 'matches follow'} (weak: true), not counted in total.` : ''}${suggest ? ` ${suggest.text}` : ''}`;
  else more = `Showing ${offset + 1}-${offset + page.length} of ${total} that fit. ${total - next} more: repeat with offset=${next} (or a bigger limit), or narrow with type=<id>, section=<id>, pattern= or motion=calm|moderate|bold.${suggest ? ` ${suggest.text}` : ''}`;

  const items = rows.map((x) => ({ ...PREMIUM_DEMOS.find((d) => d.key === x.key)!, types: x.f.types, section_ids: x.f.sections, motion: x.f.motion, guide: PREMIUM_GUIDE[x.key]!,
    url: premiumDemoUrl(x.key), score: Math.round(x.score * 10) / 10, weak: !x.strong, why: x.why }));
  const info: PremiumPageInfo = { total, shown, weak_shown: filler.length, offset, next_offset: next, more, types_asked: typesAsked, sections_asked: sectionsAsked,
    motion_asked: r.leaning, unmatched_words: unmatched, suggest };
  return Object.assign(items, info);
}

// ---------------------------------------------------------------------------------------------------------------
// Suggestions

function makeSuggest(query: string, opts: PremiumSearchOptions, ctx: { r: Reading; typesAsked: string[]; sectionsAsked: string[]; unmatched: string[]; total: number; weakKeys: string[]; offLevel: boolean }): PremiumSuggest {
  const typeIdx = premiumTypeIndex();
  const secIdx = premiumSectionIndex();
  const typeCount = (id: string) => typeIdx.find((t) => t.id === id)?.count ?? 0;
  const secCount = (id: string) => secIdx.find((s) => s.id === id)?.count ?? 0;
  const types = new Set<string>();
  const sections = new Set<string>();
  // The near list of every section asked that has few pieces.
  for (const id of ctx.sectionsAsked) {
    const s = PREMIUM_SECTIONS.find((x) => x.id === id)!;
    if (secCount(id) < 3 || ctx.offLevel) for (const n of s.near) (n.startsWith('type:') ? types.add(n.slice(5)) : sections.add(n));
  }
  // An asked type with few pieces: the types and sections its pieces also have.
  for (const id of ctx.typesAsked) if (typeCount(id) < 3) for (const k of typeIdx.find((t) => t.id === id)?.pieces ?? []) for (const t of premiumTypesOf(k)) if (t !== id) types.add(t);
  for (const id of [...ctx.typesAsked]) types.delete(id);
  for (const id of ctx.sectionsAsked) sections.delete(id);
  // Words that missed: the type or section whose word is closest in spelling ("pricng" -> pricing).
  for (const w of ctx.unmatched) {
    const maxD = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
    if (!maxD) continue;
    for (const t of TYPE_TERMS()) if (!t.w.includes(' ') && lev(w, t.w) <= maxD) types.add(t.id);
    for (const s of SECTION_TERMS()) if (!s.w.includes(' ') && lev(w, s.w) <= maxD) sections.add(s.id);
  }
  // The types the weak matches share.
  if (!types.size && !sections.size && !ctx.offLevel) {
    const tally = new Map<string, number>();
    for (const k of ctx.weakKeys.slice(0, 8)) { const t = premiumTypesOf(k)[0]; if (t) tally.set(t, (tally.get(t) ?? 0) + 1); }
    for (const [t] of [...tally].sort((a, b) => b[1] - a[1]).slice(0, 2)) types.add(t);
  }
  // Nothing to go on (a query with no type, section or close word): the three biggest types.
  if (!types.size && !sections.size && !ctx.typesAsked.length && !ctx.sectionsAsked.length) for (const t of [...typeIdx].sort((a, b) => b.count - a.count).slice(0, 3)) types.add(t.id);

  const motion: PremiumMotionLevel | null = ctx.r.leaning ?? (opts.motion ? (findPremiumMotion(opts.motion) ?? null) : null);
  const samples = premiumSamples();
  const byWords = ctx.r.businessWords.length ? findPremiumSamples(ctx.r.businessWords.join(' '))[0] : findPremiumSamples(query)[0];
  const sample = byWords ?? (ctx.r.leaning ? samples.find((s) => s.motion_level === ctx.r.leaning) : undefined) ?? null;
  const sampleWhy = byWords ? 'Closest sample site' : `A ${ctx.r.leaning} sample site to see the level in use`;

  const typeList = [...types].filter((id) => typeCount(id) > 0).slice(0, 3).map((id) => ({ id, name: PREMIUM_TYPES.find((t) => t.id === id)!.name, count: typeCount(id) }));
  const secList = [...sections].filter((id) => secCount(id) > 0).slice(0, 3).map((id) => ({ id, name: PREMIUM_SECTIONS.find((s) => s.id === id)!.name, count: secCount(id) }));

  const parts: string[] = [];
  const empty = ctx.sectionsAsked.filter((id) => secCount(id) === 0).map((id) => PREMIUM_SECTIONS.find((s) => s.id === id)!.name.toLowerCase());
  if (empty.length) parts.push(`No piece has a ${empty.join(' or ')} section yet.`);
  if (ctx.unmatched.length) parts.push(`No piece mentions ${ctx.unmatched.map((w) => `"${w}"`).join(', ')}.`);
  if (ctx.offLevel && ctx.r.leaning) parts.push(`No ${ctx.r.leaning} piece fits these words; the fits shown are louder, so keep their motion low or use a plain section.`);
  // Filters that, dropped, would let more fit.
  const relax: string[] = [];
  for (const k of ['motion', 'type', 'section', 'pattern', 'trigger', 'phone'] as const) {
    if (!opts[k]) continue;
    const n = rank(query, { ...opts, [k]: undefined }).ranked.filter((x) => x.strong).length;
    if (n > ctx.total) relax.push(`${n} without ${k}=${opts[k]}`);
  }
  if (relax.length) parts.push(`More fit with fewer filters: ${relax.join('; ')}.`);
  const tries = [...secList.map((s) => `section=${s.id} (${s.count})`), ...typeList.map((t) => `type=${t.id} (${t.count})`), ...(motion && !opts.motion ? [`motion=${motion}`] : [])];
  if (tries.length) parts.push(`Nearest filters: ${tries.join(', ')}.`);
  if (sample) parts.push(`${sampleWhy}: ${sample.title} (${sample.url}, details at /api/v1/premium/samples/${sample.id}).`);
  return { text: parts.join(' '), types: typeList, sections: secList, motion, sample: sample ? { id: sample.id, title: sample.title, industry: sample.industry, url: sample.url } : null };
}
