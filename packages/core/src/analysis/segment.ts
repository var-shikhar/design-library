import * as cheerio from 'cheerio';
import type { Element } from 'domhandler';
import type { InspectedNode, InteractionEvidence } from '../capture/types.ts';

/**
 * DOM-assisted segmentation. Finds meaningful interface regions (header, hero, pricing...)
 * instead of treating every element as a component. Each result carries the signals that
 * produced it so a reviewer can see why, and a confidence that reflects how many agree.
 * Screenshot-based segmentation runs only when the browser engine supplied layout boxes.
 */

export interface DetectedSegment {
  path: string;              // dom path (merged segments join paths with ',')
  label: string;
  category: string;          // component_category slug
  confidence: number;        // 0..1
  evidence: { signal: string; weight: number }[];
  text: string;
  children: DetectedSegment[];
  interactions: InteractionEvidence[];
}

const WRAPPER_TAGS = new Set(['div', 'main', 'span']);
const BLOCK_TAGS = new Set(['header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'form', 'div', 'table', 'figure', 'ul', 'ol', 'dialog', 'details']);
const PRICE = /(?:[$€£₹¥]\s?\d|\d\s?(?:usd|eur|gbp|inr)\b|per (?:month|year|user|seat|invoice)|\/\s?(?:mo|month|yr|year)\b|\bcustom pricing\b)/gi;

function hasClass(n: InspectedNode, re: RegExp): boolean {
  return re.test(n.classes.join(' ')) || (n.id ? re.test(n.id) : false);
}
function find(n: InspectedNode, pred: (x: InspectedNode) => boolean, max = 999): InspectedNode[] {
  const out: InspectedNode[] = [];
  const walk = (x: InspectedNode) => {
    if (out.length >= max) return;
    if (pred(x)) out.push(x);
    x.children.forEach(walk);
  };
  walk(n);
  return out;
}
export function count(n: InspectedNode, tag: string | RegExp): number {
  return find(n, (x) => (typeof tag === 'string' ? x.tag === tag : tag.test(x.tag))).length;
}
export function signature(n: InspectedNode): string {
  return n.tag + '(' + n.children.map((c) => c.tag).join(',') + ')';
}
function firstHeading(n: InspectedNode): string | undefined {
  const h = find(n, (x) => /^h[1-6]$/.test(x.tag), 1)[0];
  return h?.text;
}

/** Returns the largest group of structurally similar siblings anywhere in the node. */
export function repeatedItems(n: InspectedNode): { size: number; signature: string; withImage: boolean; withHeading: boolean; withPrice: boolean } {
  let best = { size: 0, signature: '', withImage: false, withHeading: false, withPrice: false };
  const walk = (x: InspectedNode) => {
    const groups = new Map<string, InspectedNode[]>();
    for (const c of x.children) {
      if (!c.children.length && c.text.length < 2) continue;
      const s = signature(c);
      groups.set(s, [...(groups.get(s) ?? []), c]);
    }
    for (const [s, items] of groups) {
      if (items.length > best.size && items.length >= 3) {
        best = {
          size: items.length, signature: s,
          withImage: items.every((i) => count(i, 'img') > 0),
          withHeading: items.every((i) => count(i, /^h[2-6]$/) > 0),
          withPrice: items.filter((i) => PRICE.test(i.text) && (PRICE.lastIndex = 0, true)).length >= 2,
        };
      }
    }
    x.children.forEach(walk);
  };
  walk(n);
  return best;
}

interface Rule { category: string; signals: { signal: string; weight: number; test: (n: InspectedNode, ctx: Ctx) => boolean }[] }
interface Ctx { index: number; total: number; isFirstContent: boolean }

const RULES: Rule[] = [
  { category: 'header', signals: [
    { signal: '<header> element', weight: 0.5, test: (n) => n.tag === 'header' },
    { signal: 'role="banner"', weight: 0.5, test: (n) => n.role === 'banner' },
    { signal: 'class or id names a header', weight: 0.3, test: (n) => hasClass(n, /header|topbar|masthead|navbar/i) },
    { signal: 'first block on the page', weight: 0.2, test: (_n, c) => c.index === 0 },
    { signal: 'contains navigation', weight: 0.2, test: (n) => count(n, 'nav') > 0 || count(n, 'a') >= 3 },
  ] },
  { category: 'navigation', signals: [
    { signal: '<nav> element', weight: 0.6, test: (n) => n.tag === 'nav' },
    { signal: 'role="navigation"', weight: 0.5, test: (n) => n.role === 'navigation' },
    { signal: 'mostly links', weight: 0.3, test: (n) => count(n, 'a') >= 3 && count(n, 'p') === 0 },
  ] },
  { category: 'footer', signals: [
    { signal: '<footer> element at page level', weight: 0.5, test: (n) => n.tag === 'footer' },
    { signal: 'role="contentinfo"', weight: 0.5, test: (n) => n.role === 'contentinfo' },
    { signal: 'class names a footer or colophon', weight: 0.3, test: (n) => hasClass(n, /footer|colophon/i) },
    { signal: 'last block on the page', weight: 0.2, test: (_n, c) => c.index === c.total - 1 },
    { signal: 'legal or copyright text', weight: 0.2, test: (n) => /©|copyright|all rights reserved|privacy|terms/i.test(n.text) },
  ] },
  { category: 'hero', signals: [
    { signal: 'contains the page <h1>', weight: 0.45, test: (n) => count(n, 'h1') > 0 },
    { signal: 'first content block', weight: 0.25, test: (_n, c) => c.isFirstContent },
    { signal: 'class names a hero or intro', weight: 0.35, test: (n) => hasClass(n, /hero|intro|masthead|banner|jumbotron|splash/i) },
    { signal: 'short headline with a call to action', weight: 0.15, test: (n) => n.text.length < 600 && (count(n, 'a') + count(n, 'button')) >= 1 },
  ] },
  { category: 'pricing', signals: [
    { signal: 'two or more prices', weight: 0.5, test: (n) => (n.text.match(PRICE) ?? []).length >= 2 },
    { signal: 'class or label names pricing or plans', weight: 0.4, test: (n) => hasClass(n, /pric|plan|tier/i) || /\bplans?\b|pricing/i.test(n.attrs['aria-label'] ?? '') },
    { signal: 'comparison table', weight: 0.2, test: (n) => count(n, 'table') > 0 && (n.text.match(PRICE) ?? []).length >= 1 },
  ] },
  { category: 'testimonials', signals: [
    { signal: '<blockquote>', weight: 0.5, test: (n) => count(n, 'blockquote') > 0 },
    { signal: '<cite> attribution', weight: 0.2, test: (n) => count(n, 'cite') > 0 },
    { signal: 'class names testimonials or quotes', weight: 0.4, test: (n) => hasClass(n, /testimonial|quote|review/i) },
  ] },
  { category: 'authentication', signals: [
    { signal: 'password field', weight: 0.7, test: (n) => find(n, (x) => x.tag === 'input' && x.attrs.type === 'password', 1).length > 0 },
    { signal: 'sign-in wording', weight: 0.3, test: (n) => /sign in|log in|login|sign up|create account/i.test(n.text.slice(0, 300)) },
  ] },
  { category: 'forms', signals: [
    { signal: '<form> with fields', weight: 0.5, test: (n) => count(n, 'form') > 0 && count(n, /^(input|textarea|select)$/) >= 2 },
    { signal: 'labelled inputs', weight: 0.2, test: (n) => count(n, 'label') >= 2 },
  ] },
  { category: 'accordions', signals: [
    { signal: 'several <details> disclosures', weight: 0.6, test: (n) => count(n, 'details') >= 2 },
    { signal: 'aria-expanded controls', weight: 0.4, test: (n) => find(n, (x) => 'aria-expanded' in x.attrs).length >= 2 },
    { signal: 'FAQ wording', weight: 0.2, test: (n) => /faq|frequently asked|questions/i.test(n.text.slice(0, 200)) || hasClass(n, /faq|accordion/i) },
  ] },
  { category: 'tables', signals: [
    { signal: 'data table', weight: 0.5, test: (n) => count(n, 'table') > 0 && count(n, 'th') >= 2 },
  ] },
  { category: 'galleries', signals: [
    { signal: 'four or more images', weight: 0.4, test: (n) => count(n, 'img') >= 4 },
    { signal: 'class names a gallery', weight: 0.4, test: (n) => hasClass(n, /gallery|carousel|slider|masonry/i) },
  ] },
  { category: 'product-listings', signals: [
    { signal: 'repeated items with image and price', weight: 0.7, test: (n) => { const r = repeatedItems(n); return r.size >= 3 && r.withImage && r.withPrice; } },
  ] },
  { category: 'feature-section', signals: [
    { signal: 'three or more repeated items with headings', weight: 0.45, test: (n) => { const r = repeatedItems(n); return r.size >= 3 && r.withHeading; } },
    { signal: 'class names features or services', weight: 0.3, test: (n) => hasClass(n, /feature|service|benefit|practice|capabilit/i) },
  ] },
  { category: 'content-sections', signals: [
    { signal: 'list of linked entries', weight: 0.35, test: (n) => { const r = repeatedItems(n); return r.size >= 3 && count(n, 'a') >= 3 && !r.withImage; } },
    { signal: 'heading and paragraphs', weight: 0.3, test: (n) => count(n, /^h[2-3]$/) >= 1 && count(n, 'p') >= 1 },
    { signal: 'long-form text', weight: 0.2, test: (n) => n.text.length > 300 },
  ] },
  { category: 'contact', signals: [
    { signal: 'email or phone link', weight: 0.3, test: (n) => find(n, (x) => /^(mailto|tel):/.test(x.attrs.href ?? '')).length > 0 },
    { signal: 'contact wording or id', weight: 0.3, test: (n) => hasClass(n, /contact/i) || /contact|get in touch|start a conversation/i.test(firstHeading(n) ?? '') },
  ] },
  { category: 'call-to-action', signals: [
    { signal: 'short block with a button', weight: 0.35, test: (n) => n.text.length < 260 && count(n, /^(a|button)$/) >= 1 && count(n, /^h[2-3]$/) >= 1 },
  ] },
];

function classify(n: InspectedNode, ctx: Ctx, exclude: Set<string> = new Set()): { category: string; confidence: number; evidence: DetectedSegment['evidence'] } {
  let best = { category: 'content-sections', confidence: 0.2, evidence: [{ signal: 'fallback: block of content', weight: 0.2 }] as DetectedSegment['evidence'] };
  for (const rule of RULES) {
    if (exclude.has(rule.category)) continue;
    const hits = rule.signals.filter((s) => {
      try {
        return s.test(n, ctx);
      } catch {
        return false;
      }
    });
    const conf = Math.min(0.98, hits.reduce((a, s) => a + s.weight, 0));
    if (conf > best.confidence) best = { category: rule.category, confidence: Number(conf.toFixed(3)), evidence: hits.map((h) => ({ signal: h.signal, weight: h.weight })) };
  }
  return best;
}

function meaningful(n: InspectedNode): boolean {
  if (!BLOCK_TAGS.has(n.tag) && !/^h[1-6]$/.test(n.tag)) return false;
  if (n.styles.display === 'none') return false;
  return n.text.length > 0 || count(n, /^(img|input|video|picture)$/) > 0;
}

/** Descends through wrappers (main, plain divs that only wrap blocks) to page-level blocks. */
export function pageBlocks(root: InspectedNode): InspectedNode[] {
  const out: InspectedNode[] = [];
  const visit = (n: InspectedNode, depth: number) => {
    for (const c of n.children) {
      if (!meaningful(c)) continue;
      const blockKids = c.children.filter(meaningful);
      const isWrapper = (c.tag === 'main' || (WRAPPER_TAGS.has(c.tag) && !hasClass(c, /hero|header|footer|pricing|section/i)))
        && blockKids.length >= 2
        && blockKids.filter((k) => ['section', 'header', 'footer', 'article', 'aside', 'nav', 'form', 'main'].includes(k.tag) || k.children.length > 1).length >= 2
        && !c.children.some((k) => /^h[1-6]$/.test(k.tag) || k.tag === 'p');
      if (isWrapper && depth < 4) visit(c, depth + 1);
      else out.push(c);
    }
  };
  visit(root, 0);
  return out;
}

function labelFor(n: InspectedNode, category: string): string {
  const h = firstHeading(n);
  const base = category.replace(/-/g, ' ');
  const name = base.charAt(0).toUpperCase() + base.slice(1);
  if (category === 'header' || category === 'footer' || category === 'navigation') return name;
  return h ? `${name}: ${h.slice(0, 60)}` : name;
}

export function segmentPage(root: InspectedNode, interactions: InteractionEvidence[] = []): DetectedSegment[] {
  const blocks = pageBlocks(root);
  const firstContent = blocks.findIndex((b) => !['header', 'nav'].includes(b.tag) && b.role !== 'banner' && !hasClass(b, /header|topbar|masthead/i) && b.tag !== 'footer');
  const segs: DetectedSegment[] = [];
  blocks.forEach((b, i) => {
    const ctx = { index: i, total: blocks.length, isFirstContent: i === firstContent };
    // An element is the page header/footer only at the edges of the page.
    const exclude = new Set<string>();
    if (i !== 0 && i !== 1) exclude.add('header');
    if (i < blocks.length - 2) exclude.add('footer');
    if (b.tag !== 'nav' && b.role !== 'navigation') exclude.add('navigation');
    const c = classify(b, ctx, exclude);
    const children: DetectedSegment[] = [];
    // Nested independent components worth extracting on their own.
    for (const inner of find(b, (x) => x !== b && (x.tag === 'nav' || x.tag === 'form' || x.tag === 'table' || (x.tag === 'blockquote' && c.category !== 'testimonials')), 4)) {
      const innerCtx = { index: 1, total: 3, isFirstContent: false };
      const ic = classify(inner, innerCtx, new Set(['header', 'footer', 'hero', 'call-to-action']));
      if (ic.category === c.category) continue;
      children.push({ path: inner.path, label: labelFor(inner, ic.category), category: ic.category, confidence: ic.confidence, evidence: ic.evidence, text: inner.text.slice(0, 280), children: [], interactions: interactionsWithin(inner.path, interactions) });
    }
    segs.push({ path: b.path, label: labelFor(b, c.category), category: c.category, confidence: c.confidence, evidence: c.evidence, text: b.text.slice(0, 280), children, interactions: interactionsWithin(b.path, interactions) });
  });
  return segs;
}

function interactionsWithin(path: string, list: InteractionEvidence[]): InteractionEvidence[] {
  return list.filter((i) => i.target === path || i.target.startsWith(path + '>'));
}

/** Resolves a DOM path produced by the inspector back to an element of the snapshot. */
export function elementByPath($: cheerio.CheerioAPI, path: string): cheerio.Cheerio<Element> | null {
  let cur = $('body') as cheerio.Cheerio<Element>;
  if (!cur.length) return null;
  const parts = path.split('>');
  if (parts[0] !== 'body') return null;
  for (const part of parts.slice(1)) {
    const [tag, idx] = part.split(':');
    const next = cur.children(tag).eq(Number(idx));
    if (!next.length) return null;
    cur = next as cheerio.Cheerio<Element>;
  }
  return cur;
}

/** Returns the inspected node at a path. */
export function nodeByPath(root: InspectedNode, path: string): InspectedNode | null {
  if (root.path === path) return root;
  for (const c of root.children) {
    if (path === c.path || path.startsWith(c.path + '>')) return nodeByPath(c, path);
  }
  return null;
}

export function segmentChildren(node: InspectedNode): InspectedNode[] {
  return node.children.filter(meaningful);
}

export { classify as classifyBlock };
