# Critique: The Lamplighter (pub sample)

## Completeness check (Dec 27)

Audited against what a real pub with live music needs on its site, end to end. The single page carried the atmosphere well but could not cover everything a visitor comes for.

**Missing before:** no way to book a table; no full menu or drinks list (six dishes only), no allergy information; no private hire, which most pubs with a back room sell; listings for one week with no detail on entry, quiz rules or how bands can play; no phone number or email anywhere; no contact form; no privacy page, booking terms or house rules; no 404; the header's section links vanished on phones with no menu; no favicon or Open Graph tags; the footer held only credits.

**Added:**
1. **Pages:** What's on (two weeks, filter by kind of night, entry prices, how the quiz, open mic and live nights work, how bands can ask to play), Food & drink (full menu with diet marks, allergy panel, local draught, low and no, Challenge 25 note, no drink promotions), Book a table, Private hire (three rooms with capacity and price, party food, enquiry form), Find us (map, bar and kitchen hours, travel, access, house rules, message form), Privacy and cookies, Booking terms and house rules, and `404.html` ("This bulb's blown").
2. **Table booking:** party size (13+ points to hire), the next three weeks as day chips naming that night's event, free times, where to sit, details; a summary with the event, how long the table is kept and the deposit for 9 to 12; a sample confirmation. Each listing's Book a table link carries its night.
3. **Forms:** hire enquiry, message form (reads `?topic=`, e.g. bands), and a weekly-listings sign-up in the footer, each checked and ending in a sample confirmation.
4. **Header (all pages):** page links with the current page marked, Book a table always visible (Book on narrow phones), and a Menu button below 900px with Escape to close.
5. **Home:** the bold pieces are unchanged; the sections now link to the full listings, menu, quiz rules and Find us, the address shows the phone and email, and the hero offers Book a table.
6. **Footer (all pages):** address, phone, email, Book a table, hours, all pages, the weekly email, a legal row, social links to the sample note, design credits.
7. **Head:** title, description, `lang`, favicon, Open Graph tags and a skip link on every page.

**Fixed on the way:** a new booking-steps class clashed with the quiz TV's `.steps` buttons and laid the steps out sideways (renamed); the logo, Menu and Book buttons ran 71px off a 390px screen (the name now wraps).

**Checked:** 9 pages, 335 links, 0 dead; four flows run to confirmation at 1440 and 390; no console errors, no outside requests, no sideways scroll.
