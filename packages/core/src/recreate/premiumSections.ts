/**
 * Canonical sections: where on a page a piece goes, as a short fixed list. Each piece's guide names its sections in
 * free text ("project list", "work index", "case studies"…), which is good for reading but useless for filtering:
 * there are about a hundred such names and most are used once. Every free-text name maps here onto one or two
 * canonical ids (project list, work index, case studies -> project-list), and the free-text names stay on the piece.
 *
 * `section=` and query words match a canonical id, its name or a synonym ("process", "steps" -> how-it-works;
 * "timetable", "agenda" -> schedule; "staff", "doctors" -> team; "find us", "get in touch" -> contact). Some ids
 * have no piece yet (count 0): they are listed so an agent learns there is none, and `near` names what to use instead.
 * When a piece is added with a section name this file does not know, a test fails until the name is mapped here.
 */

import { PREMIUM_DEMOS, PREMIUM_GUIDE } from './premiumDemos.ts';

export interface PremiumSection {
  id: string;
  name: string;
  /** What belongs in this section, in one plain line. */
  what: string;
  /** Other words for it. Single words match a query word exactly (list plurals too); phrases match as phrases. */
  synonyms: string[];
  /** The canonical sections (or types, as type:<id>) to try when this one has no piece or too few. */
  near: string[];
}

