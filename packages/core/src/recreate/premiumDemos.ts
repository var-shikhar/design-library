/**
 * Premium demos: full, art-directed pages of our own, each rebuilding one idea from a reel the owner
 * shared. They use real motion tools (GSAP, Lenis smooth scroll, WebGL shaders, canvas) loaded from this
 * site, and calm down for people who ask for reduced motion. Nothing of any site in the reels was opened
 * or copied: text is lorem ipsum, pictures are drawn by our own code, fonts are open-licence.
 *
 * The pages live in apps/web/public/demos and are served at /demos/<key>.html inside a sandbox.
 */

import { PREMIUM_PATTERNS } from './premiumPatterns.ts';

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
  /**
   * For pieces built from a site in Discover: that site as a secondary reference only. The piece itself is
   * complete in our library and keeps working if the site changes. `what` says, in our own words, what the
   * site showed when we looked, and `seen` is the date, so the note still makes sense after the site changes.
   */
  inspired?: { site: string; url: string; seen: string; what: string };
  /**
   * Why the layout works, in plain words: what the layout does with focus, reading order, contrast, spacing and
   * where the main action and the proof sit. It describes only what the piece visibly does; no made-up figures.
   */
  layout_why?: string;
}

const REEL_EFFECTS = 'Reel "10 portfolio components that hit different" (charles.unemployed, 2 Dec 2026)';
const CREATOR_SITES = 'Ideas the owner liked on creator portfolio sites in Discover (20 Dec 2026); built from his description, nothing of those sites used';
const REEL_SHOWCASE = 'Reel "10 website effects that don\'t feel like AI slop" (charles.unemployed, 28 Nov 2026), shared 16 Dec 2026';
const MOTION_SITES = 'A site in Discover with real motion (looked at 20 Dec 2026); our own version of its idea, nothing of the site used';
const TOP_SITES = 'A top site in Discover, chosen for its distinct look and the way it places its content (looked at 24 Dec 2026); our own version of its idea, nothing of the site used';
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
  { key: 'hyperspace-tunnel', title: 'Hyperspace tunnel', from: REEL_SHOWCASE, summary: 'A feed of made-up posts and ads (search result, photo post, chat bubbles, banner, video and product ads) lines a round tunnel; scrolling flies in or back out and the cards stretch into warp-speed streaks. A Straight / Swirl toggle switches between cards coming down straight lines and a tunnel that turns like water in a drain as you move.', built_with: ['Canvas 2D'], interaction: 'Scroll to fly in or out' },
  { key: 'clip-path-reveal', title: 'Clip-path reveal', from: REEL_SHOWCASE, summary: 'Three big words sit either side of a hairline of artwork; scrolling slides the words apart while the line opens into a window and then to full screen on a living artwork.', built_with: ['clip-path', 'Canvas 2D'], interaction: 'Scroll to open it up' },
  { key: 'cylinder-carousel', title: 'Cylinder carousel', from: REEL_SHOWCASE, summary: 'Client marks sit on a 3D cylinder; drag to spin it with momentum while the far side fades.', built_with: ['CSS 3D'], interaction: 'Drag to spin' },
  { key: 'elastic-scroll', title: 'Elastic scroll', from: REEL_SHOWCASE, summary: 'A column of warm paper project cards on a softly lit, grainy field stretches and leans with your scroll speed, each a moment behind the last, then snaps back when you stop; a counter and a thin progress line show where you are.', built_with: ['CSS transforms'], interaction: 'Scroll fast, then stop' },
  { key: 'staircase-strips', title: 'Staircase strips', from: MOTION_SITES, summary: 'A hero picture seen through rounded vertical strips; scrolling shears the strips into a staircase, then closes the gaps into the full picture.', built_with: ['Canvas 2D'], interaction: 'Scroll to shear the strips',
    inspired: { site: 'Cyphr', url: 'https://www.cyphr.studio/', seen: '2026-12-20', what: 'The home page opened on a concert photo cut into rounded vertical strips whose lower ends stepped sideways like a staircase, above a very large condensed headline.' } },
  { key: 'darkroom-develop', title: 'Darkroom develop', from: MOTION_SITES, summary: 'A print develops in a tray of developer as you scroll, shadows first, under a red safelight; the bath ripples while you scroll, and a button turns the room light on.', built_with: ['Canvas 2D'], interaction: 'Scroll to develop, click for the light',
    inspired: { site: 'darkroom.engineering', url: 'https://darkroom.engineering/', seen: '2026-12-20', what: 'A studio named after a photo darkroom, shown as red text on black like a safelit room, with buttons that switch the whole page between dark, light, red and plain themes.' } },
  { key: 'material-monogram', title: 'Material monogram', from: MOTION_SITES, summary: 'Four letters in a square, each made in a different craft: pixels, vector paths with anchor points, extruded chrome, halftone print or a blueprint. Pointing at a letter wipes it into the next craft.', built_with: ['Canvas 2D', 'GSAP'], interaction: 'Point at a letter to change its craft',
    inspired: { site: 'wowww studio', url: 'https://wowww.art/', seen: '2026-12-20', what: 'The opening logo was a block of large letters, each drawn in a different medium: a pixel mosaic, a white vector shape with blue anchor handles and a cursor, and polished chrome.' } },
  { key: 'fold-send', title: 'Fold and send', from: MOTION_SITES, summary: 'A contact note in three parts: press the button and it folds up, a wax seal stamps it, and it flies off with a confirmation. A demo: nothing is sent.', built_with: ['CSS 3D', 'GSAP'], interaction: 'Write a line, then press Fold and send',
    inspired: { site: 'wowww studio', url: 'https://wowww.art/', seen: '2026-12-20', what: 'The contact form at the bottom of the page had a send button labelled as folding the message into a letter. We did not send their form, so the fold, the seal and the flight here are our own design.' } },
  { key: 'digit-roll', title: 'Digit roll', from: MOTION_SITES, summary: 'A studio location shown as big coordinates; pointing at a city rolls every digit like an odometer to the new place, while a marker slides across a dotted globe grid.', built_with: ['GSAP', 'Canvas 2D'], interaction: 'Point at a city',
    inspired: { site: 'Lué Studio', url: 'https://lue.studio/', seen: '2026-12-20', what: 'The page set two pairs of map coordinates one character per box, the usual set-up for digits that roll. The page did not finish drawing in our browser, so the rolling and the globe grid here are our own design.' } },
  { key: 'fanned-cards', title: 'Fanned choice cards', from: MOTION_SITES, summary: 'Three tilted, overlapping cards to choose between, like a hand of postcards; pointing at one stands it upright and brings it forward while the others lean away, and a click opens it to the full screen.', built_with: ['GSAP', 'Canvas 2D'], interaction: 'Point at a card, click to open',
    inspired: { site: 'Paris by Emily', url: 'https://www.parisbyemily.com/', seen: '2026-12-20', what: 'The page offered a choice between two tilted, overlapping picture cards for its destinations. The fan, the lean, the tilt toward the cursor, the opening to full screen and the drawn pictures here are our own design.' } },
  { key: 'letter-roll-menu', title: 'Letter-roll menu', from: MOTION_SITES, summary: 'A full-screen menu of huge words; pointing at one rolls its letters up one after another into an accent outline, the other words dim, and a preview plate opens beside it and follows the pointer.', built_with: ['CSS', 'GSAP', 'Canvas 2D'], interaction: 'Point at a menu word',
    inspired: { site: 'Michael Aust', url: 'https://michael-aust.com/', seen: '2026-12-20', what: 'The menu set each word twice, letter by letter, which is the usual set-up for letters that roll one after another on hover. The outline second version, the dimming, the preview plate and the rolling counter here are our own design.' } },
  { key: 'still-life-light', title: 'Still life, lit by you', from: MOTION_SITES, summary: 'Five simple objects on a table, drawn and shaded by hand in code; the pointer is the lamp on the wall behind them, so highlights slide and shadows swing as you move, and a click rocks or bounces an object.', built_with: ['Canvas 2D'], interaction: 'Move the lamp, click an object',
    inspired: { site: '130 Studio', url: 'https://130studio.com/', seen: '2026-12-20', what: 'The home page opened on a calm 3D still life of everyday objects. The lamp you steer, the moving shadows, the rocking objects and every drawing here are our own design.' } },
  { key: 'proof-wall', title: 'Proof wall', from: TOP_SITES, summary: 'Short praise from named people in large type, one quote at a time on a reading line, with the rest faded back; a rail shows where you are and the buy button with its price stays pinned at the top.', built_with: ['DOM', 'CSS'], interaction: 'Scroll through the quotes, or press a dot',
    inspired: { site: 'Bauhaus Clock', url: 'https://bauhausclock.com/', seen: '2026-12-24', what: 'The home page kept the price inside the top buy button and put a wall of short praise from named makers right under the opening. The reading line, the fading quotes, the rail and every word here are our own.' },
    layout_why: 'One quote is in focus at a time, so each one gets read instead of skimmed. Each quote sits right above a name and a role, so the proof feels real. The price is always in view in the top corner, so the reader can act the moment they are convinced, without hunting for a button.' },
  { key: 'search-cloud', title: 'Search cloud', from: TOP_SITES, summary: 'One promise in the middle, one search box under it, and a cloud of painted picture tiles around it at three depths; the pointer tilts the cloud, and typing changes the last words of the promise and pulls the matching tiles forward.', built_with: ['DOM', 'Canvas 2D'], interaction: 'Point to tilt, type to search',
    inspired: { site: 'Cosmos', url: 'https://www.cosmos.so/', seen: '2026-12-24', what: 'The home page opened on one large promise with a small picture beside its last words, a single centred search box, and a soft cloud of tilted pictures around them. The tiles, their art, the depth effect and the words here are our own.' },
    layout_why: 'Everything points at the middle: the promise, then the search box, which is the one action on the page. The pictures stay at the edges and blur with distance, so they set the mood without pulling the eye away. Typing changes the promise itself, so the visitor sees the product answer them before they press anything.' },
  { key: 'pulse-story', title: 'Pulse story', from: TOP_SITES, summary: 'One chapter per screen: a big number, one line of story, a trace on chart paper that draws itself as you scroll, and three plain facts underneath.', built_with: ['Canvas 2D', 'DOM'], interaction: 'Scroll to draw the trace',
    inspired: { site: 'Heartbeat Drum Machine', url: 'https://www.heartbeatdrummachine.com/', seen: '2026-12-24', what: 'The site told its story in calm panels with mono type, editorial columns and a heart trace beside plain facts. The chapters, the traces, the chart paper and the words here are our own.' },
    layout_why: 'The page reads like a report, top to bottom: number, claim, evidence, facts. Only one chapter is on screen, so nothing competes with it. The trace moves only as fast as you scroll, so the visitor feels in control of the story, and the three facts at the bottom give the proof in a glance.' },
  { key: 'focus-ladder', title: 'Focus ladder', from: TOP_SITES, summary: 'One calm sentence, then a row of pictures that step up in size towards the middle; the middle picture is the focus and the only one with a caption. Scroll, drag, use the arrow keys or click a picture to move along.', built_with: ['DOM', 'Canvas 2D'], interaction: 'Scroll, drag or click to move the focus',
    inspired: { site: 'Snøhetta', url: 'https://www.snohetta.com/', seen: '2026-12-24', what: 'The home page opened on one plain sentence about the practice, with a row of project photos below it that grow in steps towards the middle, where one project carries a short caption. The pictures, the motion and the words here are our own.' },
    layout_why: 'The step in size tells the eye where to look first without any arrows or labels. Only the focus has a caption, so the page never shows more than one story at a time. The neighbours stay visible at the sides, which quietly says there is more to see and invites the next move.' },
  { key: 'price-ladder', title: 'Price ladder', from: TOP_SITES, summary: 'Four plans in calm columns split by hairlines, each listing only what it adds to the one before; tell it your team size and the prices roll, the monthly total appears, and the plan that fits is lifted while the others step back.', built_with: ['DOM', 'CSS'], interaction: 'Move the team-size slider, flip yearly billing',
    inspired: { site: 'Linear', url: 'https://linear.app/pricing', seen: '2026-12-25', what: 'The pricing page showed its plans as quiet columns split by thin lines, each one starting from everything in the plan before it, with only one filled button. The team-size slider, the rolling prices, the fit label and every word here are our own.' },
    layout_why: 'Each column lists only what it adds, so the reader compares steps instead of scanning long lists of ticks. The slider turns the page into an answer about their own team, and the plan that fits is the only one at full strength with a filled button, so the next action is obvious without any pressure.' },
  { key: 'burst-slider', title: 'Burst slider', from: TOP_SITES, summary: 'A looping row of painted tiles, each with an object in a pocket; fling the row and the tiles lean, spread apart and the objects burst up out of their pockets one after another, then sink back as it snaps to a tile.', built_with: ['Canvas 2D'], interaction: 'Drag or scroll the row, fling it, let go',
    inspired: { site: 'Smooothy', url: 'https://smooothy.federic.ooo/', seen: '2026-12-26', what: 'The home page of this slider library is built from several sliders of tiles that you can drag and fling, with credits for the 3D models it shows, and its Webflow demo shows a plain row of slides that glide and settle under drag. In the reel the owner shared, 3D objects burst out of the tiles as the slider moved. On our visit the main page stayed on its loading ring in our browser, which has no WebGL, so we went by its page structure, its Webflow demo and the reel. The tiles, the drawn objects, the lean and spread, and every word here are our own.' },
    layout_why: 'One row at eye level holds the eye on a single line, and the counter and the centre tile say where you are without any arrows. The objects sit quietly in their pockets until the hand moves, so the motion is a reward for touching the row, not noise. Snapping back to one tile ends every fling on a clear choice, with its name in large type right under the object.' },
  { key: 'speed-index', title: 'Speed index', from: TOP_SITES, summary: 'A project index that reads your speed: scroll fast and every row folds to a thin, leaning strip so the names pour past; slow down and the row on the reading line opens into a full picture with its story.', built_with: ['DOM', 'Canvas 2D'], interaction: 'Scroll fast to skim, slow down to read',
    inspired: { site: 'Cyphr', url: 'https://www.cyphr.studio/', seen: '2026-12-26', what: 'The home page listed its projects as rows that open from a thin strip with the name into a full-width photo panel as they reach the middle of the screen, and fold back into strips as you scroll past. Tying the opening to scroll speed, the skim and read switch, the lean, the painted pictures and every word here are our own.' },
    layout_why: 'The page has two ways to read and lets the hand choose between them: fast means skimming, so it shows only names, one per line, easy to scan; slow means interest, so it opens one story with a big picture and one line of text. Only the row on the reading line is ever open, so there is always one clear focus, and the strips above and below show how much more there is.' },
  { key: 'motion-presets', title: 'Motion presets', from: TOP_SITES, summary: 'A big list of named moves rolls past a reading line while twelve painted poster cards fly, one after another, from one formation into the next: orbit, fan, grid, wave, drift, helix and domino. Scrolling also drives the formation itself, and pointing tilts the rig.', built_with: ['DOM', 'CSS 3D', 'Canvas 2D'], interaction: 'Scroll through the presets, or click a name',
    inspired: { site: 'Premotio', url: 'https://premotio.com/', seen: '2026-12-26', what: 'The home page of this motion tool listed its preset families as a column of very large words that fade from black to pale grey, with an arrow in front of the one in view; scrolling moved the arrow down the list, and a set of poster cards sat beside it. The rolling list on a reading line, the seven formations, the card flights, the painted posters and every word here are our own.' },
    layout_why: 'The list is the menu and the headline at once: one name is large and dark on the reading line, so the visitor always knows which move they are looking at, and the faded names above and below show what comes next. The cards stay the same twelve pictures in every formation, so the eye compares only the motion, which is the point of the product. One short line under the name says what the move does.' },
  { key: 'versus-split', title: 'Versus split', from: TOP_SITES, summary: 'One picture card cut on a diagonal into two versions of the same Saturday: an evening of chores and a day off in the garden. Drag the round VS seal or scroll to slide the cut: the sun climbs, the clock winds back, the chores on the list tick off and the hours-back number rolls up.', built_with: ['Canvas 2D', 'DOM', 'SVG'], interaction: 'Drag the VS seal, or scroll',
    inspired: { site: 'Elevate', url: 'https://www.elevatehomescriptions.com/', seen: '2026-12-26', what: 'The home page of this home-cover service told its story through contrasts: a large serif "this versus that" heading over two side-by-side lists joined by a round VS badge, and a photo cut on a diagonal into a day of chores and a day off, with a VS badge on the cut, all in warm cream and orange with scalloped round stickers. Making the cut draggable, the list that ticks off, the rolling hours, the drawn scenes and every word here are our own.' },
    layout_why: 'The picture makes the promise before any text does: the same day, two ways, side by side. The seal sits right on the cut and is the only thing to grab, so the gesture explains itself. As the hand moves, the list beside the picture answers it item by item and the number gives the result in one glance, so the visitor feels the benefit instead of reading about it. The button waits under the number, where the eye ends up.' },
  { key: 'glyph-ice', title: 'Glyph ice', from: TOP_SITES, summary: 'A block of ice drawn only with type characters, with one object frozen inside. Drag or scroll to turn the block; move the pointer across it and the ice thaws where you pass so the object shows through; click to swap the object and freeze it again. A bar of characters fills as you thaw.', built_with: ['Canvas 2D'], interaction: 'Drag or scroll to turn the block, point to thaw it, click to swap',
    inspired: { site: 'Igloo Inc.', url: 'https://igloo.inc/', seen: '2026-12-26', what: 'The site is drawn with WebGL2, which our browser does not have, so on our visit it showed only its loading screen: a cool grey-blue field with a small progress bar made of plain characters, dashes, equals signs and plus signs, filling as it loaded. We built on that one visible idea, a picture made of characters in an icy setting, and it is a different idea from our earlier piece from this site. The ice block, the frozen objects, the thaw under the pointer, the character bar and every word here are our own.' },
    layout_why: 'The block sits alone on a calm, cold field, so it is the only thing to look at, and the headline at the top left tells the visitor what to do with it in one line. The object inside is the only warm colour on the page, so the eye finds it through the ice at once and the thaw feels like uncovering something. The bar at the bottom left turns the play into progress, which keeps the hand moving.' },
];

