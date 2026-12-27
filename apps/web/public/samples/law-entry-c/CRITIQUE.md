# Critique: Ashcombe & Rye (law-entry-c, warm and personal)

Purpose sentence: this site is for someone frightened at a big moment (a separation, a death, a first home, a dismissal), to make them feel kind people in a calm room will listen, so they book a free first call.

## Completeness (law field checklist)
- [x] Home: `index.html`. Practice areas: one chapter each on `help.html` (#family, #homes, #wills, #work, #business).
- [x] People with admissions: `people.html`, all 14, admission year on every card; note that a real firm links each to the regulator's register.
- [x] Fees and how we work: `fees.html` (every fee with and without VAT, estimates, hourly rates, promises), `terms.html`.
- [x] Insights/guides: `guides.html`, six guides with author, reading time, last-checked date.
- [x] Contact and book a consultation: `contact.html#book`, 3 steps, check, confirmation with reference, who calls, cancellation rule, "this is a sample".
- [x] Complaints: `complaints.html` (steps with time limits, Legal Ombudsman, SRA).
- [x] Regulator and number: footer "Good to know" on every page, marked as a made-up sample number.
- [x] Fee basis and free first call: hero, home area rows, fees page, every closing band.
- [x] Confidentiality note on forms: lock note above "Check my booking"; the home text box says nothing typed leaves the page.
- [x] Not legal advice: sample note on every page, guides intro, footer, the home signpost.
- [x] Privacy and cookies `privacy.html`, terms `terms.html`, 404 `404.html` (linked from the footer so it is reachable).
- [x] Contact details, hours, holidays, transport, parking, accessibility on `contact.html`; the same addresses, phones, email and hours in every footer.
- [x] Head: own title, description, lang, favicon, OG, canonical and skip link on all 10 pages; one h1 each.

## What I found and fixed (this pass)
1. **Sideways scroll on every phone page** (the header's "Solicitors · Kestlebury & Fernley" line pushed Menu 22px off screen). Fixed: the place names hide under 520px and the header gap tightens. Now no page scrolls sideways at 390px.
2. **Motion missing on half the pages** (help, guides, complaints, privacy, terms, 404 were still). Added one shared, scroll-linked layer: the line drawings draw stroke by stroke as they are scrolled to and their colour washes in (and undraw going back); numbered steps (free call, complaint steps, guide key points) fill as they pass the reading line; the side index on fees, privacy, terms and complaints marks the part being read; cards lift a little under a pointer. Nothing plays by itself (two shots 2 s apart are identical on every page) and reduced motion shows the end state.
3. **Booking offered days the offices are closed** (29 to 31 December, while the contact page says closed 25 December to 1 January). Fixed: the day picker skips the Christmas closure and the hint says so.
4. Confirmation panel landed under the sticky header and step strip on phones: added scroll margins so "Booked" and the reference are in view.
5. 404 page had no side margins (the grid rule overrode the wrap padding) and the lede touched the headline: fixed both; the hover nudge moves only the arrow so the rows keep their layout.
6. Translucent sticky header let headings show through while scrolling: made it solid paper.
7. Fee strips on What we help with: the small caption under each fee wrapped with doubled line height; it is now a block with its own leading.

## Design review
- First screens: every page opens with a label, a serif headline with one heather italic word, a plain lede and one action. Home leads with reassurance ("you don't have to sort it out alone") before any list of services, which is the point of this variant.
- Hierarchy: headline, then the drawing, then the button; squinting holds. The accent is used only for actions, current-page marks and the italic word.
- Type: Fraunces for reading as well as headings sets this apart from the two other law samples (sans reading text); Inter Tight only for labels and controls. Scale 1.25 from 18px. Lines kept near 62ch.
- Colour and contrast: muted text 5.2:1 on oat and 5.8:1 on paper, heather 7.4:1 or more, white on heather 9.3:1.
- Pieces earn their place: the home matcher answers "is this for me and what does it cost?" in the visitor's own words; the counted sentence makes 14 people findable; the money trail orders worries; the booking steps take fear out of the form. Every other section is plain on purpose.
- Phone: rebuilt rather than shrunk (chapter arches become a small drawing beside the names, the booking steps become a sticky strip, fee index becomes pills), and a bottom bar keeps Book a free call and Call us in thumb reach.
- Not generic: our own drawings in one line style with an apricot wash, armchairs and a teapot instead of gavels and columns, the voicemail-safety question, Bea who answers the phone.

## Kept, and why
- The footer link to the 404 page is a little unusual for a real firm; kept so the sample's not-found page is reachable from the site.
- Testimonials and figures are labelled as sample figures rather than removed: a real firm's site needs proof in that place.
