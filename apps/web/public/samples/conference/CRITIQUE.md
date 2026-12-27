# Critique: Shade 27 (sample)

Read as a demanding senior designer after the first build, at 1440 px and 390 px.

1. **First screen.** Date and place come first, then one sentence and two actions; the street drawing states the theme without a word. A class name clash turned the highlighted programme row's text terracotta. *Fixed:* renamed, so the highlight is only a soft wash.
2. **Phone header line.** "Thursday 10 June 2027 — Weavers' Hall" wrapped with the dash at the start of the second line. *Fixed:* two plain lines on phones.
3. **Speakers.** The strand hover did nothing in testing because the page was still scrolling smoothly. *Fixed:* tests scroll instantly; hover and focus now dim the other strands. The talk time on each row had no label for screen readers. *Fixed:* "Talk at" added off-screen.
4. **Programme rhythm.** Breaks were only lighter text and read close to talks. *Fixed:* breaks carry a faint hatch, the same shade hatch as the hero, so rest periods look like shade.
5. **Tickets.** "Choose Standard" was wider than the other buttons, so the column looked ragged. *Fixed:* every button reads "Choose" with the ticket name off-screen.
6. **Venue.** The distance rows put the label in the wrong grid cell, and the hall's name overflowed its block on the plan. *Fixed:* explicit columns; the name set on two lines.
7. **Spacing.** Tickets and Venue share a background, so their two section paddings made a large dead gap. *Fixed:* shorter tickets bottom padding and a hairline above Venue.
8. **Does each piece earn its place?** Strands (who is on which theme), Day spine (the day at a glance, part names pinned) and Distance card (how far from where I arrive) each answer a real question. Hero and Tickets stay plain.
9. **Type and colour.** Space Grotesk for names, times and labels and Inter Tight for reading keep one voice; four strand colours appear only as small marks and pass AA as text.
10. **Still generic.** Square black buttons and a grotesk headline are a common conference look. *Kept:* the shade hatch, the terracotta sun and the drawn plan give it its own identity without adding motion.

## Completeness check (Dec 27)

Audited against what a real one-day professional conference needs on its site.

**Missing before**
- One page only. Ticket "Choose" buttons only printed "not on sale": no registration, no attendee details, no invoice option.
- No travel or hotel information beyond the walking plan, no FAQ, no way to contact the organisers, no email or phone.
- No code of conduct, privacy page, ticket terms or 404 page; no favicon or Open Graph tags.

**Added**
- tickets.html: registration in three steps (ticket cards and quantity, hidden for the Team ticket; name, email, organisation when the ticket or invoice needs it, lunch, card or invoice with PO number, access needs; review with a tick for terms and code of conduct) and a confirmation with a reference, what happens next and "no ticket booked, nothing charged". The home page's Choose links open it with that ticket picked.
- travel.html: train, tram, bike and car (matching the drawn plan's distances), three hotels with a held rate and code, and a full access list.
- faq.html: eight answers (one opens from the address, e.g. #invoice) and a contact form with topics (tickets, access, speaking, partnering, press), validated, with a confirmation.
- code-of-conduct.html (with how to report a problem), privacy.html (photos, cookies, and the "no real accounts" note the newsletter link points to), terms.html (refunds, transfers, invoices, changes), 404.html.
- Every page: header with real pages and the current page marked, favicon, Open Graph tags, and one footer with date, venue, email, phone, every page, the small print, design credits and the sample notice. The home page's scroll marker now follows only its own sections.
- Checked: 8 pages, 242 links, no dead links or anchors, no console errors, no outside requests, no sideways scroll at 390 px; registration and contact run to their confirmations at 1440 and 390 px.
