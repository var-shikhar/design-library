# Critique: Kanghi & Kainchi, hair (editorial lookbook, Sector 51, Noida)

The salon contest's winner (magazine look, 73/90) was rebuilt after the owner's verdict that the samples had "a skeleton, not a soul". The earlier version is kept, working, in `v1/` (linked quietly from every footer; each v1 page says it is the earlier version and links back). Judged again at 1440x900 and 390x844 under the live page header.

## What gave it a soul (by area)
1. **The business is lived-in.** A made-up neighbourhood salon of eight in Amaltas Market, Sector 51, Noida: first floor above the chemist, opposite park gate 2, eight minutes from Sector 51 metro (exit 2, about ₹20 by e-rickshaw), parking with an attendant, the lift beside the ATM, closed Tuesdays, open till 9 at weekends, festival hours (Diwali eve, Holi, 31 December). The phone is visibly a sample (+91 98XXX XXX00) and the tel: link dials nothing.
2. **Real prices and real people.** 22 services in rupees at stylist, senior and art-director level with times and a one-line note each, GST included, long-hair rule, ₹1,000 UPI advance over ₹5,000. Eight people from a mixed Noida team (Nandini Sehgal, Farhan Qureshi, Lalremruati "Mami" Ralte, Debjani Sen, Gurpreet "Preet" Kaur, Arjun Nair, Shabnam Ansari, Rohit Yadav), each with level, years, days, a specialty and a line in their own voice.
3. **A voice.** The founder's signed note (why the salon exists), a first-visit section for nervous clients (WhatsApp a photo first, fifteen minutes of talk, patch test, nothing without your yes, a quiet appointment), a season note (winter weddings, New Year's Eve), six specific sample reviews (Diwali blow-dry, first colour at 41, monsoon frizz, sangeet updo, curls not straightened, father-and-son Sunday cuts), the CHANGED story now in inches and a client's words ("because Mummy liked it long"), a 404 that says "This page had a TRIM."
4. **India-specific policies.** Patch test 48 hours before colour, henna and lightener strand test, 12-hour free cancellation with refundable advances, 15-minute late rule, kids with an adult, bridal 30% advance, payment by UPI, card or cash, data rights under India's 2023 data protection act.
5. **Finish.** Paper grain over every page (our own SVG noise), hairline double rules under the issue line and over lists, a stronger type pair: Syne stays for the stretched display, Fraunces now carries every line people read and the small-caps labels, Inter Tight only for forms and tables.
6. **Small interactions with character.** Prices tick from one figure to the next when the level changes (home menu, price list, booking summary); service rows draw a vermilion hairline with a pair of scissors riding in; stylist portraits lift with a vermilion offset and the quote gets a marker stroke; underlines draw on hover; pictures unveil from the bottom as they arrive; on the lookbook a round vermilion label follows the pointer with the price and stylist, and a click or tap (a real button) opens the stylist's notes.
7. **Pictures that read as finished.** Every former placeholder is now a picture slot: an `<img>` of its own file in `art/`, filled with layered SVG illustration (duotone light, jaali window shadows, strand-by-strand hair, grain, vignette) that a photograph of the same name and shape can replace by swapping one file.

## Fixed during this pass
- At 390px HEARD., "neighbourhood" and TREATMENTS overflowed: the cover word is 15vw, the story headline was reworded, the menu label is now Care, section titles on the price list are 7vw.
- The founder's note class collided with the price-list notes (they became a two-column grid): renamed.
- Big stylist initials ran under the portraits: column widened and initials one size down; on phones the portrait replaces the initial.
- Lookbook plate numbers hid behind the pictures: they now overlap the picture's corner.
- The visit map's pin and labels collided: route, pin and labels moved.
- The 404's text sat above its headline: grid rows fixed.
- sample.json strings were over the loader's limits (industry, business, type, choose_when): shortened; the loader lists the sample with no errors.

## Still open
- The figures in the pictures are profile silhouettes from one house drawing; they are consistent and warm, but real photographs will do more. Faces have no features on purpose.
- The grain is fixed to the viewport, so a full-page screenshot shows a seam under the first screen; a visitor never sees it.
- The CHANGED feature keeps the line-drawn head (it is the one place a drawing is the point).

