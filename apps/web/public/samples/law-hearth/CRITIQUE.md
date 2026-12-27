# Critique: Ashcombe & Rye (law-hearth, warm and personal)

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
- [x] Confidentiality note on forms: lock note above "Check my booking"; the home note says nothing written leaves the page.
- [x] Not legal advice: sample note on every page, guides intro, footer, the home note.
- [x] Privacy and cookies `privacy.html`, terms `terms.html`, 404 `404.html` (linked from the footer so it is reachable).
- [x] Contact details, hours, holidays, transport, parking, accessibility on `contact.html`; the same addresses, phones, email and hours in every footer.
- [x] Head: own title, description, lang, favicon, OG, canonical and skip link on all 10 pages; one h1 each.

## What I found and fixed (this pass)
1. **Sideways scroll on every phone page** (the header's "Solicitors · Kestlebury & Fernley" line pushed Menu 22px off screen). Fixed: the place names hide under 520px and the header gap tightens. Now no page scrolls sideways at 390px.
2. **Motion missing on half the pages** (help, guides, complaints, privacy, terms, 404 were still). Added one shared, scroll-linked layer: the line drawings draw stroke by stroke as they are scrolled to and their colour washes in (and undraw going back); numbered steps (free call, complaint steps, guide key points) fill as they pass the reading line; the side index on fees, privacy, terms and complaints marks the part being read; cards lift a little under a pointer. Nothing plays by itself (two shots 2 s apart are identical on every page) and reduced motion shows the end state.
3. **Booking offered days the offices are closed** (29 to 31 December, while the contact page says closed 25 December to 1 January). Fixed: the day picker skips the Christmas closure and the hint says so.
4. Confirmation panel landed under the sticky header and step strip on phones: added scroll margins so "Booked" and the reference are in view.
5. 404 page had no side margins (the grid rule overrode the wrap padding) and the lede touched the headline: fixed both; the hover nudge moves only the arrow so the rows keep their layout.
6. Translucent sticky header let headings show through while scrolling: made it solid.
7. Fee strips on What we help with: the small caption under each fee wrapped with doubled line height; it is now a block with its own leading.

## Design review
- First screens: every page opens with a label, a serif headline with one heather italic word, a plain lede and one action. Home leads with reassurance ("you don't have to sort it out alone") before any list of services, which is the point of this variant.
- Hierarchy: headline, then the drawing, then the button; squinting holds. The accent is used only for actions, current-page marks and the italic word.
- Type: Fraunces for reading as well as headings sets this apart from the two other law samples (sans reading text); Inter Tight only for labels and controls. Scale 1.25 from 18px. Lines kept near 62ch.
- Colour and contrast (after the move to sage): body text 11.6:1 or more, muted text 6.6:1 on the deeper sage band, 7.4:1 on the page and 8.2:1 on cards, heather 7.1:1 or more, white on heather 9.3:1, footer text 8.4:1 or more on forest green. A rendered scan of every page finds nothing under 6.6:1.
- Pieces earn their place: the note to Bea answers "who would I talk to, when, and what does it cost?" from the visitor's own lines; the counted sentence makes 14 people findable; the money letter answers worries in writing and works out payments; the booking steps take fear out of the form. Every other section is plain on purpose.
- Phone: rebuilt rather than shrunk (chapter pebbles become a small drawing beside the names, the booking steps become a sticky strip, fee index becomes pills, the letter's margin questions sit above their lines), and a bottom bar keeps Book a free call and Call us in thumb reach.
- Not generic: our own drawings in one line style with an apricot wash on sage, armchairs, a teapot and a teacup mark instead of gavels and columns, a note to Bea as the way in, fees as a letter, the voicemail-safety question.

## Kept, and why
- The footer link to the 404 page is a little unusual for a real firm; kept so the sample's not-found page is reachable from the site.
- Testimonials and figures are labelled as sample figures rather than removed: a real firm's site needs proof in that place.

## Judge's conditions and what changed (law-hearth, second law variant)
The blind judge placed this entry second and allowed it live on condition it stops mirroring two library demos. Renamed from law-entry-c to law-hearth.
1. **Home panel copied Window match** (chips, answer panel, live swap). Replaced by a note to Bea: a lined note the visitor completes ("This is about" from a plain list, their own words, how soon, what they want most), with no answer while they write. Folding it (a tap) opens a "what would happen next" card: a dashed path of four stops (today, who rings and how soon, what the call starts with, the fixed price) quoting their own words. No chips, no live underlining, no swapping card. Checked against /demos/window-match.html side by side; empty and filled runs at 1440 and 390 (empty shows a message by the first line and focuses it; filled opens the card and focuses its heading).
2. **Arched-window look.** Removed every arch: the hero and 404 windows are now tall sash windows with tied-back curtains, the drawing frames are sage pebbles with a loose pencil ring, the doorway logo is now a teacup mark (favicon too), and the house and office doors are flat-topped. A search of all paths finds no arched frames left.
3. **Fees mirrored Trail questions.** Replaced by a letter about money: letterhead, "Dear you,", each worry a line of the letter with the question in the margin, any number open, a payment worker inside "When do I pay?" (fee, VAT, total, then thirds, once on completion or paid by the employer), Bea's drawn signature and a P.S. with the booking button. No dotted trail, no waypoints, no one-at-a-time rule. Checked against /demos/trail-questions.html.
4. **Cream base shared with the winner.** Moved to soft sage (#eaefe6 page, #dce5d6 bands, #f8faf5 cards, #222821 ink, #444f42 muted, forest #24302a footer); heather kept as the one accent. Contrast as above.
5. **Credits.** Window match and Trail questions credits removed from every footer and from sample.json; a footer line now says the drawings, the mark, the note and the letter are our own design. pieces_used is counted-sentence and what-happens-next.
Also found and fixed while re-checking: the new home form first shared the id "note" with the booking form's message box, which stopped the booking script on the contact page; renamed to bea-note, and the booking run passes again.

