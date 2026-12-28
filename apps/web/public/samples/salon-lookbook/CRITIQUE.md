# Critique: Kanghi & Kainchi, hair (festival night, comb and scissors, Sector 51, Noida)

Third pass. The owner said of version 2: "Needs more work" and "It's not looking like something which one could say wow." Next to strong beauty sites it had no striking first picture (a faceless flat silhouette in a framed box), paper-black-red colour that read like a printed document, too many words, no signature moment and no depth. Version 2 is kept, working, in `v2/` and version 1 in `v1/` (each page says it is an earlier version and links to the others; the home footer links quietly to both). Judged at 1440x900 and 390x844 under the live page header.

## The signature moment: comb and scissors
- **What it is.** The first screen is filled edge to edge with about 4,100 glossy hair strands (1,400 on phones), drawn by our own WebGL shader: tapered ribbons that clump into locks, wave together and catch a curved halo of light like hair on a head. Moving the pointer, or dragging a finger, combs through them: strands near the comb are held aside and shine, then fall back with a little sway. Scrolling cuts the hair along a blunt line from waist length to a sharp bob while the colour moves through five real salon shades (natural black, chestnut, honey, burgundy, copper); each shade lands with its name and from-price in rupees, snipped ends fall from the cut line and a drawn pair of scissors rides it. Behind the hair the next shade's festival colour rises from the bottom (rani pink, marigold, cobalt, peacock, night), and the stretched name KANGHI & KAINCHI is revealed as the hair shortens, ending on "Talk first. Then we cut." and Book.
- **Why it works for a salon.** People go to a salon for a change they can see, and fear the change. The moment lets them make it themselves, safely: they touch the hair (combing is the first thing a stylist does), they decide how short, and every step shows what it costs. The salon's name is literally "comb and scissors"; the two gestures are the two inputs. Prices on each shade answer the first question without a page change.
- **Depth.** Four layers move at different rates: the foreground line "Long story, short." leaves fastest, the hair is the middle layer, the name moves slower and settles from a slight zoom, the colour wipe sits behind; at the end the next section slides over the hair while it steps back and darkens.
- **Discipline.** Nothing plays on its own (two screenshots 2 s apart at load are identical); the loop sleeps the moment the comb has settled, the cut has reached the scroll position and the snips have fallen, and when the hair is off screen or the tab is hidden. Pixel ratio is capped (1.75 desktop, 1.25 phones) and lowered after a run of slow frames. Touch combs on touchmove without blocking page scroll. A "Skip the hair" link is the first thing a keyboard reaches. Reduced motion shows a still copper bob with every shade and price listed; without WebGL a canvas 2D version draws the same strands with a painted gloss; without script the name, promise and the five shades still show.

## The rest of the home, cut to the essentials
A cobalt block (outlined marquee, five huge service rows with from-prices that drift at different rates and fill with colour on hover or focus), a marigold first-visit strip (three steps), three one-line reviews in large italic at staggered depths, a rani-pink Book a chair block with hours and address, then the footer. Words on the home went from about 900 to about 250. The shared stylesheet now uses rani pink as the accent and night for the sample bar, header button and footer, so the inner pages belong to the new home without changing their layouts (checked: services, stylists, lookbook, book, visit).

## Fixed during this pass
- An opaque wrapper over the pinned hair made the compositor drop the hair canvas while the next section slid over it; the wrapper now has no background of its own.
- Hair looked like noodles with gaps: neighbouring locks now wave in phase, clumping was eased and a wide back layer fills the mass.
- The first-visit heading kept one line on phones and made the page 554 px wide; it now wraps below 821 px.
- Service names ran into their prices on phones; the price moved under the name.
- The lockup was hidden by the bob; the bob line and type size were tuned so the hair just touches the name.

## Still open
- Combing reads clearly on light shades (honey, copper); on natural black it shows as a moving sheen and a soft parting rather than a hard gap.
- Frame time was measured only in headless Chromium with software WebGL (SwiftShader), which is far slower than a phone GPU; it has not been tried on a real mid-range phone.
- No real photographs yet; the inner pages still use the illustrated picture slots below.

## Picture slots
Each is one file under `art/`; replace it with a photograph of the same name (JPEG or WebP is fine if the `src` extension is changed in the pages; same aspect ratio).

| File | Ratio | Used on | What the photograph should show |
|---|---|---|---|
| `art/hero.svg` | 4:5 | Version 2 home cover (no longer on the current home) | A client in a salon cape in the chair by the window, mid-conversation with her stylist before the cut; warm daylight. |
| `art/interior.svg` | 3:2 | Version 2 home, story | The room: the arched mirrors along one wall, chairs, pendant lamps, afternoon light through the jaali window on the floor. |
| `art/at-work.svg` | 4:5 | Version 2 home, first visit | Close-up of a stylist's hands sectioning hair with a comb, scissors and a clip in view. |
| `art/founder.svg` | 4:5 | Version 2 home, founder's note | Portrait of the founder at her station, comb in hand, looking at the camera or the mirror. |
| `art/shelf.svg` | 3:2 | Services, What we use | The product shelf by the desk, two rows of bottles and jars, folded towels; labels may be blurred. |
| `art/look-1.svg` | 4:5 | Lookbook | The bob: jaw-length, blunt at the back, softened at the front. |
| `art/look-2.svg` | 4:5 | Lookbook | The curl: curls cut dry, shaped wider at the crown. |
| `art/look-3.svg` | 4:5 | Lookbook | The fade: mid fade with length on top, beard lined. |
| `art/look-4.svg` | 4:5 | Lookbook | The honey: hand-painted caramel and honey balayage on dark brown hair. |
| `art/look-5.svg` | 4:5 | Lookbook | The sangeet knot: a low knot with fresh mogra, a dupatta edge in frame. |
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
- Links: 1,513 checked across 33 pages (11 current, 11 in v2, 11 in v1), 0 bad, no `#` or `javascript:`; tel and mailto used. Met.
- Forms: booking, vouchers, message: empty submit shows errors by fields and focuses the first; Indian 10-digit mobiles checked; filled reaches a confirmation that repeats the details, says what happens next and that it is a sample. Met at 1440 and 390 under the live header.
- Head: title, description, lang en-IN, favicon, viewport, OG title/description/image, canonical, skip link, one h1. Met.
- Phone: no sideways scroll at 390; Menu with Escape; reduced motion leaves nothing hidden; nothing moves without input (two screenshots 2 s apart identical at 1440 and 390). Met.
