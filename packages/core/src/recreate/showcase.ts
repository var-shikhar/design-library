/**
 * Reference sets: outside websites kept as reference-only entries, plus original components that use
 * a pattern seen on them.
 *
 * The websites carry no open licence, so nothing of theirs is copied: no code, text, pictures, fonts,
 * animations or 3D assets. Each reference holds only its name, its address and short notes on what its
 * public homepage said. Each component here was written for this library from scratch. It borrows a
 * layout or interaction idea, never a site's look: the text is lorem ipsum, pictures are a placeholder,
 * and the colours and type are our own. Everything starts as a draft in the review queue.
 */

export interface SetReference {
  key: string;
  title: string;
  url?: string;
  /** What we read, kept apart from what we think it means. */
  observed: string;
  inferred: string;
  /** Where the notes came from, and when. */
  read_from: string;
  primary_world: string;
  worlds: string[];
  industries: string[];
  disciplines: string[];
  tags: string[];
}

export interface SetComponent {
  key: string;
  name: string;
  category: string;
  variation?: string;
  description: string;
  /** The reference whose pattern this component uses. */
  pattern_from: string;
  pattern: string;
  primary_world: string;
  interactions: string[];
  tags: string[];
  guidance: { structure: string[]; layout_rules: string[]; responsive: string[]; accessibility: string[]; avoid: string[] };
  /** Our own markup, with its styles inside, lorem text and the placeholder picture. No scripts. */
  html: string;
}

export interface ReferenceSet {
  key: string;
  name: string;
  credit: string;
  references: SetReference[];
  components: SetComponent[];
}

const READ = 'Public homepage text, read on 2026-12-16 without signing in. Nothing was captured or copied.';

