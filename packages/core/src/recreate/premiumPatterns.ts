/**
 * Premium patterns: the design ideas behind the premium pieces, named so people and agents can browse, compare and
 * pick by idea. They sit beside the when-to-use guide: a guide says where a piece goes (sections, trigger, phone
 * cost); a pattern says what design idea it uses and why that idea works on people. Names describe the idea, not
 * the page part, so "hero" or "card" is never a pattern. Each piece lists its patterns in its guide, main one first.
 *
 * The general design patterns in the knowledge base (/patterns) are reviewed records for any site; these belong to
 * Premium only and are kept in code with the pieces they describe.
 */
export interface PremiumPattern {
  id: string;
  name: string;
  /** The design idea, in one sentence. */
  idea: string;
  /** Why it works: what it does with attention, focus and reading order. Plain words, no made-up figures. */
  why: string;
  use_for: string;
  avoid_when: string;
  /** Extra words people use for this idea, for search. */
  keywords: string[];
}

export const PREMIUM_PATTERNS: PremiumPattern[] = [
  { id: 'living-headline', name: 'Living headline',
    idea: 'The headline is the effect: its letters build, scramble, ripple, morph or swap when you point at them.',
    why: 'The eye goes to movement first, so making the words move puts the message where attention already is. The visitor reads the line because they played with it.',
    use_for: 'A short, bold opening line for a studio, launch or brand that wants to be remembered.', avoid_when: 'The headline is long, changes often, or must be read in one glance.',
    keywords: ['headline', 'type', 'typography', 'letters', 'words', 'kinetic type', 'text effect'] },
  { id: 'scroll-scrubbed-reveal', name: 'Scroll-scrubbed reveal',
    idea: 'Scrolling is the timeline: something hidden opens, develops or forms as you scroll, and undoes on the way back.',
    why: 'The visitor controls the pace, so the reveal feels earned rather than shown. Each bit of scroll gives a visible reward, which keeps them scrolling.',
    use_for: 'Opening a key picture, product or video in a hero or section intro.', avoid_when: 'The content must be visible straight away, or the page is mostly read on slow phones.',
    keywords: ['scroll', 'reveal', 'scrub', 'unveil', 'intro', 'open up'] },
  { id: 'camera-journey', name: 'Camera journey',
    idea: 'Scrolling moves a camera through space: sections are places you pass through, one behind another.',
    why: 'Depth turns a list of sections into a route, so the visitor always knows they are moving forward and how far they have come.',
    use_for: 'Tours, processes, project lists or landing pages told as a journey.', avoid_when: 'People need to jump straight to one section, or compare sections side by side.',
    keywords: ['3d', 'depth', 'tunnel', 'fly through', 'zoom', 'journey', 'tour'] },
  { id: 'one-in-focus', name: 'One in focus',
    idea: 'A set of items where one is lifted forward and the rest step back, by size, light, blur or position.',
    why: 'Only one thing competes for attention at a time, so each item gets a real look. The others stay in sight, which quietly invites the next move.',
    use_for: 'Project rows, testimonials, plans, menus and choices where each item deserves a moment.', avoid_when: 'Visitors need to scan or compare every item at once.',
    keywords: ['focus', 'spotlight', 'carousel', 'selection', 'highlight', 'choice', 'active item'] },
  { id: 'handle-it', name: 'Handle it like a real thing',
    idea: 'Objects behave like physical things: you drag, peel, flip, strum, spin or toss them, and they answer with weight.',
    why: 'Touch-like feedback makes a screen feel like an object, and people remember what they handled. Play also slows them down on the part that matters.',
    use_for: 'Playful sections, portfolios, logos, contact forms and moments meant to delight.', avoid_when: 'The task is quick and serious, such as checkout or a settings page.',
    keywords: ['physics', 'drag', 'tactile', 'playful', 'toy', 'fun', 'interactive object'] },
  { id: 'pointer-as-tool', name: 'Pointer as a tool',
    idea: 'The pointer becomes a lamp, a lens or a brush: wherever it goes, it lights, dents or reveals part of the scene.',
    why: 'The visitor discovers the page by exploring it, so they look longer and the hidden layer feels like a reward they found themselves.',
    use_for: 'Calm, crafted heroes, before and after reveals and product intros.', avoid_when: 'Most visitors are on touch screens with no pointer, or the hidden layer holds key information.',
    keywords: ['cursor', 'pointer', 'light', 'lens', 'reveal', 'spotlight', 'explore'] },
  { id: 'momentum-list', name: 'Momentum list',
    idea: 'A list that feels your scroll speed: items stretch, lean, lag or pour away as you move, then settle when you stop.',
    why: 'The list answers the hand, so scrolling feels alive instead of mechanical, while the items themselves stay in their reading order.',
    use_for: 'Project lists, feeds and case-study indexes.', avoid_when: 'People read each item closely, or motion would make the list hard to read.',
    keywords: ['list', 'feed', 'velocity', 'elastic', 'scroll speed', 'index'] },
  { id: 'chapter-by-chapter', name: 'Chapter by chapter',
    idea: 'One step per screen: a number, one claim and its evidence, then the next step replaces it.',
    why: 'A single claim at a time is easy to take in, and the numbers show progress, so long stories feel short and nothing competes with the point being made.',
    use_for: 'Product stories, features, case studies, reports and variants.', avoid_when: 'Readers need to compare all steps at once.',
    keywords: ['story', 'steps', 'chapters', 'sequence', 'scrollytelling', 'features', 'report'] },
  { id: 'instant-answer', name: 'Instant answer',
    idea: 'The page answers before you commit: typing or pointing changes the promise, a number or a map at once.',
    why: 'Seeing the result of their own input makes the product feel personal and proven before the visitor presses anything.',
    use_for: 'Search-led products, calculators, locations, pricing and configurators.', avoid_when: 'There is nothing real to compute or show from the input.',
    keywords: ['search', 'live', 'preview', 'calculator', 'configurator', 'personal', 'responsive'] },
];

export const premiumPatternById = (id: string) => PREMIUM_PATTERNS.find((p) => p.id === id);
