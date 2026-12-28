# Critique: Marlowe & Finch, the salon after dark (salon-evening)

## Salon checklist (premiumSiteChecklist.ts, field "salon")
- [x] Home: index.html (promise, Book, mirror story, from-prices).
- [x] Services and prices: services.html, every service with time and price at Stylist/Senior/Master (barber flat), Book per row.
- [x] Team with specialties: team.html, 11 people, tags, days, "Good with" filter, Book with <name>.
- [x] Book (service → stylist → date/time → details → confirm): book.html, live summary with price, length, deposit; confirmation with reference, what happens next, cancellation rule.
- [x] Gallery: lookbook.html, eight drawn looks with stylist, time and price.
- [x] Visit/contact: visit.html, drawn map, directions, parking, access, hours (today marked), tel/mailto, message form to a confirmation.
- [x] Policies (cancellation, late, patch test): policies.html, plus booking terms and vouchers; privacy.html; 404.html.
- [x] Price from/to and duration: price tables and the level switch; from-prices on home.
- [x] New client and consultation notes: home "First time?", services "New to us?", policies #new-clients, free colour consultation in booking.
- [x] Deposit and cancellation window: 20% over £100, 48 hours; services, booking summary, confirmation, policies.
- [x] Gift cards: vouchers.html to a confirmation with a code.
- [x] Aftercare: services "Before you book" and home step four.

## Critique (first look, then fixes)
1. Signature: the scroll mirror carries "arrive as you are, leave seen"; first pass had a hard horizontal cut with no cue and a near-invisible "before" hair. Fixed: a brass polishing line rides the clip edge (measured from the hair's own box), the before hair is lighter with loose dashed strands.
2. Booked colour could be chosen for tomorrow, breaking the 48-hour patch test. Fixed: colour services strike out the next two days and say why.
3. Confirmations did not show: author `display:grid` beat the `hidden` attribute. Fixed with a global `[hidden]{display:none!important}`; confirmations now scroll into view below the sticky header.
4. Reveals of content already on screen faded in after load (two shots differed). Fixed: in-view items get their end state with no transition.
5. Price tables had different column widths per group. Fixed with a fixed layout on desktop; on phones each row is name, time, price, Book.
6. 390px: the rule checkbox split its sentence into columns; fixed by wrapping the text. Stylist cards were tall; now the oval sits beside the name.
7. Book and vouchers heads were too tall for task pages; shortened so the form starts sooner.
8. Sample-note paragraph left a strip of margin above the header; removed.
9. Contrast: cream #f3e9dc on #1d1424 ≈ 14:1, muted #cbbcae ≈ 9:1, brass #dcae63 ≈ 8.5:1, ink on brass buttons ≈ 9:1. Unread journey steps are dimmed to .62, still above 4.5:1.
10. Consistency: one header, footer, stylesheet and motion.js; every page ends on Book (closing band) except task pages, whose own form is the action.
11. Kept: lookbook drawings are simple flat shapes; richer hair rendering would help but time was short. Lookbook frames all start with the same default light spot until the pointer moves.
12. The dashed car-park route turned solid while drawing; it now keeps its dashes and fades in after the station route has drawn halfway.
13. Generic risk: the price tables and forms are deliberately plain; character comes from the mirror, brass light and type.
14. Piece: still-life-light gave only the "pointer is the lamp" idea; no canvas, objects or shadows remain, so credit says idea only.
15. A sample review guessed a pronoun for a stylist; reworded to "before we started".
16. The hero mirror light was faint; stronger, and the mirror now turns a few degrees toward the pointer (off with reduced motion). On phones the sticky journey mirror is smaller so the step text stays readable.

## Checks run
Link checker (10 pages, 368 links, all 200, all #ids present), form runs (book, voucher, message: empty → errors by fields with focus on the first; filled → confirmation that matches the choices), motion run at 1440 and 390 (no reveal left hidden; reduced motion hides nothing), stillness (two shots 2 s apart identical on every page), no console errors, no outside requests, no sideways scroll, loader lists the sample with no errors, typecheck and 138 unit tests pass.

## Judge's points and fixes

The salon contest judge placed this entry second and asked for four fixes before it goes live as the second salon variant (renamed from salon-entry-d to salon-evening).

1. **Contrast of dimmed and helper text.** Inactive scroll-story steps no longer fade by opacity: headings are #d9ccbe (11.3:1 on #1d1424) and body #b9aa9b (7.9:1). "Move or tap: the light is yours", booking hints, footer credits and the live lines are #d9ccbe (10.4 to 12.0:1 on the three dark grounds). Struck-out booking days and times keep full colour #b9aa9b (7.2:1 on the card) with a dashed border and a line through, instead of 35% opacity (was 2.3:1). Stylists stepped back by the filter keep 78% opacity plus grey and a dashed edge (above 6:1), not 32%.
2. **Team portraits.** The monogram ovals are replaced by small lamp-lit brass arch portraits, drawn in our own SVG, one per stylist with different hair and skin: short crop, high bun, red bob with fringe, big curls, fade and beard, natural puff, black blunt bob, tousled crop, long waves, honey balayage, salt-and-pepper short with beard. Faceless, like the lookbook drawings.
3. **Phone first screen.** At 390x844 the hero mirror now sits beside the intro text (124px wide) under the headline, so the signature piece shows without scrolling; buttons stay in the first screen.
4. **Default level on prices.** A boxed line above the switch says prices are for a Senior stylist, the middle level shown first, Stylist lower, Master higher; every price column head reads "Price · Senior" and changes with the switch, and the live line says "(the default)" for Senior.

Re-checked after the fixes: link check from the home page reaches all 10 pages, 368 links, 0 bad; booking empty (8 errors, focus to the first) and filled to confirmation at 1440 and 390; voucher and message forms to confirmation; no console errors or sideways scroll at 390; no movement between two shots 2 s apart after 1.5 s on every page; reduced motion hides nothing.
