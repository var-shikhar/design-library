/**
 * What happens in each Premium piece, step by step, in plain words: what the visitor does and what visibly changes.
 * Written from each piece's own page and script (apps/web/public/demos/<key>.html and js/<key>.js); it describes
 * only what that code does. The four still frames per piece (apps/web/public/frames/<key>-<n>.jpg, made by
 * scripts/premium-frames.mjs from our own pages) show the same interaction in order.
 */

export const PREMIUM_STEPS: Record<string, string[]> = {
  'dot-matrix-reveal': [
    'On load, a giant headline builds itself from small round dots in a wave from left to right.',
    'Move the cursor through the headline: the dots near it scatter away and glow lime.',
    'Stop moving and the dots spring back to their places and fade back to white.',
    'Click anywhere to replay the build from an empty screen.',
  ],
  'liquid-distortion': [
    'The page shows a serif headline over soft lime, violet and orange colour fields.',
    'Move the cursor: rings ripple out from it like liquid and the type bends with them.',
    'Move faster: the ripples grow and the colours split into red, green and blue edges.',
    'Stop and the surface calms down and holds still.',
  ],
  'particle-morph': [
    'On load, thousands of glowing particles fly in and settle into a word.',
    'Click: the particles leave one after another, arc through the air and form a sphere that turns.',
    'Move the cursor through the particles and they part around it, then close again.',
    'Click again to morph into a second word, and again to go back to the first.',
  ],
  'record-wall': [
    'A wall of record sleeves fades and rises into place.',
    'Point at a sleeve: its record slides out to the side and starts to spin, and the other sleeves dim.',
    'Move across the sleeve: it tilts in 3D toward the cursor and a sheen slides over it.',
    'Point at another sleeve and the first record slides back in; leave the wall and all sleeves return.',
  ],
  'rift-transition': [
    'One project fills the screen: a big title, a subtitle and a project number.',
    'Click: the picture tears open along a jagged, glowing, flickering seam.',
    'The tear widens until the next project fills the screen and the counter reads 02 / 02.',
    'A moment later the seam closes again and the first project returns.',
  ],
  'floral-scramble': [
    'On load, each word of the headline flickers through random letters and flower glyphs.',
    'The words land one letter at a time, left to right, and the details fade in.',
    'Point at a word and it scrambles through flowers again before it settles.',
    'Move the cursor and the petals around the page swirl around it, then settle when you stop.',
  ],
  'grid-collage': [
    'An archive collage of picture tiles and a title fades into a grid.',
    'Click: every tile flies smoothly to a new place and size in a different layout.',
    'Tiles that are not in the new layout fade out, and others fade in.',
    'Move the cursor and the picture inside each tile shifts a little, more in some tiles than others.',
  ],
  'book-flip': [
    'A book lies open on a lit table and tilts toward the cursor.',
    'Click the book or drag a page to the left: the page lifts, bends and turns over in 3D.',
    'A shadow moves across the page as it turns, and the next spread appears.',
    'Drag to the right to turn back; after the last page a click turns back again.',
  ],
  'warped-grid': [
    'A glowing wireframe landscape lies under a bold intro.',
    'Move the cursor: the grid dents downward under it and the dent glows brighter.',
    'While you move, the grid flows toward you in waves; when you stop, it holds still.',
  ],
  'walkthrough-zoom': [
    'The screen shows a room drawn in perspective, with a doorway in the middle of the back wall.',
    'Scroll down: the camera walks through the doorway into the next room in one continuous zoom.',
    'The room name and number change as each room arrives, and a bar shows how far you are.',
    'Keep scrolling to pass through all four rooms; scroll up to walk back.',
  ],
  'word-swap-hero': [
    'A product headline sits beside a soft 3D mascot.',
    'Every couple of seconds the last words of the headline roll up and blur into new ones.',
    'Move the cursor: the mascot turns its head and eyes to follow it, and blinks now and then.',
  ],
  'sticker-peel': [
    'Die-cut stickers sit on a paper page around a headline.',
    'Press near a sticker\'s edge and pull: it peels back with a folded corner and a shadow.',
    'Pull further and it lifts off the page, a little bigger, leaving a faint mark behind.',
    'Let go and it presses down where you dropped it; let go early and the peel springs back.',
  ],
  'guitar-strings': [
    'Six strings run across the page.',
    'Sweep the cursor across them: each string you cross vibrates (sound plays only after a first click).',
    'Press on a string and pull: it bends with the cursor.',
    'Pull far enough and it snaps free and vibrates hard, then settles.',
  ],
  'liquid-cursor-reveal': [
    'A plain light page shows a helmet, a big number and a headline.',
    'Move the cursor: it leaves a fluid trail, and inside the trail a dark second version of the page shows through.',
    'The edge of the trail wobbles and glows lime.',
    'Stop moving and the trail fades away, back to the plain page.',
  ],
  'page-flythrough': [
    'An intro sits in front of a row of panels hanging in space, one behind another.',
    'Scroll down: the camera flies forward and the first panel comes close and passes by.',
    'Each next panel comes out of the distance in turn, and a bar at the top fills up.',
    'Move the cursor to tilt the whole space a little; scroll up to fly back.',
  ],
  'click-momentum': [
    'A cloud of soft 3D shapes rests in the frame.',
    'Click: the shapes near the click burst away, spinning, and a ring spreads from the click.',
    'They bump into each other and the walls, slow down and drift back to where they were.',
    'Moving the cursor close to a shape nudges it out of the way.',
  ],
  'particle-disintegration': [
    'A faceted sculpture stands on a glowing plinth, with a counter at 000%.',
    'Scroll down: the sculpture breaks into dust from left to right and the dust drifts away.',
    'The counter climbs as more of it breaks apart.',
    'Scroll back up and the dust gathers into the sculpture again.',
  ],
  'genie-scroll': [
    'A column of project cards sits on the page, with a round dock icon in the top corner.',
    'Scroll down: the top card narrows and pours into the dock like a window being minimised.',
    'The dock counts the cards it has swallowed and swells a little as you scroll.',
    'Scroll back up and the cards pour back out of the dock.',
  ],
  'product-flip': [
    'A drinks can stands in the middle of a coloured page with a big flavour name.',
    'Scroll: the can turns, then flips over into the next flavour with a new label.',
    'The background colour, the big name and the counter change with it.',
    'Move the cursor to turn the can a little toward it.',
  ],
  'hyperspace-tunnel': [
    'Made-up posts and ads (search results, photo posts, chat bubbles, banner and product ads) line the walls of a round tunnel; a Straight / Swirl toggle sits at the top.',
    'Scroll down fast: you fly into the tunnel and the cards stretch into warp-speed streaks.',
    'Stop and the flight eases to a halt. Press Swirl and the walls twist into spiral arms; now flying turns the tunnel like water in a drain.',
    'Scroll up to fly back out the other way; in Swirl the turn unwinds too. Press Straight to go back to straight lines.',
  ],
  'clip-path-reveal': [
    'Three big words sit either side of a thin hairline of artwork in the middle.',
    'Scroll down: the words slide apart and fade while the line opens into a rounded window.',
    'The window opens to the full screen on flowing ribbons of light.',
    'Near the end a second headline rises into view; scroll up to close it again.',
  ],
  'cylinder-carousel': [
    'Client marks sit on a 3D cylinder; the marks at the back are faded.',
    'Drag sideways: the cylinder spins with your hand.',
    'Let go and it keeps spinning with momentum, then slows to a stop.',
    'Move the cursor up or down to tilt the cylinder a little.',
  ],
  'elastic-scroll': [
    'A column of warm paper project cards, each with its own artwork, sits on a softly lit dark page with a counter at the left.',
    'Scroll fast: the cards stretch and lean with the speed, each a moment behind the one above, and the artwork lags inside its frame.',
    'Stop and they spring back to their normal shape; the counter and the progress line show which card you are on.',
    'Scroll the other way and they lean the other way.',
  ],
  'staircase-strips': [
    'A concert picture shows through rounded vertical strips above a big headline.',
    'Scroll down: the lower parts of each strip shift sideways in steps, like a staircase.',
    'Keep scrolling: the steps straighten and the gaps close.',
    'At the end the strips join into the full picture; scroll up to undo it.',
  ],
  'darkroom-develop': [
    'A blank print lies in a tray of developer under a red safelight.',
    'Scroll down: the picture appears on the paper, shadows first, then the midtones.',
    'While you scroll, the bath ripples over the print; when you stop, it goes still.',
    'Press the light button to see the print in plain black and white; press again for the red light.',
  ],
  'material-monogram': [
    'Four letters fill a square, each made in a different craft: pixels, vector paths, chrome, halftone or a blueprint.',
    'Point at a letter: it wipes into the next craft.',
    'Point at the other letters to change each one in turn.',
    'The chrome letter reflects where the cursor is.',
  ],
  'fold-send': [
    'A contact note in three parts, with a line to write and a Fold and send button.',
    'Press Fold and send: the bottom part folds up and the top part folds down over it.',
    'A wax seal stamps the folded note shut.',
    'The note flies off the top of the screen and a sent message appears (a demo: nothing is sent).',
  ],
  'digit-roll': [
    'A studio location shows as big map coordinates over a dotted globe grid, with a list of cities.',
    'Point at a city: every digit rolls like an odometer to the new coordinates.',
    'A marker slides across the grid to the new place, and the city and time zone line updates.',
    'Point at another city to roll again.',
  ],
  'fanned-cards': [
    'Three tilted, overlapping picture cards sit like a hand of postcards.',
    'Point at a card: it stands upright and comes forward while the others lean away.',
    'Move over the card and it tilts a little toward the cursor.',
    'Click it and it opens to the full screen with its name; Back (or Escape) closes it.',
  ],
  'letter-roll-menu': [
    'A full-screen menu shows a few huge words.',
    'Point at a word: its letters roll up one after another into an outlined version in the accent colour.',
    'The other words dim, and a preview picture opens beside the word and follows the pointer up and down.',
    'Point at another word to switch; leave the menu and the letters roll back.',
  ],
  'still-life-light': [
    'Five simple objects stand on a table, lit by a lamp on the wall behind them.',
    'Move the cursor: it is the lamp, so the highlights slide across the objects.',
    'The shadows swing round to the other side as the lamp moves.',
    'Click an object: a ball hops and bounces, the others rock and settle.',
  ],
  'proof-wall': [
    'One short quote from a named person sits on a reading line in large type; the buy button with its price stays at the top.',
    'Scroll down: the column moves up and the next quote comes onto the line at full strength.',
    'The quotes off the line fade, shrink and blur, and a rail of dots shows where you are.',
    'Press a dot to jump to that quote.',
  ],
  'search-cloud': [
    'One promise sits in the middle with a search box under it, inside a cloud of picture tiles.',
    'Move the cursor: the cloud tilts, and near tiles move more than far ones.',
    'Type in the search box: the last words of the promise change to the matching topic.',
    'The matching tiles come forward while the others step back; a suggestion button does the same.',
  ],
  'pulse-story': [
    'One chapter fills the screen: a big number, one line of story and three facts, over chart paper.',
    'Scroll down: a trace draws itself across the chart paper, with a dot and a percentage at its tip.',
    'Keep scrolling: the next chapter replaces the number, the line, the facts and the shape of the trace.',
    'Scroll up to go back a chapter.',
  ],
  'focus-ladder': [
    'One calm sentence sits above a row of pictures that step up in size toward the middle.',
    'Scroll, drag or use the arrow keys: the row slides and the next picture grows into the focus.',
    'Only the picture in the focus has a caption, and the counter shows which one it is.',
    'Click a picture at the side to bring it to the focus.',
  ],
  'price-ladder': [
    'Four plans sit in calm columns, each listing only what it adds to the one before.',
    'Move the team-size slider: the prices roll to new numbers and a monthly total appears.',
    'The plan that fits your team is lifted with a "Fits your team" tag, while the others step back.',
    'Flip yearly billing and the prices roll again.',
  ],
  'burst-slider': [
    'A row of painted tiles rests in a line, each with a drawn object tucked into a pocket.',
    'Drag, scroll or fling the row: the tiles lean against the motion and spread apart.',
    'As the row speeds up, the objects burst up out of their pockets one after another, and the momentum bar fills.',
    'Let go and the row snaps to one tile, the objects sink back and the counter shows which tile is in front.',
  ],
  'speed-index': [
    'A project index rests with one row open as a full picture, its title and one line of story.',
    'Scroll fast: every row folds into a thin, leaning strip, rows far from the middle trail behind, and "Skim" lights up.',
    'Slow down: the row on the reading line opens into its picture again and "Read" lights up.',
    'Drag, use the arrow keys or click a row to bring it to the reading line.',
  ],
  'motion-presets': [
    'A column of big preset names sits on the left with one on the reading line, and twelve poster cards ride a ring on the right.',
    'Scroll down: the list rolls up to the next name and the cards fly, one after another, into its formation.',
    'Keep scrolling inside a preset and the formation moves with you: the ring turns, the wave travels, the dominoes tip.',
    'Move the pointer to tilt the whole set, or click a name to jump straight to that preset.',
  ],
  'versus-split': [
    'A picture card is cut on a diagonal: most of it shows an evening of chores, with a round VS seal on the cut.',
    'Drag the seal or scroll: the cut slides across and the day off in the garden takes over the picture, with the sun climbing.',
    'As the cut passes each point, a chore on the list beside it ticks off and is crossed out, and the clock in the picture winds back.',
    'The hours-back number rolls up and the round sticker turns as you go; drag back to bring the chores back.',
  ],
  'glyph-ice': [
    'A block of ice made only of characters sits on a cold grey field, with a warm object faint inside it.',
    'Drag or scroll: the block turns and every character is drawn again for the new angle.',
    'Move the pointer across the block: the ice thins where you pass and the object inside shows through clearly, and the thaw bar fills.',
    'Click: the object changes and the block freezes over again.',
  ],
  'sound-fan': [
    'A drawn microphone sits in the middle of a short fan of tapered blades on a dark field, with a huge headline at the bottom left.',
    'Scroll down: the fan opens further round the object, every blade grows and the volume number climbs; scroll up to turn it down.',
    'Sweep the pointer across the blades: the ones under it shoot out longer and brighter, then settle back.',
    'Click: the track changes, the object becomes headphones or a speaker, the blades take a new colour run and the fan opens again.',
  ],
  'dial-spiral': [
    'A spiral of thin dials with needles shrinks into a point on lab paper, and one dial is marked in orange with its field name.',
    'Scroll down: the dials grow and slide outward along the spiral, new ones come out of the centre and the needles turn in a wave.',
    'As each dial passes the reading size it turns orange, its field is named beside it and lights up in the list.',
    'Move the pointer: the needles near it turn to face it; click to line every needle up along the spiral, click again to free them.',
  ],
  'copy-pile': [
    'A band of black-and-white photocopied collage sits under a bold italic statement, with two colour prints pinned on it.',
    'Scroll down: the next print flies in, turns, lands with a small bounce and a strip of masking tape slaps onto it.',
    'Keep scrolling to fill the wall, and the counter at the top right goes up; scroll back to lift the newest prints off.',
    'Drag any print: it lifts with a deeper shadow, follows the pointer and stays where you drop it, on top of the pile.',
  ],
  'proximity-bind': [
    'Two glowing ribbon coils sit far apart on a dark field, with "Close" under one and "enough." under the other.',
    'Scroll or drag either coil toward the other: both slide in, the two words move together and the beads under them light up one by one while the gap number counts down.',
    'Past the middle, the two dictionary cards light up and explain each word.',
    'When the coils meet, three pairs of docking points tie together with bright dotted bridges, the headline glows and a ring of light goes out once.',
    'Click for the next pair: new coil shapes, colours, words and definitions. Point to turn the coils.',
  ],
  'mixtape-meter': [
    'A dark, grainy page: a reel and pill buttons, a headline, one torn print on the collage, a track list and a giant word along the bottom.',
    'Scroll: the tape counter runs, the reel turns, the current track fills its line, and every letter of the giant word fills from the bottom like a level meter with a peak line above it.',
    'At each new track a paper scrap is slapped onto the collage with a strip of tape; scroll back and the scraps come off again.',
    'Point at a letter of the giant word and it pumps up to the top.',
    'Click to flip to side B: new colour, new tracks and a new set of scraps.',
  ],
  'marker-notes': [
    'A rounded poster frame shows a dusk rooftop scene with a big headline in cream over it.',
    'Scroll: a marker loop draws itself around the last word, then a scribble appears under the italic word.',
    'Keep scrolling: a sparkle is drawn, a smiley sticker pops on and a handwritten aside points at a word, while the scene zooms in a little and the count reaches five.',
    'Scroll back and the notes rub out in reverse. Click for the next line, marked up in a new colour; pointing shifts the scene\'s layers.',
  ],
  'channel-dive': [
    'A mint pocket television sits on a desk before a cork wall, with "Tune in to something new." in green pixel type on its glass.',
    'Scroll: the camera pushes into the set, the casing slides out past the edges and the glass fills the page.',
    'Keep scrolling: each step turns the dial with a burst of static, through a test card, a forecast of made-up islands and a pixel clock that counts your progress.',
    'The last channel says good night and offers a button back to the desk; scrolling back pulls the camera out again.',
    'Before diving in, drag or click the dial to flip channels on the small screen, or use the channel buttons at the bottom.',
  ],
  'filter-gate': [
    'A page split down the middle by one hairline: night on the left, day on the right, the headline split the same way.',
    'Drag or scroll the row of market scenes: each card turns from day to night exactly where it crosses the line.',
    'The two big times above the row and the counter change for the card under the line.',
    'Point at a card: it lifts and its caption opens with a short note.',
    'Press Swap sides: night and day trade places across the whole page.',
  ],
  'workbench-hero': [
    'A dotted desk with rulers holds four tool windows beside the headline, with dotted wires from the Knobs window to the others.',
    'Move Weight or Dot size: the specimen letters thicken or the halftone pear changes its dot screen, and the wire to that window lights up.',
    'Move Rotate or Mix: the glyph pattern turns, and the second ink pours into all three windows.',
    'Drag a window by its title bar: it comes to the front with selection handles, snaps to the grid and the wires follow; Reset desk puts it back.',
  ],
  'fortune-ring': [
    'The page is split in two: a painted tea tin and cup on a warm colour block, and a cup of tea seen from above with a sentence written round it and a ring of leaves outside.',
    'Press Steep again (or tap the cup): the sentence unwinds anticlockwise letter by letter and the leaves shrink away while the tea swirls.',
    'A new sentence writes itself round the cup clockwise with one bold word, a new ornament family pops in, and the blend name, the cup count and the colour of both halves change.',
    'Drag the ring, or scroll, to spin the sentence and ornaments; let go and it slows to a stop. Moving the pointer shifts the light on the tin.',
  ],
  'oversize-claim': [
    'A deep green page shows "the" in small italic type above the tops of very tall lime letters spelling TALLEST, with a ruler on the left edge reading 0 cm.',
    'Scroll: the letters slide up one after another, left to right, so the word is read as it passes under the header, and the ruler ticks by with its label counting the centimetres.',
    'GLASS comes up in coral and settles under the header.',
    'Keep scrolling: a glass of layered kiwi, mango and strawberry juice rises from the bottom edge, wobbling with the scroll speed, as zigzag fizz lines draw in either side and the order button appears.',
    'Point at the glass and its bubbles drift toward the pointer; scroll back and the glass sinks away again.',
  ],
  'leader-menu': [
    'A menu card in a double rule shows the first section, each dish joined to its price by a dotted leader, with a sketch of a dish on a plate to the right.',
    'Point at a row: it is highlighted, the plate lifts and a line sketch of that dish draws itself, with its name, portion and heat below.',
    'Pick another section (a tab, the wheel or the arrow keys): the rows lift away and the underline slides to the new tab.',
    'The new rows come in one after another: the name appears, the dotted leader runs to the price and the price is stamped down with a ring; house picks get a red seal.',
  ],
  'many-hands': [
    'A crowd of drawn faces fills a honeycomb beside a big 126 counter, with a row of year chips above it, each with a small bar for how many joined.',
    'Point at a year chip: the people who joined that year lift with a ring and keep their colour, the rest fade to pencil outlines, and the counter rolls to that year.',
    'Point at a face: a tag gives a made-up name, role, team and years, and dotted lines curve to the rest of that team.',
    'Click a chip to keep it, step through the years with the arrow keys or the wheel, and choose All to bring everyone back in colour.',
  ],
  'signal-from-noise': [
    'A dark page shows the report title over 240 dots laid out as furrow rows of a field, with a key and a note that the figures are placeholders.',
    'Scroll: the dots lift and scatter, then pack into a dot-matrix of the first figure while the claim slides in with its loaded word in chunky pixels.',
    'As the dots settle, the word sharpens into clean type, red rises through the figure to the share that said yes, and the count beside the claim climbs.',
    'Keep scrolling: the dots break up and form the next figure; scroll back and it all runs in reverse. Point at a dot to see its farm and answer.',
  ],
  'clear-skies': [
    'A grey-lilac dawn: soft painted clouds hide most of the page, with the promise and a button on the left and the top of a card peeking from the cloud bank.',
    'Scroll: the cloud layers part outward at different speeds, the sky warms to blue and the sun comes through as the card rises and straightens.',
    'With the card fully in view, its bills tick off one by one, each amount is struck through and the unsettled total runs down to zero.',
    'The card turns green and reads All square; move the pointer and nearby clouds drift aside. Scroll back and the clouds close in again.',
  ],
};

/** How many still frames each piece has. */
export const PREMIUM_FRAME_COUNT = 4;
/** The URLs of a piece's still frames, in order. */
export const premiumFrames = (key: string) => Array.from({ length: PREMIUM_FRAME_COUNT }, (_, i) => `/frames/${key}-${i + 1}.jpg`);
