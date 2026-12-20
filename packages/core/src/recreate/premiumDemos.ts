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
  { key: 'click-momentum', title: 'Object click momentum', from: REEL_SHOWCASE, summary: 'A cloud of soft 3D shapes floats in the frame; a click sends them flying with spin, bumping into each other before they drift back.', built_with: ['Canvas 2D', 'Physics'], interaction: 'Click anywhere' },
  { key: 'particle-disintegration', title: 'Particle disintegration', from: REEL_SHOWCASE, summary: 'A sculpture on a glowing plinth breaks into drifting dust as you scroll, and gathers again on the way back.', built_with: ['Canvas 2D'], interaction: 'Scroll to break it apart' },
  { key: 'genie-scroll', title: 'Genie scroll', from: REEL_SHOWCASE, summary: 'As each project card scrolls off, it pours into a dock icon in the corner, like a window minimising.', built_with: ['Canvas 2D'], interaction: 'Scroll down' },
  { key: 'product-flip', title: '3D product flip', from: REEL_SHOWCASE, summary: 'A drinks can built from 3D faces turns slowly, and each scroll step flips it into the next flavour with new label, colours and name.', built_with: ['CSS 3D', 'GSAP'], interaction: 'Scroll for the next flavour' },
  { key: 'hyperspace-tunnel', title: 'Hyperspace tunnel', from: REEL_SHOWCASE, summary: 'Project tiles line a round tunnel; scrolling flies forward and the tiles stretch into warp-speed streaks.', built_with: ['Canvas 2D'], interaction: 'Scroll fast' },
  { key: 'clip-path-reveal', title: 'Clip-path reveal', from: REEL_SHOWCASE, summary: 'Three big words frame a small window; scrolling slides the words apart while the window opens to full screen on a living artwork.', built_with: ['clip-path', 'Canvas 2D'], interaction: 'Scroll to open it up' },
  { key: 'cylinder-carousel', title: 'Cylinder carousel', from: REEL_SHOWCASE, summary: 'Client marks sit on a turning 3D cylinder; drag to spin it with momentum while the far side fades.', built_with: ['CSS 3D'], interaction: 'Drag to spin' },
  { key: 'elastic-scroll', title: 'Elastic scroll', from: REEL_SHOWCASE, summary: 'A column of project cards stretches and leans with your scroll speed, each a moment behind the last, then snaps back when you stop.', built_with: ['CSS transforms'], interaction: 'Scroll fast, then stop' },
];

export const premiumDemoUrl = (key: string) => `/demos/${key}.html`;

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
