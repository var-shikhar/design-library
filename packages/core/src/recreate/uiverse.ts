/**
 * Uiverse.io elements, copied from their own open repository (github.com/uiverse-io/galaxy), which is
 * MIT licensed. Each element has its own author, named in the file name and in a credit comment, and
 * keeps that credit here. We read the repository; the uiverse.io site itself is never scraped.
 *
 * An element file is plain markup followed by one <style> block that starts with a comment like
 * "From Uiverse.io by AUTHOR - Tags: a, b". Elements styled with Tailwind classes have no <style> block
 * and are left out, because their look depends on a build we do not ship.
 */

export const UIVERSE = {
  key: 'uiverse',
  name: 'Uiverse.io',
  repository: 'https://github.com/uiverse-io/galaxy',
  homepage: 'https://uiverse.io',
  licence: 'MIT',
  /** The page of one element on uiverse.io, where its author is credited. */
  elementUrl: (author: string, slug: string) => `https://uiverse.io/${encodeURIComponent(author)}/${encodeURIComponent(slug)}`,
  fileUrl: (path: string) => `https://github.com/uiverse-io/galaxy/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`,
  excluded: [
    'All original wording (replaced with lorem ipsum)',
    'Logos, brand marks and embedded pictures',
    'Outside fonts and files the styles asked for',
  ],
  primary_world: 'modern-contemporary',
} as const;

export interface UiverseElement {
  author: string;
  slug: string;
  tags: string[];
  /** The markup, without the <style> block. */
  markup: string;
  /** The element's own CSS, without the credit comment. */
  css: string;
}

const LIGHT = '#f5f5f4';
const DARK = '#212121';

/**
 * Reads one element file. Returns null when it does not have the shape we copy (no <style> block, so
 * probably Tailwind, or more than one block), so a bad file is skipped instead of guessed at.
 */
export function parseUiverse(path: string, text: string): UiverseElement | null {
  const file = /(?:^|\/)([^/]+)\.html$/.exec(path)?.[1];
  if (!file) return null;
  const cut = file.indexOf('_');
  if (cut <= 0) return null;
  const blocks = [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)];
  if (blocks.length !== 1) return null;
  let css = blocks[0]![1]!;
  const markup = text.replace(blocks[0]![0], '').trim();
  if (!markup) return null;
  // The credit comment names the author and tags; the file name is the fallback for the author.
  let author = file.slice(0, cut);
  let tags: string[] = [];
  const credit = /\/\*\s*From Uiverse\.io by\s+([^\s*]+)\s*(?:-\s*Tags:\s*([^*]*))?\*\//i.exec(css);
  if (credit) {
    author = credit[1]!.trim() || author;
    tags = (credit[2] ?? '').split(',').map((t) => t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean);
    css = css.replace(credit[0], '');
  }
  return { author, slug: file.slice(cut + 1), tags: [...new Set(tags)].slice(0, 12), markup, css: css.trim() };
}

export interface UiversePick {
  path: string;
  name: string;
  category: string;
  /** The background the element was designed on, for its preview. */
  background: string;
}

const pick = (path: string, name: string, category: string, dark = false): UiversePick => ({ path, name, category, background: dark ? DARK : LIGHT });

/**
 * The first set: plain-CSS elements with no scripts or pictures, chosen by looking at each one on a
 * light and a dark background. Word-based loaders and elements that only make sense with their
 * original text were left out, because the words become lorem ipsum.
 */