export const premiumDemoUrl = (key: string) => `/demos/${key}.html`;

/**
 * Where each piece's idea came from, shown on its card and its page. `site` is where the idea can be seen in real
 * action (sites change, so it may look different later; our piece does not depend on it). `reel` is the video the
 * idea came from, when it came from one. `note` says, in our words, how sure the link is.
 */
export interface PremiumCredit {
  site?: { name: string; url: string };
  reel?: { url: string; by?: string; title?: string };
  note: string;
}
const R16 = { url: 'https://www.instagram.com/reel/DgS-GIaSB0z/', by: 'charles.unemployed', title: "10 website effects that don't feel like AI slop" };
const R20 = { url: 'https://www.instagram.com/reel/Dgdf7OCBXHL/', by: 'charles.unemployed', title: '10 portfolio components that hit different' };
const RJ = { url: 'https://www.instagram.com/reel/DhApeXPherq/' };
const R20_NOTE = 'The reel credits Viktor Oddy, Mr Black Studio, Brice Deguigne, Damir Sokolovsky, aron and The Layout District, but does not say which site shows which effect, and its site links are only sent by direct message, so the original site link is not public.';
const NAMED = 'The reel names this site for the effect. Sites change, so it may look different now.';
const UNNAMED = 'The reel shows this effect without naming the site, so the original site link is not public.';
const CREATOR = 'You pointed this out on a creator portfolio site in Discover on 20 Dec 2026. Which site it was is not confirmed yet, so there is no link to it here.';
export const PREMIUM_CREDITS: Record<string, PremiumCredit> = {
  'dot-matrix-reveal': { reel: R20, note: R20_NOTE }, 'liquid-distortion': { reel: R20, note: R20_NOTE }, 'particle-morph': { reel: R20, note: R20_NOTE },
  'record-wall': { reel: R20, note: R20_NOTE }, 'rift-transition': { reel: R20, note: R20_NOTE }, 'floral-scramble': { reel: R20, note: R20_NOTE },
  'grid-collage': { reel: R20, note: R20_NOTE }, 'book-flip': { reel: R20, note: R20_NOTE }, 'warped-grid': { reel: R20, note: R20_NOTE },
  'walkthrough-zoom': { reel: R20, note: R20_NOTE },
  'word-swap-hero': { reel: RJ, note: 'The reel shows an AI agent site called Jellico. It gives no link, so the original site link is not public.' },
  'sticker-peel': { note: CREATOR }, 'guitar-strings': { note: CREATOR },
  'liquid-cursor-reveal': { site: { name: 'Lando Norris', url: 'https://landonorris.com/' }, reel: R16, note: NAMED },
  'page-flythrough': { reel: R16, note: UNNAMED },
  'click-momentum': { site: { name: 'Lusion', url: 'https://lusion.co/' }, reel: R16, note: NAMED },
  'particle-disintegration': { site: { name: 'Igloo Inc.', url: 'https://igloo.inc/' }, reel: R16, note: NAMED },
  'genie-scroll': { reel: R16, note: UNNAMED },
  'product-flip': { site: { name: 'Mana Yerba Mate', url: 'https://manayerbamate.com/' }, reel: R16, note: NAMED },
  'hyperspace-tunnel': { site: { name: 'Jhey Tompkins', url: 'https://jhey.dev/' }, reel: R16, note: NAMED },
  'clip-path-reveal': { reel: R16, note: 'The reel calls this one "We make interfaces" but gives no site link, so the original site link is not public.' },
  'cylinder-carousel': { reel: R16, note: UNNAMED },
  'elastic-scroll': { site: { name: 'Outpace Studios', url: 'https://outpacestudios.com/' }, reel: R16, note: 'The reel shows this on Outpace Studios. Sites change, so it may look different now.' },
};
/** Credit for any piece: the table above, or the site a motion-site piece was built from. */
export function premiumCredit(d: PremiumDemo): PremiumCredit {
  if (PREMIUM_CREDITS[d.key]) return PREMIUM_CREDITS[d.key];
  if (d.inspired) return { site: { name: d.inspired.site, url: d.inspired.url }, note: `Seen on ${d.inspired.seen}: ${d.inspired.what}` };
  return { note: d.from };
}

