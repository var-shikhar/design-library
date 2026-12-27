/**
 * Premium types: what kind of UI each piece is, so an agent that needs "cards" or "a pricing table" can see at once
 * how many pieces of that kind the library has and pick among them. A type names the visible thing on the page
 * (cards, a list, a menu, a headline); a pattern (premiumPatterns.ts) names the design idea; a section (in the guide)
 * names where on a page it goes. Each piece has 1-3 types, main first, judged from what its page actually shows.
 */

import { PREMIUM_DEMOS } from './premiumDemos.ts';

export interface PremiumType {
  id: string;
  name: string;
  /** What counts as this type, in one plain line. */
  what: string;
  /** Other words people use for it; a query that holds one of these favours pieces of this type. */
  synonyms: string[];
}

export const PREMIUM_TYPES: PremiumType[] = [
  { id: 'card', name: 'Cards', what: 'Boxed items (project, picture, post, product or info cards) that stack, fan, flip, fly or are thrown.', synonyms: ['card', 'cards', 'tile', 'tiles', 'postcard', 'postcards', 'deck', 'stack of cards', 'card stack', 'card grid'] },
  { id: 'list', name: 'Lists and indexes', what: 'Rows of items read top to bottom: a project index, a services list, numbered notices, a track list.', synonyms: ['list', 'lists', 'index', 'rows', 'table', 'directory', 'archive', 'project list', 'work index', 'services list', 'case studies'] },
  { id: 'menu', name: 'Menus and navigation', what: 'A menu to move around a site, or a printed-style menu of items with prices.', synonyms: ['menu', 'menus', 'navigation', 'nav', 'navbar', 'context menu', 'price list', 'food menu'] },
  { id: 'headline', name: 'Headlines and type', what: 'The words are the effect: a big headline or line of type that builds, fills, rolls, swaps or reacts.', synonyms: ['headline', 'heading', 'title', 'typography', 'text effect', 'kinetic type', 'letters', 'words', 'tagline', 'slogan'] },
  { id: 'hero-scene', name: 'Hero scenes', what: 'A full opening screen built as a scene or object (drawn, 3D-looking or painted) that the visitor moves.', synonyms: ['hero', 'hero section', 'opening', 'intro', 'above the fold', 'scene', 'splash', 'landing'] },
  { id: 'gallery', name: 'Galleries', what: 'A set of pictures or works to look through: grids, walls, series, archives.', synonyms: ['gallery', 'galleries', 'portfolio', 'photos', 'pictures', 'images', 'collage', 'lookbook', 'photo essay'] },
  { id: 'product-showcase', name: 'Product showcases', what: 'One product (or a few) shown off: turning, exploding, changing finish or flavour, or as a working mini demo.', synonyms: ['product', 'products', 'product showcase', 'product page', 'packshot', 'configurator', 'variants', 'finishes', 'product demo', 'product tour', 'shop', 'ecommerce', 'e-commerce'] },
  { id: 'pricing', name: 'Pricing', what: 'Plans and prices to compare and choose.', synonyms: ['pricing', 'price', 'prices', 'plans', 'plan', 'tiers', 'subscription'] },
  { id: 'testimonial', name: 'Testimonials and logos', what: 'Proof from other people: quotes, reviews or client logos.', synonyms: ['testimonial', 'testimonials', 'reviews', 'review', 'quotes', 'praise', 'social proof', 'logos', 'clients', 'client logos'] },
  { id: 'form-input', name: 'Forms and inputs', what: 'Something the visitor types into or sets: a contact form, a search box, controls, sliders that edit.', synonyms: ['form', 'forms', 'input', 'inputs', 'search box', 'search bar', 'contact form', 'newsletter', 'signup', 'controls', 'settings'] },
  { id: 'map', name: 'Maps and places', what: 'Places shown on a drawn map, globe or grid, with a list to choose from.', synonyms: ['map', 'maps', 'locations', 'location', 'places', 'stores', 'branches', 'globe', 'coordinates'] },
  { id: 'story', name: 'Scroll stories', what: 'A story told one step or chapter at a time as the visitor scrolls.', synonyms: ['story', 'storytelling', 'scrollytelling', 'chapters', 'chapter', 'narrative', 'walkthrough', 'journey', 'report', 'data story'] },
  { id: 'slider-carousel', name: 'Sliders and carousels', what: 'A row, ring or stack of items moved along by dragging, flinging or stepping.', synonyms: ['slider', 'carousel', 'carousels', 'slideshow', 'marquee', 'swipe', 'row of items'] },
  { id: 'toggle', name: 'Toggles and comparisons', what: 'A switch or a split that changes between versions: day and night, before and after, modes and options.', synonyms: ['toggle', 'switch', 'theme switch', 'dark mode', 'day night', 'before and after', 'comparison', 'compare', 'versus', 'picker', 'swatch', 'options'] },
  { id: 'counter-stat', name: 'Counters and stats', what: 'Numbers that count, roll or are drawn: stats, totals, figures and readouts.', synonyms: ['counter', 'counters', 'stats', 'statistics', 'numbers', 'figures', 'odometer', 'metrics', 'impact', 'data'] },
  { id: 'cursor-effect', name: 'Cursor effects', what: 'The pointer itself does the work: it ripples, scatters, lights, magnifies or reveals.', synonyms: ['cursor', 'pointer', 'mouse', 'hover effect', 'mouse trail', 'cursor trail', 'spotlight'] },
  { id: 'background', name: 'Backgrounds', what: 'A living field behind the content: grids, ink, colour fields, shapes or words.', synonyms: ['background', 'backgrounds', 'backdrop', 'ambient', 'texture'] },
  { id: 'transition', name: 'Transitions', what: 'The move from one section, project or screen to the next: tears, zooms, flythroughs, wipes.', synonyms: ['transition', 'transitions', 'page transition', 'section transition', 'wipe', 'zoom'] },
  { id: 'game', name: 'Games and toys', what: 'Something to play with: a small game, a hunt, a toy or a thing to build.', synonyms: ['game', 'games', 'play', 'playful', 'toy', 'puzzle', 'interactive demo', 'easter egg', 'gamification', 'fun'] },
  { id: 'footer-contact', name: 'Footers and contact', what: 'The end of a page or a way to reach the team: contact, sign-off, press kit, location.', synonyms: ['footer', 'footers', 'contact', 'contact section', 'sign-off', 'press kit', 'get in touch', 'end of page'] },
];

