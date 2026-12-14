import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';
import { safeFetch, type NetPolicy } from '../security/net.ts';
import { DilError } from '../errors.ts';
import {
  parseCss, mediaMatches, specificity, compareSpec, splitSelectors, DYNAMIC_PSEUDO, PSEUDO_ELEMENT,
  INHERITED, expandShorthand, resolveVars, type FlatRule,
} from './css.ts';
import type { InspectedNode, InteractionEvidence, Inspector, PageInspection } from './types.ts';

/**
 * Static inspection: fetches HTML and stylesheets without running any page script,
 * resolves the CSS cascade for a set of tracked properties at each viewport width, and
 * builds an inspection tree. It cannot measure layout or take screenshots; those
 * limitations are recorded on every result.
 */

const TRACKED = new Set([
  'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height',
  'letter-spacing', 'text-transform', 'text-align', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'gap', 'row-gap', 'column-gap', 'display',
  'grid-template-columns', 'flex-direction', 'flex-wrap', 'justify-content', 'align-items', 'border', 'border-top', 'border-bottom',
  'border-color', 'border-width', 'border-top-color', 'border-bottom-color', 'border-radius', 'box-shadow', 'max-width', 'width',
  'min-height', 'position', 'transition', 'animation', 'animation-name', 'z-index', 'opacity', 'object-fit', 'aspect-ratio', 'columns', 'column-count',
]);
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta', 'head', 'iframe', 'object', 'embed', 'svg', 'canvas', 'br', 'wbr', 'source', 'track']);
const KEEP_ATTRS = /^(href|src|alt|type|name|placeholder|for|role|title|aria-[\w-]+|data-component|datetime|open|colspan|rowspan|width|height|loading)$/;
const MAX_DEPTH = 14;
const MAX_CHILDREN = 80;

export function sanitizeHtml($: cheerio.CheerioAPI, baseUrl?: string): void {
  $('script, noscript, iframe, object, embed, frame, frameset, applet, base, meta[http-equiv]').remove();
  $('*').each((_i, el) => {
    const e = el as Element;
    for (const name of Object.keys(e.attribs ?? {})) {
      const v = e.attribs[name] ?? '';
      if (/^on/i.test(name) || /^\s*(javascript|vbscript|data:text\/html)/i.test(v)) {
        delete e.attribs[name];
      } else if (baseUrl && ['href', 'src', 'poster', 'action'].includes(name)) {
        try {
          e.attribs[name] = new URL(v, baseUrl).toString();
        } catch {
          delete e.attribs[name];
        }
      } else if (baseUrl && name === 'srcset') {
        e.attribs[name] = v.split(',').map((part) => {
          const [u, d] = part.trim().split(/\s+/);
          try {
            return [new URL(u, baseUrl).toString(), d].filter(Boolean).join(' ');
          } catch {
            return '';
          }
        }).filter(Boolean).join(', ');
      }
    }
  });
}

export function absolutizeCssUrls(css: string, base: string): string {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => {
    if (/^(data:|#)/.test(u)) return m;
    try {
      return `url(${q}${new URL(u, base).toString()}${q})`;
    } catch {
      return m;
    }
  });
}

function domPath(el: Element, $: cheerio.CheerioAPI): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur.type === 'tag' && cur.name !== 'html') {
    const parent = cur.parent as Element | null;
    const name: string = cur.name;
    const sameTag = parent ? (parent.children ?? []).filter((c: AnyNode) => (c as Element).type === 'tag' && (c as Element).name === name) : [];
    parts.unshift(cur.name === 'body' ? 'body' : `${name}:${sameTag.indexOf(cur)}`);
    cur = parent && parent.type === 'tag' ? parent : null;
  }
  void $;
  return parts.join('>');
}