/** What sets a piece moving. Pieces never play by themselves: only this input moves them. */
export type PremiumTrigger = 'scroll' | 'cursor' | 'click' | 'drag';

/**
 * When to use a piece, in plain words, so a person or an agent can pick by need rather than by name.
 * phone_cost: how hard it works a mid-range phone (light: CSS or small canvas; medium: full-screen canvas;
 * heavy: a full-screen WebGL shader or thousands of particles every frame).
 */
export interface PremiumGuide {
  trigger: PremiumTrigger[];
  /** The Premium patterns (design ideas) the piece uses, main one first; ids from premiumPatterns.ts. */
  patterns: string[];
  use_for: string;
  sections: string[];
  avoid_when: string;
  phone_cost: 'light' | 'medium' | 'heavy';
  /** Extra words people use for this need, for search. */
  keywords: string[];
}

export const PREMIUM_GUIDE: Record<string, PremiumGuide> = {
  'dot-matrix-reveal': { trigger: ['cursor', 'click'], patterns: ['living-headline', 'pointer-as-tool'], use_for: 'A loud opening headline for a studio, event or tech brand that wants a digital, LED-sign feel.', sections: ['hero'], avoid_when: 'The headline is long or changes often, or the brand is soft and organic.', phone_cost: 'medium', keywords: ['led', 'pixel', 'dots', 'headline', 'intro', 'tech', 'retro'] },
  'liquid-distortion': { trigger: ['cursor'], patterns: ['living-headline', 'pointer-as-tool'], use_for: 'An editorial or fashion hero where the type should feel fluid and alive under the cursor.', sections: ['hero', 'feature banner'], avoid_when: 'Text must stay perfectly legible (forms, pricing), or most visitors are on low-end phones.', phone_cost: 'heavy', keywords: ['water', 'ripple', 'fluid', 'shader', 'fashion', 'editorial', 'distort'] },
  'particle-morph': { trigger: ['cursor', 'click'], patterns: ['living-headline'], use_for: 'A hero that turns one word or shape into another, for launches, AI products or creative studios.', sections: ['hero', 'section intro'], avoid_when: 'The page already has heavy motion, or the message must be read in one glance.', phone_cost: 'heavy', keywords: ['particles', 'morph', 'shape', 'sphere', 'transform', 'launch', 'ai'] },
  'record-wall': { trigger: ['cursor'], patterns: ['one-in-focus', 'handle-it'], use_for: 'A grid of projects, albums, books or products where pointing at one brings it forward.', sections: ['project list', 'gallery', 'product grid'], avoid_when: 'Items have no cover art, or the list is long enough to need search and filters.', phone_cost: 'light', keywords: ['albums', 'music', 'covers', 'grid', 'hover', 'portfolio', 'vinyl'] },
  'rift-transition': { trigger: ['click'], patterns: ['chapter-by-chapter'], use_for: 'A dramatic move from one project or chapter to the next, for case studies and storytelling pages.', sections: ['project switcher', 'case study', 'slideshow'], avoid_when: 'People need to compare items side by side, or the tone is calm and corporate.', phone_cost: 'heavy', keywords: ['transition', 'tear', 'glitch', 'next project', 'slideshow', 'reveal'] },
  'floral-scramble': { trigger: ['cursor'], patterns: ['living-headline'], use_for: 'A gentle, playful hero for florists, beauty, wellness or lifestyle brands.', sections: ['hero'], avoid_when: 'The brand is technical or serious, or the words are many.', phone_cost: 'light', keywords: ['text scramble', 'flowers', 'petals', 'soft', 'beauty', 'feminine', 'hover text'] },
  'grid-collage': { trigger: ['click'], patterns: ['handle-it'], use_for: 'An archive or moodboard that can rearrange itself, for photographers, studios and magazines.', sections: ['gallery', 'archive', 'project list'], avoid_when: 'Order matters (a timeline, a ranked list), or items need captions people must read.', phone_cost: 'light', keywords: ['collage', 'shuffle', 'masonry', 'moodboard', 'archive', 'photos', 'layout'] },
  'book-flip': { trigger: ['drag', 'click'], patterns: ['handle-it'], use_for: 'A tactile portfolio or catalogue that pages like a real book, for print-minded brands and lookbooks.', sections: ['portfolio', 'catalogue', 'lookbook'], avoid_when: 'There are more than about a dozen pages, or people need to jump straight to one item.', phone_cost: 'light', keywords: ['book', 'pages', 'flip', 'magazine', 'lookbook', 'catalogue', 'print'] },
  'warped-grid': { trigger: ['cursor'], patterns: ['pointer-as-tool'], use_for: 'A technical, engineered hero backdrop for developers, hardware or data products.', sections: ['hero', 'background'], avoid_when: 'The brand is warm or handmade, or the page must load fast on weak phones.', phone_cost: 'heavy', keywords: ['grid', 'wireframe', 'terrain', 'synthwave', 'developer', 'tech', 'background'] },
  'walkthrough-zoom': { trigger: ['scroll'], patterns: ['camera-journey'], use_for: 'A guided tour from space to space, for architecture, interiors, hotels or a step-by-step story.', sections: ['story', 'tour', 'process'], avoid_when: 'People want to skip ahead, or there are no clear "rooms" or steps.', phone_cost: 'medium', keywords: ['zoom', 'tour', 'rooms', 'architecture', 'interior', 'journey', 'scrollytelling'] },
  'word-swap-hero': { trigger: ['cursor'], patterns: ['living-headline'], use_for: 'An AI or SaaS hero that rotates the last words of its promise beside a friendly mascot.', sections: ['hero'], avoid_when: 'The brand has no character or mascot, or one fixed message works better.', phone_cost: 'heavy', keywords: ['rotating words', 'typewriter', 'mascot', 'ai', 'saas', 'headline', 'character'] },
  'sticker-peel': { trigger: ['drag'], patterns: ['handle-it'], use_for: 'A playful about page or footer with stickers people can peel and move, for creators and indie brands.', sections: ['about', 'footer', 'fun section'], avoid_when: 'The audience is formal (finance, legal), or most visits are quick and task-focused.', phone_cost: 'medium', keywords: ['stickers', 'peel', 'playful', 'drag', 'toy', 'creator', 'easter egg'] },
  'guitar-strings': { trigger: ['cursor', 'drag'], patterns: ['handle-it'], use_for: 'A musical, tactile divider or easter egg for musicians, audio products and playful portfolios.', sections: ['divider', 'footer', 'fun section'], avoid_when: 'Sound would surprise people (it stays silent until they turn it on), or the page is serious.', phone_cost: 'medium', keywords: ['music', 'sound', 'audio', 'strings', 'guitar', 'interactive', 'easter egg'] },
  'liquid-cursor-reveal': { trigger: ['cursor'], patterns: ['pointer-as-tool'], use_for: 'A hero with a hidden second picture that shows through a fluid cursor trail, for before/after or "two sides" stories.', sections: ['hero', 'before and after'], avoid_when: 'Most visitors are on touch screens (there is no cursor), or the hidden layer holds key information.', phone_cost: 'heavy', keywords: ['reveal', 'mask', 'cursor trail', 'before after', 'hidden', 'fluid'] },
  'page-flythrough': { trigger: ['scroll'], patterns: ['camera-journey'], use_for: 'A landing page whose sections hang in 3D space and scrolling flies through them, for launches and agencies.', sections: ['landing page', 'section transitions'], avoid_when: 'The page has a lot of reading, or people need normal scrolling and links.', phone_cost: 'medium', keywords: ['3d', 'depth', 'fly through', 'parallax', 'camera', 'sections'] },
  'click-momentum': { trigger: ['click', 'cursor'], patterns: ['handle-it'], use_for: 'A playful hero or empty state where clicks scatter soft 3D shapes, for toys, games and friendly brands.', sections: ['hero', 'empty state', 'fun section'], avoid_when: 'Clicks are needed for real actions in the same area, or the tone is serious.', phone_cost: 'medium', keywords: ['physics', 'click', 'burst', 'shapes', 'playful', 'toy', 'bounce'] },
  'particle-disintegration': { trigger: ['scroll'], patterns: ['scroll-scrubbed-reveal'], use_for: 'A product or sculpture that breaks into dust as you scroll, for reveals, launches and art pieces.', sections: ['product showcase', 'hero', 'reveal'], avoid_when: 'The object must stay visible for long, or the page is long with lots of reading.', phone_cost: 'medium', keywords: ['dust', 'disintegrate', 'particles', 'scroll', 'reveal', 'thanos', 'sculpture'] },
  'genie-scroll': { trigger: ['scroll'], patterns: ['momentum-list'], use_for: 'A list of projects where each card pours into a corner dock as it scrolls away, like minimising a window.', sections: ['project list', 'case studies'], avoid_when: 'Cards hold text people must read while scrolling, or the list is very long.', phone_cost: 'medium', keywords: ['genie', 'minimise', 'dock', 'project list', 'cards', 'mac'] },
  'product-flip': { trigger: ['scroll', 'cursor'], patterns: ['chapter-by-chapter'], use_for: 'A product with variants (flavours, colours, editions) where each scroll step flips to the next.', sections: ['product showcase', 'variants'], avoid_when: 'There is only one variant, or people need to compare variants side by side.', phone_cost: 'light', keywords: ['product', '3d', 'can', 'bottle', 'flavours', 'colours', 'variants', 'ecommerce'] },
  'hyperspace-tunnel': { trigger: ['scroll'], patterns: ['camera-journey', 'momentum-list'], use_for: 'A bold intro for a social, ads or content product, or a project index, where scrolling flies in and out of a tunnel of feed cards; the swirl pattern adds drama.', sections: ['project list', 'intro', 'gallery'], avoid_when: 'People need to read or choose an item calmly, or the brand is quiet.', phone_cost: 'medium', keywords: ['tunnel', 'warp', 'speed', 'space', 'project list', 'gallery', 'depth', 'social feed', 'ads', 'posts', 'swirl', 'vortex', 'toggle'] },
  'clip-path-reveal': { trigger: ['scroll'], patterns: ['scroll-scrubbed-reveal'], use_for: 'A hairline that opens into a window and then to full screen as the headline slides apart, for a hero video or key artwork.', sections: ['hero', 'video reveal', 'section intro'], avoid_when: 'There is no strong picture or video to reveal.', phone_cost: 'light', keywords: ['clip path', 'mask', 'window', 'expand', 'video', 'reveal', 'hero', 'hairline', 'line'] },
  'cylinder-carousel': { trigger: ['drag'], patterns: ['handle-it', 'one-in-focus'], use_for: 'A row of client logos or small cards on a 3D drum that people can spin.', sections: ['logos', 'clients', 'testimonials'], avoid_when: 'There are fewer than six items, or every logo must be visible at once.', phone_cost: 'light', keywords: ['carousel', 'logos', 'clients', '3d', 'drum', 'spin', 'slider'] },
  'elastic-scroll': { trigger: ['scroll'], patterns: ['momentum-list'], use_for: 'A column of project cards that stretch with scroll speed and snap back, to make a plain list feel physical.', sections: ['project list', 'blog list', 'feed'], avoid_when: 'People with motion sensitivity are a large share of visitors (it calms down for reduced motion).', phone_cost: 'light', keywords: ['elastic', 'stretch', 'skew', 'velocity', 'list', 'cards', 'bounce', 'editorial', 'grain', 'counter', 'progress'] },
  'staircase-strips': { trigger: ['scroll'], patterns: ['scroll-scrubbed-reveal'], use_for: 'A bold hero for an events, music or culture brand: one strong photo that opens up from strips into a full picture as people scroll.', sections: ['hero', 'section intro'], avoid_when: 'There is no strong photo, or the picture holds detail people must see straight away.', phone_cost: 'light', keywords: ['strips', 'stripes', 'staircase', 'mask', 'photo', 'hero', 'music', 'events', 'reveal'] },
  'darkroom-develop': { trigger: ['scroll', 'click'], patterns: ['scroll-scrubbed-reveal'], use_for: 'A photographer, film lab or slow-craft studio that wants its work to appear the way a print does.', sections: ['hero', 'portfolio intro', 'about'], avoid_when: 'The brand is bright and cheerful, or the red-only view would hide colours people need to see.', phone_cost: 'medium', keywords: ['photo', 'photography', 'film', 'darkroom', 'develop', 'print', 'red', 'analog'] },
  'material-monogram': { trigger: ['cursor', 'click'], patterns: ['living-headline', 'pointer-as-tool'], use_for: 'A design or creative studio logo block that shows the range of what it makes, one craft per letter.', sections: ['hero', 'logo', 'services'], avoid_when: 'The brand needs one consistent mark, or most visitors use touch screens (tap still works, but there is no hover).', phone_cost: 'medium', keywords: ['logo', 'monogram', 'letters', 'pixel', 'chrome', 'vector', 'halftone', 'blueprint', 'services'] },
  'fold-send': { trigger: ['click'], patterns: ['handle-it'], use_for: 'A contact or newsletter form that rewards the send with a small paper ritual: fold, seal, fly.', sections: ['contact', 'form', 'newsletter'], avoid_when: 'The form is long or business-critical and people need a plain, fast confirmation.', phone_cost: 'light', keywords: ['contact form', 'form', 'send', 'letter', 'envelope', 'fold', 'paper', 'newsletter', 'submit'] },
  'digit-roll': { trigger: ['cursor', 'click'], patterns: ['instant-answer'], use_for: 'A studio, agency or hotel group with several locations, shown as coordinates that roll between offices.', sections: ['locations', 'contact', 'footer', 'about'], avoid_when: 'There is only one location, or exact addresses matter more than the feel.', phone_cost: 'light', keywords: ['coordinates', 'location', 'offices', 'map', 'counter', 'odometer', 'numbers', 'cities'] },
  'fanned-cards': { trigger: ['cursor', 'click'], patterns: ['one-in-focus'], use_for: 'A travel, hotel or course site that asks people to choose between two or three options, each shown as a big picture card.', sections: ['hero', 'choice', 'plans', 'destinations'], avoid_when: 'There are more than four options, or people need to compare details side by side.', phone_cost: 'light', keywords: ['cards', 'choice', 'pick', 'travel', 'destinations', 'postcards', 'fan', 'tilt', 'options', 'hand of cards'] },
  'letter-roll-menu': { trigger: ['cursor', 'click'], patterns: ['one-in-focus', 'living-headline'], use_for: 'A full-screen navigation overlay or a short list of big links for a studio, portfolio or brand site, where each link gets a small picture.', sections: ['menu', 'navigation', 'footer links', 'index'], avoid_when: 'The menu has more than seven items or long labels, or most visitors are on touch screens (tap still works, but there is no hover).', phone_cost: 'light', keywords: ['menu', 'navigation', 'nav', 'hover', 'letters', 'stagger', 'roll', 'links', 'overlay', 'preview'] },
  'still-life-light': { trigger: ['cursor', 'click'], patterns: ['pointer-as-tool'], use_for: 'A calm, tactile hero for a product, ceramics, furniture or interiors brand, or a 3D studio, where the visitor plays with the light.', sections: ['hero', 'about', 'product intro'], avoid_when: 'You need real product photos in the hero, or the brand is loud and fast.', phone_cost: 'light', keywords: ['still life', 'objects', 'light', 'lamp', 'shadow', 'product', 'ceramics', 'interiors', '3d', 'calm', 'tactile'] },
  'proof-wall': { trigger: ['scroll', 'click'], patterns: ['one-in-focus'], use_for: 'Testimonials or reviews for a product, course or studio, where a few strong quotes from named people should each get read, with the buy button always in reach.', sections: ['testimonials', 'social proof', 'reviews'], avoid_when: 'You have only one or two quotes, or the quotes are long paragraphs.', phone_cost: 'light', keywords: ['testimonial', 'testimonials', 'review', 'reviews', 'quote', 'quotes', 'praise', 'social proof', 'trust', 'pricing', 'buy', 'price'] },
  'search-cloud': { trigger: ['cursor', 'click'], patterns: ['instant-answer'], use_for: 'The opening of a search-led product, a collection, a marketplace or a mood-board app, where the search box is the main action.', sections: ['hero'], avoid_when: 'The product has no search, or you need real product photos or a long headline in the hero.', phone_cost: 'light', keywords: ['search', 'hero', 'collection', 'marketplace', 'moodboard', 'images', 'gallery', 'depth', 'parallax', 'discover'] },
  'pulse-story': { trigger: ['scroll'], patterns: ['chapter-by-chapter'], use_for: 'A story told in steps for a hardware product, a health or data tool, an annual report or a case study, with one claim and its facts per step.', sections: ['story', 'features', 'case study', 'report'], avoid_when: 'The story has no numbers or facts, or the reader needs to compare all steps at once.', phone_cost: 'light', keywords: ['story', 'chapters', 'trace', 'chart', 'data', 'line', 'heartbeat', 'pulse', 'report', 'facts', 'steps', 'scrollytelling'] },
  'focus-ladder': { trigger: ['scroll', 'drag', 'click'], patterns: ['one-in-focus'], use_for: 'A project list or portfolio for an architecture, design or interiors studio, or a product range, where one item at a time should get the attention.', sections: ['projects', 'portfolio', 'work', 'hero'], avoid_when: 'Visitors need to scan many items at once, or the items have no strong pictures.', phone_cost: 'light', keywords: ['carousel', 'projects', 'portfolio', 'work', 'architecture', 'gallery', 'slider', 'focus', 'case studies', 'calm'] },
  'price-ladder': { trigger: ['click', 'drag'], patterns: ['instant-answer', 'one-in-focus'], use_for: 'A pricing section for a SaaS product, app or service with per-person or tiered plans, where visitors should find their plan fast.', sections: ['pricing', 'plans', 'comparison'], avoid_when: 'Prices are fixed one-off amounts with no tiers, or the plans need a long feature table.', phone_cost: 'light', keywords: ['pricing', 'price', 'plans', 'tiers', 'subscription', 'seats', 'calculator', 'billing', 'comparison', 'saas'] },
  'burst-slider': { trigger: ['drag', 'scroll'], patterns: ['momentum-list', 'handle-it'], use_for: 'A product range, collection or set of characters shown as a row people can fling, for toy, design-object, drinks or 3D brands where each item has a strong shape.', sections: ['product row', 'collection', 'carousel', 'hero'], avoid_when: 'Items have no clear shape or object to show, or people need to compare many items at once.', phone_cost: 'medium', keywords: ['slider', 'carousel', 'drag', 'fling', 'momentum', 'objects', '3d', 'products', 'collection', 'tiles', 'velocity', 'snap'] },
  'speed-index': { trigger: ['scroll', 'drag', 'click'], patterns: ['momentum-list', 'one-in-focus'], use_for: 'A work index, case-study list or journal for a studio, agency or brand with many projects, where people skim names fast and stop on the one that catches them.', sections: ['project list', 'work index', 'case studies', 'journal'], avoid_when: 'There are fewer than five items, or every item needs its picture visible at all times.', phone_cost: 'light', keywords: ['index', 'list', 'projects', 'work', 'accordion', 'skim', 'scroll speed', 'velocity', 'case studies', 'expand', 'portfolio'] },
  'motion-presets': { trigger: ['scroll', 'click', 'cursor'], patterns: ['one-in-focus', 'chapter-by-chapter'], use_for: 'A motion tool, template shop, design system or studio showing several styles or modes of the same content, where each named option should be seen on the same set of pictures.', sections: ['features', 'presets', 'styles', 'product showcase', 'menu'], avoid_when: 'There are only two options, or people need to compare options side by side at the same time.', phone_cost: 'medium', keywords: ['presets', 'styles', 'modes', 'templates', 'formations', 'cards', 'menu', 'list', 'morph', 'layouts', 'motion', 'categories'] },
  'versus-split': { trigger: ['scroll', 'drag'], patterns: ['handle-it', 'instant-answer'], use_for: 'A before-and-after or this-versus-that story for a service, subscription, cleaning, home, health or productivity brand, where the benefit is a change in how a day feels.', sections: ['comparison', 'benefits', 'before and after', 'hero'], avoid_when: 'The two sides need detailed side-by-side facts, or you have no strong before and after pictures.', phone_cost: 'light', keywords: ['before and after', 'versus', 'vs', 'comparison', 'split', 'slider', 'diagonal', 'checklist', 'benefit', 'service', 'home'] },
  'glyph-ice': { trigger: ['scroll', 'drag', 'cursor', 'click'], patterns: ['pointer-as-tool', 'handle-it'], use_for: 'A bold intro for a tech, crypto, games or creative studio, or a portfolio of products, where one object is uncovered by the visitor in a cool, coded look.', sections: ['hero', 'portfolio intro', 'product reveal'], avoid_when: 'The object must be seen clearly at once, or the brand is warm, soft and traditional.', phone_cost: 'medium', keywords: ['ascii', 'characters', 'glyphs', 'text art', 'ice', 'frozen', 'thaw', 'reveal', '3d', 'cube', 'code', 'tech'] },
};

