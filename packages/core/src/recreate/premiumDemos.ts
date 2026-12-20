/**
 * Premium demos: full, art-directed pages of our own, each rebuilding one idea from a reel the owner
 * shared. They use real motion tools (GSAP, Lenis smooth scroll, WebGL shaders, canvas) loaded from this
 * site, and calm down for people who ask for reduced motion. Nothing of any site in the reels was opened
 * or copied: text is lorem ipsum, pictures are drawn by our own code, fonts are open-licence.
 *
 * The pages live in apps/web/public/demos and are served at /demos/<key>.html inside a sandbox.
 */

export interface PremiumDemo {
  key: string;
  title: string;
  /** Which reel the idea came from, in our words. */
  from: string;
  /** What it does, in a line. */
  summary: string;
  /** The tools it is built with. */
  built_with: string[];
  /** How people use it. */
  interaction: string;
}

const REEL_EFFECTS = 'Reel "10 portfolio components that hit different" (charles.unemployed, 2 Dec 2026)';
const CREATOR_SITES = 'Ideas the owner liked on creator portfolio sites in Discover (20 Dec 2026); built from his description, nothing of those sites used';
const REEL_SHOWCASE = 'Reel "10 website effects that don\'t feel like AI slop" (charles.unemployed, 28 Nov 2026), shared 16 Dec 2026';
const REEL_JELLICO = 'Reel showing an AI agent site with a word-swap headline and a 3D mascot (shared 18 Dec 2026)';