## Picture slots
Each is one file under `art/`; replace it with a photograph of the same name (JPEG or WebP is fine if the `src` extension is changed in the pages; same aspect ratio).

| File | Ratio | Used on | What the photograph should show |
|---|---|---|---|
| `art/hero.svg` | 4:5 | Home cover | A client in a salon cape in the chair by the window, mid-conversation with her stylist before the cut; warm daylight. |
| `art/interior.svg` | 3:2 | Home, story | The room: the arched mirrors along one wall, chairs, pendant lamps, afternoon light through the jaali window on the floor. |
| `art/at-work.svg` | 4:5 | Home, first visit | Close-up of a stylist's hands sectioning hair with a comb, scissors and a clip in view. |
| `art/founder.svg` | 4:5 | Home, founder's note | Portrait of the founder at her station, comb in hand, looking at the camera or the mirror. |
| `art/shelf.svg` | 3:2 | Services, What we use | The product shelf by the desk, two rows of bottles and jars, folded towels; labels may be blurred. |
| `art/look-1.svg` | 4:5 | Lookbook | The bob: jaw-length, blunt at the back, softened at the front. |
| `art/look-2.svg` | 4:5 | Lookbook, home teaser | The curl: curls cut dry, shaped wider at the crown. |
| `art/look-3.svg` | 4:5 | Lookbook | The fade: mid fade with length on top, beard lined. |
| `art/look-4.svg` | 4:5 | Lookbook, home teaser | The honey: hand-painted caramel and honey balayage on dark brown hair. |
| `art/look-5.svg` | 4:5 | Lookbook, home teaser | The sangeet knot: a low knot with fresh mogra, a dupatta edge in frame. |
| `art/look-6.svg` | 4:5 | Lookbook, 404 | The silver: grey blended with fine lowlights, no hard line. |
| `art/team-nandini.svg` | 4:5 | Stylists | Nandini Sehgal at work (founder, art director). |
| `art/team-farhan.svg` | 4:5 | Stylists | Farhan Qureshi at work (art director, colour). |
| `art/team-mami.svg` | 4:5 | Stylists | Lalremruati "Mami" Ralte at work (curls). |
| `art/team-debjani.svg` | 4:5 | Stylists | Debjani Sen at work (senior colourist). |
| `art/team-preet.svg` | 4:5 | Stylists | Gurpreet "Preet" Kaur at work (bridal). |
| `art/team-arjun.svg` | 4:5 | Stylists | Arjun Nair at work (men, barbering). |
| `art/team-shabnam.svg` | 4:5 | Stylists | Shabnam Ansari at work (smoothening and care). |
| `art/team-rohit.svg` | 4:5 | Stylists | Rohit Yadav at work (new-talent stylist). |

## Completeness (salon checklist)
- Pages: Home, Services and prices, Stylists, Book, Lookbook (gallery), Visit, Salon policies, Booking and voucher terms, Privacy and cookies, Gift vouchers, 404. Met.
- Price per service and duration: price list, three levels, every row timed, GST included. Met.
- New client and consultation notes: Home first visit, price page notes. Met.
- Deposit and cancellation window: price page, booking summary (advance note), confirmation, policies, terms. Met.
- Gift cards: vouchers.html to a confirmation (WhatsApp, email or printed card). Met.
- Aftercare: terms.html#aftercare (colour, keratin, monsoon), linked from prices. Met.
- Links: 987 checked from index across 22 pages (11 current, 11 in v1), 0 bad, no `#` or `javascript:`; tel and mailto used. Met.
- Forms: booking, vouchers, message: empty submit shows errors by fields and focuses the first; Indian 10-digit mobiles checked; filled reaches a confirmation that repeats the details, says what happens next and that it is a sample. Met at 1440 and 390 under the live header.
- Head: title, description, lang en-IN, favicon, viewport, OG title/description/image, canonical, skip link, one h1. Met.
- Phone: no sideways scroll at 390; Menu with Escape; reduced motion leaves nothing hidden; nothing moves without input. Met.
