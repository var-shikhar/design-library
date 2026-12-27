# Critique: Kerne Hollis (architecture studio sample)

First build, judged as a demanding senior designer, then fixed.

1. **First screen.** The headline ran to four lines and the drawing, the studio's real proof, sat fully below the fold, leaving an empty right half. *Fixed:* shorter three-line headline, a one-line lede that names the practice, less top padding and a tighter drawing frame, so the section drawing starts inside the first screen.
2. **Start a project lost its point.** The stages sat above a one-column form, so on a laptop they scrolled away while you filled in the note and the "field lights its stage" link was never seen; the span marker over the scale bar was a 3px hairline. *Fixed:* the note is two columns so stages and note share one screen at 1440x900; the span marker is a 6px oxide bar.
3. **Honest numbers.** Stage 01 said "2 days" while the scale bar counts weeks. *Fixed:* "this week". The sent message no longer wraps and shifts the strip.
4. **Drawings.** The interior's scale figure was far too big and covered the window; the site plan's labels collided with the building and the station marker. *Fixed:* figure resized and moved, labels re-placed, street widened.
5. **Phone.** The section drawing's labels shrank to about 4px. *Fixed:* on phones the labels show values only, at a readable size.
6. **Rhythm.** 160px section padding plus large heading gaps felt sparse rather than generous, with a dead band under the address. *Fixed:* one smaller section step; tighter bottom on the last section; the footer rule now aligns with the grid.
7. **Hierarchy.** Kept: Start a project is ink in a grey nav and a solid button in the opening; one solid button per screen is enough.
8. **Pieces earn their place?** Focus ladder: yes, one project at a time suits a portfolio, and the index list answers "I want to scan". What happens next: yes, it answers "what happens after I write". Press-kit mark: optional, kept because architects are written about, and it is quiet and has a visible button.
9. **Still generic.** Chip radios and arrow text links are familiar patterns; kept on purpose, a calm site should not invent new form controls. The fees and team tables share one ruled style; kept for consistency.
10. **Contrast.** Graphite #57564f on paper is about 6.5:1 and the oxide about 6.1:1; placeholders are lighter but are never the only label.

## Completeness check (Dec 27)

Audited against what a small architecture practice's site needs. An architect's site is its portfolio, and one page could only show each project as a caption, so the work now has its own page; the rest still fits the editorial home page.

**Missing before:**
- No page that writes up the projects (client, brief, what was done, materials, team): seven captions were the whole portfolio, and no list of other work.
- No privacy and cookies page, no terms of appointment (feasibility fee, cancelling, copyright of drawings), no 404 page.
- The note checked only that two fields were filled (any text passed as "email or phone") and confirmed with one status line; nothing showed what was sent or who would reply.
- Phone and email were plain text; no directions, parking or full access notes.
- Footer had no hours, phone, email, quick links, legal links or social link.
- No favicon, no Open Graph tags, a generic meta description, nothing marked as the current page.

**Added:**
- `projects.html`: a jump list, seven case studies (client, the brief, what we did, materials, place, year, type, build cost, team, of note) each with its own drawing from the same code as the home page, held beside the text on desktop; an archive of ten more projects; a closing Start a project link. The focus ladder's caption now links to the project's write-up, and a link under the index opens the page.
- `privacy.html`, `terms.html` (first conversation, feasibility study with its refund rule, full service, paying and the bank-details warning, cancelling, drawings and copyright, insurance, ending, complaints) and `404.html`, on the same twelve-column grid with a ruled contents list.
- The note: name required, and the contact must be a full email address or a phone number; sending shows the note as the studio will read it, who replies and how (by email or phone, at the site named), the sample notice and "Write another note". The programme strip still lights stage 02.
- Visit details: phone and email as links, getting here (station, yard parking), access (step-free yard, lift, accessible toilet), anchored as `#visit`.
- Footer on every page: address, phone, email, hours; studio links; privacy, terms, visiting; Instagram (leads to the sample note); the press kit; credits; a line for registration and insurer.
- Favicon (the mark, with its arc in oxide), Open Graph title and description, theme colour, a fuller meta description, nav with Projects and the current page marked. One `main.js` serves every page; each part runs only where its markup exists.

**Checked:** link checker on all five pages (no dead links, no `href="#"`), the note run to its confirmation at 1440 and 390 px, the press kit on a reading page, no console errors, no outside requests, no sideways scroll. Nothing new moves on load or on scroll.
