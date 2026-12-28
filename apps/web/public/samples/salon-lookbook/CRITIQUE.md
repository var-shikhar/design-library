# Critique: Marlowe & Finch, hair (editorial fashion lookbook)

Judged as a demanding senior designer at 1440x900 and 390x844, then fixed.

1. **Signature moment.** The idea is transformation: on Home, scrolling cuts a drawn head's long hair to a jaw-length bob, a vermilion blade travels up, a ruler counts 0 to 14 cm and CHANGED rises letter by letter, with Before / The talk / After marking in turn. First build: CHANGED ran off the right edge and later overlapped the kicker. *Fixed:* type sized to 10.6vw with room above. On phones the three captions stacked below the fold. *Fixed:* only the current caption shows once JS runs (all three show without JS).
2. **Sticky broke everywhere.** `overflow-x:hidden` on body made body the scroller, so the header, the feature, the jump bar and the booking summary stopped sticking. *Fixed:* overflow clipped on html only; all sticky parts re-checked by screenshot.
3. **Cover.** The SEEN. headline's min-content squeezed the drawing to 100px. *Fixed:* the headline spans both columns over a large drawing with a vermilion square. At 390px SEEN. overflowed. *Fixed:* 19.5vw, and the long-name logo text hides below 520px so Book stays in view.
4. **Lookbook.** Heads 3 to 6 never drew themselves because they arrive by a sideways transform. *Fixed:* the scroll handler reveals each as it crosses 85% of the width. The coil drawing read as a spotted egg. *Fixed:* curls are now short wave lines.
5. **Contents list.** TREATMENTS collided with its description. *Fixed:* columns rebalanced and the word one step smaller.
6. **Phone text.** Page titles in Syne 800 overflowed at 390px (CORDWAINER). *Fixed:* titles 10.5vw and the visit title is now Find us. The price table becomes labelled three-price rows; filter chips scroll sideways inside their own strip; Book links are 44px tall.
7. **Completeness additions:** canonical link and Open Graph image on every page, address linked to a map search, holiday hours, a hearing loop and quiet appointments, an Accessibility link in the footer, aftercare, the consultation and bridal deposit stated on the price page, and a line saying which fields are needed.
8. **Do the pieces earn their place?** Oversize claim: yes, rebuilt as the cut (letters, ruler and drawing all mean something for a salon). Strands: yes, one honest list where the right people stay in ink suits choosing a stylist; the spines, alphabet and pinned key are gone. Everything else is plain on purpose.
9. **Tone.** The magazine voice stops at the forms: booking, vouchers and prices are still, black on white, 16-17px, with errors by each field.
10. **Contrast.** Ink on paper 17:1; muted text #555 on paper 6.9:1; small vermilion text uses #c4260a (5.3:1 on paper); the bright #ff3b1f is only for shapes, rules, large numbers and the button fill (ink text on it, 5.3:1).
11. **Kept / still open.** On phones the full booking summary sits after the form; a sticky ink bar at the bottom carries the price, service, day and time while you choose (added after this critique). Two shots 2 s apart are identical once fonts and first paint settle (about 1 s after load); before that Chromium re-rasterises the large type once. The drawn heads share one profile, which reads as a house style but limits variety.

## Completeness (salon checklist)
- Pages: Home, Services and prices, Stylists, Book, Lookbook (gallery), Visit, Policies and terms (cancellation, late, patch test, children, deposits, vouchers, aftercare), Privacy and cookies, 404, Gift vouchers. Met.
- Price per service and duration: price list, three levels, every row timed. Met.
- New client and consultation notes: Home first-timer spread, price page note. Met.
- Deposit and cancellation window: price page, booking summary, confirmation, terms. Met.
- Gift cards: vouchers.html to a confirmation. Met.
- Aftercare: terms.html#aftercare, linked from prices. Met.
- Links: 427 checked across 10 pages, 0 dead, no `#` or `javascript:`; tel and mailto used; address links to a map search. Met.
- Forms: booking, vouchers, message: empty submit shows errors by fields and focuses the first; filled reaches a confirmation that repeats the details, says what happens next and that it is a sample. Met.
- Head: title, description, lang, favicon, viewport, OG title/description/image, canonical, skip link, one h1. Met.
- Phone: no sideways scroll at 390 on any page; Menu with Escape; reduced motion leaves nothing hidden. Met.

## Judge's points and fixes

The salon contest judge's points, in their order, and what changed (folder renamed salon-entry-a → salon-lookbook):

1. **No policies page.** New `policies.html` (cancelling and moving, patch tests for colour, late arrival), moved out of terms; `terms.html` is now booking and voucher terms (children, bridal deposits, vouchers, aftercare, putting things right). Footer "Cancelling" and "Patch tests", the services notes and the booking form's rule link point to it; listed in sample.json pages.
2. **Book button under the fold.** A vermilion "Book a stylist and a time" now sits in the cover's first view: under the issue line at 1440x900, under SEEN. at 390x844.
3. **Phone "CHANGED" pin was a long black stretch.** On phones the pin is 200vh instead of 300vh, the drawing fills up to 46% of the screen height and the step text is larger, spread over the whole screen while each step plays.
4. **Small labels.** On phones every small uppercase label (issue line, kickers, price-level labels, form legends, summary labels, footer headings) is 13px in full ink or full white; footer text and credits are white at 14px.
5. **Booking on a phone.** Service chips are a two-column grid of equal, larger tiles (16px, 72px tall); unavailable days are dashed, not struck through, and say "closed" (salon closed) or "not in" (stylist off), in a 4-column day grid.
6. **Stylists' heads read as copies.** Each of the eleven heads now has its own detail (fringe, nape curl, crop marks, earring, clips, top knot, glasses, side part, flick, headband, front curls), so no two are the same.

Re-checked: link check from index (all 11 pages incl. policies, 0 bad), booking empty and filled to confirmation at 1440 and 390, voucher and message forms to confirmation, no console errors, no sideways scroll at 390, still on load (home and book at both widths), reduced motion leaves nothing hidden. thumb.jpg regenerated.
