import type { ReferenceSet, SetComponent, SetReference } from './showcase.ts';

/**
 * Premium motion: original components for the library's Premium section. The owner asked on
 * 20 December 2026 for "mind-blowing" UI that does not look like generic AI-made sites: lots of motion,
 * more animation than 3D, still responsive and quick to load.
 *
 * The ideas come from a reel that names ten portfolio effects. Its sites were not opened and nothing of
 * theirs was copied: each component below was written for this library from scratch, with lorem ipsum
 * text, our own colours and gradients in place of pictures, and no scripts. Every effect is plain CSS or
 * inline SVG, so it costs no library download, works in the sandboxed preview and stops for people who
 * ask their system for reduced motion. Everything starts as a draft in the review queue.
 */

const READ = 'Watched on Instagram on 2026-12-20 without signing in. Only the effect names and what the clips show were noted; no site was opened.';

const PREMIUM_REFERENCES: SetReference[] = [
  {
    key: 'portfolio-effects-reel', title: 'Ten portfolio effects (Instagram reel by charles.unemployed)',
    url: 'https://www.instagram.com/reel/Dgdf7OCBXHL/',
    observed: 'A reel titled "10 portfolio components that hit different", posted on 2026-12-02. It names: dot matrix reveal, liquid distortion, particle morph, record wall, rift transition, floral scramble, grid collage, book flip, warped grid and walkthrough zoom. Clips show large type over monochrome photography, a glowing split between two scenes, and a camera moving from room to room. The caption credits Viktor Oddy, Mr Black Studio, Brice Deguigne, Damir Sokolovsky, aron and The Layout District, and offers the site links only by private message.',
    inferred: 'Portfolio sites now stand out through one signature motion each, usually done with animation rather than heavy 3D.',
    read_from: READ, primary_world: 'brutalist-experimental', worlds: ['modern-contemporary', 'luxury-premium'], industries: ['creative-agencies'],
    disciplines: ['motion-design', 'interaction-design', 'website-design'], tags: ['portfolio', 'motion', 'premium', 'showcase'],
  },
];

const css = (s: string) => `<style>\n${s.trim()}\n</style>`;
const RM = (sel: string) => `@media (prefers-reduced-motion:reduce){${sel}{animation:none!important;transition:none!important}}`;

/** A small, fixed pseudo-random sequence, so the generated markup is the same on every run. */
function seq(seed: number) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

function particleDots(n: number): string {
  const r = seq(7);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const ax = Math.round((r() * 90 - 45) * 10) / 10, ay = Math.round((r() * 80 - 40) * 10) / 10;
    const t = (i / n) * Math.PI * 2;
    const ring = i % 3 === 0 ? 22 : 32;
    const bx = Math.round(Math.cos(t) * ring * 10) / 10, by = Math.round(Math.sin(t) * ring * 1.5 * 10) / 10;
    out.push(`<i style="--ax:${ax};--ay:${ay};--bx:${bx};--by:${by};--d:${(i % 12) * 40}ms"></i>`);
  }
  return out.join('');
}

function scrambleWord(word: string): string {
  const glyphs = ['✿', '❀', '✾', '❁', '✽', '❃'];
  return [...word].map((ch, i) => {
    if (ch === ' ') return '<span class="sp" aria-hidden="true"> </span>';
    const strip = [glyphs[i % 6], glyphs[(i + 2) % 6], String.fromCharCode(65 + ((i * 7) % 26)), glyphs[(i + 4) % 6], ch].map((g) => `<b>${g}</b>`).join('');
    return `<span class="l" style="--i:${i}" aria-hidden="true"><span class="f">${ch}</span><span class="s">${strip}</span></span>`;
  }).join('');
}

const guidance = (g: Partial<SetComponent['guidance']>): SetComponent['guidance'] => ({
  structure: [], layout_rules: [], responsive: [], accessibility: ['Motion stops when the visitor asks for reduced motion.'], avoid: [], ...g,
});