export function collapseText(s: string, max = 400): string {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

interface Computed { decls: Map<string, { value: string; spec: [number, number, number]; order: number; important: boolean }>; vars: Record<string, string> }

/** Applies the cascade for one viewport width. Returns resolved tracked styles per element. */
function cascade($: cheerio.CheerioAPI, rules: FlatRule[], width: number, interactions: InteractionEvidence[] | null): Map<Element, Record<string, string>> {
  const matched = new Map<Element, Computed>();
  const get = (el: Element) => {
    let c = matched.get(el);
    if (!c) {
      c = { decls: new Map(), vars: {} };
      matched.set(el, c);
    }
    return c;
  };
  for (const rule of rules) {
    if (!mediaMatches(rule.media, width)) continue;
    for (const sel of splitSelectors(rule.selector)) {
      if (PSEUDO_ELEMENT.test(sel)) continue;
      if (DYNAMIC_PSEUDO.test(sel)) {
        if (interactions) {
          const pseudo = sel.match(DYNAMIC_PSEUDO)![1];
          const base = sel.replace(new RegExp(`:${pseudo}\\b(\\([^)]*\\))?`, 'g'), '').trim() || '*';
          const type = pseudo.startsWith('focus') ? 'focus' : pseudo === 'hover' ? 'hover' : pseudo === 'active' ? 'micro-interactions' : 'state-transitions';
          let targets: Element[] = [];
          try { targets = ($(base) as cheerio.Cheerio<Element>).toArray().slice(0, 12); } catch { /* unsupported selector */ }
          for (const el of targets) {
            interactions.push({
              type, target: domPath(el, $), level: 'observed', method: 'css-declared',
              detail: `${sel} changes ${rule.decls.map((d) => d.prop).slice(0, 5).join(', ')}`,
            });
          }
        }
        continue;
      }
      let els: cheerio.Cheerio<Element>;
      try {
        els = $(sel) as cheerio.Cheerio<Element>;
      } catch {
        continue; // selector not supported by css-select
      }
      if (els.length === 0) continue;
      const spec = specificity(sel);
      els.each((_i, el) => {
        const c = get(el);
        for (const d of rule.decls) {
          if (d.prop.startsWith('--')) {
            c.vars[d.prop] = d.value;
            continue;
          }
          for (const [p, v] of expandShorthand(d.prop, d.value)) {
            if (!TRACKED.has(p)) continue;
            const prev = c.decls.get(p);
            const candidate = { value: v, spec, order: rule.order, important: d.important };
            if (!prev || (candidate.important && !prev.important) || (candidate.important === prev.important && (compareSpec(spec, prev.spec) > 0 || (compareSpec(spec, prev.spec) === 0 && rule.order >= prev.order)))) {
              c.decls.set(p, candidate);
            }
          }
        }
      });
    }
  }
  // Inline styles win over stylesheet rules (unless !important there).
  $('[style]').each((_i, el) => {
    const c = get(el as Element);
    for (const part of ((el as Element).attribs.style ?? '').split(';')) {
      const idx = part.indexOf(':');
      if (idx < 0) continue;
      const prop = part.slice(0, idx).trim().toLowerCase();
      const value = part.slice(idx + 1).replace(/!important/, '').trim();
      if (prop.startsWith('--')) {
        c.vars[prop] = value;
        continue;
      }
      for (const [p, v] of expandShorthand(prop, value)) {
        if (!TRACKED.has(p)) continue;
        const prev = c.decls.get(p);
        if (!prev || !prev.important) c.decls.set(p, { value: v, spec: [1, 0, 0], order: Infinity, important: false });
      }
    }
  });

  // Walk the tree to apply inheritance and resolve var().
  const resolved = new Map<Element, Record<string, string>>();
  const walk = (el: Element, inherited: Record<string, string>, vars: Record<string, string>) => {
    const c = matched.get(el);
    const myVars = c ? { ...vars, ...c.vars } : vars;
    const styles: Record<string, string> = {};
    for (const [k, v] of Object.entries(inherited)) styles[k] = v;
    if (c) for (const [k, d] of c.decls) styles[k] = d.value === 'inherit' ? (inherited[k] ?? '') : resolveVars(d.value, myVars);
    resolved.set(el, styles);
    const nextInherited: Record<string, string> = {};
    for (const k of INHERITED) if (styles[k]) nextInherited[k] = styles[k];
    for (const child of el.children ?? []) if ((child as Element).type === 'tag') walk(child as Element, nextInherited, myVars);
  };
  const html = $('html').get(0) as Element | undefined;
  if (html) walk(html, {}, {});
  return resolved;
}

export interface StaticInspectorOptions {
  policy: NetPolicy;
  maxStylesheets?: number;
}

export class StaticInspector implements Inspector {
  name = 'static' as const;
  opts: StaticInspectorOptions;
  constructor(opts: StaticInspectorOptions) {
    this.opts = opts;
  }
  async available() {
    return { ok: true };
  }

  async inspect(input: { url?: string; html?: string; baseUrl?: string; viewports: { name: string; width: number; height: number }[] }): Promise<PageInspection> {
    const t0 = Date.now();
    const limitations: string[] = [
      'Static inspection: no page scripts were run, so content rendered by JavaScript is missing.',
      'No layout measurement or screenshots: component boundaries come from DOM structure and CSS, not pixels.',
      'Hover and focus behaviour is taken from CSS rules (declared), not from interacting with the page.',
    ];
    let html = input.html;
    let finalUrl = input.baseUrl ?? input.url ?? 'about:blank';
    if (!html) {
      if (!input.url) throw new DilError('bad_request', 'Static inspection needs a URL or HTML');
      const res = await safeFetch(input.url, this.opts.policy);
      if (res.status >= 400) throw new DilError('fetch_failed', `The page answered HTTP ${res.status}`, 502, { status: res.status });
      const type = res.headers['content-type'] ?? '';
      if (type && !/html|xml/.test(type)) throw new DilError('unsupported_content', `Expected an HTML page, got ${type}`);
      html = res.body.toString('utf8');
      finalUrl = res.url;
    }
    const fetchMs = Date.now() - t0;
    const t1 = Date.now();
    const $ = cheerio.load(html);
    const base = /^https?:/.test(finalUrl) ? finalUrl : undefined;

    // Collect CSS before sanitizing removes <link> elements' context.
    const stylesheets: PageInspection['stylesheets'] = [];
    const cssParts: string[] = [];
    const links = $('link[rel~="stylesheet"][href]').toArray().slice(0, this.opts.maxStylesheets ?? 10);
    for (const link of links) {
      const href = (link as Element).attribs.href;
      if (!base) {
        stylesheets.push({ url: href, status: 'skipped: no base URL for an uploaded file', bytes: 0 });
        continue;
      }
      const abs = new URL(href, base).toString();
      try {
        const r = await safeFetch(abs, { ...this.opts.policy, maxBytes: Math.min(this.opts.policy.maxBytes, 2_000_000) });
        if (r.status >= 400) {
          stylesheets.push({ url: abs, status: `http ${r.status}`, bytes: 0 });
          continue;
        }
        cssParts.push(absolutizeCssUrls(r.body.toString('utf8'), abs));
        stylesheets.push({ url: abs, status: 'loaded', bytes: r.body.length });
      } catch (e: any) {
        stylesheets.push({ url: abs, status: `failed: ${e.code ?? e.message}`, bytes: 0 });
      }
    }
    if ($('link[rel~="stylesheet"]').length > links.length) limitations.push(`Only the first ${links.length} stylesheets were loaded.`);
    $('style').each((_i, el) => {
      cssParts.push(base ? absolutizeCssUrls($(el).text(), base) : $(el).text());
    });
    const css = cssParts.join('\n');
    if (/@import\s/.test(css)) limitations.push('@import rules were not followed.');

    const parsed = parseCss(css);
    limitations.push(...parsed.errors);
    sanitizeHtml($, base);

    const interactions: InteractionEvidence[] = [];
    const primary = input.viewports[0];
    const perViewport = new Map<string, Map<Element, Record<string, string>>>();
    for (const vp of input.viewports) perViewport.set(vp.name, cascade($, parsed.rules, vp.width, vp === primary ? interactions : null));
    const primaryStyles = perViewport.get(primary.name)!;

    const customProperties: Record<string, string> = {};
    for (const r of parsed.rules) {
      if (r.media) continue;
      if (/^(:root|html)$/.test(r.selector.trim())) for (const d of r.decls) if (d.prop.startsWith('--')) customProperties[d.prop] = d.value;
    }

    const build = (el: Element, depth: number): InspectedNode | null => {
      if (SKIP_TAGS.has(el.name)) return null;
      const styles = primaryStyles.get(el) ?? {};
      if (styles.display === 'none' && depth > 1) return null;
      const attrs: Record<string, string> = {};
      for (const [k, v] of Object.entries(el.attribs ?? {})) if (KEEP_ATTRS.test(k)) attrs[k] = String(v).slice(0, 300);
      const responsive: Record<string, Record<string, string>> = {};
      for (const vp of input.viewports.slice(1)) {
        const s = perViewport.get(vp.name)!.get(el) ?? {};
        const diff: Record<string, string> = {};
        for (const k of new Set([...Object.keys(s), ...Object.keys(styles)])) if (s[k] !== styles[k]) diff[k] = s[k] ?? 'initial';
        if (Object.keys(diff).length) responsive[vp.name] = diff;
      }
      const children: InspectedNode[] = [];
      if (depth < MAX_DEPTH) {
        for (const c of (el.children ?? []).filter((n: AnyNode) => (n as Element).type === 'tag').slice(0, MAX_CHILDREN)) {
          const n = build(c as Element, depth + 1);
          if (n) children.push(n);
        }
      }
      return {
        path: domPath(el, $),
        tag: el.name,
        id: el.attribs?.id,
        classes: (el.attribs?.class ?? '').split(/\s+/).filter(Boolean).slice(0, 12),
        role: el.attribs?.role,
        attrs,
        text: collapseText($(el).text()),
        styles,
        responsive: Object.keys(responsive).length ? responsive : undefined,
        children,
      };
    };
    const body = $('body').get(0) as Element | undefined;
    if (!body) throw new DilError('unsupported_content', 'The document has no <body>');
    const root = build(body, 0)!;

    // Interaction evidence from semantics and declared motion.
    $('details').each((_i, el) => {
      interactions.push({ type: 'disclosure', target: domPath(el as Element, $), level: 'observed', method: 'dom-semantics', detail: '<details>/<summary> disclosure' });
    });
    $('[aria-expanded]').each((_i, el) => {
      interactions.push({ type: 'disclosure', target: domPath(el as Element, $), level: 'observed', method: 'dom-semantics', detail: 'Control with aria-expanded' });
    });
    for (const [el, s] of primaryStyles) {
      if (s.transition && s.transition !== 'none' && el.name !== 'html') interactions.push({ type: 'state-transitions', target: domPath(el, $), level: 'observed', method: 'css-declared', detail: `transition: ${s.transition}` });
      if ((s.animation && s.animation !== 'none') || s['animation-name']) interactions.push({ type: 'animation', target: domPath(el, $), level: 'observed', method: 'css-declared', detail: `animation: ${s.animation ?? s['animation-name']}` });
      if (s.position === 'sticky' || s.position === 'fixed') interactions.push({ type: 'scroll', target: domPath(el, $), level: 'observed', method: 'css-declared', detail: `position: ${s.position}` });
    }
    if (parsed.mediaQueries.some((q) => q.includes('prefers-reduced-motion'))) {
      interactions.push({ type: 'animation', target: 'document', level: 'observed', method: 'css-declared', detail: 'Declares a prefers-reduced-motion query' });
    }

    const fonts: PageInspection['fonts'] = parsed.fontFaces.map((f) => ({ family: f.family, source: 'font-face' as const }));
    const seenStacks = new Set<string>();
    for (const s of primaryStyles.values()) if (s['font-family'] && !seenStacks.has(s['font-family'])) {
      seenStacks.add(s['font-family']);
      fonts.push({ family: s['font-family'], source: 'stack' });
    }
    $('link[href*="fonts.googleapis"], link[href*="use.typekit"]').each((_i, el) => {
      fonts.push({ family: 'external font service', source: 'link', url: (el as Element).attribs.href });
    });

    const siteLinks = new Set<string>();
    if (base) {
      const origin = new URL(base).origin;
      $('a[href]').each((_i, el) => {
        try {
          const u = new URL((el as Element).attribs.href, base);
          u.hash = '';
          if (u.origin === origin && u.toString() !== base) siteLinks.add(u.toString());
        } catch { /* ignore */ }
      });
    }

    return {
      url: input.url ?? finalUrl,
      finalUrl,
      title: collapseText($('title').first().text() || $('h1').first().text() || 'Untitled page', 200),
      lang: $('html').attr('lang'),
      engine: 'static',
      html: $.html(),
      css,
      root,
      viewports: input.viewports.map((v) => ({ ...v })),
      interactions: dedupeInteractions(interactions),
      mediaQueries: parsed.mediaQueries,
      customProperties,
      stylesheets,
      fonts,
      links: [...siteLinks].slice(0, 200),
      limitations,
      timings: { fetchMs, parseMs: Date.now() - t1 },
    };
  }
}

export function dedupeInteractions(list: InteractionEvidence[]): InteractionEvidence[] {
  const seen = new Set<string>();
  return list.filter((i) => {
    const k = `${i.type}|${i.target}|${i.method}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 300);
}
