/**
 * Top sites: Discover sites picked for Premium by looking at each site itself, not by its tags. "Top" means a
 * distinct, attractive look with content placed with intent (focus, reading order, contrast, spacing, where the main
 * action and the proof sit); motion alone does not qualify a site. They are linked references only: nothing of
 * them is copied or hosted. `why` says, in our own words, what the layout did when we looked on `seen`, so the note
 * still makes sense if the site changes. `piece` is our own premium piece built from the idea, when there is one.
 */
export interface PremiumSite {
  name: string;
  url: string;
  /** The Discover card for the same site. */
  discover_id: string;
  seen: string;
  why: string;
  piece?: string;
  /** Premium patterns the site plainly shows, where one fits; ids from premiumPatterns.ts. */
  patterns?: string[];
}

export const PREMIUM_SITES: PremiumSite[] = [
  { name: 'Cosmos', url: 'https://www.cosmos.so/', discover_id: 'REF-0210', seen: '2026-12-24', piece: 'search-cloud', patterns: ['living-headline'],
    why: 'One large promise in the middle, with a small picture beside its last words, and a single search box as the only action. A soft cloud of tilted pictures fills the edges, so the eye always comes back to the centre.' },
  { name: 'Bauhaus Clock', url: 'https://bauhausclock.com/', discover_id: 'REF-0215', seen: '2026-12-24', piece: 'proof-wall', patterns: ['instant-answer'],
    why: 'A four-word promise, the price inside the buy button at the top, and a wall of short praise from named makers right under the opening, so the proof comes before any long reading. A colour picker lets the product show itself.' },
  { name: 'Heartbeat Drum Machine', url: 'https://www.heartbeatdrummachine.com/', discover_id: 'REF-0160', seen: '2026-12-24', piece: 'pulse-story', patterns: ['chapter-by-chapter'],
    why: 'The product fills the first screen, then the story runs in calm panels with mono type and editorial columns, each pairing a trace with a few plain facts. It reads like a well-made report.' },
  { name: 'Snøhetta', url: 'https://www.snohetta.com/', discover_id: 'REF-0208', seen: '2026-12-24', piece: 'focus-ladder', patterns: ['one-in-focus'],
    why: 'One plain sentence about the practice, then a row of project photos that grow in steps towards the middle. Only the middle project has a caption, so the size step alone tells you where to look.' },
  { name: 'Linear', url: 'https://linear.app/pricing', discover_id: 'REF-0950', seen: '2026-12-25', piece: 'price-ladder', patterns: ['one-in-focus'],
    why: 'The pricing page drops boxes for quiet columns split by thin lines. Each plan starts from everything in the plan before it, so you only read what is added, and a single filled button marks the plan they want you to look at.' },
];
