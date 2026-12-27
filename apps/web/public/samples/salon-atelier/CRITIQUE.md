# Critique: Oriel, hair and colour (salon sample)

First build, judged as a demanding senior designer at 1440x900 and 390x844, then fixed.

1. **First screens.** The home page said what and where in five seconds, but the inner pages opened with headlines two lines deep, so the price list started 505px down and the colour book's Book this button was below the fold. *Fixed:* tighter page heads that fit on one line on Services, Colour book, Book and Visit; a smaller colour-book frame, so the picture, the formula and the button share one screen.
2. **Header action.** "Book   an appointment" showed a gap where the button's icon spacing split the words. *Fixed:* one label, shortened to "Book" below 1100px. The wording is the same everywhere: Book an appointment.
3. **Art direction.** The first hair drawings were a fan of straight lines from the crown and read like a broom. *Fixed:* strands now follow the outline of each cut. Stylist portraits had long necks, small heads, hair panels over the face and a floating bun. *Fixed:* a closer crop, panels moved off the face, the bun attached and the crop made fuller. Coil marks read as doodles. *Fixed:* softer, shorter arcs. The chignon's sprig read as a caterpillar. *Fixed:* the leaves alternate along the stem.
4. **Colour book.** The Roots and Ends labels sat in the arch's curved corners and were cut off. *Fixed:* each band's label and hex code are centred. The look's name in white was unreadable on light garments. *Fixed:* it sits on a dark pill.
5. **Hierarchy on Visit.** Two display headlines stacked on top of each other (h1, then a same-size h2). *Fixed:* the h2 is one step down the scale. Plan labels collided with a pin and the road. *Fixed:* moved, and Station Road is set along the road.
6. **Phone.** The service panel (price, Book this service) sat below a long list, off screen. *Fixed:* below 900px it becomes a sticky bar at the bottom, in thumb reach. The plan's labels shrank to about 5px. *Fixed:* minor names hide on phones and the rest grow. The level chips wrapped badly. *Fixed:* the label sits on its own line.
7. **Booking.** "Choose a day and a time first" stayed after a valid request. *Fixed:* the note resets. Arrow keys in the radio groups lost focus when a group re-drew. *Fixed:* focus returns to the chosen option.
8. **Copy.** The panel button read "Book: Cut and finish" and levels were capitalised mid-sentence. *Fixed:* "Book this service", "with a director". A formula line used a pronoun for a drawn person. *Fixed:* "Natural brunette".
9. **Do the pieces earn their place?** Leader menu: yes, a printed price list is what salon visitors come for, and the level switch answers "what will it cost me". Colour memory: yes, colour first suits a colour salon, and the formula beside it turns the effect into information. Distance card: yes, a yard behind an arch is hard to find, and the drawn route answers that better than a map embed. Home, Stylists and Book are plain on purpose.
10. **Colour and contrast.** Ink on paper is 14:1, muted text 5.3 to 6.5:1 on every background, mulberry on paper 7.9:1, white on mulberry 9.2:1, and footer text at least 6.1:1. Kept: band labels are decorative (hidden from screen readers), and the same colours are written in the caption.
11. **Still generic.** The three-column "How prices work" notes and the two reviews with stars are familiar patterns. Kept on purpose: a calm salon shouldn't invent new forms for plain facts. The faceless front portraits are a common illustration style. Kept: they match the back views and don't borrow a real face.
12. **Motion.** Only three moments move: rows and leaders on a tab or level change, the blinds on hold, and the route on a choice. Nothing plays on load (two shots taken 2 s apart are identical on every page), and reduced motion shows end states.

## Completeness check (Dec 27)

Audited against what a real salon's site needs, end to end.

**Missing before:** no privacy and cookies page; no booking and cancellation terms page (the rules were only in passing on Services and Visit); no 404 page; no gift vouchers, which most salons sell; no way to write to the salon except a bare email link; no legal links, social links or message link in the footer; no favicon or Open Graph tags; deep links from Home to a price tab or colour look used `#` routes with no matching element; booking accepted a two-character phone number and any email.

**Added:**
1. **Pages:** Gift vouchers (`vouchers.html`), Privacy and cookies (`privacy.html`), Booking and cancellation terms (`terms.html`: booking, patch tests, prices, moving and cancelling, wedding deposits, putting things right, vouchers, paying), and `404.html` in the salon's style (an arch filled with a brunette-to-honey gradient, links back). All listed in `sample.json` except the 404.
2. **Gift voucher flow:** amount or service chips (or your own £20 to £300), card colour, name and a 140-character note, email or posted card with a send date, buyer details; a live voucher card and total in the sticky summary; every field checked, then a confirmation that says a real salon would take payment next and that this sample charged and sent nothing.
3. **Message form** on Visit (`visit.html#message`): name, email or mobile, topic, message, with checks and a sample confirmation.
4. **Booking:** mobile needs at least 10 digits, an optional email must be valid, links to the terms and privacy pages beside the button, and the confirmation says nothing is booked until the salon confirms and that this sample sent and stored nothing.
5. **Links:** Home now opens price tabs and colour looks with `?tab=` and `?look=` (the pages still accept the old hashes); no `href="#"` anywhere; social links lead to the sample note in the footer.
6. **Footer (all pages):** address, hours, phone, email and a message link, all pages including vouchers, a legal row, design credits and the sample note; the current page is marked there too.
7. **Head:** every page has a title, description, `lang`, an arch favicon (inline SVG), Open Graph title and description, and a skip link.

**Checked:** 10 pages, 376 links, 0 dead; every form run to its confirmation at 1440 and 390; no console errors, no outside requests, no sideways scroll; menu opens and closes with the keyboard.
