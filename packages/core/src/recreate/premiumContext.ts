/**
 * "Copy for AI": one Markdown bundle per Premium piece with everything a coding agent needs to rebuild it in a
 * project: what it is, when to use it, its patterns, why its layout works, what happens step by step (with the
 * still frames), where the idea came from, its looks, and its own code (the page and its script).
 *
 * The key is checked against PREMIUM_DEMOS before any file is read, so no path is ever built from raw input.
 */

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PREMIUM_DEMOS, PREMIUM_GUIDE, PREMIUM_LOOKS, premiumCredit, premiumDemoUrl, premiumLookUrl } from './premiumDemos.ts';
import { PREMIUM_PATTERNS } from './premiumPatterns.ts';
import { PREMIUM_STEPS, premiumFrames } from './premiumSteps.ts';
import { PREMIUM_TYPES, premiumTypesOf } from './premiumTypes.ts';
import { PREMIUM_MOTION_LEVELS, premiumMotionOf } from './premiumMotion.ts';
import { premiumAsSectionMarkdown } from './premiumSection.ts';

/** Where the demo pages live in this repository (apps/web/public/demos). */
export const PREMIUM_DEMOS_DIR = fileURLToPath(new URL('../../../../apps/web/public/demos/', import.meta.url));

const PHONE = { light: 'light (CSS or a small canvas)', medium: 'medium (a full-screen canvas)', heavy: 'heavy (a full-screen WebGL shader or thousands of particles)' } as const;

/** A fence longer than any run of backticks in the code, so the code block can never end early. */
function fence(code: string, lang: string): string {
  const longest = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const f = '`'.repeat(longest + 1);
  return `${f}${lang}\n${code.replace(/\s+$/, '')}\n${f}`;
}

/** The scripts and styles a page loads from this site, in order (e.g. base.js, vendor/gsap.min.js, js/<key>.js). */
function loads(html: string): string[] {
  return [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u));
}

/** The bundle as Markdown, or null for a key that is not a Premium piece. `origin` makes the links absolute. */
export function premiumContext(key: string, opts: { origin?: string } = {}): string | null {
  const d = PREMIUM_DEMOS.find((x) => x.key === key);
  if (!d) return null;
  const o = (opts.origin ?? '').replace(/\/+$/, '');
  const g = PREMIUM_GUIDE[d.key];
  const c = premiumCredit(d);
  const pats = (g?.patterns ?? []).map((id) => PREMIUM_PATTERNS.find((p) => p.id === id)).filter((p) => !!p);
  const steps = PREMIUM_STEPS[d.key] ?? [];
  const motion = premiumMotionOf(d.key);
  const motionInfo = PREMIUM_MOTION_LEVELS.find((m) => m.id === motion);
  const page = `${o}${premiumDemoUrl(d.key)}`;
  // d.key is one of our own keys, never raw input.
  const htmlPath = `${PREMIUM_DEMOS_DIR}${d.key}.html`, jsPath = `${PREMIUM_DEMOS_DIR}js/${d.key}.js`;
  const html = existsSync(htmlPath) ? readFileSync(htmlPath, 'utf8') : '';
  const js = existsSync(jsPath) ? readFileSync(jsPath, 'utf8') : '';
  const out: string[] = [
    `# ${d.title} (Premium piece \`${d.key}\`)`,
    '',
    `Page: ${page}`,
    '',
    premiumAsSectionMarkdown(),
    '',
    '## The piece',
    '',
    d.summary,
    '',
    `- Interaction: ${d.interaction}`,
    `- Trigger: ${g?.trigger.join(', ') ?? 'n/a'}. It moves only with this input; nothing plays by itself.`,
    `- Built with: ${d.built_with.join(', ')}`,
    `- Motion level: ${motion} (${motionInfo?.what ?? ''} Suits: ${motionInfo?.suits.join(', ') ?? ''}.)`,
    `- Types (what kind of UI, main first): ${premiumTypesOf(d.key).map((id) => `${PREMIUM_TYPES.find((t) => t.id === id)?.name ?? id} (\`${id}\`)`).join(', ') || 'none yet'}`,
    '',
  ];
  if (pats.length) {
    out.push('## Patterns', '');
    for (const p of pats) out.push(`- **${p.name}** (\`${p.id}\`): ${p.idea} Why it works: ${p.why}`);
    out.push('');
  }
  if (g) {
    out.push('## When to use', '',
      `- Use for: ${g.use_for}`,
      `- Sections: ${g.sections.join(', ')}`,
      `- Avoid when: ${g.avoid_when}`,
      `- Phone cost: ${PHONE[g.phone_cost]}`,
      '');
  }
  if (d.layout_why) out.push('## Why the layout works', '', d.layout_why, '');
  if (steps.length) {
    out.push('## What happens', '', ...steps.map((s, i) => `${i + 1}. ${s}`), '',
      `Still frames, in order: ${premiumFrames(d.key).map((f) => `${o}${f}`).join(' ')}`, '');
  }
  out.push('## Credit', '');
  if (c.site) out.push(`- Idea seen in real action on ${c.site.name}: ${c.site.url}`);
  if (c.reel) out.push(`- Reel: ${c.reel.url}${c.reel.by ? ` (by @${c.reel.by})` : ''}`);
  out.push(`- Note: ${c.note}`, '- Our piece is our own code and art and works on its own. Keep this credit when you use it.', '');
  out.push('## Looks', '', 'The same effect re-dressed as another kind of site (brand, words, type, palette, pace):', '',
    `- Original: ${page}`,
    ...PREMIUM_LOOKS.map((l) => `- ${l.name} (${l.kind}, ${l.mode}, ${l.font}): ${o}${premiumLookUrl(d.key, l.v)}`),
    '');
  out.push('## Code', '',
    `The page and its own script follow. The page also loads shared helpers from this site: ${o}/demos/base.js (pointer, virtual scroll, looks, hint and credit) and ${o}/demos/base.css, and, where listed, open-licence motion libraries under ${o}/demos/vendor/.`,
    '');
  const list = loads(html);
  if (list.length) out.push(`Files this page loads, in order: ${list.map((u) => `${o}/demos/${u.replace(/^\.?\//, '').replace(/^demos\//, '')}`).join(', ')}`, '');
  out.push(`### demos/${d.key}.html`, '', html ? fence(html, 'html') : '(page not found)', '');
  out.push(`### demos/js/${d.key}.js`, '', js ? fence(js, 'js') : '(script not found)', '');
  return out.join('\n');
}
