import type { InspectedNode, InteractionEvidence, PageInspection } from '../capture/types.ts';
import type { TokenSet } from '../domain/schemas.ts';
import { extractTokens, tokenSignals, primaryFamily } from './tokens.ts';
import { segmentPage, signature, count, type DetectedSegment } from './segment.ts';
import { toPx } from '../capture/css.ts';

/**
 * Measurable facts about one reference, gathered from every captured page. Everything here was
 * observed in the capture; later steps (classification, scoring, the AI review) only interpret it.
 */

export interface PageFacts {
  pageId: string;
  url: string | null;
  pageType: string | null;
  inspection: PageInspection;
  segments: DetectedSegment[];
}

export interface SiteFacts {
  pages: number;
  engine: string;
  tokens: TokenSet;
  signals: ReturnType<typeof tokenSignals> & { density: 'airy' | 'balanced' | 'dense' };
  categories: Record<string, number>;
  segmentCount: number;
  lowConfidenceSegments: number;
  interactions: { observed: InteractionEvidence[]; inferred: InteractionEvidence[]; supplied: InteractionEvidence[] };
  text: string;
  wordCount: number;
  headings: { level: number; text: string }[];
  h1Count: number;
  headingSkips: number;
  images: { total: number; withAlt: number };
  forms: { fields: number; labelled: number };
  links: { total: number; vague: number };
  buttons: number;
  navPresent: boolean;
  langDeclared: boolean;
  responsive: {
    engine: string;
    mediaQueries: number;
    breakpoints: number[];
    overflowViewports: string[];
    nodesWithResponsiveStyles: number;
    viewportsMeasured: string[];
  };
  fonts: string[];
  fontFaces: number;
  customProperties: number;
  gradients: number;
  pills: number;
  repeatedGroups: { size: number; withImage: boolean; withPrice: boolean }[];
  limitations: string[];
}

function walk(n: InspectedNode, fn: (x: InspectedNode, depth: number) => void, depth = 0) {
  fn(n, depth);
  for (const c of n.children) walk(c, fn, depth + 1);
}

const PRICE_HINT = /(?:[$€£₹¥]\s?\d|per (?:month|year|user|seat)|\/\s?(?:mo|month|yr|year)\b)/i;
const VAGUE_LINK = /^(click here|here|read more|more|learn more|link|details)$/i;

export function pageFactsFrom(pageId: string, url: string | null, pageType: string | null, ins: PageInspection): PageFacts {
  return { pageId, url, pageType, inspection: ins, segments: segmentPage(ins.root, ins.interactions) };
}