/** Find pieces by need: words in the query are matched against the guide and the piece's own description. */
export function searchPremium(query: string, opts: { trigger?: string; section?: string; phone?: string; pattern?: string; limit?: number } = {}) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w));
  const out = PREMIUM_DEMOS.map((d) => {
    const g = PREMIUM_GUIDE[d.key];
    const pats = g.patterns.map((id) => PREMIUM_PATTERNS.find((p) => p.id === id)!).filter(Boolean);
    const hay = {
      strong: [d.title, ...g.keywords, ...g.sections, ...g.trigger, ...pats.map((p) => p.name)].join(' ').toLowerCase(),
      weak: [d.summary, g.use_for, d.interaction, ...pats.flatMap((p) => p.keywords)].join(' ').toLowerCase(),
      main: (g.sections[0] ?? '').toLowerCase(),
    };
    let score = 0;
    for (const w of words) {
      const stem = w.replace(/(ing|es|s)$/, '');
      const hit = (h: string) => (stem.length < 3 ? new RegExp(`\\b${stem}\\b`).test(h) : h.includes(stem));
      if (hit(hay.strong)) score += 3; else if (hit(hay.weak)) score += 1;
      if (stem.length >= 3 && hay.main.includes(stem)) score += 1; // the piece's main section fits best
    }
    return { d, g, score };
  })
    .filter((r) => !opts.trigger || r.g.trigger.includes(opts.trigger as PremiumTrigger))
    .filter((r) => !opts.section || r.g.sections.some((s) => s.includes(opts.section!.toLowerCase())))
    .filter((r) => !opts.phone || ORDER[r.g.phone_cost] <= (ORDER[opts.phone as keyof typeof ORDER] ?? 2))
    .filter((r) => !opts.pattern || r.g.patterns.includes(opts.pattern))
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