/**
 * Each piece's types, main first. Judged from the page itself (what a visitor sees and touches), not from its words.
 * When a piece is added to PREMIUM_DEMOS it must be added here too (a test checks it).
 */
export const PREMIUM_TYPE_OF: Record<string, string[]> = {
  'dot-matrix-reveal': ['headline', 'cursor-effect'],
  'liquid-distortion': ['headline', 'cursor-effect', 'background'],
  'particle-morph': ['headline', 'cursor-effect'],
  'record-wall': ['card', 'gallery'],
  'rift-transition': ['transition', 'slider-carousel'],
  'floral-scramble': ['headline', 'cursor-effect'],
  'grid-collage': ['gallery'],
  'book-flip': ['gallery', 'slider-carousel'],
  'warped-grid': ['background', 'hero-scene', 'cursor-effect'],
  'walkthrough-zoom': ['story', 'transition'],
  'word-swap-hero': ['headline', 'hero-scene', 'cursor-effect'],
  'sticker-peel': ['game'],
  'guitar-strings': ['game', 'cursor-effect'],
  'liquid-cursor-reveal': ['cursor-effect', 'hero-scene'],
  'page-flythrough': ['transition', 'story'],
  'click-momentum': ['hero-scene', 'game', 'background'],
  'particle-disintegration': ['product-showcase', 'hero-scene'],
  'genie-scroll': ['card', 'list', 'transition'],
  'product-flip': ['product-showcase'],
  'hyperspace-tunnel': ['card', 'gallery'],
  'clip-path-reveal': ['transition', 'headline'],
  'cylinder-carousel': ['testimonial', 'slider-carousel'],
  'elastic-scroll': ['card', 'list'],
  'staircase-strips': ['hero-scene', 'transition'],
  'darkroom-develop': ['hero-scene', 'toggle'],
  'material-monogram': ['headline', 'cursor-effect'],
  'fold-send': ['form-input', 'footer-contact'],
  'digit-roll': ['map', 'counter-stat', 'footer-contact'],
  'fanned-cards': ['card'],
  'letter-roll-menu': ['menu', 'list'],
  'still-life-light': ['hero-scene', 'cursor-effect'],
  'proof-wall': ['testimonial', 'list'],
  'search-cloud': ['hero-scene', 'form-input', 'gallery'],
  'pulse-story': ['story', 'counter-stat'],
  'focus-ladder': ['gallery', 'slider-carousel'],
  'price-ladder': ['pricing', 'counter-stat'],
  'burst-slider': ['slider-carousel', 'card', 'product-showcase'],
  'speed-index': ['list', 'gallery'],
  'motion-presets': ['card', 'list'],
  'versus-split': ['toggle', 'card'],
  'glyph-ice': ['hero-scene', 'product-showcase', 'cursor-effect'],
  'sound-fan': ['hero-scene', 'product-showcase'],
  'dial-spiral': ['hero-scene', 'list'],
  'copy-pile': ['gallery', 'background'],
  'proximity-bind': ['headline', 'hero-scene'],
  'mixtape-meter': ['headline', 'list'],
  'marker-notes': ['headline', 'hero-scene'],
  'channel-dive': ['story', 'hero-scene'],
  'filter-gate': ['gallery', 'toggle', 'slider-carousel'],
  'workbench-hero': ['hero-scene', 'form-input'],
  'fortune-ring': ['headline', 'product-showcase'],
  'oversize-claim': ['headline', 'product-showcase'],
  'leader-menu': ['menu', 'pricing'],
  'many-hands': ['gallery', 'counter-stat'],
  'signal-from-noise': ['story', 'counter-stat'],
  'clear-skies': ['hero-scene', 'product-showcase', 'card'],
  'crowd-spot': ['game', 'hero-scene'],
  'pebble-cairn': ['hero-scene', 'counter-stat', 'story'],
  'field-plates': ['menu', 'gallery'],
  'declassified': ['story', 'headline'],
  'format-fan-out': ['product-showcase', 'form-input'],
  'exploded-view': ['product-showcase'],
  'tag-grid': ['product-showcase', 'cursor-effect'],
  'prop-sandwich': ['product-showcase', 'headline', 'hero-scene'],
  'ink-rise': ['headline'],
  'slope-settle': ['headline', 'footer-contact'],
  'two-worlds': ['toggle', 'hero-scene'],
  'goal-switch': ['toggle', 'headline', 'hero-scene'],
  'capsule-chain': ['hero-scene', 'list'],
  'finish-roll': ['product-showcase', 'toggle'],
  'pocket-demo': ['product-showcase', 'story'],
  'void-figure': ['gallery', 'story'],
  'gather-strip': ['product-showcase', 'hero-scene'],
  'colour-memory': ['gallery', 'story'],
  'set-the-table': ['product-showcase', 'game'],
  'toss-stack': ['card', 'story'],
  'pass-and-stamp': ['card', 'footer-contact'],
  'three-make-one': ['game'],
  'brace-yourself': ['toggle', 'form-input'],
  'layer-the-park': ['hero-scene', 'toggle'],
  'keep-the-good-bits': ['game', 'form-input'],
  'bloom-under-type': ['headline', 'background'],
  'sing-along-subtitles': ['headline', 'hero-scene'],
  'pocket-finds': ['game'],
  'weight-weather': ['headline', 'background'],
  'press-kit-mark': ['menu', 'footer-contact'],
  'rack-focus': ['gallery', 'product-showcase'],
  'porthole-companion': ['story', 'hero-scene'],
  'window-match': ['form-input', 'product-showcase'],
  'lit-districts': ['map', 'card', 'list'],
  'filed-under': ['card', 'list'],
  'lift-to-read': ['hero-scene', 'game'],
  'one-key': ['headline', 'story'],
  'front-page': ['list'],
  'counted-sentence': ['menu', 'counter-stat', 'gallery'],
  'six-slips': ['product-showcase', 'card', 'toggle'],
  'fold-index': ['list', 'card', 'product-showcase'],
  'six-stages': ['menu', 'hero-scene', 'story'],
  'day-spine': ['list', 'form-input'],
  'strands': ['list', 'form-input'],
  'whos-in-which-room': ['card', 'list'],
  'what-happens-next': ['list', 'form-input'],
  'distance-card': ['footer-contact', 'map'],
  'trail-questions': ['list', 'form-input'],
};

