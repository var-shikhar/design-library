# The library's own site: the studio

The people's side of the library (`apps/web/src`) looks and works like a design studio with the work pinned to the wall.

**Purpose:** this site is for someone about to design a page, to make them feel they have walked into a working studio, so
they find a fitting design and take it with them.

## The rules it follows

- **Designs first.** A design hangs as a square-cornered print with its name and whose idea it was. Everything else (looks,
  code, guide, steps, full credit) waits on the piece's own page, `/premium/<key>`.
- **Finding is a brief.** "I need a pricing section with calm motion for law firms." Each underlined part is a choice, with
  counts. It lives in the address: `?q ?section ?type ?motion ?pattern ?for`. Discover uses the same sentence.
- **The room stays neutral.** The designs bring the colour: a lifted print, and a piece's own page, light the wall with the colour of that design. One accent, a vermilion marker line, marks only what the visitor
  chose. One typeface, Archivo (SIL OFL, `src/fonts`), changes its width and weight for every job.
- **Motion answers the visitor.** A print plays through its four stills as the pointer crosses it, or as it is scrolled up a
  phone screen. Nothing plays by itself, and reduced motion or data saving turns it off.
- **Phone first for thumbs.** Main pages sit in a bar at the bottom, choices open as a sheet from the bottom, and a live
  design starts as a picture so it never traps the scroll.

## Where things are

- `studio.tsx`: the library data (read once per visit), prints, the wall, the brief. `ask.ts`: what was asked, as an address.
- `studio.css`: the wall, brief, workbench and phone layout. `styles.css`: tokens and the working pages (imports, admin, sign-in).
- `pages/`: `Home`, `Premium` (the wall), `Piece` (the workbench), `Samples` (`/sample-sites`), `LinkOuts` (Discover),
  `Discover` (Search, `/explore`), `Knowledge` (Ideas, `/patterns`, and the written notes).

## Hanging a new piece

A new Premium piece shows up by itself, using its small stills from `public/frames`. To hang it as sharp as the others:

```bash
(cd apps/web/public && python3 -m http.server 8767 &)
FRAMES_RAW=/tmp/raw node scripts/premium-frames.mjs <key>
python3 scripts/studio-prints.py /tmp/raw <key>     # needs Pillow; set its best still in BEST if it is not the second
```

## Choosing and comparing

- **Choosing** (`src/chooser.tsx`): a blank opens a strip of small pictures in place, one per choice, with counts. The designs stay in view right below and change with every tap. Scrolled past, the sentence and its open strip float over the wall on glass. Glass is for things that float above designs only.
- Each picture is a design made mainly for that choice (`madeFor` in `src/studio.tsx`), and results hang in the same order, best made first.
- On a phone an answer hangs two to a row unless the visitor picks the wall.
- **Comparing** (`src/compare.tsx`, `/compare?with=a,b,c`): the corner of any print adds it, four at most. Crossing one picture plays all of them to the same step. What they share is said once; the table holds what differs.
- `src/opening.json` holds the names and credits of the first designs, so the wall is up before the library has loaded. The unit test fails if it falls out of step with the pieces.

The thinking comes from Mobbin (filters apply at once, previews while browsing filters), Lego and Airbnb as described by Built for Mars (pictures are recognised faster than labels), Baymard (hidden filter options slow people down; say only the differences) and Nielsen Norman Group (three to five items, two at a time on a phone, headings that stay with their column).

## The room: look and motion

One idea: the wall hangs in a room with depth and light, and the visitor moves through it. Everything answers a hand or a scroll; nothing plays by itself.

- **Step back** (`src/room.tsx`, drawn by `src/scene.ts`): on the home page, scrolling backs away from one design until all of them hang in view on a curved wall. Drag turns the room, pointing or tapping lifts a print with its name and credit, and it can be hung again by colour or by motion. Arrow keys and Enter work too.
- It is plain WebGL with no library (about 5 KB), loads only as the visitor nears it, and draws only while something changes. It uses the small prints, and `src/colour.ts` reads each one's colour in the browser, so a new piece needs no extra step.
- With reduced motion it is one still view with no scrolling scene. Without WebGL, or with data saving on, it is a plain wall of links.
- **Light:** a design throws its own colour behind it when lifted and across its own page. The tint has a fixed lightness, so text keeps its contrast in both themes.
- **Hanging:** prints swing flat as they are scrolled in, the home wall leans with the pace of walking and coasts when thrown, and a new choice on Premium moves the prints that stay to their new places (`rehang` in `src/studio.tsx`).

Learned from, ideas only: Codrops' depth gallery (scroll pace as one shared signal, colour that follows the picture), Joffrey Spitzer's portfolio (one easing family, restraint), the infinite scroll gallery on Codrops (a picture carried whole to its page), Corentin Bernadou's portfolio (motion must mean something) and web.dev on view transitions (move few things, never stretch them).

## Going back

To undo the room, revert its merge (`git log --merges --grep "The studio as a room"`, then `git revert -m 1 <that commit>`).


The site before the studio is commit `290bd8e`. The redesign went to main as the merge `39e5a2f`. To undo it, run `git revert -m 1 39e5a2f` (revert later portal commits first), or redeploy `290bd8e` on the host.