export const PREMIUM_SECTIONS: PremiumSection[] = [
  { id: 'hero', name: 'Hero', what: 'The opening screen or a section opener: headline, key picture or launch moment.', near: ['about', 'type:hero-scene', 'type:headline'],
    synonyms: ['hero', 'heroes', 'hero section', 'intro', 'opening', 'opener', 'splash', 'landing', 'landing page', 'above the fold', 'banner', 'feature banner', 'section intro', 'coming soon', 'header'] },
  { id: 'about', name: 'About', what: 'Who the business is: about us, mission, culture, community, brand.', near: ['story', 'team'],
    synonyms: ['about', 'about us', 'who we are', 'our story', 'mission', 'values', 'culture', 'community', 'brand', 'history', 'ethos'] },
  { id: 'story', name: 'Story', what: 'A story told in steps or chapters: a case study, a report, a tour.', near: ['how-it-works', 'about', 'type:story'],
    synonyms: ['story', 'stories', 'storytelling', 'scrollytelling', 'narrative', 'chapters', 'journey', 'case study', 'report', 'annual report', 'tour', 'walkthrough'] },
  { id: 'product', name: 'Product', what: 'One product or a range shown off: showcase, variants, configurator, catalogue, shop grid.', near: ['gallery', 'features', 'type:product-showcase'],
    synonyms: ['product', 'products', 'product page', 'product showcase', 'product range', 'catalogue', 'catalog', 'collection', 'online shop', 'webshop', 'ecommerce', 'e-commerce', 'variants', 'configurator', 'finishes', 'materials'] },
  { id: 'gallery', name: 'Gallery', what: 'Pictures or works to look through: portfolio, lookbook, archive, slideshow.', near: ['project-list', 'type:gallery'],
    synonyms: ['gallery', 'galleries', 'photos', 'pictures', 'images', 'portfolio', 'lookbook', 'archive', 'slideshow', 'carousel', 'photo essay', 'showreel'] },
  { id: 'project-list', name: 'Project list', what: 'A list or index of projects, work or case studies.', near: ['gallery', 'type:list'],
    synonyms: ['project list', 'projects', 'work', 'our work', 'work index', 'case studies', 'project index', 'selected work', 'portfolio list'] },
  { id: 'news', name: 'News and blog', what: 'Posts, articles, notices, a journal or a feed.', near: ['project-list', 'type:list'],
    synonyms: ['news', 'blog', 'journal', 'articles', 'posts', 'notices', 'updates', 'feed', 'press', 'announcements', 'newsroom'] },
  { id: 'services', name: 'Services', what: 'What the business does: services, capabilities, practice areas.', near: ['features', 'type:list'],
    synonyms: ['services', 'service list', 'what we do', 'offerings', 'capabilities', 'practice areas', 'expertise', 'specialties', 'treatments'] },
  { id: 'features', name: 'Features', what: 'Features, benefits or highlights, often a set of styles or presets.', near: ['how-it-works', 'product'],
    synonyms: ['features', 'feature list', 'benefits', 'highlights', 'why us', 'presets', 'styles', 'templates', 'usp'] },
  { id: 'how-it-works', name: 'How it works', what: 'Steps or a process: how it works, onboarding, getting started.', near: ['story', 'features', 'type:story'],
    synonyms: ['how it works', 'process', 'steps', 'step by step', 'our process', 'onboarding', 'getting started', 'method', 'workflow', 'procedure'] },
  { id: 'menu', name: 'Menu', what: 'A menu of items with prices (food, drinks, treatments) or a big menu of sections.', near: ['pricing', 'navigation', 'type:menu'],
    synonyms: ['menu', 'menus', 'food menu', 'drinks menu', 'drink menu', 'dishes', 'wine list', 'cocktail list', 'price list'] },
  { id: 'navigation', name: 'Navigation', what: 'Moving around the site: the nav bar, a menu overlay, footer links, an index of pages.', near: ['menu', 'footer', 'type:menu'],
    synonyms: ['navigation', 'nav', 'navbar', 'site menu', 'main menu', 'header menu', 'mega menu', 'links', 'footer links', 'sitemap'] },
  { id: 'pricing', name: 'Pricing', what: 'Plans and prices to compare and choose.', near: ['comparison', 'menu', 'type:pricing'],
    synonyms: ['pricing', 'prices', 'price', 'plans', 'plan', 'tiers', 'packages', 'subscription', 'rates', 'fees'] },
  { id: 'comparison', name: 'Comparison', what: 'Two or more options side by side: before and after, this versus that, a choice.', near: ['pricing', 'type:toggle'],
    synonyms: ['comparison', 'compare', 'before and after', 'versus', 'vs', 'choice', 'options'] },
  { id: 'testimonials', name: 'Testimonials', what: 'Proof from others: quotes, reviews, client logos.', near: ['stats', 'type:testimonial'],
    synonyms: ['testimonials', 'testimonial', 'reviews', 'review', 'quotes', 'social proof', 'client logos', 'logos', 'clients', 'praise'] },
  { id: 'team', name: 'Team', what: 'The people: team, staff, founders, members.', near: ['about', 'type:card', 'type:gallery'],
    synonyms: ['team', 'teams', 'our team', 'meet the team', 'staff', 'people', 'doctors', 'crew', 'founders', 'members', 'employees', 'faculty'] },
  { id: 'contact', name: 'Contact', what: 'How to reach or visit: contact details, visit us, enquiries.', near: ['form', 'locations', 'footer'],
    synonyms: ['contact', 'contact us', 'get in touch', 'visit us', 'visit', 'find us', 'reach us', 'enquiry', 'enquiries', 'inquiry', 'address'] },
  { id: 'form', name: 'Form', what: 'Something to fill in: a contact form, newsletter, sign-up, settings.', near: ['contact', 'type:form-input'],
    synonyms: ['form', 'forms', 'contact form', 'newsletter', 'signup', 'sign up', 'subscribe', 'booking form', 'settings', 'input'] },
  { id: 'footer', name: 'Footer', what: 'The end of the page: sign-off, footer links, a divider before it.', near: ['contact', 'navigation', 'type:footer-contact'],
    synonyms: ['footer', 'footers', 'end of page', 'sign-off', 'sign off', 'divider'] },
  { id: 'faq', name: 'FAQ', what: 'Questions and answers, help.', near: ['how-it-works', 'type:list', 'type:toggle'],
    synonyms: ['faq', 'faqs', 'questions', 'frequently asked questions', 'q and a'] },
  { id: 'stats', name: 'Stats', what: 'Numbers that matter: impact, results, key facts.', near: ['story', 'type:counter-stat'],
    synonyms: ['stats', 'statistics', 'numbers', 'figures', 'impact', 'results', 'metrics', 'key facts', 'achievements'] },
  { id: 'locations', name: 'Map and locations', what: 'Places: a map, branches, offices, stores.', near: ['contact', 'type:map'],
    synonyms: ['locations', 'location', 'map', 'maps', 'branches', 'stores', 'offices', 'store locator', 'directions', 'where we are'] },
  { id: 'schedule', name: 'Schedule', what: 'Times and dates: a timetable, programme, agenda or itinerary.', near: ['event', 'type:list', 'type:menu'],
    synonyms: ['schedule', 'schedules', 'timetable', 'timetables', 'programme', 'program', 'agenda', 'itinerary', 'calendar', 'what s on', 'whats on', 'opening hours', 'fixtures'] },
  { id: 'line-up', name: 'Line-up', what: 'Who is on: artists, acts, speakers.', near: ['event', 'team', 'type:list', 'type:card'],
    synonyms: ['line up', 'lineup', 'line-up', 'artists', 'acts', 'performers', 'speakers', 'djs', 'bands'] },
  { id: 'event', name: 'Event', what: 'An event page: announcement, venue, tickets.', near: ['hero', 'schedule'],
    synonyms: ['event', 'events', 'event page', 'event announcement', 'tickets', 'ticket', 'venue', 'rsvp'] },
  { id: 'transition', name: 'Transition', what: 'The move between sections, projects or screens.', near: ['type:transition'],
    synonyms: ['transition', 'transitions', 'page transition', 'section transition', 'section transitions', 'between sections', 'project switcher'] },
  { id: 'fun', name: 'Fun section', what: 'A playful extra: a toy, a small game, an easter egg, an empty state.', near: ['type:game'],
    synonyms: ['fun section', 'easter egg', 'playground', 'empty state', 'interactive demo', 'mini game'] },
];

/**
 * Free-text section names that the synonyms do not already cover, mapped by hand. A name may map to two canonical
 * sections (portfolio intro is both a hero and a gallery).
 */