export const PREMIUM_DEMOS: PremiumDemo[] = [
  { key: 'dot-matrix-reveal', title: 'Dot matrix reveal', from: REEL_EFFECTS, summary: 'A giant headline builds itself from LED-like dots in a wave, and the dots scatter and glow lime around the cursor.', built_with: ['Canvas 2D', 'GSAP'], interaction: 'Move to disturb, click to replay' },
  { key: 'liquid-distortion', title: 'Liquid distortion', from: REEL_EFFECTS, summary: 'Editorial serif type over soft colour fields that ripple like liquid, with a colour split that grows with pointer speed.', built_with: ['WebGL shader'], interaction: 'Move fast to make waves' },
  { key: 'particle-morph', title: 'Particle morph', from: REEL_EFFECTS, summary: 'Thousands of glowing particles fly between a word, a rotating sphere and another word, and part around the cursor.', built_with: ['Canvas 2D', 'GSAP'], interaction: 'Move through the particles, click to morph' },
  { key: 'record-wall', title: 'Record wall', from: REEL_EFFECTS, summary: 'A wall of record sleeves: the active record slides out and spins, the sleeve tilts in 3D toward the cursor with a sheen.', built_with: ['GSAP', 'CSS 3D'], interaction: 'Point at a sleeve' },
  { key: 'rift-transition', title: 'Rift transition', from: REEL_EFFECTS, summary: 'One project tears open along a glowing, flickering jagged seam to reveal the next, then seals again.', built_with: ['WebGL shader', 'GSAP'], interaction: 'Click to tear through' },
  { key: 'floral-scramble', title: 'Floral scramble', from: REEL_EFFECTS, summary: 'A florist\'s editorial hero whose words scramble through flower glyphs before landing, with petals that swirl around the cursor.', built_with: ['JavaScript', 'Canvas 2D', 'GSAP'], interaction: 'Point at a word' },
  { key: 'grid-collage', title: 'Grid collage', from: REEL_EFFECTS, summary: 'An archive collage that reshuffles itself into new layouts with smooth flips, with parallax inside every tile.', built_with: ['GSAP Flip'], interaction: 'Click to reshuffle' },
  { key: 'book-flip', title: 'Book flip', from: REEL_EFFECTS, summary: 'A book of works on a lit table: pages lift, bend and turn in 3D with moving shadows, and the book tilts toward the cursor.', built_with: ['GSAP', 'CSS 3D'], interaction: 'Drag a page, or click' },
  { key: 'warped-grid', title: 'Warped grid', from: REEL_EFFECTS, summary: 'A glowing wireframe landscape flows toward the viewer and dents under the cursor, under a bold engineer\'s intro.', built_with: ['WebGL'], interaction: 'The grid bends under your cursor' },
  { key: 'walkthrough-zoom', title: 'Walkthrough zoom', from: REEL_EFFECTS, summary: 'Scroll walks the camera through a doorway into the next room, and the next, in one continuous zoom.', built_with: ['Canvas 2D', 'GSAP ScrollTrigger', 'Lenis'], interaction: 'Scroll to walk room to room' },
  { key: 'word-swap-hero', title: 'Word-swap hero with a 3D mascot', from: REEL_JELLICO, summary: 'An AI product hero whose last words roll and blur into new ones, beside a soft 3D mascot that watches the cursor and blinks.', built_with: ['WebGL ray marching', 'GSAP'], interaction: 'The mascot watches your cursor' },
  { key: 'sticker-peel', title: 'Sticker peel', from: CREATOR_SITES, summary: 'Die-cut stickers on a paper page: grab one by its edge, peel it back with a real fold and shadow, lift it off and press it down somewhere new.', built_with: ['Canvas 2D', 'GSAP'], interaction: 'Grab an edge and pull' },
  { key: 'guitar-strings', title: 'Guitar strings', from: CREATOR_SITES, summary: 'Six strings across the page: sweep the cursor to strum, or grab one and pull until it snaps, with vibration and a synthesized guitar sound.', built_with: ['Canvas 2D', 'Web Audio'], interaction: 'Sweep across, or grab and pull' },
  { key: 'liquid-cursor-reveal', title: 'Liquid cursor reveal', from: REEL_SHOWCASE, summary: 'The cursor leaves a fluid trail, and inside it a second version of the page shows through, with a glowing, wobbling edge.', built_with: ['WebGL shader', 'Canvas 2D'], interaction: 'Move the cursor' },
  { key: 'page-flythrough', title: '3D page flythrough', from: REEL_SHOWCASE, summary: 'The page\'s sections hang in space one behind another, and scrolling flies the camera through them.', built_with: ['CSS 3D'], interaction: 'Scroll to fly forward' },
  { key: 'click-momentum', title: 'Object click momentum', from: REEL_SHOWCASE, summary: 'A cloud of soft 3D shapes rests in the frame; a click sends them flying with spin, bumping into each other before they settle back.', built_with: ['Canvas 2D', 'Physics'], interaction: 'Click anywhere' },
  { key: 'particle-disintegration', title: 'Particle disintegration', from: REEL_SHOWCASE, summary: 'A sculpture on a glowing plinth breaks into drifting dust as you scroll, and gathers again on the way back.', built_with: ['Canvas 2D'], interaction: 'Scroll to break it apart' },
  { key: 'genie-scroll', title: 'Genie scroll', from: REEL_SHOWCASE, summary: 'As each project card scrolls off, it pours into a dock icon in the corner, like a window minimising.', built_with: ['Canvas 2D'], interaction: 'Scroll down' },
  { key: 'product-flip', title: '3D product flip', from: REEL_SHOWCASE, summary: 'A drinks can built from 3D faces turns as you scroll, and each scroll step flips it into the next flavour with new label, colours and name.', built_with: ['CSS 3D', 'GSAP'], interaction: 'Scroll for the next flavour' },
  { key: 'hyperspace-tunnel', title: 'Hyperspace tunnel', from: REEL_SHOWCASE, summary: 'Project tiles line a round tunnel; scrolling flies in or back out, and the tiles stretch into warp-speed streaks.', built_with: ['Canvas 2D'], interaction: 'Scroll to fly in or out' },
  { key: 'clip-path-reveal', title: 'Clip-path reveal', from: REEL_SHOWCASE, summary: 'Three big words frame a small window; scrolling slides the words apart while the window opens to full screen on a living artwork.', built_with: ['clip-path', 'Canvas 2D'], interaction: 'Scroll to open it up' },
  { key: 'cylinder-carousel', title: 'Cylinder carousel', from: REEL_SHOWCASE, summary: 'Client marks sit on a 3D cylinder; drag to spin it with momentum while the far side fades.', built_with: ['CSS 3D'], interaction: 'Drag to spin' },
  { key: 'elastic-scroll', title: 'Elastic scroll', from: REEL_SHOWCASE, summary: 'A column of project cards stretches and leans with your scroll speed, each a moment behind the last, then snaps back when you stop.', built_with: ['CSS transforms'], interaction: 'Scroll fast, then stop' },
];

export const premiumDemoUrl = (key: string) => `/demos/${key}.html`;

/** What sets a piece moving. Pieces never play by themselves: only this input moves them. */
export type PremiumTrigger = 'scroll' | 'cursor' | 'click' | 'drag';

/**
 * When to use a piece, in plain words, so a person or an agent can pick by need rather than by name.
 * phone_cost: how hard it works a mid-range phone (light: CSS or small canvas; medium: full-screen canvas;
 * heavy: a full-screen WebGL shader or thousands of particles every frame).
 */
export interface PremiumGuide {
  trigger: PremiumTrigger[];
  use_for: string;
  sections: string[];
  avoid_when: string;
  phone_cost: 'light' | 'medium' | 'heavy';
  /** Extra words people use for this need, for search. */
  keywords: string[];
}