export const UIVERSE_PILOT: UiversePick[] = [
  pick('Buttons/gharsh11032000_loud-chicken-53.html', 'Outline button with arrow', 'buttons'),
  pick('Buttons/vinodjangid07_chilly-newt-81.html', 'Pill button with icon', 'buttons'),
  pick('Buttons/Spacious74_helpless-tiger-55.html', 'Glossy dark button', 'buttons'),
  pick('Buttons/adamgiebl_wise-moth-35.html', 'Silver button with play icon', 'buttons'),
  pick('Buttons/satyamchaudharydev_rude-wolverine-24.html', 'Rounded button with arrow icon', 'buttons'),
  pick('Buttons/TaniaDou_witty-rabbit-59.html', 'Glass button', 'buttons', true),
  pick('Buttons/Codecite_angry-bullfrog-58.html', 'Gradient pill button', 'buttons'),
  pick('Buttons/cssbuttons-io_wonderful-baboon-62.html', 'Neon border button', 'buttons', true),
  pick('Buttons/levxyca_tidy-mayfly-7.html', 'Monospace outline button', 'buttons', true),
  pick('Buttons/iZOXVL_wise-goat-75.html', 'Dark pill button', 'buttons'),
  pick('Buttons/milegelu_tough-cobra-42.html', 'Button with lightning icon', 'buttons'),
  pick('Buttons/adamgiebl_soft-gecko-85.html', 'Gradient button', 'buttons', true),
  pick('Checkboxes/Nawsome_heavy-cheetah-95.html', 'Rounded checkbox', 'checkboxes', true),
  pick('Checkboxes/cbolson_calm-wasp-75.html', 'Checkbox list', 'checkboxes'),
  pick('Checkboxes/Shoh2008_bad-emu-73.html', 'Checkbox with label', 'checkboxes', true),
  pick('Toggle-switches/njesenberger_rude-stingray-22.html', 'Raised toggle switch', 'toggles'),
  pick('Toggle-switches/Yaya12085_bright-dolphin-91.html', 'Soft 3D toggle switch', 'toggles'),
  pick('Toggle-switches/vinodjangid07_moody-rabbit-65.html', 'Small dark toggle', 'toggles'),
  pick('Toggle-switches/elijahgummer_light-jellyfish-4.html', 'Hardware-style toggle switch', 'toggles'),
  pick('Toggle-switches/KINGFRESS_gentle-chicken-96.html', 'Ring toggle switch', 'toggles'),
  pick('loaders/jeremyssocial_ugly-bullfrog-62.html', 'Terminal window loader', 'loaders'),
  pick('loaders/alexruix_tame-fly-42.html', 'Bouncing ball loader', 'loaders', true),
  pick('Inputs/vinodjangid07_good-donkey-28.html', 'Message input with send button', 'inputs'),
  pick('Inputs/seyed-mohsen-mousavi_chatty-frog-63.html', 'Vertical volume slider', 'inputs', true),
  pick('Inputs/Galahhad_breezy-wolverine-23.html', 'Search input with shortcut key', 'inputs'),
  pick('Cards/Praashoo7_black-lizard-62.html', 'Flip card in a payment card style', 'cards'),
  pick('Forms/Praashoo7_bitter-pig-24.html', 'Login card with dashed border', 'forms'),
  pick('Forms/Praashoo7_brave-moose-56.html', 'Dark login form', 'authentication'),
  pick('Notifications/Yaya12085_smooth-seahorse-63.html', 'Achievement notification', 'notifications'),
  pick('Notifications/andrew-demchenk0_quiet-liger-31.html', 'Level up banner', 'notifications', true),
  pick('Radio-buttons/Yaya12085_empty-badger-73.html', 'Quiz answers as radio buttons', 'radio-buttons'),
  pick('Radio-buttons/Praashoo7_cold-mayfly-100.html', 'Radio buttons with a cross mark', 'radio-buttons'),
  pick('Tooltips/Yaya12085_average-earwig-11.html', 'Envelope with tooltip', 'tooltips'),
  pick('Tooltips/vinodjangid07_mighty-elephant-52.html', 'Follow button with tooltip', 'tooltips'),
];

/** Wraps an element as a page with an explicit body, so its <style> block stays with the markup. */
export function uiversePage(el: UiverseElement): string {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body>${el.markup}\n<style>\n/* Based on a Uiverse.io element by ${el.author.replace(/\*\//g, '')} (MIT licence) */\n${el.css}\n</style></body></html>`;
}