export function siteFacts(pages: PageFacts[]): SiteFacts {
  // One synthetic root lets token extraction count usage across every page together.
  const roots = pages.map((p) => p.inspection.root);
  const synthetic: InspectedNode = { path: 'site', tag: 'site', classes: [], attrs: {}, text: '', styles: {}, children: roots };
  const customProps: Record<string, string> = {};
  const mq = new Set<string>();
  for (const p of pages) {
    Object.assign(customProps, p.inspection.customProperties);
    p.inspection.mediaQueries.forEach((q) => mq.add(q));
  }
  const tokens = extractTokens(synthetic, { mediaQueries: [...mq], customProperties: customProps });
  const sig = tokenSignals(tokens);

  const categories: Record<string, number> = {};
  let segmentCount = 0, lowConfidence = 0;
  const countSeg = (s: DetectedSegment) => {
    segmentCount++;
    categories[s.category] = (categories[s.category] ?? 0) + 1;
    if (s.confidence < 0.5) lowConfidence++;
    s.children.forEach(countSeg);
  };
  pages.forEach((p) => p.segments.forEach(countSeg));

  const seen = new Set<string>();
  const interactions = { observed: [] as InteractionEvidence[], inferred: [] as InteractionEvidence[], supplied: [] as InteractionEvidence[] };
  for (const p of pages) {
    for (const i of p.inspection.interactions) {
      const k = `${i.type}|${i.target}|${i.detail}`;
      if (seen.has(k)) continue;
      seen.add(k);
      interactions[i.level].push(i);
    }
  }

  const headings: { level: number; text: string }[] = [];
  let h1 = 0, skips = 0, imgs = 0, alt = 0, fields = 0, labelled = 0, linksN = 0, vague = 0, buttons = 0, gradients = 0, pills = 0, responsiveNodes = 0;
  let nav = false;
  const texts: string[] = [];
  const repeated: SiteFacts['repeatedGroups'] = [];
  for (const p of pages) {
    const labels = new Set<string>();
    walk(p.inspection.root, (n) => { if (n.tag === 'label' && n.attrs.for) labels.add(n.attrs.for); });
    let lastLevel = 0;
    walk(p.inspection.root, (n) => {
      const m = /^h([1-6])$/.exec(n.tag);
      if (m) {
        const lvl = Number(m[1]);
        if (lvl === 1) h1++;
        if (lastLevel && lvl > lastLevel + 1) skips++;
        lastLevel = lvl;
        if (headings.length < 40) headings.push({ level: lvl, text: n.text.slice(0, 120) });
      }
      if (n.tag === 'img') { imgs++; if (n.attrs.alt !== undefined) alt++; }
      if (['input', 'select', 'textarea'].includes(n.tag) && !['hidden', 'submit', 'button'].includes(n.attrs.type ?? '')) {
        fields++;
        if ((n.id && labels.has(n.id)) || n.attrs['aria-label'] || n.attrs['aria-labelledby']) labelled++;
      }
      if (n.tag === 'a') { linksN++; if (VAGUE_LINK.test(n.text.trim())) vague++; }
      if (n.tag === 'button' || n.role === 'button') buttons++;
      if (n.tag === 'nav' || n.role === 'navigation') nav = true;
      if (/gradient\(/.test(n.styles['background-image'] ?? '')) gradients++;
      const r = toPx(n.styles['border-radius'] ?? '');
      if (r !== undefined && r >= 999 && n.text.length > 0 && n.text.length < 24 && n.tag !== 'button') pills++;
      if (n.responsive && Object.keys(n.responsive).length) responsiveNodes++;
    });
    for (const seg of p.segments) {
      texts.push(seg.text);
    }
    // A card group is three or more siblings with the same structure, each holding a heading or an image
    // and more than one element. Counted once, at the parent that holds the siblings.
    walk(p.inspection.root, (n) => {
      if (repeated.length >= 30 || n.tag === 'nav') return;
      const groups = new Map<string, InspectedNode[]>();
      for (const c of n.children) {
        if (c.children.length < 2) continue;
        if (!count(c, /^(h[2-6]|img|picture)$/)) continue;
        const sig = signature(c);
        groups.set(sig, [...(groups.get(sig) ?? []), c]);
      }
      for (const items of groups.values()) {
        if (items.length < 3) continue;
        repeated.push({ size: items.length, withImage: items.every((i) => count(i, /^(img|picture)$/) > 0), withPrice: items.filter((i) => PRICE_HINT.test(i.text)).length >= 2 });
      }
    });
  }
  // Labels may wrap their field instead of using for=.
  if (fields > labelled) {
    for (const p of pages) walk(p.inspection.root, (n) => {
      if (n.tag === 'label') walk(n, (c) => { if (['input', 'select', 'textarea'].includes(c.tag) && !c.id) labelled++; });
    });
    labelled = Math.min(labelled, fields);
  }

  const text = pages.map((p) => p.inspection.root.text).join('\n').replace(/\s+/g, ' ').trim();
  const overflow = new Set<string>();
  const measured = new Set<string>();
  for (const p of pages) for (const v of p.inspection.viewports) {
    measured.add(v.name);
    if (v.horizontalOverflow) overflow.add(v.name);
  }
  const breakpoints = [...new Set(tokens.breakpoints.map((b) => b.px).filter((x): x is number => typeof x === 'number'))].sort((a, b) => a - b);
  const fonts = [...new Set(tokens.typography.families.map((f) => primaryFamily(f.stack)))];
  const fontFaces = new Set(pages.flatMap((p) => p.inspection.fonts.filter((f) => f.source === 'font-face').map((f) => f.family.toLowerCase()))).size;

  return {
    pages: pages.length,
    engine: pages[0]?.inspection.engine ?? 'none',
    tokens,
    signals: { ...sig, gradients, density: densityOf(tokens, sig.maxSpacing, text.length, segmentCount) },
    categories,
    segmentCount,
    lowConfidenceSegments: lowConfidence,
    interactions,
    text,
    wordCount: text ? text.split(' ').length : 0,
    headings,
    h1Count: h1,
    headingSkips: skips,
    images: { total: imgs, withAlt: alt },
    forms: { fields, labelled },
    links: { total: linksN, vague },
    buttons,
    navPresent: nav,
    langDeclared: pages.every((p) => !!p.inspection.lang),
    responsive: {
      engine: pages[0]?.inspection.engine ?? 'none',
      mediaQueries: mq.size,
      breakpoints,
      overflowViewports: [...overflow],
      nodesWithResponsiveStyles: responsiveNodes,
      viewportsMeasured: [...measured],
    },
    fonts,
    fontFaces,
    customProperties: Object.keys(customProps).length,
    gradients,
    pills,
    repeatedGroups: repeated,
    limitations: [...new Set(pages.flatMap((p) => p.inspection.limitations))],
  };
}

/** Airy, balanced or dense, from the largest spacing in use and how much text each section carries. */
function densityOf(t: TokenSet, maxSpacing: number, textLength: number, segments: number): 'airy' | 'balanced' | 'dense' {
  const spacing = t.spacing.map((s) => s.px ?? 0).filter((x) => x > 0).sort((a, b) => a - b);
  const median = spacing.length ? spacing[Math.floor(spacing.length / 2)] : 16;
  const perSection = segments ? textLength / segments : textLength;
  if (maxSpacing >= 96 && perSection < 900) return 'airy';
  if (maxSpacing <= 32 || (median <= 8 && perSection > 600)) return 'dense';
  return 'balanced';
}
