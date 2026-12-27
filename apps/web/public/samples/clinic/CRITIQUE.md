# Critique: Hollis Lane Family Clinic (sample)

Read as a demanding senior designer after the first build, at 1440 px and 390 px.

1. **First screen.** The promise and "Book an appointment" are clear, but the headline broke as "Unhurried care / for the whole / family.", leaving one word alone. *Fixed:* set on two deliberate lines ("Unhurried care for / the whole family."), free wrapping on phones.
2. **Phone reading order.** The door drawing came before the headline, so the first phone screen was a picture. *Fixed:* words first, a smaller drawing after the buttons.
3. **Fees.** The "what it includes" column was squeezed into two-line wraps. *Fixed:* narrower heading column, wider table; most rows now read on one line.
4. **Booking form.** It is taller than the steps, so the steps scrolled away while the visitor filled in the form, which breaks the point of the piece. *Fixed:* the steps column is pinned beside the form on desktop. A wrapping label ("Who would you like to see?") misaligned two fields. *Fixed:* shorter label.
5. **Team on phones.** Eleven tall cards made a very long column. *Fixed:* compact rows (initials, name, role, room, days).
6. **Questions.** One narrow column left half the desktop empty. *Fixed:* heading pinned on the left, questions on the right. The thread's fill overshot while an answer closed. *Fixed:* it now follows the layout while answers open and close.
7. **Options list.** The "who would you like" list read "Dr Esther Quaye (gp and clinic lead)". *Fixed:* names only.
8. **Does each piece earn its place?** Team (day filter answers "who is in on Tuesday"), Book (steps beside the form) and Questions (worries in order) each answer a real question. Fees and Visit stay plain on purpose.
9. **Colour and contrast.** One blue for every action, apricot only in drawings and small marks; muted text passes AA on both paper tones. *Kept:* absent weekdays on cards are deliberately faint; the card's label reads the days out for screen readers.
10. **Still generic.** Rounded pill buttons and an eyebrow dot are common clinic patterns. *Kept:* they read as friendly and are cheap to restyle; the drawn front door, serif fees and the day filter carry the character.

## Completeness check (Dec 27)

**Decision on pages:** a small family clinic with eleven people, one fee table and one address is honestly covered by one page (fees, team, booking, questions, visit), so it stays single-page. It gains only the pages every clinic needs: privacy, terms and a 404.

**Missing before:**
- No email address, no postcode, and the phone number was not a link.
- No privacy and cookies page, no terms or cancellation page, no 404.
- Booking: day chips Mon to Sat and a part of the day, no real date or time; the only check was name and mobile; sending changed the button label and one line, with no reference or summary of what was asked.
- Footer: no hours, no quick links, no policy links. Head: no favicon, no Open Graph tags, a meta description that did not say what the clinic offers.

**Added:**
- `privacy.html`, `terms.html` (with a `#cancelling` section the form and fee table link to) and `404.html` ("Wrong door", the drawn front door numbered 404, root paths so it works anywhere), all in the same header, pointing back to the home page sections.
- Booking: "First free" or one of the next seven open days, then that day's times with booked ones struck through; video appointments offer weekday evening times and no Saturdays. Optional email, a tick for the cancellation rules and privacy notice, plain checks beside each field. Sending ticks steps 1 and 2 as before and the slip turns into a confirmation: reference, appointment, for whom, with whom, day and time, fee, number to text, three next steps (video gets its own last step), a clear sample notice, "Make another request" and "How to find us".
- Visit: address with postcode, tappable phone, mailto email. Footer in four columns: clinic details with a booking button, hours, links to every section, policies and a "sample: no real social accounts" note, then the emergency line, credits and the sample notice. Favicon and Open Graph tags on every page; the logo marks the current page.

**Checked:** 4 pages at 1440 and 390, 104 internal links, 0 dead, no `href="#"`, no sideways scroll, no console errors, no outside requests; the booking runs from empty (errors) through a date and time to the confirmation and back, also when started from a team member's "Book with" button.