const SHOWCASE_REFERENCES: SetReference[] = [
  {
    key: 'lando-norris', title: 'Lando Norris (official site, by OFF+BRAND)', url: 'https://landonorris.com',
    observed: 'Official site of the McLaren F1 driver. Sections: On Track (results, stats, photos), Off Track, Calendar, Partnerships, a helmet gallery and a separate store. The page text includes a "Please rotate your device" prompt, "tap to lock" and "Back to scroll" cues, hover images on helmets and animation placeholders.',
    inferred: 'Built around scroll-led storytelling with interactive motion; a helmet viewer suggests a 360 degree product view.',
    read_from: READ, primary_world: 'modern-contemporary', worlds: ['playful'], industries: ['automotive'],
    disciplines: ['motion-design', 'interaction-design', 'website-design'], tags: ['sport', 'personal-brand', 'showcase'],
  },
  {
    key: 'lusion', title: 'Lusion (studio site)', url: 'https://lusion.co',
    observed: 'A Bristol studio making 3D visual storytelling and immersive websites. Sections: About, Projects (a featured-work list with tags such as 3D and animation), Labs, newsletter and contact. The page shows "scroll to explore", a Play Reel button with play and mute controls, and large bold headlines.',
    inferred: 'A WebGL-heavy studio portfolio where the reel and scroll drive the first impression.',
    read_from: READ, primary_world: 'futurist-technological', worlds: ['modern-contemporary'], industries: ['creative-agencies'],
    disciplines: ['motion-design', 'art-direction', 'website-design'], tags: ['3d', 'webgl', 'studio', 'showcase'],
  },
  {
    key: 'igloo-inc', title: 'Igloo Inc.', url: 'https://igloo.inc',
    observed: 'The page text holds only metadata: a mission "to create the largest onchain community". No sections or design details were readable without running the page.',
    inferred: 'Most of the experience is drawn by scripts, so a plain read shows almost nothing. A curator should look at it in a browser before writing notes.',
    read_from: READ, primary_world: 'futurist-technological', worlds: [], industries: ['technology-saas'],
    disciplines: ['motion-design', 'website-design'], tags: ['3d', 'webgl', 'needs-visual-review', 'showcase'],
  },
  {
    key: 'jhey-dev', title: 'Jhey Tompkins (personal site)', url: 'https://jhey.dev',
    observed: 'Personal site of a designer and engineer at Shopify. A short bio with contact links, a "Latest" list of five prototypes with "View all", and a footer with small status widgets (weather, games, music). Black theme colour and a large top heading.',
    inferred: 'Text-led and list-based; the craft lives in the linked CSS and motion prototypes rather than the home page layout.',
    read_from: READ, primary_world: 'minimalist', worlds: ['modern-contemporary'], industries: ['technology-saas'],
    disciplines: ['interaction-design', 'motion-design'], tags: ['portfolio', 'css', 'prototypes', 'showcase'],
  },
  {
    key: 'mana-yerba-mate', title: 'Mana Yerba Mate (by Synchronized Studio)', url: 'https://en.manayerbamate.com',
    observed: 'Awwwards lists it as a Montreal yerba mate shop, Site of the Day on 2023-03-13, tagged e-commerce, animation, colourful, illustration, 3D and Shopify. It names a game-style footer, a preloader with a 3D slider, 3D scrolling, a bubbly page transition, colourful text animation and a two-colour palette.',
    inferred: 'A playful product site where every transition carries the brand; the shop sits inside the storytelling.',
    read_from: 'The Awwwards entry for the site, read on 2026-12-16. The site itself was not opened.', primary_world: 'playful', worlds: ['maximalist'], industries: ['e-commerce'],
    disciplines: ['e-commerce-design', 'motion-design', 'brand-identity'], tags: ['3d', 'shopify', 'food-and-drink', 'showcase'],
  },
  {
    key: 'josh-puckett', title: 'Josh Puckett (personal site)', url: 'https://joshpuckett.me',
    observed: 'Personal site of a product designer and co-founder. A short bio with past roles, a Projects list and a Writing list.',
    inferred: 'A quiet, typographic personal site: lists over cards, little decoration.',
    read_from: READ, primary_world: 'minimalist', worlds: ['editorial'], industries: ['technology-saas'],
    disciplines: ['typography', 'content-design'], tags: ['portfolio', 'personal-site', 'showcase'],
  },
  {
    key: 'metalab', title: 'Metalab (agency site)', url: 'https://www.metalab.com',
    observed: 'A product design and development agency working since 2006. The page shows a repeated wordmark, a "HoverDrag" label, two numbered sequences (1 to 12 and 13 to 24) and the headline "We make interfaces".',
    inferred: 'A draggable, numbered strip of work items is likely the main interaction.',
    read_from: READ, primary_world: 'modern-contemporary', worlds: ['swiss-international'], industries: ['creative-agencies'],
    disciplines: ['interaction-design', 'digital-product-design'], tags: ['agency', 'drag', 'showcase'],
  },
  {
    key: 'outpace-studios', title: 'Outpace Studios (studio site)', url: 'https://outpacestudios.com',
    observed: 'A design studio for venture-backed tech companies. Work and About navigation, a "Start a project" call to action, a hero with client logos, a project list, an about blurb, services and pricing, and a testimonial. Dark theme colour.',
    inferred: 'A conversion-focused studio page: proof (logos, projects) first, then services and a clear price.',
    read_from: READ, primary_world: 'modern-contemporary', worlds: ['minimalist'], industries: ['creative-agencies'],
    disciplines: ['marketing-design', 'website-design'], tags: ['studio', 'dark', 'pricing', 'showcase'],
  },
  {
    key: 'joel-califa', title: 'Joel Califa (personal site)', url: 'https://joelcalifa.com',
    observed: 'Personal portfolio of a product designer. An intro, current role, a career timeline, selected work and side projects, blog posts and contact. A stacked single-column layout with large headings, short paragraphs, a small avatar and emoji accents.',
    inferred: 'Personality comes from writing and small touches rather than visual effects.',
    read_from: READ, primary_world: 'minimalist', worlds: ['playful'], industries: ['technology-saas'],
    disciplines: ['content-design', 'typography'], tags: ['portfolio', 'timeline', 'showcase'],
  },
  {
    key: 'shopify-editions', title: 'Shopify Editions (seasonal product release sites)',
    observed: 'The Webby Awards story describes Shopify Editions as a twice-yearly product release presented as a curated catalogue. The Winter 2024 edition used a wintry palette, plinths and blocks behind each update and an immersive 3D scene with smooth transitions.',
    inferred: 'Long product-update lists made browsable by giving each item its own staged object.',
    read_from: 'The Webby Awards winner story, read on 2026-12-16. No Shopify page was opened, and the reel did not say which edition it meant.',
    primary_world: 'futurist-technological', worlds: ['maximalist'], industries: ['e-commerce', 'technology-saas'],
    disciplines: ['art-direction', 'motion-design'], tags: ['3d', 'product-launch', 'showcase'],
  },
];

