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
];

export const premiumDemoUrl = (key: string) => `/demos/${key}.html`;
