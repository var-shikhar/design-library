# Critique: Linden Row Employment Law (multi-page sample)

Read as a demanding senior designer after the first build, page by page at 1440 px and 390 px, then fixed and read again.

1. **Contact, first screen.** A two-line headline and a long lede pushed the form below the fold, on the one page whose job is the form. *Fixed:* a one-line headline, a one-line lede and no section break, so the form starts in the first screen.
2. **Insights, first screen.** Same fault: a three-line headline hid the Briefing. *Fixed:* "Short notes, written to be read." on one line; the masthead and the first notes now show at 1440x900.
3. **Home, the side switch.** The heading ran to three lines ("Tell us which side you are on, and we will show you…"). *Fixed:* "Which side of the desk are you on?", the firm's own phrase, two lines.
4. **Home, proof.** "9 people" was a fact, not proof. *Fixed:* an average settlement improvement, beside the review score and the agreements count.
5. **Art direction.** The lime tree beside the townhouse was a cluster of circles that read as bubbles. *Fixed:* one crown outline with a few leaf marks, in the same 1.3px ink as the house. On phones the drawing is smaller and comes after the buttons, and its tiny caption is hidden.
6. **Closing band.** The "Next step" label sat at the bottom of its row and the rule above the footer ran past the grid. *Fixed:* label aligned to the headline, rule inset to the content edge.
7. **People.** Tags ran inline after short roles ("Partner FOR EMPLOYERS") and the 4:5 monogram tiles made three tall rows. *Fixed:* role and tag on their own lines; 5:4 tiles; shorter, even subtitles on the side tiles. On phones the grid becomes compact rows.
8. **Visiting us plan.** Labels were about 5px on a phone, "Linden Row" collided with a tree and the tram stop's start ring covered its pill. *Fixed:* labels grow to a readable size under 640px (the passage label hides), the route line thickens, trees and the ring moved.
9. **Briefing time line.** Its labels were 6px. *Fixed:* a narrower drawing with two labels per row at about 10px.
10. **Advice on phones.** The margin index was hidden, leaving a 12,000px page with no way to jump. *Fixed:* the index sits at the top as a plain list. The dash markers also rendered at two weights; now one.
11. **Type and rhythm.** One scale (1.25 from 17px), one sans for headings and reading, serif only for figures, quotes and one italic phrase per page headline, Space Grotesk only for margin labels. *Kept:* the italic phrase repeats on every page; it is the site's one signature and stays short.
12. **Colour and contrast.** Ink 15:1, muted 6.3:1, claret 8.6:1 on paper; claret marks actions, tags and fees and little else. *Kept:* the side-note and time-limit tints are the only coloured fields.
13. **Does each piece earn its place?** Who's in which room answers "who would look after me on my side"; the Briefing's sort and unfolding numbers make nine notes skimmable; the distance card answers "how do I get there step-free". Fees, advice and the form stay plain on purpose.
14. **Motion.** Only answers: a tab swap, a re-flowing grid, a sliding sort, an unfolding note, a drawn route, and rules that draw only if they first enter by scrolling. Two shots 2 s apart are identical on every page; reduced motion shows end states.
15. **Still generic.** Pill chips and bordered tiles are familiar controls. *Kept:* a calm legal site should not invent new controls; the margin-note grid, the townhouse drawing and the Briefing carry the character.
16. **Visiting us breaks the margin grid** (its label sits in the left column, not the margin). *Kept:* the plan needs the width.

## Completeness check (Dec 27)

Audited against what a real employment law firm's site needs, page by page.

**Missing before:**
- No privacy and cookies page, no terms of business, no complaints procedure and no 404 page.
- Booking had no day or time choice and no summary: one click showed a one-line "nothing was sent".
- No way to get the Briefing by email, though the firm writes a newsletter.
- Footer differed between pages (the contact page had no logo), had no email, no legal links, no access link and no social link.
- No favicon and no Open Graph title or description on any page.
- The visiting-us section had no anchor, so nothing could link to the access details.

**Added:**
- `privacy.html` (who looks after data, what is collected, why, how long, who sees it, rights, cookies: none set, social media: no real account), `terms.html` (free call, fees and paying, moving or cancelling, the 14-day right to cancel, ending the work, your file, complaints in three steps), `404.html` (five places most people want, in the site's style). Both reading pages use the margin grid with a contents list.
- A three-step booking: details plus phone or video, one of the next five working days (weekends, Christmas, Boxing Day and New Year's Day skipped, with weekday substitutes) and a three-hour window; a summary to check or change, with a same-day note when the time limit is close; a confirmation with a reference, the call window, what happens next, how to move it and the sample notice. Inline errors for a missing name, phone, email or day, and a malformed email.
- A monthly Briefing sign-up on the insights page (notes for employees, employers or both) with its own confirmation.
- One footer on all nine pages: address, phone, email, hours, interpreters, the six pages, privacy, terms, complaints, visiting and access, LinkedIn (leads to the sample note), design credits and a line where a real firm names its regulator. The current page is underlined in the footer too.
- Favicon (the linden leaf as an inline SVG), Open Graph title and description, and theme colour on every page.

**Checked:** link checker on all nine pages (no dead links, no `href="#"`), both forms run to their confirmations at 1440 and 390 px, no console errors, no outside requests, no sideways scroll.
