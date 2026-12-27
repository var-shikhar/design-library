/**
 * Kinds of business, shared by search (what a piece is for) and the sample ranking (which sample site is closest
 * to a brief). Kept apart from premiumSearch.ts and premiumSamples.ts so both can use it without a circular import.
 */

/**
 * Kinds of business, for matching what a piece is for. A query word in a group is context, not a concept; a piece
 * whose use_for, keywords, title or section names hold any word of that group fits the business.
 */
export const BUSINESS_GROUPS: Record<string, string[]> = {
  law: ['law', 'lawyer', 'legal', 'attorney', 'solicitor', 'notary', 'barrister', 'court'],
  finance: ['accountant', 'accounting', 'tax', 'finance', 'financial', 'bank', 'banking', 'insurance', 'insurer', 'fintech', 'investment', 'wealth'],
  health: ['clinic', 'doctor', 'dentist', 'dental', 'medical', 'hospital', 'healthcare', 'health', 'pharmacy', 'therapy', 'therapist', 'physio'],
  public: ['government', 'council', 'public service', 'civic'],
  corporate: ['corporate', 'b2b', 'enterprise', 'consulting', 'consultancy', 'saas'],
  nonprofit: ['nonprofit', 'charity', 'ngo'],
  nightlife: ['pub', 'bar', 'club', 'nightclub', 'nightlife', 'night out', 'party', 'cocktail', 'brewery', 'drinks'],
  music: ['music', 'musician', 'band', 'gig', 'concert', 'dj', 'rave', 'festival', 'audio', 'event', 'events'],
  games: ['games', 'gaming', 'esports'],
  launch: ['launch'],
  food: ['restaurant', 'cafe', 'coffee', 'food', 'bakery', 'bistro', 'dining', 'chef', 'kitchen', 'eatery'],
  travel: ['hotel', 'travel', 'resort', 'tourism', 'hospitality'],
  retail: ['retail', 'boutique', 'shop', 'store'],
  fashion: ['fashion', 'clothing', 'apparel', 'beauty', 'cosmetics', 'jewellery', 'jewelry'],
  auto: ['automobile', 'automotive', 'car', 'dealer', 'dealership', 'vehicle', 'garage', 'motor'],
  education: ['school', 'education', 'course', 'university', 'college', 'academy', 'learning'],
  creative: ['studio', 'agency', 'designer', 'photographer', 'photography', 'architecture', 'architect', 'interiors', 'artist'],
  tech: ['tech', 'ai', 'software', 'app', 'developer', 'startup'],
  property: ['real estate', 'property', 'realtor'],
  wellness: ['yoga', 'pilates', 'gym', 'fitness', 'wellness', 'spa', 'meditation', 'massage', 'salon', 'hair', 'barber', 'nails'],
};

/**
 * Kinds of business that are close to each other, for when no sample names the business itself: a music festival
 * is nearer to a pub (a night out, a stage, a crowd) than to a car launch. Each list is in order of closeness.
 */
export const BUSINESS_NEIGHBOURS: Record<string, string[]> = {
  nightlife: ['music', 'food', 'games'],
  music: ['nightlife', 'games', 'creative'],
  games: ['music', 'nightlife', 'tech'],
  food: ['nightlife', 'travel', 'retail'],
  travel: ['food', 'property'],
  retail: ['fashion', 'food'],
  fashion: ['retail', 'wellness', 'creative', 'launch'],
  auto: ['launch', 'tech', 'retail'],
  launch: ['auto', 'tech', 'fashion'],
  law: ['finance', 'corporate', 'public'],
  finance: ['law', 'corporate'],
  health: ['wellness', 'public', 'nonprofit'],
  public: ['law', 'nonprofit', 'health'],
  corporate: ['finance', 'law', 'tech'],
  nonprofit: ['public', 'health'],
  education: ['public', 'nonprofit'],
  creative: ['fashion', 'music'],
  tech: ['corporate', 'launch'],
  property: ['travel', 'finance'],
  wellness: ['health', 'fashion', 'food'],
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The kinds of business a text names, as whole words or their plural ("car" is not "care", "bar" is not "bare"). */
export function businessGroupsIn(text: string): string[] {
  const t = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const hit = (w: string) => new RegExp(`\\b${esc(w.endsWith('y') ? w.slice(0, -1) : w)}(?:${w.endsWith('y') ? 'y|ies' : 's|es'})?\\b`).test(t);
  return Object.entries(BUSINESS_GROUPS).filter(([, ws]) => ws.some(hit)).map(([g]) => g);
}
