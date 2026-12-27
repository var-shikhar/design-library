/**
 * Motion level: how loud each Premium piece is, so an agent can match the motion to the business. A website should
 * convey what it is meant for: a pub can glow and bounce, a law firm should just show what it does. Each piece has
 * one level, judged from what its page actually does (its HTML and script), not from its words:
 *
 * - calm: quiet, small reveals; the page reads like a document and the motion only helps reading.
 * - moderate: noticeable motion that supports the content (a list that leans, a picture that opens, a toggle).
 * - bold: big effects, 3D, full-screen spectacle; the motion is the message.
 *
 * Queries that name a calm-leaning business (law, finance, health…) rank calm pieces first, then moderate; queries
 * that name a bold one (pub, club, festival…) rank bold first, then moderate. When a piece is added to PREMIUM_DEMOS
 * it must be added here too (a test checks it).
 */

import { PREMIUM_DEMOS } from './premiumDemos.ts';

export type PremiumMotionLevel = 'calm' | 'moderate' | 'bold';

export interface PremiumMotionInfo {
  id: PremiumMotionLevel;
  name: string;
  /** What this level looks like on a page, in one line. */
  what: string;
  /** The kinds of business that usually suit it. */
  suits: string[];
}

export const PREMIUM_MOTION_LEVELS: PremiumMotionInfo[] = [
  { id: 'calm', name: 'Calm', what: 'Quiet, small reveals; the page reads like a document and motion only helps the reading (a quote comes into focus, a price rolls, a row lights).',
    suits: ['law firms', 'accountants and finance', 'banks and insurance', 'health, clinics and dentists', 'public services and government', 'B2B and corporate', 'nonprofits'] },
  { id: 'moderate', name: 'Moderate', what: 'Noticeable motion that supports the content: a list that leans with the scroll, a picture that opens, a toggle that changes the scene.',
    suits: ['restaurants and cafes', 'retail and shops', 'studios and agencies', 'hotels and travel', 'products and apps', 'automobile dealers and services', 'education'] },
  { id: 'bold', name: 'Bold', what: 'Big effects, 3D, full-screen spectacle; the motion is the message and the visitor plays with it.',
    suits: ['nightlife, pubs and bars', 'music and gigs', 'festivals and events', 'games', 'fashion launches', 'creative portfolios', 'product launches'] },
];

