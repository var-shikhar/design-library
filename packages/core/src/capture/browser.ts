import * as cheerio from 'cheerio';
import { existsSync } from 'node:fs';
import { lookup } from 'node:dns/promises';
import { validateUrl, isBlockedAddress, type NetPolicy } from '../security/net.ts';
import { DilError } from '../errors.ts';
import { parseCss } from './css.ts';
import { sanitizeHtml, collapseText, dedupeInteractions } from './static.ts';
import type { InspectedNode, InteractionEvidence, Inspector, PageInspection, ViewportCapture } from './types.ts';

/**
 * Browser inspection with Playwright. Each capture runs in a fresh, isolated browser
 * context with no cookies or credentials. Every network request the page makes is checked
 * against the same SSRF policy as the static fetcher. Uploaded HTML is rendered with
 * JavaScript disabled. Screenshots, layout boxes and hover/focus behaviour are measured,
 * so interactions recorded here are browser-verified.
 */

type Browser = import('playwright-core').Browser;
type Page = import('playwright-core').Page;

export async function resolveChromium(configured?: string): Promise<string | undefined> {
  if (configured && existsSync(configured)) return configured;
  if (existsSync('/tmp/chromium')) return '/tmp/chromium';
  try {
    const mod: any = await import('@sparticuz/chromium' as string);
    const p = await mod.default.executablePath();
    if (p && existsSync(p)) return p;
  } catch { /* optional dependency */ }
  for (const p of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/opt/google/chrome/chrome']) if (existsSync(p)) return p;
  return undefined;
}

let shared: Promise<Browser> | null = null;
export async function getBrowser(chromiumPath?: string): Promise<Browser> {
  if (!shared) {
    shared = (async () => {
      const { chromium } = await import('playwright-core');
      const executablePath = await resolveChromium(chromiumPath);
      if (!executablePath) throw new DilError('browser_unavailable', 'No Chromium executable found. Set DIL_CHROMIUM_PATH or install Chrome.');
      return chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-gpu', '--no-zygote', '--disable-dev-shm-usage', '--font-render-hinting=none'] });
    })();
    shared.catch(() => { shared = null; });
  }
  return shared;
}
export async function closeBrowser() {
  if (shared) {
    const b = await shared.catch(() => null);
    shared = null;
    await b?.close().catch(() => {});
  }
}

/** Runs in the page: builds the inspection tree with computed styles and layout boxes. */
function collectTree(args: { props: string[]; skip: string[]; maxDepth: number; maxChildren: number }) {
  const { props, skip, maxDepth, maxChildren } = args;
  const keep = /^(href|src|alt|type|name|placeholder|for|role|title|aria-[\w-]+|data-component|datetime|open|colspan|rowspan|width|height|loading)$/;
  const pathOf = (el: Element): string => {
    const parts: string[] = [];
    let cur: Element | null = el;
    while (cur && cur.tagName.toLowerCase() !== 'html') {
      const name = cur.tagName.toLowerCase();
      if (name === 'body') {
        parts.unshift('body');
        break;
      }
      const parent: Element | null = cur.parentElement;
      const same = parent ? Array.from(parent.children).filter((c) => c.tagName.toLowerCase() === name) : [];
      parts.unshift(`${name}:${same.indexOf(cur)}`);
      cur = parent;
    }
    return parts.join('>');
  };
  const build = (el: Element, depth: number): any => {
    const tag = el.tagName.toLowerCase();
    if (skip.includes(tag)) return null;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' && depth > 1) return null;
    const styles: Record<string, string> = {};
    for (const p of props) {
      const v = cs.getPropertyValue(p);
      if (v && v !== 'normal' && v !== 'none' && v !== 'auto' && v !== '0px' && v !== 'rgba(0, 0, 0, 0)') styles[p] = v;
    }
    if (cs.display) styles.display = cs.display;
    const r = el.getBoundingClientRect();
    const attrs: Record<string, string> = {};
    for (const a of Array.from(el.attributes)) if (keep.test(a.name)) attrs[a.name] = a.value.slice(0, 300);
    const children: any[] = [];
    if (depth < maxDepth) for (const c of Array.from(el.children).slice(0, maxChildren)) {
      const n = build(c, depth + 1);
      if (n) children.push(n);
    }
    return {
      path: pathOf(el), tag, id: el.id || undefined, classes: Array.from(el.classList).slice(0, 12), role: el.getAttribute('role') || undefined,
      attrs, text: (el as HTMLElement).innerText ?? el.textContent ?? '', styles,
      box: { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }, children,
    };
  };
  return {
    tree: build(document.body, 0),
    docHeight: document.documentElement.scrollHeight,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    css: Array.from(document.styleSheets).map((s) => {
      try {
        return Array.from(s.cssRules).map((r) => r.cssText).join('\n');
      } catch {
        return '';
      }
    }).join('\n'),
    title: document.title,
    lang: document.documentElement.lang || undefined,
  };
}

const PROPS = [
  'color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
  'text-transform', 'text-align', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'margin-top', 'margin-bottom', 'row-gap', 'column-gap',
  'grid-template-columns', 'flex-direction', 'justify-content', 'align-items', 'border-top', 'border-bottom', 'border-top-color', 'border-radius',
  'box-shadow', 'max-width', 'position', 'transition', 'animation-name', 'z-index', 'opacity', 'object-fit', 'column-count',
];
const SKIP = ['script', 'style', 'noscript', 'template', 'link', 'meta', 'head', 'iframe', 'object', 'embed', 'svg', 'canvas', 'br', 'wbr', 'source', 'track'];

function normalizeTree(raw: any, vp: string, into?: InspectedNode): InspectedNode {
  const node: InspectedNode = into ?? {
    path: raw.path, tag: raw.tag, id: raw.id, classes: raw.classes, role: raw.role, attrs: raw.attrs,
    text: collapseText(raw.text ?? ''), styles: raw.styles, children: [], boxes: {},
  };
  node.boxes = { ...(node.boxes ?? {}), [vp]: raw.box };
  if (!into) {
    node.children = (raw.children ?? []).map((c: any) => normalizeTree(c, vp));
  } else {
    // Merge layout boxes and style differences from another viewport by matching paths.
    const diff: Record<string, string> = {};
    for (const k of new Set([...Object.keys(raw.styles ?? {}), ...Object.keys(node.styles)])) if (raw.styles?.[k] !== node.styles[k]) diff[k] = raw.styles?.[k] ?? 'initial';
    if (Object.keys(diff).length) node.responsive = { ...(node.responsive ?? {}), [vp]: diff };
    const byPath = new Map<string, any>((raw.children ?? []).map((c: any) => [c.path, c]));
    for (const child of node.children) {
      const match = byPath.get(child.path);
      if (match) normalizeTree(match, vp, child);
    }
  }
  return node;
}

export interface BrowserInspectorOptions {
  policy: NetPolicy;
  chromiumPath?: string;
  screenshot?: (viewport: string, png: Buffer) => Promise<string>; // stores and returns a key
  maxScreenshotHeight?: number;
  hoverSamples?: number;
}

export class BrowserInspector implements Inspector {
  name = 'browser' as const;
  opts: BrowserInspectorOptions;
  constructor(opts: BrowserInspectorOptions) {
    this.opts = opts;
  }

  async available() {
    const p = await resolveChromium(this.opts.chromiumPath);
    if (!p) return { ok: false, reason: 'No Chromium executable was found on this machine' };
    try {
      await getBrowser(this.opts.chromiumPath);
      return { ok: true };
    } catch (e: any) {
      return { ok: false, reason: `Chromium did not start: ${e.message}` };
    }
  }

  private async guardRoutes(page: Page) {
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      if (url.startsWith('data:') || url === 'about:blank') return route.continue();
      try {
        const u = validateUrl(url, this.opts.policy);
        const host = u.hostname.replace(/^\[|\]$/g, '');
        if (!this.opts.policy.allowPrivateHosts.includes(host)) {
          const addrs = await lookup(host, { all: true });
          if (addrs.some((a) => isBlockedAddress(a.address))) return route.abort('blockedbyclient');
        }
        return route.continue();
      } catch {
        return route.abort('blockedbyclient');
      }
    });
  }

  async inspect(input: { url?: string; html?: string; baseUrl?: string; viewports: { name: string; width: number; height: number }[] }): Promise<PageInspection> {
    const t0 = Date.now();
    const browser = await getBrowser(this.opts.chromiumPath);
    const fromUpload = !input.url;
    const context = await browser.newContext({
      javaScriptEnabled: !fromUpload,
      serviceWorkers: 'block',
      acceptDownloads: false,
      bypassCSP: false,
      viewport: { width: input.viewports[0].width, height: input.viewports[0].height },
      userAgent: 'Mozilla/5.0 DesignIntelligenceLibrary/0.1 (inspection)',
    });
    const limitations: string[] = [];
    if (fromUpload) limitations.push('Uploaded HTML was rendered with JavaScript disabled.');
    try {
      const page = await context.newPage();
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      await this.guardRoutes(page);
      let finalUrl = input.baseUrl ?? input.url ?? 'about:blank';
      if (input.url) {
        validateUrl(input.url, this.opts.policy);
        const res = await page.goto(input.url, { waitUntil: 'domcontentloaded', timeout: this.opts.policy.timeoutMs });
        if (!res) throw new DilError('fetch_failed', 'The page did not respond');
        if (res.status() >= 400) throw new DilError('fetch_failed', `The page answered HTTP ${res.status()}`, 502);
        await page.waitForLoadState('networkidle', { timeout: Math.min(8000, this.opts.policy.timeoutMs) }).catch(() => limitations.push('Network did not go idle; captured after the load timeout.'));
        finalUrl = page.url();
      } else {
        await page.setContent(input.html!, { waitUntil: 'load', timeout: this.opts.policy.timeoutMs });
      }
      const fetchMs = Date.now() - t0;
      const t1 = Date.now();

      let root: InspectedNode | undefined;
      let css = '';
      let title = '';
      let lang: string | undefined;
      const viewports: ViewportCapture[] = [];
      for (const vp of input.viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(150);
        const data = await page.evaluate(collectTree, { props: PROPS, skip: SKIP, maxDepth: 14, maxChildren: 80 });
        if (!root) {
          root = normalizeTree(data.tree, vp.name);
          css = data.css;
          title = data.title;
          lang = data.lang;
        } else normalizeTree(data.tree, vp.name, root);
        let screenshotKey: string | undefined;
        if (this.opts.screenshot) {
          const maxH = this.opts.maxScreenshotHeight ?? 6000;
          const png = await page.screenshot({ fullPage: data.docHeight <= maxH, clip: data.docHeight > maxH ? { x: 0, y: 0, width: vp.width, height: maxH } : undefined, animations: 'disabled' });
          if (data.docHeight > maxH) limitations.push(`${vp.name} screenshot was cut at ${maxH}px of ${data.docHeight}px.`);
          screenshotKey = await this.opts.screenshot(vp.name, png);
        }
        viewports.push({ ...vp, screenshotKey, documentHeight: data.docHeight, horizontalOverflow: data.overflow });
      }

      await page.setViewportSize({ width: input.viewports[0].width, height: input.viewports[0].height });
      const interactions = await this.probeInteractions(page);
      const html = await page.content();
      const $ = cheerio.load(html);
      sanitizeHtml($, /^https?:/.test(finalUrl) ? finalUrl : undefined);
      const parsed = parseCss(css);
      const customProperties: Record<string, string> = {};
      for (const r of parsed.rules) if (!r.media && /^(:root|html)$/.test(r.selector.trim())) for (const d of r.decls) if (d.prop.startsWith('--')) customProperties[d.prop] = d.value;
      if (parsed.mediaQueries.some((q) => q.includes('prefers-reduced-motion'))) interactions.push({ type: 'animation', target: 'document', level: 'observed', method: 'css-declared', detail: 'Declares a prefers-reduced-motion query' });
      const links = new Set<string>();
      if (/^https?:/.test(finalUrl)) {
        const origin = new URL(finalUrl).origin;
        $('a[href]').each((_i, el) => {
          try {
            const u = new URL($(el).attr('href')!, finalUrl);
            u.hash = '';
            if (u.origin === origin && u.toString() !== finalUrl) links.add(u.toString());
          } catch { /* ignore */ }
        });
      }
      return {
        url: input.url ?? finalUrl, finalUrl, title: collapseText(title || $('h1').first().text() || 'Untitled page', 200), lang,
        engine: 'browser', html: $.html(), css, root: root!, viewports, interactions: dedupeInteractions(interactions),
        mediaQueries: parsed.mediaQueries, customProperties, stylesheets: [],
        fonts: parsed.fontFaces.map((f) => ({ family: f.family, source: 'font-face' as const })),
        links: [...links].slice(0, 200), limitations, timings: { fetchMs, parseMs: Date.now() - t1 },
      };
    } finally {
      await context.close().catch(() => {});
    }
  }

  /** Hovers and keyboard-focuses real elements and records what visibly changes. */
  private async probeInteractions(page: Page): Promise<InteractionEvidence[]> {
    const out: InteractionEvidence[] = [];
    const watched = ['color', 'background-color', 'text-decoration-line', 'border-bottom-color', 'opacity', 'transform', 'box-shadow', 'outline-style', 'outline-color'];
    const handles = await page.$$('a[href], button, summary, [role="button"], input, textarea, select');
    const sample = handles.slice(0, this.opts.hoverSamples ?? 25);
    const pathOf = (el: Element) => {
      const parts: string[] = [];
      let cur: Element | null = el;
      while (cur && cur.tagName.toLowerCase() !== 'html') {
        const name = cur.tagName.toLowerCase();
        if (name === 'body') { parts.unshift('body'); break; }
        const parent: Element | null = cur.parentElement;
        const same = parent ? Array.from(parent.children).filter((c) => c.tagName.toLowerCase() === name) : [];
        parts.unshift(`${name}:${same.indexOf(cur)}`);
        cur = parent;
      }
      return parts.join('>');
    };
    for (const h of sample) {
      try {
        if (!(await h.isVisible())) continue;
        const before = await h.evaluate((el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)])), watched);
        await h.hover({ timeout: 1000 });
        await page.waitForTimeout(350);
        const after = await h.evaluate((el, props) => Object.fromEntries(props.map((p) => [p, getComputedStyle(el).getPropertyValue(p)])), watched);
        const changed = watched.filter((p) => before[p] !== after[p] && !p.startsWith('outline'));
        const path = await h.evaluate(pathOf);
        if (changed.length) out.push({ type: 'hover', target: path, level: 'observed', method: 'browser-verified', detail: `Hover changes ${changed.map((p) => `${p} ${before[p]} → ${after[p]}`).join('; ')}` });
      } catch { /* element detached or covered */ }
    }
    await page.mouse.move(0, 0);
    // Keyboard focus: tab through the first elements and check for a visible indicator.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (let i = 0; i < Math.min(15, handles.length); i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate((pathSrc) => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        // eslint-disable-next-line no-new-func
        const pathOf = new Function('el', pathSrc) as (e: Element) => string;
        return { path: pathOf(el), outline: cs.outlineStyle !== 'none' && cs.outlineWidth !== '0px', shadow: cs.boxShadow !== 'none', outlineDesc: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}` };
      }, `const parts=[];let cur=el;while(cur&&cur.tagName.toLowerCase()!=='html'){const name=cur.tagName.toLowerCase();if(name==='body'){parts.unshift('body');break;}const parent=cur.parentElement;const same=parent?Array.from(parent.children).filter(c=>c.tagName.toLowerCase()===name):[];parts.unshift(name+':'+same.indexOf(cur));cur=parent;}return parts.join('>');`);
      if (!info) continue;
      out.push({
        type: 'focus', target: info.path, level: 'observed', method: 'browser-verified',
        detail: info.outline || info.shadow ? `Visible keyboard focus indicator (${info.outline ? info.outlineDesc : 'box-shadow'})` : 'Receives keyboard focus but shows no outline or shadow',
      });
    }
    return out;
  }
}

/** Renders HTML (scripts disabled) and screenshots the elements at the given DOM paths. */
export async function renderAndShoot(html: string, viewport: { width: number; height: number }, opts: { chromiumPath?: string; paths?: string[]; policy: NetPolicy; fullPage?: boolean }): Promise<{ full?: Buffer; elements: Record<string, Buffer | null>; boxes: Record<string, { w: number; h: number } | null>; overflow: boolean }> {
  const browser = await getBrowser(opts.chromiumPath);
  const context = await browser.newContext({ javaScriptEnabled: false, viewport, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const guard = new BrowserInspector({ policy: opts.policy, chromiumPath: opts.chromiumPath });
    await (guard as any).guardRoutes(page);
    await page.setContent(html, { waitUntil: 'load', timeout: opts.policy.timeoutMs });
    const elements: Record<string, Buffer | null> = {};
    const boxes: Record<string, { w: number; h: number } | null> = {};
    for (const p of opts.paths ?? []) {
      const selector = 'body' + p.split('>').slice(1).map((part) => {
        const [tag, idx] = part.split(':');
        return ` > ${tag}:nth-of-type(${Number(idx) + 1})`;
      }).join('');
      const loc = page.locator(selector).first();
      try {
        const b = await loc.boundingBox({ timeout: 2000 });
        boxes[p] = b ? { w: Math.round(b.width), h: Math.round(b.height) } : null;
        elements[p] = b && b.width > 0 && b.height > 0 ? await loc.screenshot({ animations: 'disabled', timeout: 5000 }) : null;
      } catch {
        elements[p] = null;
        boxes[p] = null;
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    const full = opts.fullPage ? await page.screenshot({ fullPage: true, animations: 'disabled' }) : undefined;
    return { full, elements, boxes, overflow };
  } finally {
    await context.close().catch(() => {});
  }
}

/**
 * Pixel comparison of two PNGs, done in the browser's canvas so no image library is needed.
 * Both images are scaled to the same width; returns 0..1 similarity (1 = identical).
 */
export async function compareImages(a: Buffer, b: Buffer, chromiumPath?: string): Promise<{ similarity: number; method: string }> {
  const browser = await getBrowser(chromiumPath);
  const context = await browser.newContext({ javaScriptEnabled: true });
  try {
    const page = await context.newPage();
    await page.route('**/*', (r) => r.abort());
    const result = await page.evaluate(async ({ a64, b64 }) => {
      const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
        const img = new Image();
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = src;
      });
      const [ia, ib] = await Promise.all([load('data:image/png;base64,' + a64), load('data:image/png;base64,' + b64)]);
      const W = 200;
      const H = Math.max(1, Math.round(W * Math.max(ia.height / ia.width, ib.height / ib.width)));
      const draw = (img: HTMLImageElement) => {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(img, 0, 0, W, Math.round(W * (img.height / img.width)));
        return ctx.getImageData(0, 0, W, H).data;
      };
      const da = draw(ia), db = draw(ib);
      let diff = 0;
      for (let i = 0; i < da.length; i += 4) {
        const la = 0.299 * da[i] + 0.587 * da[i + 1] + 0.114 * da[i + 2];
        const lb = 0.299 * db[i] + 0.587 * db[i + 1] + 0.114 * db[i + 2];
        diff += Math.abs(la - lb) / 255;
      }
      return 1 - diff / (da.length / 4);
    }, { a64: a.toString('base64'), b64: b.toString('base64') });
    return { similarity: Number(result.toFixed(4)), method: 'canvas luminance difference at 200px width' };
  } finally {
    await context.close().catch(() => {});
  }
}

export interface ImageOp { box?: { x: number; y: number; w: number; h: number }; maxWidth?: number; maxHeight?: number; format?: 'webp' | 'png'; quality?: number }

/**
 * Crops and scales a screenshot inside the browser's canvas, and encodes it as WebP (or PNG).
 * Only our own screenshots go in; the page has no network access. Returns null when the box is
 * outside the picture (for example below a cut-off full-page screenshot).
 */
export async function processImage(png: Buffer, op: ImageOp, chromiumPath?: string): Promise<{ data: Buffer; width: number; height: number; mediaType: string } | null> {
  if (op.box && !(op.box.w > 0 && op.box.h > 0)) return null;
  const browser = await getBrowser(chromiumPath);
  const context = await browser.newContext({ javaScriptEnabled: true });
  try {
    const page = await context.newPage();
    await page.route('**/*', (r) => r.abort());
    const out = await page.evaluate(async ({ src, op }) => {
      const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const box = op.box ?? { x: 0, y: 0, w: img.width, h: img.height };
      const x = Math.max(0, Math.round(box.x)), y = Math.max(0, Math.round(box.y));
      const w = Math.min(img.width - x, Math.round(box.w)), h = Math.min(img.height - y, Math.round(box.h), op.maxHeight ?? Infinity);
      if (w <= 0 || h <= 0) return null;
      const scale = Math.min(1, (op.maxWidth ?? w) / w);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * scale));
      c.height = Math.max(1, Math.round(h * scale));
      const g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      const type = op.format === 'png' ? 'image/png' : 'image/webp';
      const url = c.toDataURL(type, op.quality ?? 0.82);
      return { b64: url.split(',')[1], type: url.slice(5, url.indexOf(';')), width: c.width, height: c.height };
    }, { src: 'data:image/png;base64,' + png.toString('base64'), op });
    return out ? { data: Buffer.from(out.b64, 'base64'), width: out.width, height: out.height, mediaType: out.type } : null;
  } finally {
    await context.close().catch(() => {});
  }
}

/** Crops a screenshot to a box, as PNG. */
export async function cropImage(png: Buffer, box: { x: number; y: number; w: number; h: number }, chromiumPath?: string): Promise<Buffer | null> {
  return (await processImage(png, { box, format: 'png' }, chromiumPath))?.data ?? null;
}