/** A piece's types, main first; [] for a key that has none yet. */
export const premiumTypesOf = (key: string): string[] => PREMIUM_TYPE_OF[key] ?? [];

/** A type by its id, or by its name in any case ("Cards" finds card). */
export function findPremiumType(idOrName: string): PremiumType | undefined {
  const k = idOrName.trim().toLowerCase();
  return PREMIUM_TYPES.find((t) => t.id === k || t.name.toLowerCase() === k);
}

/** Every type with how many pieces have it, how many have it as their main type, and which pieces they are. */
export function premiumTypeIndex() {
  return PREMIUM_TYPES.map((t) => {
    const pieces = PREMIUM_DEMOS.filter((d) => premiumTypesOf(d.key).includes(t.id));
    return { ...t, count: pieces.length, main: pieces.filter((d) => premiumTypesOf(d.key)[0] === t.id).length, pieces: pieces.map((d) => d.key) };
  });
}

/**
 * The types a query asks for, by type id, name or synonym. A phrase ("before and after") must appear as a phrase;
 * a single word matches a query word with or without a plural ending.
 */
export function premiumTypesInQuery(query: string): string[] {
  const text = ` ${query.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const words = new Set(text.trim().split(' ').filter(Boolean).map(stem));
  return PREMIUM_TYPES.filter((t) => [t.id.replace(/-/g, ' '), t.name.toLowerCase(), ...t.synonyms].some((s) => {
    const clean = s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return clean.includes(' ') ? text.includes(` ${clean} `) : words.has(stem(clean));
  })).map((t) => t.id);
}
const stem = (w: string) => (w.endsWith('ies') ? `${w.slice(0, -3)}y` : /(ses|xes|ches|shes)$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
