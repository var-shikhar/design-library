/**
 * Openly licensed UI kits we copy from, with what each copy leaves out. Only kits whose licence allows
 * reuse are listed. Each pilot item names one example file and where it goes in our vocabulary.
 */
export interface PilotItem { path: string; name: string; category: string; variation?: string; tags: string[] }

export interface SourceKit {
  key: string;
  name: string;
  repository: string;
  homepage: string;
  /** The licence we expect to find in the repository's own licence file; the import stops if it differs. */
  licence: string;
  original_author: string;
  attribution: string;
  /** Repository path of the compiled stylesheet the examples load, used only to render previews. */
  stylesheet?: string;
  /**
   * A cleaned copy of that stylesheet shipped with the app (a file in packages/core/kits), so previews
   * are styled on a fresh install without fetching anything. Must keep the kit's licence notice.
   */
  bundled?: string;
  styling: 'tailwind' | 'css';
  requires: { kind: 'css' | 'npm' | 'font'; name: string; version?: string }[];
  excluded: string[];
  primary_world: string;
  /** Where a reviewer can read the original file. */
  fileUrl: (path: string) => string;
  pilot: PilotItem[];
}

const hyperui = (group: 'marketing' | 'application', dir: string, n: number, name: string, category: string, variation?: string): PilotItem => ({
  path: `public/examples/${group}/${dir}/${n}.html`, name, category, variation, tags: ['tailwind', 'hyperui', group],
});

export const SOURCE_KITS: Record<string, SourceKit> = {
  hyperui: {
    key: 'hyperui',
    name: 'HyperUI',
    repository: 'https://github.com/markmead/hyperui',
    homepage: 'https://www.hyperui.dev',
    licence: 'MIT',
    original_author: 'Mark Mead',
    attribution: 'Based on HyperUI by Mark Mead (MIT licence). Text, pictures and logos replaced.',
    stylesheet: 'public/component.css',
    bundled: 'hyperui.css',
    styling: 'tailwind',
    requires: [{ kind: 'css', name: 'tailwindcss', version: '4' }],
    excluded: [
      'Photos (from Unsplash, not covered by the MIT licence)',
      'Logos and brand icons',
      'The Google Sans Flex font',
      'The demo script component.js and any chart scripts',
      'All original wording',
    ],
    primary_world: 'modern-contemporary',
    fileUrl: (p) => `https://github.com/markmead/hyperui/blob/main/${p}`,
    pilot: [
      hyperui('marketing', 'pricing', 1, 'Pricing plans, two tiers', 'pricing'),
      hyperui('marketing', 'ctas', 1, 'Call to action with picture', 'call-to-action'),
      hyperui('marketing', 'headers', 1, 'Site header with menu', 'header'),
      hyperui('marketing', 'footers', 1, 'Footer with link columns and newsletter', 'footer'),
      hyperui('marketing', 'faqs', 1, 'FAQ list that opens and closes', 'accordions', 'faq'),
      hyperui('marketing', 'feature-grids', 1, 'Feature grid with icons', 'feature-section'),
      hyperui('marketing', 'testimonials', 1, 'Single testimonial', 'testimonials'),
      hyperui('marketing', 'cards', 1, 'Article card with picture', 'cards'),
      hyperui('marketing', 'contact-forms', 1, 'Contact form', 'contact'),
      hyperui('marketing', 'newsletter-signup', 1, 'Newsletter sign-up', 'forms', 'newsletter'),
      hyperui('marketing', 'banners', 1, 'Centred hero with two buttons', 'hero'),
      hyperui('marketing', 'team-sections', 1, 'Team members grid', 'team'),
      hyperui('marketing', 'product-cards', 1, 'Product card', 'product-listings'),
      hyperui('marketing', 'logo-clouds', 1, 'Logo wall', 'logo-wall'),
      hyperui('marketing', 'stats', 1, 'Key numbers row', 'data-displays', 'stats'),
      hyperui('application', 'tables', 1, 'Data table', 'tables'),
      hyperui('application', 'empty-states', 1, 'Empty state with action', 'empty-states'),
      hyperui('application', 'modals', 1, 'Dialog with actions', 'modals'),
      hyperui('application', 'tabs', 1, 'Tabs', 'tabs'),
      hyperui('application', 'side-menu', 1, 'Side menu with sections', 'sidebars'),
    ],
  },
};
