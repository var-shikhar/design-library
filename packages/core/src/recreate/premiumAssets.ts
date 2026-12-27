/**
 * The shared files every Premium piece loads from this site: base.css (fonts, the demo shell, hint and credit
 * pills), base.js (pointer, virtual scroll, looks, hint and credit) and the open-licence fonts under
 * /demos/fonts/. Agents kept asking where these live, so llms.txt, agents.md, the section guide and every context
 * bundle name them from here. The font list is read from the folder once, so it is always current.
 */

import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Where the demo pages live in this repository (apps/web/public/demos). */
export const PREMIUM_DEMOS_DIR = fileURLToPath(new URL('../../../../apps/web/public/demos/', import.meta.url));

export interface PremiumFont { file: string; family: string; style: string }

const FAMILY = (slug: string) => slug.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');

/** The font files in /demos/fonts/, with the family each one is (e.g. inter-tight-latin-wght-normal.woff2 is Inter Tight). */
export const PREMIUM_FONTS: PremiumFont[] = (() => {
  const dir = `${PREMIUM_DEMOS_DIR}fonts/`;
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => /^[a-z0-9-]+\.woff2$/.test(f)).sort().map((file) => {
    const m = /^(.+?)-latin-(.+)\.woff2$/.exec(file);
    const [, slug = file.replace(/\.woff2$/, ''), rest = ''] = m ?? [];
    const weight = rest.startsWith('wght') ? 'variable weight' : rest.split('-')[0] ?? '';
    return { file, family: FAMILY(slug), style: `${weight}${rest.endsWith('italic') ? ', italic' : ''}` };
  });
})();

/** The font families on offer, once each (Fraunces, Instrument Serif, Inter Tight, Space Grotesk, Syne). */
export const premiumFontFamilies = (): string[] => [...new Set(PREMIUM_FONTS.map((f) => f.family))];

/** The shared files as Markdown lines, with absolute links when an origin is given. */
export function premiumAssetsLines(origin = ''): string[] {
  const o = origin.replace(/\/+$/, '');
  return [
    `- \`${o}/demos/base.css\`: the \`@font-face\` rules for every font below, the full-screen demo shell (\`html,body{overflow:hidden}\`), the \`.mono\` label style and the hint and credit pills. Copy only the font rules (their \`url(fonts/…)\` paths are relative to /demos/) and \`.mono\` into a real page.`,
    `- \`${o}/demos/base.js\`: \`window.DEMO\` helpers: pointer, \`DEMO.vscroll\` (virtual scroll that captures the wheel; replace it in a real page), looks (\`?v=1..6\`), the hint and the credit pill.`,
    `- \`${o}/demos/vendor/\`: open-licence motion libraries some pieces load (each page lists the files it loads).`,
    `- Fonts, open licence (SIL OFL, \`${o}/demos/fonts/OFL-LICENSE.txt\`), served from \`${o}/demos/fonts/\`: ${PREMIUM_FONTS.map((f) => `\`${f.file}\` (${f.family}${f.style ? `, ${f.style}` : ''})`).join(', ') || 'none found'}.`,
  ];
}