// ---------------------------------------------------------------- original components

const css = (s: string) => `<style>\n${s.trim()}\n</style>`;

const SHOWCASE_COMPONENTS: SetComponent[] = [
  {
    key: 'numbered-drag-strip', name: 'Numbered drag strip', category: 'galleries', variation: 'horizontal-scroll',
    description: 'A horizontal strip of numbered work cards that people drag or swipe through. Scroll snapping keeps a card aligned; no script is needed.',
    pattern_from: 'metalab', pattern: 'A long numbered sequence of work items in one draggable row.',
    primary_world: 'modern-contemporary', interactions: ['drag-and-drop', 'scroll', 'gestures'], tags: ['carousel', 'portfolio', 'scroll-snap'],
    guidance: {
      structure: ['A heading, then a list whose items are numbered cards.', 'Each card: a number, a picture, a title.'],
      layout_rules: ['One row, horizontal overflow with scroll-snap-type: x mandatory.', 'Cards about 70vw on phones and 22rem on wider screens.'],
      responsive: ['Touch swipe works natively; on desktop the row scrolls with a trackpad or shift and wheel.'],
      accessibility: ['The list is focusable with tabindex="0" and an aria-label, so keyboard users can scroll it with the arrow keys.', 'Numbers are part of the text, not only decoration.'],
      avoid: ['Hiding the scrollbar completely on desktop, which hides that the row scrolls.', 'Auto-scrolling the row.'],
    },
    html: `${css(`
.dl-strip{font-family:system-ui,sans-serif;padding:3rem 0;background:#f4f1ea;color:#1c1b19}
.dl-strip h2{margin:0 1.5rem 1.5rem;font-size:clamp(1.75rem,4vw,3rem);letter-spacing:-.02em}
.dl-strip ol{display:flex;gap:1rem;margin:0;padding:0 1.5rem 1rem;list-style:none;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:thin}
.dl-strip li{flex:0 0 min(70vw,22rem);scroll-snap-align:start}
.dl-strip figure{margin:0;background:#fff;border-radius:.75rem;overflow:hidden;border:1px solid #e2ddd2}
.dl-strip img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#ddd}
.dl-strip figcaption{display:flex;gap:.75rem;padding:.9rem 1rem;font-size:.95rem}
.dl-strip .n{font-variant-numeric:tabular-nums;color:#8a8478}
.dl-strip ol:focus-visible{outline:2px solid #1c1b19;outline-offset:4px}`)}
<section class="dl-strip">
  <h2>Lorem ipsum dolor</h2>
  <ol tabindex="0" aria-label="Lorem ipsum projects">
    <li><figure><img src="placeholder.svg" alt="Lorem ipsum"><figcaption><span class="n">01</span>Lorem ipsum</figcaption></figure></li>
    <li><figure><img src="placeholder.svg" alt="Dolor sit"><figcaption><span class="n">02</span>Dolor sit</figcaption></figure></li>
    <li><figure><img src="placeholder.svg" alt="Amet consectetur"><figcaption><span class="n">03</span>Amet consectetur</figcaption></figure></li>
    <li><figure><img src="placeholder.svg" alt="Adipiscing elit"><figcaption><span class="n">04</span>Adipiscing elit</figcaption></figure></li>
    <li><figure><img src="placeholder.svg" alt="Sed do eiusmod"><figcaption><span class="n">05</span>Sed do eiusmod</figcaption></figure></li>
  </ol>
</section>`,
  },
  {
    key: 'project-index-list', name: 'Project index list', category: 'content-sections', variation: 'dark-list',
    description: 'A dark list of projects: number, name, tags and year on one row, with an arrow that moves on hover. Lists over cards, for studios with many projects.',
    pattern_from: 'outpace-studios', pattern: 'A plain project list with tags as the main proof of work, on a dark page.',
    primary_world: 'modern-contemporary', interactions: ['hover', 'focus'], tags: ['portfolio', 'list', 'dark'],
    guidance: {
      structure: ['A heading and a list of links, one per project.', 'Each row: number, name, tags, year, arrow.'],
      layout_rules: ['A four-column grid per row; rows separated by a thin line.', 'Tags in a muted colour so the name reads first.'],
      responsive: ['Below 640px, tags and year drop under the name.'],
      accessibility: ['Each row is one link, so the whole row is one tab stop.', 'Hover and focus share the same style.', 'Muted text keeps at least 4.5:1 contrast on the dark background.'],
      avoid: ['Turning each project into a heavy card with a big picture when the list is long.'],
    },
    html: `${css(`
.dl-index{font-family:system-ui,sans-serif;background:#111214;color:#f2f2f0;padding:3rem 1.5rem}
.dl-index h2{margin:0 0 1.5rem;font-size:clamp(1.5rem,3vw,2.25rem);font-weight:600}
.dl-index ul{list-style:none;margin:0;padding:0;border-top:1px solid #2c2d31}
.dl-index a{display:grid;grid-template-columns:3rem 1fr auto auto;gap:1rem;align-items:baseline;padding:1.1rem 0;border-bottom:1px solid #2c2d31;color:inherit;text-decoration:none}
.dl-index .n,.dl-index .tags,.dl-index .yr{color:#a3a4a9;font-size:.9rem}
.dl-index .name{font-size:1.25rem}
.dl-index .arrow{transition:transform .2s ease}
.dl-index a:hover .arrow,.dl-index a:focus-visible .arrow{transform:translateX(.35rem)}
.dl-index a:focus-visible{outline:2px solid #f2f2f0;outline-offset:2px}
@media (max-width:640px){.dl-index a{grid-template-columns:2.5rem 1fr}.dl-index .tags,.dl-index .yr{grid-column:2}}
@media (prefers-reduced-motion:reduce){.dl-index .arrow{transition:none}}`)}
<section class="dl-index">
  <h2>Lorem ipsum</h2>
  <ul>
    <li><a href="#"><span class="n">01</span><span class="name">Lorem ipsum</span><span class="tags">Dolor, sit amet</span><span class="yr">2026 <span class="arrow" aria-hidden="true">&rarr;</span></span></a></li>
    <li><a href="#"><span class="n">02</span><span class="name">Consectetur</span><span class="tags">Adipiscing</span><span class="yr">2025 <span class="arrow" aria-hidden="true">&rarr;</span></span></a></li>
    <li><a href="#"><span class="n">03</span><span class="name">Sed do eiusmod</span><span class="tags">Tempor, incididunt</span><span class="yr">2025 <span class="arrow" aria-hidden="true">&rarr;</span></span></a></li>
    <li><a href="#"><span class="n">04</span><span class="name">Ut labore</span><span class="tags">Dolore magna</span><span class="yr">2024 <span class="arrow" aria-hidden="true">&rarr;</span></span></a></li>
  </ul>
</section>`,
  },
  {
    key: 'reel-hero', name: 'Reel hero with scroll cue', category: 'hero', variation: 'video-reel',
    description: 'A full-height hero with a large headline, a play-reel button and a small "scroll" cue at the bottom. The reel area is a placeholder picture.',
    pattern_from: 'lusion', pattern: 'A headline-led hero that invites people to play a reel or scroll on.',
    primary_world: 'futurist-technological', interactions: ['scroll', 'animation'], tags: ['hero', 'video', 'studio'],
    guidance: {
      structure: ['Headline, short line, play button, then a scroll cue.', 'The reel is a picture until the person presses play.'],
      layout_rules: ['min-height: 100svh; content sits at the lower left.', 'The cue animates gently and stops when reduced motion is on.'],
      responsive: ['The headline scales with clamp(); the button stays at least 44px tall.'],
      accessibility: ['The play button is a real button with a text label.', 'Never autoplay sound; start muted if a video plays at all.'],
      avoid: ['Hiding all content until a long intro finishes.'],
    },
    html: `${css(`
.dl-reel{position:relative;min-height:100svh;display:flex;align-items:flex-end;font-family:system-ui,sans-serif;color:#fff;background:#0d1b2a;overflow:hidden}
.dl-reel img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.45}
.dl-reel .in{position:relative;padding:2rem 1.5rem 5rem;max-width:56rem}
.dl-reel h1{margin:0 0 1rem;font-size:clamp(2.25rem,7vw,5.5rem);line-height:.95;letter-spacing:-.03em}
.dl-reel p{margin:0 0 1.5rem;max-width:32rem;color:#d6e2ee}
.dl-reel button{display:inline-flex;align-items:center;gap:.6rem;min-height:44px;padding:0 1.2rem;border-radius:999px;border:1px solid #fff;background:transparent;color:#fff;font:inherit;cursor:pointer}
.dl-reel .cue{position:absolute;left:50%;bottom:1.25rem;transform:translateX(-50%);font-size:.8rem;letter-spacing:.15em;text-transform:uppercase;animation:dl-bob 2s ease-in-out infinite}
@keyframes dl-bob{50%{transform:translate(-50%,.35rem)}}
@media (prefers-reduced-motion:reduce){.dl-reel .cue{animation:none}}`)}
<section class="dl-reel">
  <img src="placeholder.svg" alt="">
  <div class="in">
    <h1>Lorem ipsum dolor sit amet</h1>
    <p>Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.</p>
    <button type="button"><span aria-hidden="true">&#9654;</span> Lorem reel</button>
  </div>
  <span class="cue" aria-hidden="true">Lorem</span>
</section>`,
  },
  {
    key: 'rotate-device-hint', name: 'Rotate device hint', category: 'notifications', variation: 'orientation',
    description: 'A full-screen hint that asks phone users to turn the device, shown only in portrait on small screens. Pure CSS with an orientation media query.',
    pattern_from: 'lando-norris', pattern: 'A prompt that asks people to rotate their phone for a section built for landscape.',
    primary_world: 'modern-contemporary', interactions: ['state-transitions'], tags: ['mobile', 'orientation', 'overlay'],
    guidance: {
      structure: ['An icon, one short line and a way to carry on anyway.'],
      layout_rules: ['Shown only when (orientation: portrait) and (max-width: 640px).', 'Covers the section, not the whole site.'],
      responsive: ['Use it only for a part that truly needs landscape, such as a wide viewer.'],
      accessibility: ['The text says what to do; the icon is decoration.', 'Always offer a "continue" link, because some people cannot rotate their device.'],
      avoid: ['Blocking the whole site in portrait.'],
    },
    html: `${css(`
.dl-rotate{position:relative;font-family:system-ui,sans-serif}
.dl-rotate .hint{display:none}
@media (orientation:portrait) and (max-width:640px){
  .dl-rotate .hint{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:2rem;text-align:center;background:#f6f0e6;color:#2b2621;z-index:1}
}
.dl-rotate .icon{width:3rem;height:4.5rem;border:3px solid currentColor;border-radius:.6rem;transform:rotate(90deg)}
.dl-rotate a{color:inherit}
.dl-rotate .wide{min-height:60vh;display:grid;place-items:center;background:#e4ddd0}
.dl-rotate img{max-width:100%}`)}
<section class="dl-rotate">
  <div class="hint" role="note">
    <span class="icon" aria-hidden="true"></span>
    <p>Lorem ipsum dolor sit amet, consectetur.</p>
    <a href="#">Lorem ipsum</a>
  </div>
  <div class="wide"><img src="placeholder.svg" alt="Lorem ipsum"></div>
</section>`,
  },
  {
    key: 'two-colour-preloader', name: 'Two-colour preloader', category: 'empty-states', variation: 'loader',
    description: 'A short page loader in two flat colours: a counting bar and a word that slides up. CSS only, and it respects reduced motion.',
    pattern_from: 'mana-yerba-mate', pattern: 'A branded preloader in a strict two-colour palette.',
    primary_world: 'playful', interactions: ['loading-states', 'animation'], tags: ['loader', 'preloader', 'two-colour'],
    guidance: {
      structure: ['One word and one progress bar, centred.'],
      layout_rules: ['Two colours only: the page colour and one accent.', 'Keep it under about a second; show real progress if there is any.'],
      responsive: ['Same layout on all sizes; the word scales with clamp().'],
      accessibility: ['role="progressbar" with aria-valuetext, or a live region for real progress.', 'With reduced motion, show the static state.'],
      avoid: ['Making people wait for an animation when the page is already ready.'],
    },
    html: `${css(`
.dl-loader{min-height:60vh;display:grid;place-items:center;background:#ffcf6e;color:#e4572e;font-family:system-ui,sans-serif}
.dl-loader .box{width:min(80vw,22rem);text-align:center}
.dl-loader .word{display:block;overflow:hidden;font-size:clamp(2rem,6vw,3.5rem);font-weight:800;letter-spacing:-.02em}
.dl-loader .word span{display:inline-block;animation:dl-up .6s ease-out both}
.dl-loader .bar{height:.5rem;margin-top:1rem;border-radius:999px;background:rgba(228,87,46,.25);overflow:hidden}
.dl-loader .bar i{display:block;height:100%;background:#e4572e;transform-origin:left;animation:dl-fill 1.2s ease-in-out both}
@keyframes dl-up{from{transform:translateY(100%)}}
@keyframes dl-fill{from{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.dl-loader .word span,.dl-loader .bar i{animation:none}}`)}
<section class="dl-loader">
  <div class="box" role="progressbar" aria-valuetext="Lorem ipsum">
    <span class="word"><span>Lorem</span></span>
    <div class="bar"><i></i></div>
  </div>
</section>`,
  },
  {
    key: 'career-timeline', name: 'Career timeline', category: 'content-sections', variation: 'timeline',
    description: 'A single-column timeline of roles: years on the left, role and one line on the right. Plain text, for personal sites.',
    pattern_from: 'joel-califa', pattern: 'A stacked, single-column career timeline on a personal site.',
    primary_world: 'minimalist', interactions: [], tags: ['timeline', 'portfolio', 'about'],
    guidance: {
      structure: ['A heading and an ordered list, newest first.', 'Each item: years, role and place, one line of detail.'],
      layout_rules: ['A narrow column (about 40rem); years in a fixed-width first column.'],
      responsive: ['Below 520px, years sit above the role.'],
      accessibility: ['Use an <ol> so the order is announced; use <time> for years.'],
      avoid: ['Logos or progress bars for skills; they add noise without facts.'],
    },
    html: `${css(`
.dl-timeline{font-family:Georgia,serif;max-width:40rem;margin:0 auto;padding:3rem 1.5rem;color:#222}
.dl-timeline h2{font-size:1.75rem;margin:0 0 1.5rem}
.dl-timeline ol{list-style:none;margin:0;padding:0}
.dl-timeline li{display:grid;grid-template-columns:8rem 1fr;gap:1rem;padding:1rem 0;border-top:1px solid #e6e3dc}
.dl-timeline .yrs{font-family:system-ui,sans-serif;font-size:.9rem;color:#6b665d}
.dl-timeline strong{display:block;font-weight:600}
.dl-timeline p{margin:.25rem 0 0;color:#4a4740}
@media (max-width:520px){.dl-timeline li{grid-template-columns:1fr;gap:.25rem}}`)}
<section class="dl-timeline">
  <h2>Lorem ipsum</h2>
  <ol>
    <li><span class="yrs"><time>2024</time> to now</span><div><strong>Lorem ipsum at Dolor</strong><p>Sit amet, consectetur adipiscing elit.</p></div></li>
    <li><span class="yrs"><time>2020</time> to <time>2024</time></span><div><strong>Sed do at Eiusmod</strong><p>Tempor incididunt ut labore et dolore.</p></div></li>
    <li><span class="yrs"><time>2017</time> to <time>2020</time></span><div><strong>Magna aliqua at Enim</strong><p>Ut enim ad minim veniam, quis nostrud.</p></div></li>
  </ol>
</section>`,
  },
  {
    key: 'status-widget-footer', name: 'Status widget footer', category: 'footer', variation: 'status-widgets',
    description: 'A compact footer with three small status tiles (for example weather, now playing, currently making) and contact links.',
    pattern_from: 'jhey-dev', pattern: 'Small live-status widgets in a personal site footer.',
    primary_world: 'minimalist', interactions: ['hover'], tags: ['footer', 'personal-site', 'widgets'],
    guidance: {
      structure: ['A row of up to three status tiles, then a line of contact links.'],
      layout_rules: ['Tiles in an auto-fit grid, minimum about 12rem each.', 'One label and one value per tile.'],
      responsive: ['Tiles wrap to one column on phones.'],
      accessibility: ['Each tile reads as label then value; icons are hidden from screen readers.', 'Live values update politely, not on every second.'],
      avoid: ['Values that go stale with no timestamp.'],
    },
    html: `${css(`
.dl-statusfoot{font-family:system-ui,sans-serif;background:#000;color:#eee;padding:2.5rem 1.5rem}
.dl-statusfoot .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(12rem,1fr));gap:.75rem;margin-bottom:1.5rem}
.dl-statusfoot .tile{border:1px solid #2a2a2a;border-radius:.75rem;padding:.9rem 1rem}
.dl-statusfoot .label{display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.1em;color:#9a9a9a}
.dl-statusfoot .value{display:block;margin-top:.3rem}
.dl-statusfoot nav{display:flex;flex-wrap:wrap;gap:1rem;font-size:.9rem}
.dl-statusfoot a{color:#eee}`)}
<footer class="dl-statusfoot">
  <div class="tiles">
    <div class="tile"><span class="label">Lorem</span><span class="value">Ipsum dolor, 21&deg;</span></div>
    <div class="tile"><span class="label">Sit amet</span><span class="value">Consectetur elit</span></div>
    <div class="tile"><span class="label">Adipiscing</span><span class="value">Sed do eiusmod</span></div>
  </div>
  <nav aria-label="Lorem"><a href="#">Lorem</a><a href="#">Ipsum</a><a href="#">Dolor</a></nav>
</footer>`,
  },
];

import { PREMIUM_SET } from './premium.ts';

export const REFERENCE_SETS: Record<string, ReferenceSet> = {
  'premium-motion': PREMIUM_SET,
  'showcase-reel': {
    key: 'showcase-reel',
    name: 'Showcase sites from an Instagram reel',
    credit: 'Sites credited in a reel by charles.unemployed on Instagram, posted 2026-11-28.',
    references: SHOWCASE_REFERENCES,
    components: SHOWCASE_COMPONENTS,
  },
};
