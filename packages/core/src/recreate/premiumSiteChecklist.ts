/**
 * What a complete site needs: the check an agent runs before it calls a business site finished.
 * The owner's ask (his words): "just make sure that you are doing a complete task end to end, and the first step
 * should be complete, providing everything that one should need on their portfolio." A site built from the library
 * is a working site for a real business, not a demo of a few pieces.
 *
 * Two parts: a general checklist for every site, and a short list per field (the pages and the essentials such a
 * business needs). Field ids follow the sample sites' `field` where one exists (law, medical, events…), and each
 * field has aliases so "dental clinic" or "car launch" finds it.
 *
 * Served at GET /api/v1/premium/site-checklist (Markdown; ?field=<id or word> for one field; ?format=json), over MCP
 * as search_premium with site_checklist true (and optional industry), and step 8 of the design skill points here.
 */

export interface SiteChecklistGroup { group: string; items: string[] }
export interface SiteField { id: string; name: string; aliases: string[]; pages: string[]; essentials: string[] }

/** The general checklist: every business site, whatever the field. */
export const SITE_ESSENTIALS: SiteChecklistGroup[] = [
  { group: 'Pages', items: [
    'Every page the business needs for its field (see the field list), each with its own purpose; no "coming soon" pages.',
    'A 404 page in the site\'s look, with the header, a short line and links back to the main pages.',
    'A privacy and cookies page; terms (and a cancellation or refund policy) wherever there is booking, ordering or payment.',
  ] },
  { group: 'Links', items: [
    'No dead links: every internal href opens a real page or a real #id on the page; no `href="#"`, no `javascript:` links, no empty buttons.',
    'Phone as `tel:`, email as `mailto:`, the address links to a map search; outside links say where they go.',
  ] },
  { group: 'Forms', items: [
    'Every form has labels, required marks, input types (email, tel, date) and validation with clear messages next to the field.',
    'Every form reaches a confirmation that repeats what was sent and says what happens next (who replies, by when, what to bring); without a server, a confirmation page or state that says it is a sample.',
  ] },
  { group: 'Booking and ordering', items: [
    'A booking flow has steps: choose the service (and person) → date and time → your details → summary with price and duration → confirmation with a reference, the cancellation rule and add-to-calendar or what to expect.',
    'Prices, durations, deposits and fees are stated before the last step, never only after it.',
  ] },
  { group: 'Contact and visit', items: [
    'Contact page with address, phone, email, opening hours (with holidays), how to get there (transport, parking) and accessibility notes (step-free, toilets, hearing loop, quiet hours).',
    'The same contact details and hours in the footer of every page.',
  ] },
  { group: 'Actions and frame', items: [
    'One main action on every page (book, order, call, enquire), worded the same everywhere; the header carries it.',
    'One header and one footer on every page: navigation that marks the current page and works on a phone, and footer links to privacy, cookies, terms, accessibility and the design credits.',
  ] },
  { group: 'Page head', items: [
    'Per page: its own `<title>` and meta description, `<html lang>`, a favicon, viewport, Open Graph title, description and image, and a canonical link.',
    'A skip link to the main content, one `<h1>`, landmarks (header, nav, main, footer).',
  ] },
  { group: 'Phone, keyboard, motion', items: [
    'Works at 390px with no sideways scroll; tap targets at least 44px; the main action in thumb reach.',
    'Everything works with the keyboard, with a visible focus; with `prefers-reduced-motion` every moving piece shows its end state.',
    'Every page has a quiet motion layer that answers scroll, pointer or tap (calm means restrained motion, not none: rules that draw, blocks that settle, a reading line on long pages); nothing plays on load and nothing stays hidden if the script fails.',
  ] },
];

