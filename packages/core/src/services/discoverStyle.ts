import * as cheerio from 'cheerio';
import { GENRE_NAMES } from '../recreate/galleryPicks.ts';
import { LAPA_POSITION } from '../recreate/galleryPositions.ts';
import { positionKey } from './discoverQuality.ts';

/**
 * Short style notes for a Discover card, in our own words, so an agent can pick a reference without
 * opening every site. They come from what the page's own code shows (theme colour, font names, motion
 * and 3D libraries, how it was built, how long it is) plus the gallery's category. None of the site's
 * own wording is kept: a font or library name is a fact, not text. The mood is our inference and is
 * marked as such.
 */
export interface DiscoverStyle {
  /** One line for people and agents, e.g. "Online shop · dark theme · serif type (Canela) · motion (GSAP) · mood: moody, editorial (inferred)". */
  line: string;
  kind: string | null;
  theme: 'dark' | 'light' | null;
  fonts: string[];
  type_style: 'serif' | 'sans' | 'mono' | 'mixed' | null;
  motion: string[];
  built_with: string | null;
  length: 'short' | 'medium' | 'long' | null;
  image_led: boolean | null;
  mood: string | null;
  /** Why only part of the notes could be written, when the page could not be read. */
  note?: string;
  checked_at: string;
  /** Raised when the way notes are written changes, so older notes are written again. */
  v: number;
}

export const STYLE_VERSION = 2;

const KIND_NAMES: Record<string, string> = {
  'E-commerce': 'online shop', Agency: 'agency or studio', SaaS: 'SaaS product', Portfolio: 'portfolio',
  Creative: 'creative studio or project', Fintech: 'finance product',
};

/** What kind of site it is, from the gallery's own filing (Lapa Ninja category or One Page Love genre). */
export function kindOf(url: string, tags: string[]): string | null {
  const pos = LAPA_POSITION[positionKey(url)];
  if (pos && KIND_NAMES[pos[0]]) return KIND_NAMES[pos[0]]!;
  const skip = new Set(['landing-page', 'one-page-love', 'httpster', 'lapa-ninja', 'link-out', 'no-code', 'experimental']);
  const g = tags.find((t) => GENRE_NAMES[t] && !skip.has(t));
  return g ? GENRE_NAMES[g]! : null;
}