export const PREMIUM_GUIDE: Record<string, PremiumGuide> = {
  'dot-matrix-reveal': { trigger: ['cursor', 'click'], use_for: 'A loud opening headline for a studio, event or tech brand that wants a digital, LED-sign feel.', sections: ['hero'], avoid_when: 'The headline is long or changes often, or the brand is soft and organic.', phone_cost: 'medium', keywords: ['led', 'pixel', 'dots', 'headline', 'intro', 'tech', 'retro'] },
  'liquid-distortion': { trigger: ['cursor'], use_for: 'An editorial or fashion hero where the type should feel fluid and alive under the cursor.', sections: ['hero', 'feature banner'], avoid_when: 'Text must stay perfectly legible (forms, pricing), or most visitors are on low-end phones.', phone_cost: 'heavy', keywords: ['water', 'ripple', 'fluid', 'shader', 'fashion', 'editorial', 'distort'] },
  'particle-morph': { trigger: ['cursor', 'click'], use_for: 'A hero that turns one word or shape into another, for launches, AI products or creative studios.', sections: ['hero', 'section intro'], avoid_when: 'The page already has heavy motion, or the message must be read in one glance.', phone_cost: 'heavy', keywords: ['particles', 'morph', 'shape', 'sphere', 'transform', 'launch', 'ai'] },
  'record-wall': { trigger: ['cursor'], use_for: 'A grid of projects, albums, books or products where pointing at one brings it forward.', sections: ['project list', 'gallery', 'product grid'], avoid_when: 'Items have no cover art, or the list is long enough to need search and filters.', phone_cost: 'light', keywords: ['albums', 'music', 'covers', 'grid', 'hover', 'portfolio', 'vinyl'] },
  'rift-transition': { trigger: ['click'], use_for: 'A dramatic move from one project or chapter to the next, for case studies and storytelling pages.', sections: ['project switcher', 'case study', 'slideshow'], avoid_when: 'People need to compare items side by side, or the tone is calm and corporate.', phone_cost: 'heavy', keywords: ['transition', 'tear', 'glitch', 'next project', 'slideshow', 'reveal'] },
  'floral-scramble': { trigger: ['cursor'], use_for: 'A gentle, playful hero for florists, beauty, wellness or lifestyle brands.', sections: ['hero'], avoid_when: 'The brand is technical or serious, or the words are many.', phone_cost: 'light', keywords: ['text scramble', 'flowers', 'petals', 'soft', 'beauty', 'feminine', 'hover text'] },
  'grid-collage': { trigger: ['click'], use_for: 'An archive or moodboard that can rearrange itself, for photographers, studios and magazines.', sections: ['gallery', 'archive', 'project list'], avoid_when: 'Order matters (a timeline, a ranked list), or items need captions people must read.', phone_cost: 'light', keywords: ['collage', 'shuffle', 'masonry', 'moodboard', 'archive', 'photos', 'layout'] },
  'book-flip': { trigger: ['drag', 'click'], use_for: 'A tactile portfolio or catalogue that pages like a real book, for print-minded brands and lookbooks.', sections: ['portfolio', 'catalogue', 'lookbook'], avoid_when: 'There are more than about a dozen pages, or people need to jump straight to one item.', phone_cost: 'light', keywords: ['book', 'pages', 'flip', 'magazine', 'lookbook', 'catalogue', 'print'] },
  'warped-grid': { trigger: ['cursor'], use_for: 'A technical, engineered hero backdrop for developers, hardware or data products.', sections: ['hero', 'background'], avoid_when: 'The brand is warm or handmade, or the page must load fast on weak phones.', phone_cost: 'heavy', keywords: ['grid', 'wireframe', 'terrain', 'synthwave', 'developer', 'tech', 'background'] },
  'walkthrough-zoom': { trigger: ['scroll'], use_for: 'A guided tour from space to space, for architecture, interiors, hotels or a step-by-step story.', sections: ['story', 'tour', 'process'], avoid_when: 'People want to skip ahead, or there are no clear "rooms" or steps.', phone_cost: 'medium', keywords: ['zoom', 'tour', 'rooms', 'architecture', 'interior', 'journey', 'scrollytelling'] },
  'word-swap-hero': { trigger: ['cursor'], use_for: 'An AI or SaaS hero that rotates the last words of its promise beside a friendly mascot.', sections: ['hero'], avoid_when: 'The brand has no character or mascot, or one fixed message works better.', phone_cost: 'heavy', keywords: ['rotating words', 'typewriter', 'mascot', 'ai', 'saas', 'headline', 'character'] },
  'sticker-peel': { trigger: ['drag'], use_for: 'A playful about page or footer with stickers people can peel and move, for creators and indie brands.', sections: ['about', 'footer', 'fun section'], avoid_when: 'The audience is formal (finance, legal), or most visits are quick and task-focused.', phone_cost: 'medium', keywords: ['stickers', 'peel', 'playful', 'drag', 'toy', 'creator', 'easter egg'] },
  'guitar-strings': { trigger: ['cursor', 'drag'], use_for: 'A musical, tactile divider or easter egg for musicians, audio products and playful portfolios.', sections: ['divider', 'footer', 'fun section'], avoid_when: 'Sound would surprise people (it stays silent until they turn it on), or the page is serious.', phone_cost: 'medium', keywords: ['music', 'sound', 'audio', 'strings', 'guitar', 'interactive', 'easter egg'] },
  'liquid-cursor-reveal': { trigger: ['cursor'], use_for: 'A hero with a hidden second picture that shows through a fluid cursor trail, for before/after or "two sides" stories.', sections: ['hero', 'before and after'], avoid_when: 'Most visitors are on touch screens (there is no cursor), or the hidden layer holds key information.', phone_cost: 'heavy', keywords: ['reveal', 'mask', 'cursor trail', 'before after', 'hidden', 'fluid'] },
  'page-flythrough': { trigger: ['scroll'], use_for: 'A landing page whose sections hang in 3D space and scrolling flies through them, for launches and agencies.', sections: ['landing page', 'section transitions'], avoid_when: 'The page has a lot of reading, or people need normal scrolling and links.', phone_cost: 'medium', keywords: ['3d', 'depth', 'fly through', 'parallax', 'camera', 'sections'] },
  'click-momentum': { trigger: ['click', 'cursor'], use_for: 'A playful hero or empty state where clicks scatter soft 3D shapes, for toys, games and friendly brands.', sections: ['hero', 'empty state', 'fun section'], avoid_when: 'Clicks are needed for real actions in the same area, or the tone is serious.', phone_cost: 'medium', keywords: ['physics', 'click', 'burst', 'shapes', 'playful', 'toy', 'bounce'] },
  'particle-disintegration': { trigger: ['scroll'], use_for: 'A product or sculpture that breaks into dust as you scroll, for reveals, launches and art pieces.', sections: ['product showcase', 'hero', 'reveal'], avoid_when: 'The object must stay visible for long, or the page is long with lots of reading.', phone_cost: 'medium', keywords: ['dust', 'disintegrate', 'particles', 'scroll', 'reveal', 'thanos', 'sculpture'] },
  'genie-scroll': { trigger: ['scroll'], use_for: 'A list of projects where each card pours into a corner dock as it scrolls away, like minimising a window.', sections: ['project list', 'case studies'], avoid_when: 'Cards hold text people must read while scrolling, or the list is very long.', phone_cost: 'medium', keywords: ['genie', 'minimise', 'dock', 'project list', 'cards', 'mac'] },
  'product-flip': { trigger: ['scroll', 'cursor'], use_for: 'A product with variants (flavours, colours, editions) where each scroll step flips to the next.', sections: ['product showcase', 'variants'], avoid_when: 'There is only one variant, or people need to compare variants side by side.', phone_cost: 'light', keywords: ['product', '3d', 'can', 'bottle', 'flavours', 'colours', 'variants', 'ecommerce'] },
  'hyperspace-tunnel': { trigger: ['scroll'], use_for: 'A bold project index or intro where scrolling flies in and out of a tunnel of tiles.', sections: ['project list', 'intro', 'gallery'], avoid_when: 'People need to read or choose an item calmly, or the brand is quiet.', phone_cost: 'medium', keywords: ['tunnel', 'warp', 'speed', 'space', 'project list', 'gallery', 'depth'] },
  'clip-path-reveal': { trigger: ['scroll'], use_for: 'A small window that opens to full screen as the headline slides apart, for a hero video or key artwork.', sections: ['hero', 'video reveal', 'section intro'], avoid_when: 'There is no strong picture or video to reveal.', phone_cost: 'light', keywords: ['clip path', 'mask', 'window', 'expand', 'video', 'reveal', 'hero'] },
  'cylinder-carousel': { trigger: ['drag'], use_for: 'A row of client logos or small cards on a 3D drum that people can spin.', sections: ['logos', 'clients', 'testimonials'], avoid_when: 'There are fewer than six items, or every logo must be visible at once.', phone_cost: 'light', keywords: ['carousel', 'logos', 'clients', '3d', 'drum', 'spin', 'slider'] },
  'elastic-scroll': { trigger: ['scroll'], use_for: 'A column of project cards that stretch with scroll speed and snap back, to make a plain list feel physical.', sections: ['project list', 'blog list', 'feed'], avoid_when: 'People with motion sensitivity are a large share of visitors (it calms down for reduced motion).', phone_cost: 'light', keywords: ['elastic', 'stretch', 'skew', 'velocity', 'list', 'cards', 'bounce'] },
};

