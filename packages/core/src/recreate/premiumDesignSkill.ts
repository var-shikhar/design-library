/**
 * The design skill: a practical method an agent follows to design a site with this library, in our own words.
 * Finding pieces is not designing. The owner's ask: anyone who connects through the API or MCP should also get
 * design thinking: start from what the site is meant for, build a theme before any section, choose few references,
 * alter each one to the brief instead of using it as it is, make the site complete for its field (premiumSiteChecklist.ts),
 * and critique the work before finishing.
 *
 * His rules, kept here: "A website should convey what it is meant for" (a pub can be glamorous, a legal site needs
 * few animations); Premium "isn't only about animation, it's more about the things which make aesthetically good
 * looking site"; a top design is a "unique attractive design with psychological position of content which is
 * appealing".
 *
 * Served as Markdown at GET /api/v1/premium/design-skill and /design-skill.md, as a SKILL.md (with YAML front matter,
 * for agent harnesses that install skills) at ?format=skill, and over MCP as search_premium with design_skill true.
 */

import { PREMIUM_MOTION_LEVELS, premiumMotionIndex } from './premiumMotion.ts';
import { premiumSamples } from './premiumSamples.ts';
import { premiumFontFamilies } from './premiumAssets.ts';
import { SITE_CHECKS, SITE_ESSENTIALS, SITE_FIELDS } from './premiumSiteChecklist.ts';

export const DESIGN_SKILL_NAME = 'design-library-designer';
export const DESIGN_SKILL_DESCRIPTION = 'Use when you design or build a website, landing page or page section from a brief with the Design Library (REST or MCP). '
  + 'It turns what the site is for into a motion level, a theme and a page plan, picks a few Premium references and alters them to the brief, '
  + 'checks the site is complete for its field (every page, no dead links, forms and bookings that reach a confirmation), and ends with a designer\'s critique before you finish.';