const RAW_MAP: Record<string, string[]> = {
  'portfolio intro': ['hero', 'gallery'],
  'product intro': ['hero', 'product'],
  'feature intro': ['hero', 'features'],
  'product reveal': ['product', 'hero'],
  'video reveal': ['hero'],
  'reveal': ['hero', 'product'],
  'background': ['hero'],
  'logo': ['hero', 'about'],
  'header': ['hero', 'navigation'],
  'product row': ['product'],
  'product grid': ['product'],
  'product list': ['product'],
  'product tour': ['product', 'how-it-works'],
  'product finder': ['product', 'form'],
  'project switcher': ['project-list', 'transition'],
  'index': ['project-list', 'navigation'],
  'archive': ['gallery', 'project-list'],
  'portfolio': ['gallery', 'project-list'],
  'blog list': ['news'],
  'case study': ['story', 'project-list'],
  'case studies': ['project-list', 'story'],
  'impact stats': ['stats', 'story'],
  'plans': ['pricing', 'comparison'],
  'choice': ['comparison'],
  'destinations': ['comparison', 'locations'],
  'footer links': ['navigation', 'footer'],
  'divider': ['transition', 'footer'],
  'game': ['fun'],
  'accessibility settings': ['form'],
  'event announcement': ['event', 'hero'],
  'venue': ['event', 'locations'],
  'tickets': ['event'],
  'visit': ['contact', 'locations'],
  'tour': ['story', 'how-it-works'],
  'onboarding': ['how-it-works'],
  'campaign': ['hero'],
  'launch': ['hero', 'product'],
  'shop': ['product'],
  'brand': ['about'],
  'press': ['news', 'about'],
  'templates': ['features', 'product'],
  'catalogue': ['product'],
};

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** The canonical ids for one free-text section name ([] when it is unknown; a test keeps that from happening). */
export function canonicalSectionsOf(raw: string): string[] {
  const k = clean(raw);
  if (RAW_MAP[raw.toLowerCase()]) return RAW_MAP[raw.toLowerCase()]!;
  const hit = PREMIUM_SECTIONS.filter((s) => clean(s.id) === k || clean(s.name) === k || s.synonyms.some((w) => clean(w) === k));
  return hit.map((s) => s.id);
}

/** A piece's canonical sections, in the order its guide names them (first = where it fits best), no repeats. */
export function premiumSectionsOf(key: string): string[] {
  const raw = PREMIUM_GUIDE[key]?.sections ?? [];
  return [...new Set(raw.flatMap(canonicalSectionsOf))];
}

/** Free-text names no canonical section covers (should be empty). */
export function unmappedSectionNames(): string[] {
  const names = new Set(PREMIUM_DEMOS.flatMap((d) => PREMIUM_GUIDE[d.key]?.sections ?? []));
  return [...names].filter((n) => canonicalSectionsOf(n).length === 0);
}

/** A canonical section by id, name or synonym, in any case ("timetable" finds schedule). */
export function findPremiumSection(word: string): PremiumSection | undefined {
  const k = clean(word);
  if (!k) return undefined;
  return PREMIUM_SECTIONS.find((s) => clean(s.id) === k || clean(s.name) === k)
    ?? PREMIUM_SECTIONS.find((s) => s.synonyms.some((w) => clean(w) === k));
}

/** Every canonical section with how many pieces have it, how many have it first, its pieces and its free-text names. */
export function premiumSectionIndex() {
  return PREMIUM_SECTIONS.map((s) => {
    const pieces = PREMIUM_DEMOS.filter((d) => premiumSectionsOf(d.key).includes(s.id));
    const raw = new Set<string>();
    for (const d of pieces) for (const r of PREMIUM_GUIDE[d.key]?.sections ?? []) if (canonicalSectionsOf(r).includes(s.id)) raw.add(r);
    return { ...s, count: pieces.length, main: pieces.filter((d) => premiumSectionsOf(d.key)[0] === s.id).length, pieces: pieces.map((d) => d.key), raw: [...raw].sort() };
  });
}

/**
 * The canonical sections a query names, each with the query words it used. Phrases are matched first and use up
 * their words ("get in touch" is contact, not "get" + "touch"); single words must match exactly (plurals are listed
 * as synonyms where they mean the same section), so "doctor" alone does not ask for a team but "doctors" does.
 */
export function premiumSectionsInQuery(query: string): { id: string; words: string[] }[] {
  let text = ` ${clean(query)} `;
  const found = new Map<string, string[]>();
  const add = (id: string, w: string) => found.set(id, [...(found.get(id) ?? []), w]);
  const all = PREMIUM_SECTIONS.flatMap((s) => [s.id, s.name, ...s.synonyms].map((w) => ({ id: s.id, w: clean(w) })));
  // Longest phrases first so "how it works" wins over "works".
  for (const { id, w } of all.filter((x) => x.w.includes(' ')).sort((a, b) => b.w.length - a.w.length)) {
    if (text.includes(` ${w} `)) { add(id, w); text = text.replace(` ${w} `, ' | '); }
  }
  const words = text.split(' ').filter((x) => x && x !== '|');
  for (const word of words) {
    const s = all.find((x) => !x.w.includes(' ') && x.w === word);
    if (s) add(s.id, word);
  }
  return [...found].map(([id, ws]) => ({ id, words: [...new Set(ws)] }));
}