/** The pages and essentials per field. Pages in visiting order; essentials are what visitors in that field look for. */
export const SITE_FIELDS: SiteField[] = [
  { id: 'salon', name: 'Hair and beauty salon', aliases: ['hair', 'hairdresser', 'barber', 'beauty', 'spa', 'nails', 'nail', 'stylist'],
    pages: ['Home', 'Services and prices', 'Team (stylists with specialties)', 'Book (service → stylist → date/time → details → confirm)', 'Gallery or journal', 'Visit/contact', 'Policies (cancellation, late, patch test)'],
    essentials: ['price from/to per service and duration', 'new client and consultation notes', 'deposit and cancellation window', 'gift cards', 'aftercare'] },
  { id: 'restaurant', name: 'Café or restaurant', aliases: ['cafe', 'café', 'coffee', 'bakery', 'bistro', 'diner', 'eatery', 'brunch', 'pizzeria'],
    pages: ['Home', 'Menu (food, drinks, set menus)', 'Reserve (party size → date/time → details → confirm)', 'Private dining or events', 'About/story', 'Visit/contact'],
    essentials: ['allergens and dietary marks (V, VG, GF)', 'prices on the menu', 'hours per day and kitchen close', 'walk-ins and group policy', 'takeaway or delivery', 'gift vouchers'] },
  { id: 'pub', name: 'Bar or pub', aliases: ['bar', 'tavern', 'taproom', 'brewery', 'cocktail', 'nightclub', 'club', 'gastropub'],
    pages: ['Home', 'Drinks (taps, cocktails)', 'Food', "What's on (quiz, music, sport)", 'Book a table or area', 'Private hire', 'Visit/contact'],
    essentials: ['age policy (over 18, ID)', 'event dates and times', 'kitchen hours', 'dogs, families, garden', 'drink responsibly line'] },
  { id: 'law', name: 'Law firm', aliases: ['law firm', 'lawyer', 'lawyers', 'legal', 'solicitor', 'solicitors', 'attorney', 'barrister', 'notary'],
    pages: ['Home', 'Practice areas (one page or section each)', 'People (profiles with admissions)', 'Fees and how we work', 'Insights/guides', 'Contact (book a consultation)', 'Complaints'],
    essentials: ['regulator and registration number', 'fee basis and free first call', 'confidentiality note on forms', 'complaints procedure', 'disclaimer: not legal advice'] },
  { id: 'medical', name: 'Medical or dental clinic', aliases: ['clinic', 'doctor', 'doctors', 'gp', 'dental', 'dentist', 'physio', 'physiotherapy', 'health', 'hospital', 'optician', 'therapist', 'vet'],
    pages: ['Home', 'Services or treatments', 'Clinicians', 'Fees and insurance', 'New patients (registration, forms)', 'Book an appointment', 'Contact and urgent care'],
    essentials: ['emergency line ("in an emergency call …")', 'registration and regulator details', 'insurance accepted', 'patient privacy notice', 'accessibility and interpreters'] },
  { id: 'architecture', name: 'Architecture or design studio', aliases: ['architect', 'architects', 'studio', 'design studio', 'interior', 'interiors', 'landscape', 'agency', 'portfolio'],
    pages: ['Home', 'Projects (index and one page per project)', 'Services or process', 'Studio/people', 'Journal or awards', 'Contact (start a project)'],
    essentials: ['project facts (place, year, size, role)', 'image credits', 'enquiry form with budget and timeline', 'careers', 'registration (e.g. architect body)'] },
  { id: 'events', name: 'Conference or event', aliases: ['conference', 'event', 'summit', 'symposium', 'festival', 'meetup', 'expo', 'workshop'],
    pages: ['Home', 'Programme/schedule', 'Speakers or line-up', 'Tickets', 'Venue and travel', 'Sponsors', 'FAQ'],
    essentials: ['date, time zone, venue', 'ticket tiers, what each includes, refund rule', 'code of conduct', 'accessibility and dietary requests', 'add-to-calendar'] },
  { id: 'automotive', name: 'Car or product launch', aliases: ['car', 'cars', 'automobile', 'vehicle', 'ev', 'electric', 'dealer', 'dealership', 'launch', 'product launch', 'product', 'gadget'],
    pages: ['Home (launch)', 'Models/product (specs)', 'Configure or compare', 'Pricing and offers', 'Book a test drive or pre-order', 'Find a dealer/store', 'Support/FAQ'],
    essentials: ['specs table (range, charge, price from)', 'what is in the box or warranty', 'finance or delivery dates', 'legal fine print for offers', 'press kit'] },
  { id: 'hotel', name: 'Hotel', aliases: ['inn', 'boutique hotel', 'b&b', 'guesthouse', 'guest house', 'resort', 'hostel', 'lodge', 'villa', 'stay'],
    pages: ['Home', 'Rooms (one per type)', 'Book (dates → guests → room → details → confirm)', 'Dining', 'Spa or experiences', 'Offers', 'Location', 'Contact'],
    essentials: ['check-in and check-out times', 'rates with taxes and fees', 'cancellation policy', 'amenities and accessible rooms', 'parking and pets'] },
  { id: 'gym', name: 'Gym or fitness studio', aliases: ['fitness', 'yoga', 'pilates', 'crossfit', 'boxing', 'trainer', 'personal training', 'climbing', 'dance', 'yoga studio', 'pilates studio', 'dance studio', 'fitness studio'],
    pages: ['Home', 'Classes and timetable', 'Memberships and prices', 'Coaches', 'Free trial or join', 'Facilities', 'Contact'],
    essentials: ['timetable by day with level', 'contract length and cancellation', 'first visit: what to bring', 'health questionnaire', 'staffed hours'] },
  { id: 'accountant', name: 'Accountant', aliases: ['accounting', 'accountancy', 'tax', 'bookkeeping', 'bookkeeper', 'payroll', 'audit', 'financial adviser'],
    pages: ['Home', 'Services (by client type)', 'Fixed fees or packages', 'Team', 'Resources and deadlines', 'Contact (book a call)'],
    essentials: ['professional body and registration', 'what is included per fee', 'tax deadlines', 'secure upload note', 'engagement terms'] },
  { id: 'school', name: 'School or course', aliases: ['course', 'courses', 'academy', 'tutoring', 'tutor', 'education', 'college', 'nursery', 'training', 'bootcamp', 'university'],
    pages: ['Home', 'Courses or programmes (one page each)', 'Admissions/how to apply', 'Fees and funding', 'Teachers', 'Dates and term calendar', 'Contact or open day'],
    essentials: ['entry requirements', 'outcomes and accreditation', 'safeguarding policy', 'application deadlines', 'refund rule'] },
  { id: 'shop', name: 'Shop', aliases: ['store', 'boutique', 'ecommerce', 'e-commerce', 'online shop', 'retail', 'brand', 'florist', 'jewellery', 'jewelry'],
    pages: ['Home', 'Shop/collection', 'Product page', 'Cart', 'Checkout (details → delivery → payment → review)', 'Order confirmation', 'About', 'Help (delivery, returns, FAQ)', 'Contact'],
    essentials: ['price, stock and size guide on the product', 'delivery costs and times before checkout', 'returns policy', 'secure payment marks', 'order email: what happens next'] },
];

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9&]+/g, ' ').trim();

