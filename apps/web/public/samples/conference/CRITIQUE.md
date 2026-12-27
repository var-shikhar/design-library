# Critique: Shade 27 (sample)

Read as a demanding senior designer after the first build, at 1440 px and 390 px.

1. **First screen.** Date and place come first, then one sentence and two actions; the street drawing states the theme without a word. A class name clash turned the highlighted programme row's text terracotta. *Fixed:* renamed, so the highlight is only a soft wash.
2. **Phone header line.** "Thursday 10 June 2027 — Weavers' Hall" wrapped with the dash at the start of the second line. *Fixed:* two plain lines on phones.
3. **Speakers.** The strand hover did nothing in testing because the page was still scrolling smoothly. *Fixed:* tests scroll instantly; hover and focus now dim the other strands. The talk time on each row had no label for screen readers. *Fixed:* "Talk at" added off-screen.
4. **Programme rhythm.** Breaks were only lighter text and read close to talks. *Fixed:* breaks carry a faint hatch, the same shade hatch as the hero, so rest periods look like shade.
5. **Tickets.** "Choose Standard" was wider than the other buttons, so the column looked ragged. *Fixed:* every button reads "Choose" with the ticket name off-screen.
6. **Venue.** The distance rows put the label in the wrong grid cell, and the hall's name overflowed its block on the plan. *Fixed:* explicit columns; the name set on two lines.
7. **Spacing.** Tickets and Venue share a background, so their two section paddings made a large dead gap. *Fixed:* shorter tickets bottom padding and a hairline above Venue.
8. **Does each piece earn its place?** Strands (who is on which theme), Day spine (the day at a glance, part names pinned) and Distance card (how far from where I arrive) each answer a real question. Hero and Tickets stay plain.
9. **Type and colour.** Space Grotesk for names, times and labels and Inter Tight for reading keep one voice; four strand colours appear only as small marks and pass AA as text.
10. **Still generic.** Square black buttons and a grotesk headline are a common conference look. *Kept:* the shade hatch, the terracotta sun and the drawn plan give it its own identity without adding motion.
