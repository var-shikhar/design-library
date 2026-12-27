# Critique: Fennick Corner, coffee & bakery (sample)

Read as a demanding senior designer after the first build, at 1440 px and 390 px, page by page.

1. **First screens.** Home states the promise, today's hours and the next bake beside the coffee on the bar; each inner page opens on its job (menu filter, finder, plan and distances, quote button). But every inner page reused the home's 72 px heading, so the menu and the plan sat below the fold. *Fixed:* inner pages use the 54 px step of the scale and tighter opening space.
2. **Home headline.** It broke as "Coffee / roasted on / Mondays", splitting the second sentence badly. *Fixed:* four deliberate lines (Bread out / by seven. / Coffee roasted / on Mondays.) at 64 px over a wider column; free wrapping on phones.
3. **Menu reading.** The filter chips wrapped in a narrow side column far from the dishes, and rows beside a two-line neighbour stretched, pushing descriptions down. *Fixed:* the filter is a sticky bar over the menu with its count underneath; rows align to the top; bake times sit under the price.
4. **Rhythm between bands.** A rule that removes the top padding of back-to-back sections also removed it after the coloured bands, so "The bakery" touched the crust band. *Fixed:* coloured bands and the section after them keep full padding.
5. **Shop finder.** A pressed example chip turned invisible (light text on a transparent chip), and £11 showed without pence. *Fixed:* pressed chips are solid ink; prices always show pence. Bean rows read "£8.50 / 1 kg £28" as one clump. *Fixed:* price and size first, the kilo price under it.
6. **Plan on Visit.** The car park overlapped the gardens, the scale bar sat on the park and street names ran under the route. *Fixed:* car park moved across Market Street, scale and north to the empty top edge, labels off the route.
7. **Drawings.** The roaster's drum looked like a question mark and the bakery's peel read as a beige blob. *Fixed:* beans tumbling in the drum, a cooling rack of loaves under the oven.
8. **Type.** Syne's zero reads as a letter O in "0 bakes bought in". *Fixed:* all figures (times, facts, prices) use Space Grotesk; Syne only for words.
9. **Colour.** One green for actions; on the dark beans band green fails contrast, so that one button is glaze with ink text (7.5:1). The statement's emphasis used the action green. *Fixed:* a glaze highlight instead. *Kept:* dimmed menu items are faint on purpose; they stay readable and the count line says what fits.
10. **Phones.** Breakfast box prices fell under the drawings, a long origin pushed bean buttons off the edge, and the ring's controls wrapped. *Fixed:* explicit phone grids, a shorter control row; the open-now status, hidden in the header on narrow screens, now sits in the phone menu.
11. **Does each piece earn its place?** The ring shows real information (four coffees, origin, price) and is the one show moment; the finder answers the shop's main question; the distance card replaces a map embed. Menu, hours, farms, boxes and forms stay plain on purpose.
12. **Still generic.** An eyebrow label with a dot opens almost every section, and rounded crust cards are a common café look. *Kept:* they keep six pages consistent; the oven timeline, the written ring, the drawn corner and real numbers (prices paid per kilo, bake times) carry the character.
13. **Different from the restaurant sample.** A daytime counter, not a dinner booking: sans display type, hairline price lists instead of a printed card, flat drawings instead of a lit still life, and no booking flow.

## Completeness check (Dec 27)

Audited against what a real neighbourhood café with an online bean shop and catering needs on its site.

**Missing before**
- The shop dead-ended: "Add to bag" only counted items and said there was no checkout; the subscription had no way to start.
- Classes listed dates and prices but had no way to book a place; the catering form did not check the date.
- No email address anywhere and no way to write to the café except by phone.
- No privacy page, no order/delivery/returns terms, no 404 page.
- Footer had no phone, email or legal links; no favicon or Open Graph tags on any page.

**Added**
- Shop: a bag under the bean list (quantities, remove, collect or post with a live total, free post over £30) and a three-step checkout (bag, delivery and details with address only when posting, check) ending in an order number and a clear "sample: nothing ordered or charged". The finder and every "Add 250 g" feed the bag; the subscription block has its own button.
- Catering: "Book a place" on each class (and "Ask about a date" for hire) fills the quote form with the class, its date and one person; the form now requires a day from today on and names it in the confirmation.
- Visit: email address and a contact form (name, email, topic, message) with validation and a confirmation.
- New pages: privacy.html (with cookies and a "no real account" note the Instagram link points to), terms.html (orders, postage, subscriptions, returns, catering/class/hire cancellations), 404.html in the site's style.
- Every page: favicon (inline SVG), Open Graph title and description, theme colour; one footer with address, hours, phone, email, page links, the small print, design credits and the sample notice.
- Checked: 9 pages, 264 links, no dead links or anchors, no console errors, no outside requests, no sideways scroll at 390 px; every form run to its confirmation at 1440 and 390 px.