/** Find pieces by need: words in the query are matched against the guide and the piece's own description. */
export function searchPremium(query: string, opts: { trigger?: string; section?: string; phone?: string; limit?: number } = {}) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
  const out = PREMIUM_DEMOS.map((d) => {
    const g = PREMIUM_GUIDE[d.key];
    const hay = {
      strong: [d.title, ...g.keywords, ...g.sections, ...g.trigger].join(' ').toLowerCase(),
      weak: [d.summary, g.use_for, d.interaction].join(' ').toLowerCase(),
    };
    let score = 0;
    for (const w of words) {
      const stem = w.replace(/(ing|es|s)$/, '');
      const hit = (h: string) => (stem.length < 3 ? new RegExp(`\\b${stem}\\b`).test(h) : h.includes(stem));
      if (hit(hay.strong)) score += 3; else if (hit(hay.weak)) score += 1;
    }
    return { d, g, score };
  })
    .filter((r) => !opts.trigger || r.g.trigger.includes(opts.trigger as PremiumTrigger))
    .filter((r) => !opts.section || r.g.sections.some((s) => s.includes(opts.section!.toLowerCase())))
    .filter((r) => !opts.phone || ORDER[r.g.phone_cost] <= (ORDER[opts.phone as keyof typeof ORDER] ?? 2))
    .filter((r) => words.length === 0 || r.score > 0)
    .sort((a, b) => b.score - a.score);
  return out.slice(0, opts.limit ?? 5).map((r) => ({ ...r.d, guide: r.g, url: premiumDemoUrl(r.d.key), score: r.score }));
}
const ORDER = { light: 0, medium: 1, heavy: 2 } as const;
const STOP = new Set(['an', 'of', 'to', 'in', 'on', 'my', 'we', 'it', 'is', 'be', 'or', 'me', 'us', 'the', 'and', 'for', 'with', 'that', 'this', 'effect', 'want', 'need', 'something', 'like', 'page', 'website', 'site', 'component']);