/** The skill as Markdown. `origin` makes every library link absolute. */
export function premiumDesignSkillMarkdown(opts: { origin?: string } = {}): string {
  const o = (opts.origin ?? '').replace(/\/+$/, '');
  const api = `${o}/api/v1/premium`;
  const counts = Object.fromEntries(premiumMotionIndex().map((m) => [m.id, m.count]));
  const samples = premiumSamples();
  const fonts = premiumFontFamilies();
  return [
    '# Design like a designer: the Design Library method',
    '',
    'Finding a nice piece is not designing a site. This is the method to follow, step by step, whenever you build a website or a page from a brief with this library. Each step names the library calls that help. Do the steps in order; do not skip the completeness check or the critique.',
    '',
    'Three rules sit above every step:',
    '',
    '- **A website should convey what it is meant for.** A pub can glow and play; a law firm should calmly show what it does. Do not show off design on every site.',
    '- **Premium is not only animation.** It is what makes a site look good: a clear idea, a strong type pairing, a palette with one accent, generous space, real or drawn pictures with one art direction, and words that sound like the business.',
    '- **A top design is unique and attractive, with content placed where the mind expects it.** What the eye meets first, second and third is a decision, not an accident.',
    '',
    'Library calls below are REST (no key needed to read). Over MCP use `search_premium`: `{"design_skill": true}` for this text, `{"site_checklist": true, "industry": "<business>"}` for what a complete site needs, `{"catalogue": true}`, `{"samples": true, "industry": "<business>"}`, `{"need": "...", "motion": "...", "section": "..."}` and `{"key": "<piece>"}`.',
    '',
    '## 1. Read the brief for its purpose',
    '',
    'Before any colour or piece, answer three questions in a line each:',
    '',
    '- **Who visits?** (a worried parent after a divorce, a couple choosing dinner, a fan who wants tickets)',
    '- **What must they feel?** (safe and understood; hungry and welcome; excited, part of a crowd)',
    '- **What must they do?** One main action (book a call, book a table, buy a ticket, book a test drive) and at most one second action.',
    '',
    'Then write one sentence: **"This site is for <who>, to make them feel <feeling>, so they <action>."** Keep it at the top of your notes. Every later choice is checked against it.',
    '',
    `Library: the closest sample site shows how one business answered these questions (its \`visitor_goal\`, \`business\` and \`why_this_level\`): \`GET ${api}/samples?industry=<business>\`; over MCP \`search_premium {"samples": true, "industry": "<business>"}\` ranks every sample by fit, closest first, with the reason.${samples.length ? ` Samples now: ${samples.map((s) => `${s.industry} (${s.motion_level}, ${o}${s.url})`).join('; ')}.` : ''}`,
    '',
    '## 2. Pick the motion level, then the few moments that deserve motion',
    '',
    'Choose one level for the whole site from the business, not from taste:',
    '',
    ...PREMIUM_MOTION_LEVELS.map((m) => `- **${m.id}** (${counts[m.id] ?? 0} pieces): ${m.what} Suits ${m.suits.join(', ')}.`),
    '',
    'Then name the **two or three moments** that deserve a feature, and no more: usually the first screen (the promise), one moment that shows the product or service working, and perhaps the main action. On a calm site the moments are small (a quote comes into focus, a number rolls once); on a bold site one moment can be the show, and the rest stays quiet so it lands.',
    '',
    '**Calm means restrained motion, not none.** Every page of every site, calm ones included, also gets a quiet motion layer that answers scroll, pointer or tap, so the pages feel alive rather than printed. A site with no motion at all reads as unfinished, not as calm. On a calm site keep it small and short (a few pixels, under about half a second) and let it follow the content instead of putting the same fade on every block. Calm examples:',
    '',
    '- a hairline rule draws across once as you reach it;',
    '- a list, a fee table or a set of cards settles a few pixels into place, row after row;',
    '- a figure counts up once, the first time it comes into view;',
    '- a long page carries a thin reading line, and its contents list marks the part being read;',
    '- a card lifts a few pixels under a pointer, on keyboard focus and while pressed;',
    '- a filter lets the remaining items glide to their new places instead of jumping.',
    '',
    'Warmer or bolder sites can add more on top (drawings that unveil and lean toward the pointer, menu items that settle in turn, hover and tap states with character), but the quiet layer comes first and covers every page, not just the home page.',
    '',
    'Motion only answers the visitor\'s input (scroll, pointer, click, drag); nothing plays by itself. Anything already on screen when a page opens shows its finished state, nothing is hidden until your script has run (so nothing is lost if it fails), it works on a phone by scroll and tap (no meaning that needs a hover), and `prefers-reduced-motion` shows every end state.',
    '',
    `Library: the motion guide is in the catalogue (\`GET ${api}/catalogue\`, "By motion level"); filter with \`motion=calm|moderate|bold\`; a need that names the business ("website for a law firm") ranks the fitting level first. A calm site may use one moderate piece where it helps; never a bold piece on a calm brief.`,
    '',
    '## 3. Build a theme before any section',
    '',
    'Write the theme down as variables before you lay out a single section. A theme has six parts:',
    '',
    '1. **Palette:** a background, a surface, an ink colour, a muted ink and **one accent** (a second accent only for small details). Check contrast: body text at least 4.5:1 on its background, large text and buttons at least 3:1. The accent marks the main action and little else.',
    `2. **Type:** one display face and one reading face (a third only for small labels). Set a scale with one ratio (1.2 to 1.25 calm, 1.333 moderate, 1.5 or more bold) and stick to it. Reading text 16-18px, line length 60-75 characters, line height 1.5-1.65 for text and 0.95-1.15 for big headings. Fonts served by the library: ${fonts.join(', ') || 'see /demos/fonts/'} (files under \`${o}/demos/fonts/\`, rules in \`${o}/demos/base.css\`).`,
    '3. **Spacing rhythm:** one base unit (4 or 8px) and a short ladder of steps (8, 16, 24, 40, 64, 96, 128). Space between sections is much larger than space inside them, so the page reads in clear blocks.',
    '4. **Layout grid:** a 12-column grid with a set maximum width (1120-1280px) and fixed side margins; decide where text aligns (one left edge, not centred everything) and when a section breaks the grid on purpose.',
    '5. **Art direction:** one rule for every picture: real photographs of the real place, people or product, all lit and cropped the same way; or, with no photos, our own drawings in one style (line, cut paper, flat shapes, drawn in SVG or canvas). Never mix stock photos, 3D blobs and icons from different sets.',
    '6. **Voice of the copy:** how the business talks. Short, specific sentences with real facts (prices, times, names, places) beat slogans. Write the headline last, from the one-sentence purpose.',
    '',
    'Starting recipes (change them to the brief; they are a start, not a style to copy):',
    '',
    '- **Calm** (law, finance, health, public services, B2B): warm paper `#f6f4ef`, ink `#1b2430`, muted `#59626e`, one deep accent (`#2c5e52` green or `#1f4e79` blue). Serif headings (Fraunces 400-500) with a plain sans for reading (Inter Tight 17px). Scale 1.25. Wide margins, sections 96-128px apart, one left text edge. Real photos of the people, or quiet line drawings. Copy: plain, reassuring, second person, prices stated. Motion: restrained, not none: on every page rules draw, blocks settle a few pixels, one focus or count, each under about 500ms.',
    '- **Moderate** (restaurants, shops, studios, hotels, dealers): cream `#f6efe3`, dark brown ink `#2b2118`, one warm accent (terracotta `#a3461f`) and one small support colour. A characterful serif with italic accents for headings, a clean sans for reading, small uppercase labels. Scale 1.333. A looser grid with one or two pictures breaking it. Sensory, warm copy with real dishes, products and times. Motion: two or three moments that show the thing itself (the menu, the product, the place).',
    '- **Bold** (pubs, music, festivals, games, launches): night `#120d0b` or `#0c0d0f`, light ink `#ecebe6`, one hot accent (amber `#ffb547` or signal orange `#ff5b1f`). A loud display face in capitals (Syne 800, 64-180px) with a plain sans for reading and a mono for times and labels. Scale 1.5 or more, full-bleed sections, hard colour changes between bands. Short, punchy copy. Motion: one show-piece on the first screen, one playful moment further down, and still sections between them.',
    '',
    `Library: every sample gives its \`palette\` and \`type\` pairing: \`GET ${api}/samples/<id>\`. Each piece's six looks (\`?v=1..6\`) show the same effect re-dressed for another brand, a good lesson in how much a theme changes a piece.`,
    '',
    '## 4. Plan the page around the visitor\'s questions',
    '',
    'List the visitor\'s questions in the order they ask them, and give each question a section. A common order: What is this, and is it for me? (opening) → What do you offer? → Why trust you? (proof) → How does it work or what does it cost? → Where, when, who? → What do I do now? (the main action again) → Footer.',
    '',
    'Place content with intent (the "psychological position of content"):',
    '',
    '- **First screen:** the promise in the headline, one supporting line, the main action as a button, and one strong picture or the show-piece. The visitor should know what this is and what to do within five seconds.',
    '- **The eye\'s path:** decide what it meets first (the biggest, highest-contrast thing), next (the headline or the product) and third (the action). Big type, the accent and white space lead the eye; use them for those three things only.',
    '- **Proof beside the doubt:** put reviews, numbers, logos or credentials right after the claim they support, and fees or prices near the action, not hidden at the end.',
    '- **The main action** appears on the first screen, after the proof, and at the end; a sticky header can carry it too. One wording everywhere.',
    '',
    `Library: canonical sections with counts (\`GET ${api}/sections\`) show where pieces exist; a sample's \`sections\` list shows a whole page in order, with the piece used or \`null\` for a plain section.`,
    '',
    '## 5. Choose references: few, and only where they help',
    '',
    `Open the catalogue (\`GET ${api}/catalogue\`) and the closest sample site, then search for the two or three moments from step 2: \`GET ${api}?need=<what the section must do>&section=<id>&motion=<level>\`. Read each candidate's \`use_for\`, \`avoid_when\` and \`phone_cost\`.`,
    '',
    '- **At most one piece per section, and most sections plain on purpose.** The samples use three or four pieces on a whole page. A plain section (a heading, text, a grid, a form) is a design decision, not a gap.',
    '- A piece must serve the section\'s question. If the effect is the first thing you notice and the content second, it is the wrong piece.',
    '- When `suggest` says nothing fits, build the section plain rather than forcing a poor fit.',
    '',
    `Then fetch each chosen piece's context: \`GET ${api}/<key>/context\` (or \`search_premium {"key": "<key>"}\`): its guide, what happens step by step, still frames, credit line and code.`,
    '',
    '## 6. Alter each reference: keep the idea, change everything else',
    '',
    'A reference is an idea to use, not a look to paste. For each piece, keep its **idea** (what the visitor\'s input does and why it works) and change, to fit the brief:',
    '',
    '- **Subject:** what is drawn or shown (your product, your place, your people).',
    '- **Palette and type:** your theme from step 3, never the demo\'s.',
    '- **Timing:** where each phase starts and ends on the scroll, the easing, the speed; calmer briefs get shorter, softer phases.',
    '- **Layout:** composition, direction, scale, what is in front; fit it to your grid.',
    '- **Amount:** drop what the brief does not need. The law-firm sample kept the case-file folders of its piece but dropped the tilt, the doodles and the stamps.',
    '',
    '**Worked example: the car sample\'s opening.** The car sample uses the clip-path reveal almost as it is: three words sit beside a hairline of artwork, and as you scroll the words slide apart while the hairline opens into a window and then to full screen, where the car is. It works, but it is the demo\'s story with a car put in it.',
    '',
    'The owner\'s altered version tells the product\'s own story. The words "Quiet. Quick. Electric." start close together, almost touching. As you scroll they move apart, as if distance grows between them. Then a single line appears, like a road on the horizon. The view zooms in along that line, and the car arrives on it and stops. The idea is the same (scroll is the timeline, and something hidden is revealed), but now each phase means something for an electric car: distance, the road, speed, arrival.',
    '',
    'Built as a section: one tall section (about 300vh) with a sticky full-screen frame; scroll progress p from 0 to 1. Words spread for p 0-0.3; the line draws from the centre for 0.3-0.45; the zoom along the line for 0.45-0.8; the car drives in and settles for 0.8-1. With reduced motion, show the end frame: the words apart, the line, the car.',
    '',
    'Why altering beats copying: a copied look carries another brand\'s story and makes every site built from the library look the same (the "AI slop" problem this library exists to avoid). An altered piece fits the brief, reads as designed for this business, and stays ours even if the source site changes. Altering is also how credit stays honest: the idea is borrowed and named; the work is our own.',
    '',
    '## 7. Build each piece as a section of a normal page',
    '',
    `Every piece is a full-screen demo. Follow the section guide (\`GET ${api}/section-guide\`): a section with its own height, its own scroll progress instead of \`DEMO.vscroll\`, pointer events on the section, the demo chrome removed, and only the font rules you need from \`base.css\`. Keep the section fast on a phone: pause it off screen and prefer light pieces on mobile.`,
    '',
    '## 8. Make it complete',
    '',
    'A business site is finished only when a visitor can do everything they came for, end to end. A few beautiful sections with dead links are a demo, not a site. Build every page the field needs and run the checks below before the critique.',
    '',
    ...SITE_ESSENTIALS.map((g) => `- **${g.group}:** ${g.items.join(' ')}`),
    '',
    'Pages and essentials by field (pick the closest; add what the brief needs):',
    '',
    ...SITE_FIELDS.map((f) => `- **${f.name}** (\`${f.id}\`): ${f.pages.join('; ')}. Essentials: ${f.essentials.join('; ')}.`),
    '',
    'Run these checks, fix what fails, and run them again:',
    '',
    ...SITE_CHECKS.map((c, i) => `${i + 1}. ${c}`),
    '',
    `Library: the same checklist, for one field: \`GET ${api}/site-checklist?field=<id or business word>\` (Markdown; \`?format=json\` for JSON); over MCP \`search_premium {"site_checklist": true, "industry": "<business>"}\`.`,
    '',
    '## 9. Critique before you finish',
    '',
    'Look at the page as a senior designer would, at desktop width and at 375px. Go through every line; for each "no", fix it, then go through the list again until every line is a yes.',
    '',
    '1. **Purpose:** the page conveys what it is for; a stranger can say what the business is and who it serves after five seconds.',
    '2. **First screen:** it states the promise and shows the main action without scrolling.',
    '3. **Hierarchy:** one thing is clearly first, one second, one third; squint at the page and the order still holds.',
    '4. **Type:** the scale is followed; no more than two families (plus a label face); reading lines are 60-75 characters; no heading wraps to one orphan word.',
    '5. **Spacing and alignment:** everything sits on the grid and the spacing ladder; space between sections is larger than inside them; edges line up.',
    '6. **Colour and contrast:** one accent, used for the action and a few highlights; body text at least 4.5:1, large text and buttons at least 3:1.',
    '7. **Accessibility:** real headings in order, alt text on pictures, visible focus, everything works with the keyboard, buttons and links say what they do, tap targets at least 44px.',
    '8. **Motion:** the moments chosen in step 2 carry the features, and every page, calm ones too, has its quiet layer (calm means restrained motion, not none); motion answers scroll, pointer or tap only; what is on screen at load shows its finished state; `prefers-reduced-motion` shows the end state; no scroll capture, no layout jumps.',
    '9. **Every piece earns its place:** remove it in your head; if the section explains itself just as well, make it plain.',
    '10. **Phone:** the layout is rebuilt for a narrow screen, not shrunk; heavy pieces are lightened or swapped; the main action is in thumb reach.',
    '11. **Nothing generic:** no "AI slop": no purple-to-blue gradient hero, no row of three identical icon cards, no same big fade-up on every block (a quiet layer follows the content: rules draw, rows settle, figures count), no glass panels everywhere, no stock 3D shapes, no empty slogans like "Elevate your experience". Every heading and picture could only belong to this business.',
    '12. **Content:** real-sounding facts, no lorem ipsum left, consistent names, prices, times and the action\'s wording.',
    '13. **Credit:** each piece used has its credit line in the footer.',
    '14. **Complete:** every check in step 8 passes: every page the field needs, no dead links or `href="#"`, every form and booking reaches its confirmation, legal pages and the 404 page exist, every page has its own title and meta description.',
    '',
    '## 10. Credit every piece in one line',
    '',
    'Every context bundle and search result carries `credit_line`: one short line naming where the idea came from, with its link, and that the piece is our own code. Put it in the page footer (for example under "Design credits"), one line per piece. Keep it even when you alter the piece heavily.',
    '',
    'Format: `Idea: <source name> (<link>). Our own code and art, Design Library.`',
    '',
  ].join('\n');
}

/** The same skill as a SKILL.md, with YAML front matter, for agent harnesses that install skills. */
export function premiumDesignSkillFile(opts: { origin?: string } = {}): string {
  const o = (opts.origin ?? '').replace(/\/+$/, '');
  return [
    '---',
    `name: ${DESIGN_SKILL_NAME}`,
    `description: ${JSON.stringify(DESIGN_SKILL_DESCRIPTION)}`,
    '---',
    '',
    premiumDesignSkillMarkdown(opts).trimEnd(),
    '',
    `Source: ${o}/api/v1/premium/design-skill (fetch it again for the current samples and counts).`,
    '',
  ].join('\n');
}
