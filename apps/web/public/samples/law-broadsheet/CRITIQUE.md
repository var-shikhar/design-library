# Ashcombe & Rye (law-broadsheet): critique

Purpose: someone worried, who has never needed a solicitor, feels spoken to plainly by people who will look after them, and books a free first call. Direction: an editorial broadsheet (masthead, ruled columns, numbered sections, newsprint and one blue-black ink).

## Completeness against the law checklist
- [x] Home: `index.html` (lead story, three promises, plain-English proof, five fees, letters, notices).
- [x] Practice areas, a section each: `practice.html#family #homes #wills #employment #business`, each with fee, time, what to bring and its own booking button.
- [x] People with admissions: `people.html`, A to Z, each name opens to when they qualified and what they do.
- [x] Fees and how we work: `fees.html` (calculator, full list, "How we bill"); "How we work" promises on `people.html`.
- [x] Insights/guides: `guides.html` (one feature, five short guides, all with bylines).
- [x] Contact and book a consultation: `contact.html` (both offices, form) and `book.html` (four parts to a confirmation).
- [x] Complaints: `complaints.html` (how, timings, Legal Ombudsman, regulator).
- [x] Regulator and registration number: footer of every page and `complaints.html#c-reg`, marked as a sample placeholder.
- [x] Fee basis and free first call: header ears, home, every practice chapter, `fees.html`.
- [x] Confidentiality note on forms: beside the booking form and the message form.
- [x] Disclaimer, not legal advice: sample bar and footer of every page, and under the guides.
- [x] General list: privacy and cookies, terms (with the cancellation rule at `terms.html#call`), 404 in the site's look; tel:/mailto:/map links; one header and footer, current page marked; title, description, lang, favicon, OG, canonical, skip link and one h1 per page; 390px with a thumb bar; keyboard; reduced motion.

## What I found, and what I did
1. **Motion was missing on seven of eleven pages** (only home, fees, people and book moved). Added one shared, quiet habit: as you finish a section, a blue-black rule is drawn along its closing line, like an editor ruling off a column; contents lists mark the section you are in and fill its dotted leader as you read; the "30 min" figure counts up on arrival; the Contact plans draw the walk from station or bus stop to the door. All scroll-led, set for the current position on load, end states with reduced motion. Fixed.
2. **Two numbering systems clashed on the front page** (§1 "The firm" beside §1 "Family & divorce"). § now means a practice area everywhere; front-page sections use Roman numerals (I to VI). Fixed.
3. **Booking offered days the offices are closed** (it would have offered Mon 28 Dec). Days now skip 25 Dec to 1 Jan, weekends and bank holidays, and Elmstow's Mondays. Fixed.
4. Book page said "the steps on the left", but on a phone they sit under the form. Re-worded to "beside the form". Fixed.
5. The 404 page was not linked from anywhere; added a small line in the footer's small print. Fixed.
6. Page-head rules were partly drawn on load at phone height, which read as a mistake. The pen now only rules off content sections. Fixed.
7. Hover lifts on notices and guides, leaders that fill on hover, and links that nudge: small signs of life on pointer and tap. Added.

## Looked at and kept
- First screens: each page opens with a kicker, a headline that answers the visitor's question and the booking action in the header (and thumb bar on phones). Kept.
- Type: Instrument Serif headlines, Fraunces reading text at 17.5px, Space Grotesk only in small capitals; scale 1.25; measure 60 to 72 characters in the columns. Kept.
- Colour: newsprint, ink and one blue-black accent for actions and the editor's rules; body text well above 4.5:1. Kept.
- Pieces: four, each altered (clause corrected like a proof, price ladder as a moving-home ledger, festival A to Z as fourteen solicitors by area, booking steps for a law firm). Each earns its place; every other section is plain on purpose.
- Phone: masthead drops the dateline and the ears; the booking form comes before its steps so the action is first. Kept.
- No photos on purpose: the art direction is typographic, plus drawn street plans; a real firm could add one set of portraits to People.
- Still a risk of looking generic: the notices strip is the most "card-like" block; it stays ruled and boxed like a paper's classifieds rather than floating cards.

## Judge's points and fixes (after the contest win)
1. Consent line broke into columns on phones: the label text now sits in one wrapper, so it reads as one line at 390px.
2. Masthead too tall on desktop: smaller title, tighter rules and padding; the headline starts about 370px down and the booking button is on the first screen at 1440x900.
3. Small capitals hard to read: labels 13px in a darker ink (#38342d), "required" 12.5px, footer labels lighter on the ink footer.
4. "Sir," in the client notes became "Dear Ashcombe & Rye,".
5. The phone menu button says "Menu".
6. Accessibility and Cookies have their own pages, linked from every footer.
7. The moving-home calculator keeps the price slider and the running total pinned at the top on phones while you drag.
8. Lighter wording: "In this edition" became "What we help with", "Letters" became "In their words", and the 404 page says "We can't find that page."
Checks after the fixes: 13 pages reached, 681 links, both forms empty and filled at 1440 and 390, every page still without input, no sideways scroll, no console errors, reduced motion, typecheck and loader.
