# Critique: Sorrel, small plates by the season (sample)

## Completeness check (Dec 27)

Audited against what a real neighbourhood restaurant that takes bookings needs on its site. The lit home page (still life, leader menu, toss stack, focus ladder) was kept as it was; everything added around it is plain on purpose.

**Missing before**
- One page only. The menu lived only inside an interactive card: no drinks, no Sunday lunch, no allergen information.
- Booking asked for a name and date, then said "nothing was sent": no email or phone, no time choice per day (lunch on weekends, closed Mondays only as a warning), no review step, no reference.
- No phone number or email, no groups or private hire, no gift vouchers, no privacy page, no booking or cancellation terms, no 404 page.
- On phones the header links were simply hidden: no menu button, so no navigation at all.
- Skip link pointed to the menu, not the content; no favicon or Open Graph tags.

**Added**
- menu.html: the full weekly menu with prices, chef's picks, V/VG tags and allergen letters on every dish, Sunday long lunch, drinks by the glass and bottle, an allergen key and an honest note on traces.
- book.html: three steps (guests, date and the times open that day; name, email, mobile, occasion, allergies and access, terms tick; review with "Change something") and a confirmation with a reference, what happens next and the sample notice. The home page's booking section is now a quick picker that hands its choice to book.html in the address.
- private-dining.html: the long table, whole-room hire and gift vouchers with prices, and an enquiry form with validation and a confirmation.
- privacy.html (cookies, and the "no real account" note the Instagram link points to), terms.html (booking, changes, group deposits, vouchers, allergies), 404.html.
- Every page: a phone menu button, the current page marked, favicon, Open Graph tags, skip link to the main content, and one footer with address, phone, email, hours, every page, legal links, design credits and the sample notice. Visit section gained phone, email, buses and parking.
- Checked: 7 pages, 212 links, no dead links or anchors, no console errors, no outside requests, no sideways scroll at 390 px; booking (home picker to confirmation) and the group enquiry run at 390 px with errors and confirmation.