/** Each piece's motion level, judged from what its page does. */
export const PREMIUM_MOTION: Record<string, PremiumMotionLevel> = {
  'dot-matrix-reveal': 'bold',
  'liquid-distortion': 'bold',
  'particle-morph': 'bold',
  'record-wall': 'moderate',
  'rift-transition': 'bold',
  'floral-scramble': 'moderate',
  'grid-collage': 'moderate',
  'book-flip': 'moderate',
  'warped-grid': 'bold',
  'walkthrough-zoom': 'bold',
  'word-swap-hero': 'bold',
  'sticker-peel': 'moderate',
  'guitar-strings': 'bold',
  'liquid-cursor-reveal': 'bold',
  'page-flythrough': 'bold',
  'click-momentum': 'bold',
  'particle-disintegration': 'bold',
  'genie-scroll': 'bold',
  'product-flip': 'bold',
  'hyperspace-tunnel': 'bold',
  'clip-path-reveal': 'moderate',
  'cylinder-carousel': 'moderate',
  'elastic-scroll': 'moderate',
  'staircase-strips': 'moderate',
  'darkroom-develop': 'moderate',
  'material-monogram': 'moderate',
  'fold-send': 'moderate',
  'digit-roll': 'calm',
  'fanned-cards': 'moderate',
  'letter-roll-menu': 'moderate',
  'still-life-light': 'calm',
  'proof-wall': 'calm',
  'search-cloud': 'moderate',
  'pulse-story': 'calm',
  'focus-ladder': 'calm',
  'price-ladder': 'calm',
  'burst-slider': 'bold',
  'speed-index': 'moderate',
  'motion-presets': 'bold',
  'versus-split': 'moderate',
  'glyph-ice': 'bold',
  'sound-fan': 'bold',
  'dial-spiral': 'bold',
  'copy-pile': 'bold',
  'proximity-bind': 'bold',
  'mixtape-meter': 'bold',
  'marker-notes': 'moderate',
  'channel-dive': 'bold',
  'filter-gate': 'moderate',
  'workbench-hero': 'moderate',
  'fortune-ring': 'moderate',
  'oversize-claim': 'bold',
  'leader-menu': 'calm',
  'many-hands': 'moderate',
  'signal-from-noise': 'moderate',
  'clear-skies': 'moderate',
  'crowd-spot': 'moderate',
  'pebble-cairn': 'moderate',
  'field-plates': 'moderate',
  'declassified': 'calm',
  'format-fan-out': 'moderate',
  'exploded-view': 'calm',
  'tag-grid': 'moderate',
  'prop-sandwich': 'moderate',
  'ink-rise': 'moderate',
  'slope-settle': 'moderate',
  'two-worlds': 'moderate',
  'goal-switch': 'moderate',
  'capsule-chain': 'moderate',
  'finish-roll': 'calm',
  'pocket-demo': 'moderate',
  'void-figure': 'moderate',
  'gather-strip': 'moderate',
  'colour-memory': 'moderate',
  'set-the-table': 'moderate',
  'toss-stack': 'moderate',
  'pass-and-stamp': 'moderate',
  'three-make-one': 'moderate',
  'brace-yourself': 'bold',
  'layer-the-park': 'moderate',
  'keep-the-good-bits': 'moderate',
  'bloom-under-type': 'bold',
  'sing-along-subtitles': 'bold',
  'pocket-finds': 'moderate',
  'weight-weather': 'moderate',
  'press-kit-mark': 'calm',
  'rack-focus': 'moderate',
  'porthole-companion': 'moderate',
  'window-match': 'calm',
  'lit-districts': 'moderate',
  'filed-under': 'calm',
  'lift-to-read': 'moderate',
  'one-key': 'moderate',
  'front-page': 'calm',
  'counted-sentence': 'calm',
  'six-slips': 'moderate',
  'fold-index': 'moderate',
  'six-stages': 'moderate',
  'day-spine': 'calm',
  'strands': 'calm',
  'whos-in-which-room': 'calm',
  'what-happens-next': 'calm',
  'distance-card': 'calm',
  'trail-questions': 'calm',
};

/**
 * Within a level, the pieces that show it best, first: the order used when a query only names the business
 * ("website for a law firm") and no piece matches its words better. Calm starts with the parts a calm business site
 * needs most (proof, prices, notices, the story); bold starts with the nightlife and music pieces.
 */
export const PREMIUM_MOTION_PICKS: Record<'calm' | 'bold', string[]> = {
  calm: ['proof-wall', 'price-ladder', 'front-page', 'pulse-story', 'declassified', 'focus-ladder', 'filed-under', 'counted-sentence', 'leader-menu', 'window-match', 'digit-roll', 'exploded-view', 'still-life-light', 'finish-roll', 'press-kit-mark'],
  bold: ['dot-matrix-reveal', 'sound-fan', 'bloom-under-type', 'mixtape-meter', 'sing-along-subtitles', 'guitar-strings', 'copy-pile', 'oversize-claim', 'proximity-bind', 'liquid-distortion', 'particle-morph', 'hyperspace-tunnel'],
};

/** Where a piece sits in the picks for a leaning (lower first); pieces not listed come after, in library order. */
export function premiumMotionPick(leaning: 'calm' | 'bold', key: string): number {
  const i = PREMIUM_MOTION_PICKS[leaning].indexOf(key);
  return i < 0 ? 999 : i;
}

export const PREMIUM_MOTION_IDS: PremiumMotionLevel[] = ['calm', 'moderate', 'bold'];

