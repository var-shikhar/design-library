/**
 * Using a piece as a section: every Premium piece is a full-screen demo page (a fixed shell, wheel capture through
 * DEMO.vscroll, a hint pill and a credit pill from base.js). A real website is a normal scrolling page, so an agent
 * has to turn the demo into one section of it. These lines say how, in practical steps, and go in the catalogue's
 * how-to-choose guide and at the top of every Copy for AI bundle.
 */

import { premiumAssetsLines } from './premiumAssets.ts';

export const PREMIUM_AS_SECTION: string[] = [
  'Each piece is a full-screen demo. To use it as one section of a normal scrolling page:',
  '1. Wrap it in its own `<section>` with a set height (e.g. `min-height:100svh`, or `300vh` with a `position:sticky; top:0; height:100svh` inner frame for scroll-driven pieces). Drop `html,body{height:100%;overflow:hidden}` from base.css so the page scrolls again.',
  '2. Change the demo\'s `position:fixed` layers (canvas, stage, `.chrome`, side panels) to `position:absolute` inside that section, and size canvases to the section box (`clientWidth`/`clientHeight`), not to `innerWidth`/`innerHeight`.',
  '3. Replace `DEMO.vscroll` (it captures every wheel and touch on the window) with the section\'s own scroll progress: `p = clamp(-rect.top / (rect.height - innerHeight), 0, 1)` from `section.getBoundingClientRect()` on scroll, and feed `p * max` where the code read `sc.cur` / `sc.progress()`. Never call `preventDefault` on wheel or touch.',
  '4. Listen for pointer moves on the section, not on `window`, and use coordinates relative to its rect; pause the animation loop when an IntersectionObserver says the section is off screen.',
  '5. Drop the demo chrome: the `.chrome` corner labels, the `data-hint` pill and the `data-credit-*` pill. Keep the credit in the page footer (e.g. "Scroll effect idea: <site> ↗").',
  '6. Copy only the base.css pieces you need (the `@font-face` rules for the fonts used, the `.mono` style) and give the colours names on the section (`--bg`, `--fg`, `--acc`) instead of the `--v-*` look variables; drop `DEMO.THEMES` and `?v=` handling.',
  '7. Keep input-only motion: nothing plays by itself, and honour `prefers-reduced-motion` (show the end state). Replace the lorem ipsum and drawn placeholders with the real content and pictures.',
  '8. Use at most one piece per section, and only where it helps that section (the samples use three or four on a page); the other sections stay plain (headings, text, a grid), so the pieces stand out and the page stays fast.',
];

export const premiumAsSectionMarkdown = (): string => ['## Using a piece as a section of a page', '', ...PREMIUM_AS_SECTION].join('\n');

/**
 * The section guide as its own page (GET /api/v1/premium/section-guide): the steps above plus where the shared files
 * live. Context bundles link here instead of repeating it, so each bundle stays small.
 */
export function premiumSectionGuideMarkdown(origin = ''): string {
  const o = origin.replace(/\/+$/, '');
  return [
    '# Using a Premium piece as a section of a page',
    '',
    `Shared by every piece. The design method around it: ${o}/api/v1/premium/design-skill.`,
    '',
    ...PREMIUM_AS_SECTION,
    '',
    '## Shared files',
    '',
    'Every piece loads these from this site:',
    '',
    ...premiumAssetsLines(o),
    '',
  ].join('\n');
}
