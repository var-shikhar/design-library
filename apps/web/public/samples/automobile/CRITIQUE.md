# Opening: senior designer critique (and what was fixed)

Scroll budget: about 3.3 screens on a laptop (2,764 px), 2.5 on a phone. Stages as share of it: hold 0–4%, words apart 4–30%, line 27–39%, beat 39–44%, push-in 44–62%, car 58–78%, hand-off 80–91%, hold 91–100%.

1. Pacing: the line went straight into the push-in, so the timing strip was gone before it could be read. Fixed: a short beat (39–44%) where the line and its labels sit still.
2. Pacing: the car had stopped by about 70% and nothing moved until the headline. Fixed: car tightened to 58–78%, headline to 80–91%, and a longer end hold so the headline is read before the section lets go.
3. Stage reads: the push-in started too gently (scale grew with the square of progress). Now linear on eased progress, so the paper visibly rushes past.
4. Stage reads: the world inside the opening band was scaled below 1, so its hard edges showed inside the band. Now it settles from 1.14 to 1, which reads as focus pulling in.
5. Stage reads: the timing labels hung over the opening band. They now fade out before the push-in.
6. Car moment: the parked car peeked in at the right edge during the push-in. Start distance raised so it arrives only when the band is open.
7. Car moment: the car faces left, so it must enter from the right, nose first (the old opening drove it in backwards). Brake dip cut to 0.6° (the rear lifted clear of its wheel), the trail's leftover dot at rest removed, headlamp pool moved under the nose.
8. Hand-off: the car rises and steps back 10% as the headline arrives, so they never overlap; buttons are clickable only once visible, and tabbing to them jumps to the end of the opening.
9. Phone: the car floated above the horizon and looked small. Wheel line now anchored below the horizon on every size, car 102vw on phones; the cluster becomes a tight stack and the words still fit at 390 px.
10. Still open: the floor grid is a stylisation (side view on a perspective floor); the horizon glow was turned down once and could go further.

## Completeness check (Dec 27)

Audited against what a real car launch site needs, end to end. The launch page was strong but it was the whole site.

**Missing before:** no build and price, no range or charging detail beyond four figures, nothing on warranty, servicing or delivery, studios named without addresses, hours or phone, no way to ask a question, no privacy page, no test drive or order terms, no 404; the test-drive form used a real form submit (blocked by the live server's policy), had no time choice and no summary; the footer had no contact details or legal links; no favicon or Open Graph tags.

**Added:**
1. **Pages:** Build and price, Range and charging, Ownership, Studios, Book a test drive, Privacy and cookies, Test drive and order terms, and `404.html` (the car parked at an angle, "Wrong turn"). The header now links the pages (current page underlined in ember); the opening and every bold piece on the home page are unchanged.
2. **Build and price:** version, paint, wheels, cabin and options under a sticky drawing that repaints, a line-by-line summary with total, delivery month and a build code; Test drive this spec carries the paint; Reserve for £1,000 checks name and email and then explains that payment would follow on a secure page, and that this sample has none.
3. **Test drive:** studio or home (asks for a postcode), the next two weeks with closed days struck through, hourly times, paint, details, a summary with the car in the chosen paint, and a sample confirmation. It reads `?paint=` and `?studio=`; Configure and each studio card link into it.
4. **Range and charging:** a summer and winter range table and a charge-stop calculator that allows for the charging curve. **Ownership:** warranty, servicing, updates, roadside help, four steps to delivery and owners' questions. **Studios:** address, phone, email, hours, travel and access per studio and a question form.
5. **Home:** the inline form became a short test-drive card that hands over to the booking page (no real form submission left); specs gained price and warranty rows and links.
6. **Footer (all pages):** phone, email, hours, roadside number, studios, all pages, a legal row, social links to the sample note, design credits.
7. **Head:** title, description, `lang`, favicon, Open Graph tags and a skip link on every page.

**Checked:** 9 pages, 343 links, 0 dead; four flows (test drive from a studio and from home, reservation, question) run to confirmation at 1440 and 390; no console errors, no outside requests, no sideways scroll.