/** A piece's motion level; moderate for a key that has none yet (a test makes sure every piece has one). */
export const premiumMotionOf = (key: string): PremiumMotionLevel => PREMIUM_MOTION[key] ?? 'moderate';

/** A motion level by id or name in any case, or undefined. */
export function findPremiumMotion(idOrName: string): PremiumMotionLevel | undefined {
  const k = idOrName.trim().toLowerCase();
  return PREMIUM_MOTION_IDS.find((m) => m === k);
}

/** Every level with its description, what it suits, its count and its pieces. */
export function premiumMotionIndex() {
  return PREMIUM_MOTION_LEVELS.map((m) => {
    const pieces = PREMIUM_DEMOS.filter((d) => premiumMotionOf(d.key) === m.id).map((d) => d.key);
    return { ...m, count: pieces.length, pieces };
  });
}

/**
 * Words that say a business wants calm or bold motion. Single words match a query word with or without a plural
 * ending; the lists name the business or the mood, not a page part.
 */
export const MOTION_CONTEXT: Record<'calm' | 'bold', string[]> = {
  calm: ['law', 'lawyer', 'legal', 'attorney', 'solicitor', 'notary', 'accountant', 'accounting', 'tax', 'finance', 'financial', 'bank', 'banking', 'insurance',
    'insurer', 'clinic', 'doctor', 'dentist', 'dental', 'medical', 'hospital', 'healthcare', 'pharmacy', 'government', 'council', 'public service', 'corporate',
    'b2b', 'enterprise', 'consulting', 'consultancy', 'nonprofit', 'charity', 'minimal', 'calm', 'serious', 'trust', 'trustworthy', 'professional', 'quiet', 'sober', 'yoga', 'pilates', 'meditation', 'wellness', 'spa', 'physio', 'physiotherapy'],
  bold: ['pub', 'bar', 'club', 'nightclub', 'nightlife', 'night out', 'festival', 'party', 'music', 'gig', 'concert', 'dj', 'rave', 'game', 'gaming', 'esports',
    'launch', 'bold', 'wild', 'glamorous', 'glam', 'loud', 'spectacle', 'neon'],
};

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const stem = (w: string) => (w.endsWith('ies') ? `${w.slice(0, -3)}y` : /(ses|xes|ches|shes)$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);

/** The motion context words a query holds, per side. */
export function premiumMotionWords(query: string): { calm: string[]; bold: string[] } {
  const text = ` ${clean(query)} `;
  const words = new Set(text.trim().split(' ').filter(Boolean).map(stem));
  const hits = (list: string[]) => list.filter((s) => (s.includes(' ') ? text.includes(` ${s} `) : words.has(stem(s))));
  return { calm: hits(MOTION_CONTEXT.calm), bold: hits(MOTION_CONTEXT.bold) };
}

/** The motion level a query leans to: calm, bold, or null when it names neither (or both equally). */
export function premiumMotionLeaning(query: string): 'calm' | 'bold' | null {
  const w = premiumMotionWords(query);
  if (w.calm.length > w.bold.length) return 'calm';
  if (w.bold.length > w.calm.length) return 'bold';
  return null;
}

/** The order to prefer levels in for a leaning: calm then moderate then bold, or bold then moderate then calm. */
export function premiumMotionRank(leaning: 'calm' | 'bold', level: PremiumMotionLevel): number {
  return level === 'moderate' ? 1 : level === leaning ? 0 : 2;
}

export const PREMIUM_MOTION_STEP = 'Choose the motion level for the business: a website should convey what it is for. Calm suits law, finance, health, public services and B2B (motion only helps reading); moderate suits restaurants, shops, studios, hotels and products; bold suits nightlife, music, festivals, games and fashion launches. Filter with motion=calm|moderate|bold; a query that names the business (e.g. "law firm", "pub night") already ranks the fitting level first. A calm site can use one moderate piece where it helps; never put a bold piece on a calm brief.';