const PREMIUM_COMPONENTS: SetComponent[] = [
  {
    key: 'dot-matrix-reveal', name: 'Dot matrix reveal', category: 'hero', variation: 'type-reveal',
    description: 'A huge headline that appears through a grid of growing dots, like an LED board warming up, then rests fully lit. Pure CSS: an animated dot mask over gradient type.',
    pattern_from: 'portfolio-effects-reel', pattern: 'Type revealed through a dot-matrix mask.', primary_world: 'brutalist-experimental',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', 'typography', 'portfolio'],
    guidance: guidance({
      structure: ['A short eyebrow line, one very large headline, a one-line intro.'],
      layout_rules: ['The headline is the hero: clamp(3rem, 14vw, 11rem), tight letter spacing.', 'Dots are 10px apart; the mask grows each dot from 0 to full size.'],
      responsive: ['The dot size stays fixed, so small screens show finer dots relative to the type.'],
      accessibility: ['The headline is real text, so screen readers and search read it.', 'Motion stops when the visitor asks for reduced motion; the headline then shows fully lit.'],
      avoid: ['Using the effect on body text, where the dots hurt reading.'],
    }),
    html: `${css(`
@property --pm-r{syntax:'<length>';inherits:false;initial-value:0px}
.pm-dots{font-family:system-ui,sans-serif;background:#0c0c0d;color:#f3f1ec;padding:clamp(3rem,8vw,6rem) 1.5rem;overflow:hidden}
.pm-dots p{margin:0;color:#9b9a96;letter-spacing:.2em;text-transform:uppercase;font-size:.75rem}
.pm-dots h2{margin:.4em 0 .2em;font-size:clamp(3rem,14vw,11rem);line-height:.85;letter-spacing:-.05em;font-weight:900;
  background:linear-gradient(100deg,#f3f1ec 30%,#d4ff3a 55%,#f3f1ec 80%);-webkit-background-clip:text;background-clip:text;color:transparent;
  -webkit-mask:radial-gradient(circle,#000 var(--pm-r),transparent calc(var(--pm-r) + .6px)) 0 0/10px 10px;
  mask:radial-gradient(circle,#000 var(--pm-r),transparent calc(var(--pm-r) + .6px)) 0 0/10px 10px;
  animation:pm-dot 4.5s cubic-bezier(.6,0,.2,1) infinite}
.pm-dots:hover h2{animation-duration:2s}
.pm-dots .intro{max-width:34rem;color:#c9c7c1;font-size:1.05rem;line-height:1.5}
@keyframes pm-dot{0%{--pm-r:0px}45%,85%{--pm-r:7.5px}100%{--pm-r:0px}}
${RM('.pm-dots h2')}
@media (prefers-reduced-motion:reduce){.pm-dots h2{-webkit-mask:none;mask:none}}`)}
<section class="pm-dots">
  <p>Lorem studio</p>
  <h2>Lorem ipsum</h2>
  <p class="intro">Dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt.</p>
</section>`,
  },
  {
    key: 'liquid-distortion', name: 'Liquid distortion', category: 'hero', variation: 'svg-filter',
    description: 'A headline and colour field that ripple like liquid, and ripple harder under the pointer. Done with an SVG turbulence filter animated by SVG itself, so no script or library loads.',
    pattern_from: 'portfolio-effects-reel', pattern: 'Big type that warps like liquid on hover.', primary_world: 'luxury-premium',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', 'svg-filter', 'portfolio'],
    guidance: guidance({
      structure: ['A colour field with one headline and a small caption on top.'],
      layout_rules: ['One hidden SVG holds two filters: a calm one and a strong one used on hover.', 'Keep the displacement scale under about 40 so the type stays readable.'],
      responsive: ['The filter scales with the element, so it works at any width.'],
      accessibility: ['The headline stays real text; the filter only changes how it is drawn.', 'Motion stops for reduced motion: the filter is removed.'],
      avoid: ['Filtering a whole long page: large filtered areas cost battery on phones.'],
    }),
    html: `${css(`
.pm-liq{position:relative;font-family:Georgia,'Times New Roman',serif;background:#e9e4da;color:#141414;padding:clamp(3rem,8vw,6rem) 1.5rem;overflow:hidden}
.pm-liq svg.pm-f{position:absolute;width:0;height:0}
.pm-liq .field{position:absolute;inset:-10%;background:radial-gradient(40% 50% at 30% 40%,#c8f04a 0,transparent 70%),radial-gradient(35% 45% at 75% 60%,#7a5cff 0,transparent 70%);opacity:.55;filter:url(#pm-liq-calm)}
.pm-liq h2{position:relative;margin:0;font-size:clamp(3rem,12vw,9rem);line-height:.9;font-weight:400;letter-spacing:-.03em;filter:url(#pm-liq-calm);transition:filter .3s}
.pm-liq:hover h2,.pm-liq:hover .field{filter:url(#pm-liq-strong)}
.pm-liq p{position:relative;margin:1.5rem 0 0;font-family:system-ui,sans-serif;font-size:.85rem;letter-spacing:.15em;text-transform:uppercase}
@media (prefers-reduced-motion:reduce){.pm-liq h2,.pm-liq .field,.pm-liq:hover h2,.pm-liq:hover .field{filter:none}}`)}
<section class="pm-liq">
  <svg class="pm-f" aria-hidden="true" focusable="false">
    <filter id="pm-liq-calm"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.016" numOctaves="2" seed="4"><animate attributeName="baseFrequency" dur="9s" values="0.008 0.016;0.016 0.008;0.008 0.016" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="14"/></filter>
    <filter id="pm-liq-strong"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed="9"><animate attributeName="baseFrequency" dur="3s" values="0.012 0.03;0.03 0.012;0.012 0.03" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="38"/></filter>
  </svg>
  <div class="field" aria-hidden="true"></div>
  <h2>Lorem<br>ipsum dolor</h2>
  <p>Sit amet · consectetur</p>
</section>`,
  },
  {
    key: 'particle-morph', name: 'Particle morph', category: 'hero', variation: 'particles',
    description: 'Dozens of loose particles drift together into a glowing ring, hold, then scatter again, behind a centred headline. Each particle is a plain element moved by CSS, so it stays light.',
    pattern_from: 'portfolio-effects-reel', pattern: 'Scattered particles that gather into a shape and break apart.', primary_world: 'futurist-technological',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', 'particles', 'portfolio'],
    guidance: guidance({
      structure: ['A stage with about 48 particles, a headline and a short line over it.'],
      layout_rules: ['Particles are positioned in container units, so the shape fits any stage size.', 'Each particle carries its scattered and gathered positions as custom properties.'],
      responsive: ['Keep the stage at least 22rem tall on phones so the ring reads.'],
      accessibility: ['Particles are decoration and hidden from screen readers.', 'Motion stops for reduced motion: particles rest in the ring.'],
      avoid: ['Going far past 100 particles: each one is an element to animate.'],
    }),
    html: `${css(`
.pm-pm{position:relative;container-type:size;height:clamp(22rem,60vw,34rem);background:radial-gradient(60% 60% at 50% 50%,#13132a 0,#07070d 70%);color:#eef;font-family:system-ui,sans-serif;overflow:hidden;display:grid;place-items:center;text-align:center}
.pm-pm .dots{position:absolute;inset:0}
.pm-pm i{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#8fd3ff;box-shadow:0 0 10px #4fb8ff;
  transform:translate(calc(var(--ax) * 1cqw),calc(var(--ay) * 1cqh));animation:pm-morph 6s cubic-bezier(.7,0,.2,1) var(--d) infinite}
.pm-pm i:nth-child(3n){background:#c6a6ff;box-shadow:0 0 10px #9a6bff}
.pm-pm:hover i{animation-duration:3s}
.pm-pm .copy{position:relative}
.pm-pm h2{margin:0;font-size:clamp(2rem,7vw,4.5rem);letter-spacing:-.03em}
.pm-pm p{margin:.5rem 0 0;color:#a9abc9}
@keyframes pm-morph{0%,15%{transform:translate(calc(var(--ax) * 1cqw),calc(var(--ay) * 1cqh))}45%,70%{transform:translate(calc(var(--bx) * 1cqw),calc(var(--by) * 1cqh))}100%{transform:translate(calc(var(--ax) * 1cqw),calc(var(--ay) * 1cqh))}}
${RM('.pm-pm i')}
@media (prefers-reduced-motion:reduce){.pm-pm i{transform:translate(calc(var(--bx) * 1cqw),calc(var(--by) * 1cqh))}}`)}
<section class="pm-pm">
  <div class="dots" aria-hidden="true">${particleDots(48)}</div>
  <div class="copy"><h2>Lorem ipsum</h2><p>Dolor sit amet, consectetur.</p></div>
</section>`,
  },
  {
    key: 'record-wall', name: 'Record wall', category: 'galleries', variation: 'vinyl-grid',
    description: 'A wall of record sleeves; on hover or focus the record slides out of its sleeve and spins. One record spins on its own so the wall never looks still. Records are drawn with CSS gradients.',
    pattern_from: 'portfolio-effects-reel', pattern: 'Projects shown as records that slide out and spin.', primary_world: 'playful',
    interactions: ['hover', 'focus', 'animation'], tags: ['premium', 'motion', 'gallery', 'portfolio', 'music'],
    guidance: guidance({
      structure: ['A heading and a grid of links; each link holds a sleeve, a record and a title.'],
      layout_rules: ['Auto-fill grid, cards about 11rem wide.', 'The record sits behind the sleeve and moves right by 40% when active.'],
      responsive: ['On touch screens focus (a tap) shows the record; the auto-spinning one shows the idea.'],
      accessibility: ['Each card is one link, so it is one tab stop, and focus shows the same motion as hover.'],
      avoid: ['Using real album art you do not have the rights to.'],
    }),
    html: `${css(`
.pm-rec{font-family:system-ui,sans-serif;background:#f1ede4;color:#161616;padding:3rem 1.5rem}
.pm-rec h2{margin:0 0 1.5rem;font-size:clamp(1.75rem,4vw,3rem);letter-spacing:-.02em}
.pm-rec ul{list-style:none;margin:0;padding:0 15% 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(10rem,1fr));gap:2rem 3rem}
.pm-rec a{position:relative;display:block;color:inherit;text-decoration:none}
.pm-rec .disc{position:absolute;top:4%;left:4%;width:92%;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle,var(--c) 0 16%,#111 16.5% 18%,transparent 18.5%),repeating-radial-gradient(circle,#151515 0 2px,#232323 2px 3px);
  transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.pm-rec .disc::after{content:'';position:absolute;inset:47%;border-radius:50%;background:#f1ede4}
.pm-rec .sleeve{position:relative;display:block;aspect-ratio:1;border-radius:.25rem;background:var(--s);box-shadow:0 10px 24px rgba(0,0,0,.18)}
.pm-rec .t{display:block;margin-top:.75rem;font-size:.95rem}
.pm-rec a:hover .disc,.pm-rec a:focus-visible .disc,.pm-rec li:first-child .disc{transform:translateX(42%) rotate(0);animation:pm-spin 2.4s linear infinite}
.pm-rec a:focus-visible{outline:2px solid #161616;outline-offset:6px}
@keyframes pm-spin{to{transform:translateX(42%) rotate(1turn)}}
${RM('.pm-rec .disc')}`)}
<section class="pm-rec">
  <h2>Lorem ipsum works</h2>
  <ul>
    <li><a href="#"><span class="disc" style="--c:#ff5a36" aria-hidden="true"></span><span class="sleeve" style="--s:linear-gradient(135deg,#ff5a36,#ffc93c)" aria-hidden="true"></span><span class="t">Lorem ipsum</span></a></li>
    <li><a href="#"><span class="disc" style="--c:#3d7bff" aria-hidden="true"></span><span class="sleeve" style="--s:linear-gradient(160deg,#0f1f4d,#3d7bff)" aria-hidden="true"></span><span class="t">Dolor sit</span></a></li>
    <li><a href="#"><span class="disc" style="--c:#d4ff3a" aria-hidden="true"></span><span class="sleeve" style="--s:repeating-linear-gradient(45deg,#161616 0 12px,#d4ff3a 12px 24px)" aria-hidden="true"></span><span class="t">Amet consectetur</span></a></li>
    <li><a href="#"><span class="disc" style="--c:#c86bff" aria-hidden="true"></span><span class="sleeve" style="--s:radial-gradient(circle at 30% 30%,#ffd1f4,#c86bff 60%,#3b155a)" aria-hidden="true"></span><span class="t">Adipiscing elit</span></a></li>
  </ul>
</section>`,
  },
  {
    key: 'rift-transition', name: 'Rift transition', category: 'content-sections', variation: 'scene-split',
    description: 'One scene tears open along a glowing jagged seam and slides apart to reveal the next, then closes again. Two clipped copies of the scene move apart; the seam is an SVG line with a glow.',
    pattern_from: 'portfolio-effects-reel', pattern: 'A scene split along a glowing rift to reveal the next one.', primary_world: 'futurist-technological',
    interactions: ['animation', 'page-transitions'], tags: ['premium', 'motion', 'transition', 'portfolio'],
    guidance: guidance({
      structure: ['A stage with the next scene underneath and two halves of the current scene on top.'],
      layout_rules: ['Both halves are the same scene, clipped along one shared jagged polygon edge.', 'Use it between two sections or as a page transition, not on every block.'],
      responsive: ['The clip path uses percentages, so the rift scales with the stage.'],
      accessibility: ['Both scenes keep real text; the top one is hidden from screen readers to avoid reading it twice.'],
      avoid: ['Running it in a loop on a real page: once per transition is enough.'],
    }),
    html: `${css(`
.pm-rift{position:relative;height:clamp(20rem,50vw,30rem);overflow:hidden;font-family:system-ui,sans-serif;color:#fff;background:#05060a}
.pm-rift .scene{position:absolute;inset:0;display:grid;place-items:center;text-align:center}
.pm-rift .next{background:radial-gradient(70% 70% at 50% 60%,#ff7a1a 0,#5a1400 55%,#05060a 100%)}
.pm-rift .cur{background:linear-gradient(160deg,#10131c,#252b3d)}
.pm-rift h2{margin:0;font-size:clamp(2.25rem,8vw,5.5rem);letter-spacing:-.04em}
.pm-rift .left{clip-path:polygon(0 0,52% 0,47% 18%,54% 36%,46% 55%,53% 74%,48% 100%,0 100%);animation:pm-l 5s cubic-bezier(.7,0,.2,1) infinite}
.pm-rift .right{clip-path:polygon(52% 0,100% 0,100% 100%,48% 100%,53% 74%,46% 55%,54% 36%,47% 18%);animation:pm-r 5s cubic-bezier(.7,0,.2,1) infinite}
.pm-rift svg{position:absolute;inset:0;width:100%;height:100%;animation:pm-seam 5s ease-in-out infinite}
@keyframes pm-l{0%,20%{transform:none}50%,75%{transform:translateX(-55%)}100%{transform:none}}
@keyframes pm-r{0%,20%{transform:none}50%,75%{transform:translateX(55%)}100%{transform:none}}
@keyframes pm-seam{0%,8%{opacity:0}18%,24%{opacity:1}34%,100%{opacity:0}}
${RM('.pm-rift .left,.pm-rift .right,.pm-rift svg')}
@media (prefers-reduced-motion:reduce){.pm-rift svg{opacity:0}}`)}
<section class="pm-rift">
  <div class="scene next"><h2>Dolor sit amet</h2></div>
  <div class="scene cur left" aria-hidden="true"><h2>Lorem ipsum</h2></div>
  <div class="scene cur right" aria-hidden="true"><h2>Lorem ipsum</h2></div>
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><polyline points="52,0 47,18 54,36 46,55 53,74 48,100" fill="none" stroke="#ffb15c" stroke-width=".6" vector-effect="non-scaling-stroke" style="filter:drop-shadow(0 0 6px #ff7a1a)"/></svg>
</section>`,
  },
  {
    key: 'floral-scramble', name: 'Floral scramble', category: 'hero', variation: 'text-scramble',
    description: 'Each letter of a headline flickers through flower glyphs and stray letters before landing, one after another, like a split-flap board grown wild. CSS steps through a strip of glyphs per letter; no script.',
    pattern_from: 'portfolio-effects-reel', pattern: 'A headline that scrambles through ornamental glyphs before settling.', primary_world: 'bohemian-organic',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', 'typography', 'portfolio'],
    guidance: guidance({
      structure: ['A visually hidden real headline for screen readers, and the animated letters beside it.'],
      layout_rules: ['Each letter is a 1em-tall window, as wide as its final letter, over a vertical strip of five glyphs moved with steps(4).', 'Letters start 90ms apart, left to right.'],
      responsive: ['Uses em units, so it scales with the headline size.'],
      accessibility: ['The animated letters are hidden from screen readers; the real headline is read instead.', 'Reduced motion shows the final letters at once.'],
      avoid: ['Scrambling long sentences: keep it to two or three words.'],
    }),
    html: `${css(`
.pm-flo{font-family:Georgia,serif;background:#fbf6ef;color:#2b1d14;padding:clamp(3rem,8vw,6rem) 1.5rem}
.pm-flo .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.pm-flo .word{display:flex;flex-wrap:wrap;font-size:clamp(2.75rem,11vw,8rem);line-height:1;letter-spacing:-.02em}
.pm-flo .l{position:relative;display:inline-block;height:1em;overflow:hidden}
.pm-flo .f{visibility:hidden}
.pm-flo .s{position:absolute;top:0;left:50%;width:1.2em;margin-left:-.6em;display:flex;flex-direction:column;animation:pm-flo 5s steps(4,end) calc(var(--i) * 90ms) infinite}
.pm-flo .s b{height:1em;font-weight:400;text-align:center}
.pm-flo .s b:not(:last-child){color:#c2547b}
.pm-flo .sp{width:.3em}
.pm-flo:hover .s{animation-duration:2.5s}
.pm-flo p{margin:1.25rem 0 0;font-family:system-ui,sans-serif;color:#7a6a5d}
@keyframes pm-flo{0%{transform:translateY(0)}30%,90%{transform:translateY(-4em)}100%{transform:translateY(0)}}
${RM('.pm-flo .s')}
@media (prefers-reduced-motion:reduce){.pm-flo .s{transform:translateY(-4em)}}`)}
<section class="pm-flo">
  <h2 class="sr">Lorem ipsum</h2>
  <div class="word">${scrambleWord('LOREM IPSUM')}</div>
  <p>Dolor sit amet, consectetur adipiscing.</p>
</section>`,
  },
  {
    key: 'grid-collage', name: 'Grid collage', category: 'galleries', variation: 'living-grid',
    description: 'A collage of colour tiles that drift gently; pointing at a column widens it while the others make room. CSS grid tracks animate, and :has() picks the column, so no script runs.',
    pattern_from: 'portfolio-effects-reel', pattern: 'A loose collage grid where the focused item grows and pushes the rest.', primary_world: 'editorial',
    interactions: ['hover', 'focus', 'animation'], tags: ['premium', 'motion', 'gallery', 'portfolio'],
    guidance: guidance({
      structure: ['A three-column grid of links, two rows; each tile has a caption.'],
      layout_rules: ['grid-template-columns moves from 1fr 1fr 1fr to 2fr 1fr 1fr (and so on) over 0.6s.', 'Tiles drift a few pixels on long, offset loops so the grid feels alive.'],
      responsive: ['Below 640px the grid becomes two columns and the widening is turned off.'],
      accessibility: ['Each tile is a link; focus widens its column the same way hover does.'],
      avoid: ['Widening on scroll position: people lose their place.'],
    }),
    html: `${css(`
.pm-col{font-family:system-ui,sans-serif;background:#111;color:#f5f5f0;padding:3rem 1.5rem}
.pm-col h2{margin:0 0 1.5rem;font-size:clamp(1.75rem,4vw,3rem);letter-spacing:-.02em}
.pm-col .g{display:grid;grid-template-columns:1fr 1fr 1fr;grid-auto-rows:clamp(9rem,18vw,14rem);gap:.75rem;transition:grid-template-columns .6s cubic-bezier(.2,.8,.2,1)}
.pm-col .g:has(.c1:hover,.c1:focus-visible){grid-template-columns:2fr 1fr 1fr}
.pm-col .g:has(.c2:hover,.c2:focus-visible){grid-template-columns:1fr 2fr 1fr}
.pm-col .g:has(.c3:hover,.c3:focus-visible){grid-template-columns:1fr 1fr 2fr}
.pm-col a{position:relative;display:block;border-radius:.5rem;overflow:hidden;color:inherit;text-decoration:none;background:var(--t);animation:pm-drift 9s ease-in-out var(--d) infinite alternate}
.pm-col a span{position:absolute;left:.75rem;bottom:.6rem;font-size:.9rem;text-shadow:0 1px 8px rgba(0,0,0,.4)}
.pm-col a:focus-visible{outline:2px solid #f5f5f0;outline-offset:3px}
@keyframes pm-drift{to{transform:translate(4px,-6px) scale(1.01)}}
@media (max-width:640px){.pm-col .g,.pm-col .g:has(a:hover){grid-template-columns:1fr 1fr}}
${RM('.pm-col a,.pm-col .g')}`)}
<section class="pm-col">
  <h2>Lorem ipsum collage</h2>
  <div class="g">
    <a class="c1" href="#" style="--t:linear-gradient(140deg,#ff6b3d,#ffd23f);--d:0s"><span>Lorem</span></a>
    <a class="c2" href="#" style="--t:linear-gradient(200deg,#1b2a6b,#5f8cff);--d:-2s"><span>Ipsum</span></a>
    <a class="c3" href="#" style="--t:radial-gradient(circle at 30% 30%,#e6ffd0,#58b368);--d:-4s"><span>Dolor</span></a>
    <a class="c1" href="#" style="--t:linear-gradient(160deg,#2b2b2b,#777);--d:-1s"><span>Sit amet</span></a>
    <a class="c2" href="#" style="--t:linear-gradient(120deg,#ffb3c7,#9b4dff);--d:-3s"><span>Consectetur</span></a>
    <a class="c3" href="#" style="--t:linear-gradient(180deg,#0e3b3b,#2fc4b2);--d:-5s"><span>Adipiscing</span></a>
  </div>
</section>`,
  },
  {
    key: 'book-flip', name: 'Book flip', category: 'content-sections', variation: '3d-pages',
    description: 'A small book whose pages turn on their own in 3D, each page a project. CSS perspective and rotateY with staggered loops; it pauses when pointed at so a page can be read.',
    pattern_from: 'portfolio-effects-reel', pattern: 'Work shown as pages turning in a book.', primary_world: 'legacy-heritage',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', '3d-css', 'portfolio'],
    guidance: guidance({
      structure: ['A book: a fixed left page and a stack of right pages that turn over.'],
      layout_rules: ['Pages turn around their left edge (transform-origin: left) with backface-visibility hidden.', 'Each page starts its loop later than the one before.'],
      responsive: ['The book is sized in rem with a max width, centred; it fits a phone in portrait.'],
      accessibility: ['The book is a picture of motion; give the real project list next to it.', 'Pointing at the book pauses it.'],
      avoid: ['Putting long text on pages that move.'],
    }),
    html: `${css(`
.pm-book{font-family:Georgia,serif;background:#2a211b;color:#2a211b;padding:3rem 1.5rem;display:grid;place-items:center;gap:1.5rem}
.pm-book .b{position:relative;width:min(100%,32rem);aspect-ratio:3/2;perspective:1600px}
.pm-book .p{position:absolute;top:0;width:50%;height:100%;box-sizing:border-box;padding:1.25rem;background:#f4ecdc;box-shadow:inset 0 0 30px rgba(0,0,0,.08)}
.pm-book .left{left:0;border-radius:.4rem 0 0 .4rem}
.pm-book .turn{left:50%;transform-origin:left center;transform-style:preserve-3d;border-radius:0 .4rem .4rem 0;animation:pm-turn 8s cubic-bezier(.6,0,.3,1) var(--d) infinite;backface-visibility:hidden}
.pm-book .turn:nth-child(2){background:linear-gradient(135deg,#f4ecdc 60%,#e8c9a0)}
.pm-book .turn:nth-child(3){background:linear-gradient(135deg,#f4ecdc 60%,#b9d3c2)}
.pm-book .turn:nth-child(4){background:linear-gradient(135deg,#f4ecdc 60%,#d9b8d0)}
.pm-book .b:hover .turn{animation-play-state:paused}
.pm-book h3{margin:0 0 .5rem;font-size:1.2rem}
.pm-book .p p{margin:0;font-size:.85rem;color:#6b5d50}
.pm-book .cap{color:#e9dfcf;font-family:system-ui,sans-serif;font-size:.9rem;margin:0}
@keyframes pm-turn{0%,10%{transform:rotateY(0)}35%,100%{transform:rotateY(-180deg)}}
${RM('.pm-book .turn')}`)}
<section class="pm-book">
  <div class="b" aria-hidden="true">
    <div class="p left"><h3>Lorem ipsum</h3><p>Dolor sit amet, consectetur adipiscing elit.</p></div>
    <div class="p turn" style="--d:0s;z-index:3"><h3>Sed do</h3><p>Eiusmod tempor incididunt.</p></div>
    <div class="p turn" style="--d:2.5s;z-index:2"><h3>Ut labore</h3><p>Et dolore magna aliqua.</p></div>
    <div class="p turn" style="--d:5s;z-index:1"><h3>Ut enim</h3><p>Ad minim veniam.</p></div>
  </div>
  <p class="cap">Lorem ipsum: three projects, one page each.</p>
</section>`,
  },
  {
    key: 'warped-grid', name: 'Warped grid', category: 'hero', variation: 'perspective-grid',
    description: 'A glowing line grid stretches toward the horizon and keeps flowing, and tilts toward the viewer on hover, under a bold intro. A perspective plane with moving gradient lines; no canvas or library.',
    pattern_from: 'portfolio-effects-reel', pattern: 'A hero set on a warped, moving grid.', primary_world: 'retro-futuristic',
    interactions: ['animation', 'hover'], tags: ['premium', 'motion', 'grid', 'portfolio'],
    guidance: guidance({
      structure: ['A dark stage, a perspective plane of grid lines, and the intro text above it.'],
      layout_rules: ['The plane is twice as wide as the stage, rotated about 62deg on X; background-position moves the lines toward the viewer.', 'A fade at the horizon hides the far edge.'],
      responsive: ['The plane is sized in percentages; text uses clamp().'],
      accessibility: ['Text keeps at least 4.5:1 contrast against the darkest part of the grid.'],
      avoid: ['Bright, fast lines behind body text.'],
    }),
    html: `${css(`
.pm-warp{position:relative;height:clamp(22rem,55vw,32rem);overflow:hidden;background:#06050c;color:#f4f0ff;font-family:system-ui,sans-serif;perspective:700px}
.pm-warp .plane{position:absolute;left:-50%;right:-50%;bottom:-30%;height:90%;transform:rotateX(62deg);transform-origin:50% 100%;
  background:repeating-linear-gradient(90deg,rgba(190,140,255,.55) 0 1px,transparent 1px 64px),repeating-linear-gradient(0deg,rgba(190,140,255,.55) 0 1px,transparent 1px 64px);
  animation:pm-flow 3s linear infinite;transition:transform .8s cubic-bezier(.2,.8,.2,1)}
.pm-warp:hover .plane{transform:rotateX(50deg) skewX(-6deg)}
.pm-warp::after{content:'';position:absolute;inset:0;background:linear-gradient(#06050c 30%,transparent 60%,rgba(6,5,12,.2))}
.pm-warp .copy{position:relative;z-index:1;padding:clamp(2.5rem,7vw,5rem) 1.5rem}
.pm-warp h2{margin:0;font-size:clamp(2.25rem,7vw,5rem);line-height:.95;letter-spacing:-.04em;max-width:12ch}
.pm-warp p{margin:1rem 0 0;color:#bdb4d8;max-width:30rem}
@keyframes pm-flow{to{background-position:0 64px,0 64px}}
${RM('.pm-warp .plane')}`)}
<section class="pm-warp">
  <div class="plane" aria-hidden="true"></div>
  <div class="copy"><h2>Lorem ipsum dolor sit.</h2><p>Consectetur adipiscing elit, sed do eiusmod tempor.</p></div>
</section>`,
  },
  {
    key: 'walkthrough-zoom', name: 'Walkthrough zoom', category: 'hero', variation: 'infinite-zoom',
    description: 'The view flies through a doorway into the next room, and the next, in an endless calm loop. Each room is a conic-gradient corridor with a doorway cut out by a mask, scaled by CSS.',
    pattern_from: 'portfolio-effects-reel', pattern: 'A camera that walks from room to room.', primary_world: 'minimalist',
    interactions: ['animation', 'scroll'], tags: ['premium', 'motion', 'zoom', 'architecture', 'portfolio'],
    guidance: guidance({
      structure: ['A stage with stacked rooms, each a quarter the size of the one before, and a caption.'],
      layout_rules: ['Each room is a full frame with its centre quarter masked out, so the next room shows through the doorway.', 'The stack scales by 4x per step; the fourth room repeats the first, so after three steps the loop restarts without a jump.'],
      responsive: ['The stage keeps a 16:9 ratio; on a real page the zoom can follow scroll with animation-timeline: view().'],
      accessibility: ['Decoration only; the caption carries the message.', 'Reduced motion shows the first room still.'],
      avoid: ['Fast zooms: keep each step two seconds or more to avoid motion sickness.'],
    }),
    html: `${css(`
.pm-walk{position:relative;aspect-ratio:16/9;max-height:34rem;width:100%;overflow:hidden;background:#1b140e;font-family:system-ui,sans-serif}
.pm-walk .zoom{position:absolute;inset:0;animation:pm-zoom 9s cubic-bezier(.45,0,.55,1) infinite}
.pm-walk .room{position:absolute;inset:0;background:conic-gradient(from -45deg at 50% 50%,var(--a) 0 25%,var(--b) 0 50%,var(--c) 0 75%,var(--b) 0 100%);
  -webkit-mask:linear-gradient(#000 0 0),linear-gradient(#000 0 0) center/25% 25% no-repeat;-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) exclude,linear-gradient(#000 0 0) center/25% 25% no-repeat}
.pm-walk .r1{--a:#e9dccb;--b:#b88f66;--c:#6b4a2f}
.pm-walk .r2{--a:#dfe7e2;--b:#8fae9d;--c:#3e5c4c;transform:scale(.25)}
.pm-walk .r3{--a:#efe2e8;--b:#c497ab;--c:#6d3e53;transform:scale(.0625)}
.pm-walk .r4{--a:#e9dccb;--b:#b88f66;--c:#6b4a2f;transform:scale(.015625)}
.pm-walk .r5{--a:#dfe7e2;--b:#8fae9d;--c:#3e5c4c;transform:scale(.00390625)}
.pm-walk .cap{position:absolute;left:1.25rem;bottom:1rem;margin:0;color:#fff;font-size:clamp(1rem,2.5vw,1.5rem);text-shadow:0 2px 12px rgba(0,0,0,.5)}
@keyframes pm-zoom{0%{transform:scale(1)}33%{transform:scale(4)}66%{transform:scale(16)}100%{transform:scale(64)}}
${RM('.pm-walk .zoom')}`)}
<section class="pm-walk">
  <div class="zoom" aria-hidden="true"><div class="room r1"></div><div class="room r2"></div><div class="room r3"></div><div class="room r4"></div><div class="room r5"></div></div>
  <p class="cap">Lorem ipsum, room by room.</p>
</section>`,
  },
];

export const PREMIUM_SET: ReferenceSet = {
  key: 'premium-motion',
  name: 'Premium motion: ten portfolio effects',
  credit: 'Effect names from a reel by charles.unemployed on Instagram, posted 2026-12-02. Every component here is our own code.',
  references: PREMIUM_REFERENCES,
  components: PREMIUM_COMPONENTS,
};