/**
 * Looks: every premium piece can be re-dressed as a different kind of site with ?v=1..6 on its page. A look changes
 * the brand, the words, the typeface, the palette, light or dark mode and the pace; the effect's code stays the same.
 * Keep this list in step with DEMO.THEMES in apps/web/public/demos/base.js (a test checks the ids match).
 */
export interface PremiumLook {
  v: number;
  id: string;
  name: string;
  kind: string;
  mode: 'dark' | 'light';
  font: string;
  palette: { bg: string; fg: string; accent: string };
}

export const PREMIUM_LOOKS: PremiumLook[] = [
  { v: 1, id: 'noir', name: 'Noir', kind: 'Motion studio', mode: 'dark', font: 'Syne', palette: { bg: '#0c0c0d', fg: '#f1eee8', accent: '#d4ff3a' } },
  { v: 2, id: 'atelier', name: 'Atelier', kind: 'Architecture practice', mode: 'light', font: 'Fraunces', palette: { bg: '#f3ede2', fg: '#1f1a14', accent: '#b0472c' } },
  { v: 3, id: 'ledger', name: 'Ledger', kind: 'Fintech product', mode: 'light', font: 'Inter Tight', palette: { bg: '#f4f6fb', fg: '#0e1a2b', accent: '#3355ff' } },
  { v: 4, id: 'maison', name: 'Maison', kind: 'Fashion label', mode: 'light', font: 'Instrument Serif', palette: { bg: '#f4e4de', fg: '#2a1512', accent: '#e0412b' } },
  { v: 5, id: 'velo', name: 'Velo', kind: 'Sports brand', mode: 'dark', font: 'Syne', palette: { bg: '#0f1712', fg: '#eaf5e8', accent: '#ff5b1f' } },
  { v: 6, id: 'rituals', name: 'Rituals', kind: 'Wellness brand', mode: 'light', font: 'Fraunces', palette: { bg: '#e7eee5', fg: '#1d2a22', accent: '#4f8a5b' } },
];

export const premiumLookUrl = (key: string, v: number) => (v ? `/demos/${key}.html?v=${v}` : premiumDemoUrl(key));