/** The field for an id or a business word ("salon", "cafe", "dental clinic", "car launch"); null when none fits. */
export function findSiteField(word: string): SiteField | null {
  const w = norm(String(word ?? '').slice(0, 80));
  if (!w) return null;
  const exact = SITE_FIELDS.find((f) => f.id === w || norm(f.name) === w || f.aliases.some((a) => norm(a) === w));
  if (exact) return exact;
  const padded = ` ${w} `;
  // The longest alias found as whole words wins, so "product launch" beats "product" and "law firm" beats "firm".
  let best: { f: SiteField; len: number } | null = null;
  for (const f of SITE_FIELDS) {
    for (const a of [f.id, ...f.aliases]) {
      const n = norm(a);
      if (n && padded.includes(` ${n} `) && (!best || n.length > best.len)) best = { f, len: n.length };
    }
  }
  return best?.f ?? null;
}

/** How to check, as steps a build agent can run. */
export const SITE_CHECKS: string[] = [
  'Link check: open every page, collect every `href` and `src`; each internal one resolves to a page or an id on it; none is `#` or empty.',
  'Form run: submit every form empty (errors show by the fields), then filled; it reaches its confirmation, which says what happens next.',
  'Booking run: go through every step to the confirmation, and back once; the summary matches what was chosen.',
  'Head check: every page has its own title, meta description, lang, favicon, Open Graph tags and a skip link; the 404 page exists.',
  'Phone and keyboard: each page at 390px, then Tab through it; turn on reduced motion and reload.',
];

function fieldLines(f: SiteField): string[] {
  return [`### ${f.name} (\`${f.id}\`)`, '', `- **Pages:** ${f.pages.join('; ')}.`, `- **Essentials:** ${f.essentials.join('; ')}.`, ''];
}

/** The checklist as Markdown: the general list, the checks, then every field (or one with `field`). */
export function siteChecklistMarkdown(opts: { origin?: string; field?: string } = {}): string {
  const o = (opts.origin ?? '').replace(/\/+$/, '');
  const asked = opts.field?.trim() ? opts.field.trim().slice(0, 80) : '';
  const one = asked ? findSiteField(asked) : null;
  const out = [
    '# What a complete site needs',
    '',
    'A site built from this library is a working site for a business, not a demo of a few pieces. Before you call it done, every line here is true for the field, and the checks at the end pass.',
    '',
    '## Every site',
    '',
  ];
  for (const g of SITE_ESSENTIALS) out.push(`**${g.group}**`, '', ...g.items.map((i) => `- ${i}`), '');
  out.push('## How to check', '', ...SITE_CHECKS.map((c, i) => `${i + 1}. ${c}`), '');
  if (asked && one) {
    out.push('## This field', '', ...fieldLines(one));
  } else {
    if (asked) out.push(`No field list fits "${asked}"; use the general list above and the closest field below. Fields: ${SITE_FIELDS.map((f) => f.id).join(', ')}.`, '');
    out.push('## By field', '', '| Field | Pages | Essentials |', '| --- | --- | --- |');
    for (const f of SITE_FIELDS) out.push(`| ${f.name} (\`${f.id}\`) | ${f.pages.join('; ')} | ${f.essentials.join('; ')} |`);
    out.push('');
  }
  out.push(`One field: ${o}/api/v1/premium/site-checklist?field=<id or business word>; JSON: ?format=json. Over MCP: search_premium {"site_checklist": true, "industry": "<business>"}.`, '');
  return out.join('\n');
}

/** The checklist as JSON; with `field`, only that field (field: null and fields listed when none fits). */
export function siteChecklistJson(opts: { field?: string } = {}) {
  const asked = opts.field?.trim() ? opts.field.trim().slice(0, 80) : '';
  const base = { general: SITE_ESSENTIALS, checks: SITE_CHECKS };
  if (!asked) return { ...base, fields: SITE_FIELDS, total: SITE_FIELDS.length };
  const f = findSiteField(asked);
  return f ? { ...base, field: f } : { ...base, field: null, asked, fields: SITE_FIELDS.map(({ id, name }) => ({ id, name })), note: 'No field list fits; use the general list and the closest field.' };
}
