import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';

/**
 * Makes our own copy of an openly licensed UI example: the layout, markup and classes stay, while
 * everything that carries someone else's content or runs code goes. Words become lorem ipsum of about
 * the same length, pictures become one neutral placeholder, links point nowhere, and scripts, frames,
 * event handlers and outside fonts are removed. Nothing here fetches or runs anything.
 */
export interface RecreateOptions {
  /** Stylesheet link to put in the copy (a local file name). Other stylesheets are dropped. */
  stylesheet?: string;
  /** File name of the placeholder picture that replaces every image. */
  placeholder?: string;
  title?: string;
}
export interface RecreateResult { html: string; changes: string[] }

const LOREM = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna '
  + 'aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in '
  + 'reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui '
  + 'officia deserunt mollit anim id est laborum').split(' ');
const BY_LENGTH = new Map<number, string[]>();
for (const w of LOREM) BY_LENGTH.set(w.length, [...(BY_LENGTH.get(w.length) ?? []), w]);

/** A small stable hash, so the same input always gives the same copy. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function loremWord(word: string, seed: number): string {
  const len = Math.min(Math.max(word.length, 2), 13);
  let pool: string[] | undefined;
  for (let d = 0; d < 13 && !pool; d++) pool = BY_LENGTH.get(len + d) ?? BY_LENGTH.get(len - d);
  let w = pool![seed % pool!.length]!;
  if (word.length > w.length + 3) w = (w + LOREM[(seed >> 3) % LOREM.length]).slice(0, word.length);
  if (word === word.toUpperCase() && /[A-Z]/.test(word) && word.length > 1) return w.toUpperCase();
  if (/^[A-Z]/.test(word)) return w[0]!.toUpperCase() + w.slice(1);
  return w;
}

/** Swaps every run of letters for a lorem word; digits, spaces and punctuation stay so the shape holds. */
export function loremize(text: string): string {
  let i = 0;
  // A short unit stuck to a number (12k+, 5GB, 24h) is kept, so figures still read as figures.
  return text.replace(/\p{L}+/gu, (word, at: number, all: string) => {
    const touchesDigit = /\d/.test(all[at - 1] ?? '') || /\d/.test(all[at + word.length] ?? '');
    return touchesDigit && word.length <= 3 ? word : loremWord(word, hash(word) + i++ * 7919);
  });
}

const DROP = 'script, noscript, iframe, frame, frameset, object, embed, applet, base, portal, template, link:not([rel~=stylesheet]), meta[http-equiv]';
const TEXT_ATTRS = ['alt', 'title', 'placeholder', 'aria-label', 'aria-description', 'aria-valuetext', 'label', 'data-tooltip'];
const URL_ATTRS = ['href', 'src', 'srcset', 'action', 'formaction', 'poster', 'data', 'xlink:href', 'ping', 'background', 'cite', 'longdesc', 'manifest'];