const SERIF = /serif(?!.*sans)|garamond|playfair|canela|tiempos|sectra|freight|caslon|baskerville|bodoni|didot|times|georgia|lora|merriweather|cormorant|libre caslon|fraunces|ogg|editorial new|domaine|recoleta|newsreader|instrument serif|dm serif|gambetta|ivar|reckless|signifier|portrait|financier|lyon|minion/i;
const MONO = /mono|courier|code|consolas|menlo|plex mono|jetbrains/i;
const ICON_FONT = /icon|awesome|swiper|slick|glyph|dashicons|material symbols|eicons|feather/i;
const GENERIC = /^(inherit|initial|unset|revert|revert-layer|serif|sans-serif|monospace|system-ui|-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica|arial|ui-sans-serif|ui-serif|ui-monospace|emoji|apple color emoji|segoe ui emoji|noto color emoji|var\(.*)$/i;

const MOTION: [RegExp, string][] = [
  [/three(\.module)?(\.min)?\.js|three@|\/three\/|webgl|\bogl\b|babylon|pixi/i, '3D or WebGL'],
  [/spline(tool)?\.(design|com)|@splinetool/i, '3D (Spline)'],
  [/gsap|greensock|scrolltrigger/i, 'GSAP animation'],
  [/lottie|bodymovin/i, 'Lottie animation'],
  [/lenis|locomotive-scroll|smooth-scroll/i, 'smooth scrolling'],
  [/barba|swup|highway/i, 'page transitions'],
  [/framer-motion|motion\.dev/i, 'Framer Motion'],
  [/rive\.app|@rive-app/i, 'Rive animation'],
];

const BUILDERS: [RegExp, string][] = [
  [/webflow/i, 'Webflow'], [/framer/i, 'Framer'], [/shopify/i, 'Shopify'], [/squarespace/i, 'Squarespace'],
  [/wix\.com|wixstatic/i, 'Wix'], [/wordpress|wp-content/i, 'WordPress'], [/readymag/i, 'Readymag'], [/cargo/i, 'Cargo'],
  [/__next|_next\/static|next\.js/i, 'Next.js'], [/gatsby/i, 'Gatsby'], [/nuxt/i, 'Nuxt'], [/astro/i, 'Astro'], [/sanity/i, 'Sanity'],
];

function luminance(colour: string): number | null {
  const rgb = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(colour.trim());
  if (rgb) { const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map((v) => Math.min(255, Number(v)) / 255); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; }
  if (/^(white|#fff(fff)?)$/i.test(colour.trim())) return 1;
  if (/^black$/i.test(colour.trim())) return 0;
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour.trim());
  if (!m) return null;
  const h = m[1]!.length === 3 ? m[1]!.split('').map((c) => c + c).join('') : m[1]!;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function fontsOf($: cheerio.CheerioAPI, html: string): string[] {
  // Counted, so the family the page uses most comes first.
  const seen = new Map<string, { name: string; n: number }>();
  const add = (f: string) => {
    const name = f.replace(/["'\\]/g, '').replace(/\+/g, ' ').replace(/[:;].*$/, '').trim();
    if (!name || name.length > 40 || GENERIC.test(name) || ICON_FONT.test(name) || /^[\d.]+$/.test(name)) return;
    const k = name.toLowerCase();
    const cur = seen.get(k);
    if (cur) cur.n++; else seen.set(k, { name, n: 1 });
  };
  $('link[href*="fonts.googleapis.com"]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    for (const m of href.matchAll(/family=([^&]+)/g)) for (const fam of decodeURIComponent(m[1]!).split('|')) add(fam);
  });
  for (const m of html.matchAll(/font-family\s*:\s*([^;}<>]{2,120})/gi)) add(m[1]!.split(',')[0]!);
  for (const m of html.matchAll(/["'(]([^"'()]*?\/)?([A-Za-z][A-Za-z0-9]+(?:[-_ ][A-Za-z0-9]+)*?)[-_](?:Regular|Medium|Bold|Light|Book|Variable|VF|Roman|Italic)[^"'()]*?\.woff2?/g)) {
    add(m[2]!.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'));
  }
  return [...seen.values()].sort((a, b) => b.n - a.n).slice(0, 4).map((f) => f.name);
}

/** Swaps CSS custom properties (var(--x)) for their first declared value, so fonts and colours set through them are read. */
export function resolveVars(css: string): string {
  if (!css.includes('var(')) return css;
  const vars = new Map<string, string>();
  for (const m of css.matchAll(/--([\w-]+)\s*:\s*([^;}]+)/g)) if (!vars.has(m[1]!)) vars.set(m[1]!, m[2]!.trim());
  let out = css;
  for (let i = 0; i < 3 && out.includes('var(--'); i++) {
    out = out.replace(/var\(--([\w-]+)(?:\s*,\s*([^()]*))?\)/g, (_, name: string, fallback?: string) => vars.get(name) ?? fallback?.trim() ?? '');
  }
  return out;
}

/** The page background a stylesheet sets on html or body, if any. */
function cssBackground(css: string): string | null {
  for (const m of css.matchAll(/(?<=^|[},])\s*(?:html|body|:root)(?:\s*,\s*(?:html|body))*\s*\{([^}]*)\}/gi)) {
    const bg = /background(?:-color)?\s*:\s*(#[0-9a-f]{3,6}\b|rgba?\([^)]*\)|white|black)/i.exec(m[1]!);
    if (bg) return bg[1]!;
  }
  return null;
}

function typeStyleOf(fonts: string[]): DiscoverStyle['type_style'] {
  if (!fonts.length) return null;
  const kinds = new Set(fonts.map((f) => (MONO.test(f) ? 'mono' : SERIF.test(f) ? 'serif' : 'sans')));
  if (kinds.size > 1) return kinds.has('serif') ? 'mixed' : kinds.has('mono') && kinds.size === 2 && !kinds.has('serif') ? 'sans' : 'mixed';
  return [...kinds][0] as DiscoverStyle['type_style'];
}

function moodOf(s: Pick<DiscoverStyle, 'theme' | 'type_style' | 'motion' | 'image_led' | 'fonts'>): string | null {
  const parts: string[] = [];
  const threeD = s.motion.some((m) => m.startsWith('3D'));
  if (s.theme === 'dark' && threeD) parts.push('immersive');
  else if (s.theme === 'dark') parts.push('moody');
  if (s.type_style === 'serif' || s.type_style === 'mixed') parts.push('editorial');
  if (s.type_style === 'mono') parts.push('technical');
  if (s.image_led) parts.push('photo-led');
  if (!threeD && s.motion.length >= 2) parts.push('animated');
  if (!parts.length && s.theme === 'light' && s.type_style === 'sans') parts.push('clean, minimal');
  return parts.length ? parts.slice(0, 3).join(', ') : null;
}

export function styleLine(s: Omit<DiscoverStyle, 'line'>): string {
  const bits: string[] = [];
  if (s.kind) bits.push(s.kind[0]!.toUpperCase() + s.kind.slice(1));
  if (s.theme) bits.push(`${s.theme} theme`);
  if (s.type_style) bits.push(`${s.type_style} type${s.fonts.length ? ` (${s.fonts.slice(0, 2).join(', ')})` : ''}`);
  if (s.motion.length) bits.push(`motion: ${s.motion.slice(0, 3).join(', ')}`);
  if (s.image_led) bits.push('image-led');
  if (s.length) bits.push(`${s.length} page`);
  if (s.built_with) bits.push(`built with ${s.built_with}`);
  if (s.mood) bits.push(`mood: ${s.mood} (inferred)`);
  if (!bits.length || (bits.length === 1 && s.kind)) bits.push(s.note ? 'no style details: the page could not be read' : 'few style details in the page code');
  return bits.join(' · ').slice(0, 300);
}

/**
 * Style notes from a page's HTML (and its main stylesheet, when we could read it). Reads only tags,
 * attributes, colours, font and script names; keeps none of its text.
 */
export function styleFromHtml(html: string, kind: string | null, at = new Date().toISOString(), sheet = ''): DiscoverStyle {
  const $ = cheerio.load(html);
  const inlineCss = resolveVars($('style').map((_, el) => $(el).html() ?? '').get().join('\n').slice(0, 400_000));
  const css = resolveVars(sheet);
  const themeColor = $('meta[name="theme-color"]').first().attr('content') ?? '';
  const lum = luminance(themeColor);
  const scheme = ($('meta[name="color-scheme"]').attr('content') ?? '') + ' ' + ($('html').attr('class') ?? '') + ' ' + ($('body').attr('class') ?? '') + ' ' + ($('html').attr('data-theme') ?? '');
  const bodyBg = /background(?:-color)?\s*:\s*(#[0-9a-f]{3,6}|rgba?\([^)]*\))/i.exec($('body').attr('style') ?? '')?.[1] ?? cssBackground(inlineCss) ?? cssBackground(css);
  const bgLum = bodyBg ? luminance(bodyBg) : null;
  const theme: DiscoverStyle['theme'] = bgLum !== null ? (bgLum < 0.35 ? 'dark' : 'light')
    : lum !== null ? (lum < 0.35 ? 'dark' : 'light')
    : /\bdark\b/i.test(scheme) && !/\blight\b/i.test(scheme) ? 'dark' : null;
  const fonts = fontsOf($, `${html}\n${inlineCss}\n${css}`);
  const scripts = $('script[src]').map((_, el) => $(el).attr('src') ?? '').get().join(' ') + ' ' + $('script:not([src])').map((_, el) => ($(el).html() ?? '').slice(0, 4000)).get().join(' ').slice(0, 60_000);
  const motion = MOTION.filter(([re]) => re.test(scripts)).map(([, name]) => name);
  if ($('body video').length) motion.push('video');
  if ($('canvas').length && !motion.some((m) => m.startsWith('3D'))) motion.push('canvas');
  const genSrc = ($('meta[name="generator"]').attr('content') ?? '') + ' ' + scripts.slice(0, 20_000) + ' ' + ($('html').attr('data-wf-site') ? 'webflow' : '') + ' ' + ($('link[href*="cdn.shopify.com"]').length ? 'shopify' : '');
  const built_with = BUILDERS.find(([re]) => re.test(genSrc))?.[1] ?? null;
  const sections = $('body section').length;
  const length: DiscoverStyle['length'] = sections ? (sections >= 9 ? 'long' : sections >= 4 ? 'medium' : 'short') : null;
  const imgs = $('body img').length + $('body picture').length;
  const image_led = imgs ? imgs >= 25 : null;
  const base = { kind, theme, fonts, type_style: typeStyleOf(fonts), motion: [...new Set(motion)], built_with, length, image_led, checked_at: at, v: STYLE_VERSION };
  const withMood = { ...base, mood: moodOf(base) };
  return { line: styleLine(withMood), ...withMood };
}

/** Notes for a page we may not or could not read: only what the gallery's filing tells us. */
export function styleWithoutPage(kind: string | null, note: string, at = new Date().toISOString()): DiscoverStyle {
  const s = { kind, theme: null, fonts: [], type_style: null, motion: [], built_with: null, length: null, image_led: null, mood: null, note, checked_at: at, v: STYLE_VERSION };
  return { line: styleLine(s), ...s };
}