export function recreateHtml(input: string, opts: RecreateOptions = {}): RecreateResult {
  const $ = cheerio.load(input);
  const changes = new Set<string>();
  const placeholder = opts.placeholder ?? 'placeholder.svg';

  $(DROP).each((_i, el) => { changes.add(`removed <${(el as any).tagName}>`); $(el).remove(); });
  $('link[rel~=stylesheet]').remove();
  $('style').each((_i, el) => {
    const css = $(el).text();
    let clean = css.replace(/@import[^;]*;/gi, '').replace(/url\(\s*(['"]?)(?!data:image\/svg\+xml)[^)]*\1\s*\)/gi, 'none');
    if (clean !== css) changes.add('removed outside files from inline styles');
    // Words a stylesheet writes onto the page (content: "Follow") are the source's wording too.
    const worded = clean.replace(/(\bcontent\s*:\s*)(["'])([^"'\\\n]*)\2/gi, (m, pre: string, q: string, text: string) =>
      /\p{L}{2,}/u.test(text) ? `${pre}${q}${loremize(text)}${q}` : m);
    if (worded !== clean) { changes.add('replaced text'); clean = worded; }
    if (clean !== css) $(el).text(clean);
  });

  $('*').each((_i, node) => {
    const el = node as any;
    if (!el.attribs) return;
    const $el = $(el);
    for (const name of Object.keys(el.attribs)) {
      const v = String(el.attribs[name]);
      if (/^on/i.test(name)) { $el.removeAttr(name); changes.add('removed event handlers'); continue; }
      if (name === 'style' && /url\(|expression\(|@import/i.test(v)) {
        $el.attr('style', v.replace(/url\([^)]*\)/gi, 'none').replace(/expression\([^)]*\)/gi, '').replace(/@import[^;]*;?/gi, ''));
        changes.add('removed pictures and outside files from inline styles');
        continue;
      }
      if (URL_ATTRS.includes(name.toLowerCase())) {
        if (el.tagName === 'img' || el.tagName === 'source' || (el.tagName === 'input' && $el.attr('type') === 'image') || name === 'poster') {
          if (name === 'src' || name === 'poster') { $el.attr(name, placeholder); changes.add('replaced pictures with a placeholder'); } else $el.removeAttr(name);
          continue;
        }
        if (el.tagName === 'use' || name === 'xlink:href') { if (!v.startsWith('#')) $el.removeAttr(name); continue; }
        if (name === 'href' && el.tagName === 'a') { $el.attr('href', '#'); changes.add('pointed links nowhere'); continue; }
        if (name === 'action' || name === 'formaction') { $el.attr(name, '#'); changes.add('pointed forms nowhere'); continue; }
        $el.removeAttr(name);
        continue;
      }
      if (TEXT_ATTRS.includes(name.toLowerCase()) && v.trim()) { $el.attr(name, loremize(v)); changes.add('replaced text'); }
      if (name === 'value' && el.tagName !== 'option' && !['checkbox', 'radio', 'hidden', 'range', 'color'].includes(String($el.attr('type')))) {
        if (/\p{L}/u.test(v)) { $el.attr('value', loremize(v)); changes.add('replaced text'); }
      }
    }
  });
  // Logos and brand marks are not covered by a code licence. An SVG that carries its own colours, a long
  // drawing, or that is the only visible content of a link (a social or brand icon) becomes a plain shape.
  $('svg').each((_i, el) => {
    const $svg = $(el);
    if ($svg.parents('svg').length) return;
    const pathLen = $svg.find('path, polygon, polyline').toArray().reduce((n, p) => n + String($(p).attr('d') ?? $(p).attr('points') ?? '').length, 0);
    const colours = $svg.find('*').addBack().toArray().some((n) => ['fill', 'stroke', 'stop-color'].some((a) => {
      const v = String($(n).attr(a) ?? '').trim().toLowerCase();
      return v && !['none', 'currentcolor', 'transparent', 'inherit'].includes(v) && !v.startsWith('url(');
    }));
    const link = $svg.closest('a');
    const iconOnly = link.length > 0 && link.clone().find('svg, .sr-only').remove().end().text().trim() === '';
    if (!colours && pathLen <= 1500 && !iconOnly) return;
    const vb = String($svg.attr('viewBox') ?? '0 0 24 24').split(/[\s,]+/).map(Number);
    const [w, h] = [vb[2] || 24, vb[3] || 24];
    const cls = $svg.attr('class') ?? '';
    $svg.replaceWith(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true"><rect width="${w}" height="${h}" rx="${Math.min(w, h) / (iconOnly ? 2 : 6)}" fill="currentColor" opacity="0.3"/></svg>`);
    changes.add('replaced logos and brand icons with plain shapes');
  });
  $('html').removeClass('dark');
  $('video, audio').each((_i, el) => { $(el).replaceWith(`<img src="${placeholder}" alt="" class="${$(el).attr('class') ?? ''}">`); changes.add('replaced media with a placeholder'); });

  const walk = (nodes: AnyNode[]) => {
    for (const n of nodes) {
      const any = n as any;
      if (any.type === 'text') {
        if (/\p{L}/u.test(any.data)) { any.data = loremize(any.data); changes.add('replaced text'); }
      } else if (any.children && !['svg', 'style', 'code', 'pre'].includes(any.name)) {
        walk(any.children);
      } else if (any.name === 'code' || any.name === 'pre') {
        walk(any.children ?? []);
      }
    }
  };
  walk($.root().children().toArray() as AnyNode[]);

  $('title').text(opts.title ?? 'Recreated component');
  if (opts.stylesheet) $('head').append(`<link rel="stylesheet" href="${opts.stylesheet}">`);
  return { html: $.html(), changes: [...changes].sort() };
}

/** Removes @import rules and outside urls (fonts, pictures) from a stylesheet; local data: SVGs stay. */
export function cleanStylesheet(css: string): { css: string; removed: string[] } {
  const removed: string[] = [];
  const out = css
    .replace(/@import\s+(?:url\()?\s*["']?([^"')\s;]+)["']?\s*\)?[^;]*;/gi, (_m, u) => { removed.push(`@import ${u}`); return ''; })
    .replace(/url\(\s*(["']?)(https?:)?\/\/[^)]*\1\s*\)/gi, (m) => { removed.push(m.slice(0, 120)); return 'none'; });
  return { css: out, removed };
}

/** A plain grey picture with no content of its own. */
export const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><rect width="1200" height="800" fill="#e5e7eb"/><path d="M480 520l120-140 90 100 60-60 110 100z" fill="#cbd5e1"/><circle cx="720" cy="330" r="40" fill="#cbd5e1"/></svg>`;
