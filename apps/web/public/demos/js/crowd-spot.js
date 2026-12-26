// Crowd spot: a railway platform at sunset, drawn in flat shapes, with eighteen people on it. Each person is a
// hidden card: point at one (or tap, or use the arrow keys) and the rest of the scene dims, the person lifts with a
// white outline, and a card shows how likely they are to book a trip this month with one dry line about them.
// Most score low, which teaches the scale; one person scores high, and finding them flips the departures board to
// a new destination and turns the chip into "See how we spot it". A tally counts how many people you have looked
// at. The pointer also pans the scene a little, in layers. Our own code, drawings and words; nothing moves until
// you do.
(function () {
  var reduce = DEMO.reduce, T = DEMO.v;
  var stage = document.getElementById('stage'), cv = document.getElementById('scene'), g = cv.getContext('2d');
  var card = document.getElementById('card'), cWho = document.getElementById('cWho'), cPct = document.getElementById('cPct'), cLine = document.getElementById('cLine');
  var seenEl = document.getElementById('seen'), dotsEl = document.getElementById('dots');
  var chip = document.getElementById('chip'), chipText = document.getElementById('chipText'), askEm = document.getElementById('askEm');
  var how = document.getElementById('how'), howList = document.getElementById('howList'), howSum = document.getElementById('howSum');
  var VW = 1800, VH = 520;

  // ---- palette: dusk by default; in a look the sky takes that look's colours (a night platform in dark looks)
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')'; }
  var dark = T && T.mode === 'dark';
  var P = {
    sky0: '#cdb9e6', sky1: '#f2bfae', sky2: '#fbe0b4', sun: '#fff3d2', far: '#c49bb6', near: '#a98aae',
    roof: '#3b3550', roofIn: '#4b4464', col: '#3b3550', wall: '#8e86a6', plat: '#6c6f88', platTop: '#7d8099', edge: '#e9b949',
    bed: '#2c2a3a', rail: '#9a97ad', kiosk: '#e9b949', awn1: '#f7efe3', awn2: '#d9614c', glass: '#3b3550', wood: '#b07a4f',
    board: '#211f2c', amber: '#ffb84d', face: '#fbf3e6', shadow: 'rgba(40,30,60,.22)', dim: 'rgba(28,20,48,.36)', hot: '#e2553f'
  };
  if (T) {
    P.sky0 = T.bg; P.sky1 = mix(T.bg, T.acc, dark ? .22 : .28); P.sky2 = mix(T.bg, T.acc, dark ? .42 : .5); P.hot = T.acc;
    P.sun = dark ? mix(T.acc, '#ffffff', .55) : '#fff8e6';
    P.far = mix(T.bg, T.fg, dark ? .16 : .22); P.near = mix(T.bg, T.fg, dark ? .26 : .34);
    if (dark) { P.roof = '#14131a'; P.roofIn = '#1f1d28'; P.col = '#14131a'; P.wall = '#2b2a36'; P.plat = '#3a3b48'; P.platTop = '#464857'; P.bed = '#0d0c12'; P.dim = 'rgba(0,0,0,.45)'; P.shadow = 'rgba(0,0,0,.35)'; }
  }

  // ---- people: each one is a list of flat shapes in its own frame (feet at 0,0; about 120 units tall)
  // shape kinds: r rect, c circle, e ellipse, l line, o ring, p polygon, q curve, t text
  var SK = ['#f1c7a5', '#d9a07a', '#a8714d', '#7a4b33', '#e8b896', '#c58c66'];
  function body(s, o) {
    var k = o.k || 1, ox = o.ox || 0, oy = o.oy || 0;
    function X(v) { return ox + v * k; } function Y(v) { return oy + v * k; }
    var legs = o.legs || 'stand';
    if (o.back) o.back(s, X, Y, k);
    if (o.hair === 'long') s.push(['r', X(-12.5), Y(-116), 25 * k, 30 * k, 10 * k, o.hc]);
    if (legs === 'stand') { s.push(['l', X(-6), Y(-50), X(-6), Y(-4), 10 * k, o.bot], ['l', X(6), Y(-50), X(6), Y(-4), 10 * k, o.bot]); }
    if (legs === 'walk') { s.push(['l', X(-5), Y(-50), X(-13), Y(-4), 10 * k, o.bot], ['l', X(5), Y(-50), X(12), Y(-4), 10 * k, o.bot]); }
    if (legs === 'run') { s.push(['q', X(-4), Y(-50), X(-8), Y(-24), X(-22), Y(-14), 10 * k, o.bot], ['q', X(4), Y(-50), X(18), Y(-30), X(14), Y(-4), 10 * k, o.bot]); }
    var fx = legs === 'walk' ? [-14, 13] : legs === 'run' ? [-24, 16] : [-7, 7], fy = legs === 'run' ? [-13, -2] : [-2, -2];
    s.push(['e', X(fx[0]), Y(fy[0]), 7.5 * k, 3.8 * k, 0, o.shoe || '#2b2633'], ['e', X(fx[1]), Y(fy[1]), 7.5 * k, 3.8 * k, 0, o.shoe || '#2b2633']);
    if (o.coat) s.push(['p', [[X(-15), Y(-90)], [X(15), Y(-90)], [X(19), Y(-38)], [X(-19), Y(-38)]], o.top]);
    s.push(['r', X(-14), Y(-92), 28 * k, 46 * k, 9 * k, o.top]);
    if (o.mid) o.mid(s, X, Y, k);
    var hl = o.hl || [-17, -50], hr = o.hr || [17, -50];
    s.push(['l', X(-12), Y(-84), X(hl[0]), Y(hl[1]), 7.5 * k, o.top], ['l', X(12), Y(-84), X(hr[0]), Y(hr[1]), 7.5 * k, o.top]);
    s.push(['c', X(hl[0]), Y(hl[1]), 3.6 * k, o.skin], ['c', X(hr[0]), Y(hr[1]), 3.6 * k, o.skin]);
    var hx = (o.tilt || 0) * 3, hy = o.tilt ? -1 : 0;
    s.push(['r', X(-3.5), Y(-98), 7 * k, 8 * k, 2 * k, o.skin], ['c', X(hx), Y(-105 + hy), 11 * k, o.skin]);
    var hc = o.hc;
    if (o.hair === 'short' || o.hair === 'long' || o.hair === 'bun') s.push(['e', X(hx), Y(-110 + hy), 11.8 * k, 7 * k, 0, hc]);
    if (o.hair === 'bun') s.push(['c', X(hx), Y(-120 + hy), 5.5 * k, hc]);
    if (o.hair === 'curly') [[-8, -108], [0, -113], [8, -108], [-4, -116], [5, -116]].forEach(function (q) { s.push(['c', X(q[0] + hx), Y(q[1] + hy), 6 * k, hc]); });
    if (o.hair === 'cap') s.push(['e', X(hx), Y(-111 + hy), 11.8 * k, 7 * k, 0, hc], ['r', X(hx - 2), Y(-112 + hy), 16 * k, 4 * k, 2 * k, hc]);
    if (o.hair === 'beanie') s.push(['r', X(hx - 12), Y(-123 + hy), 24 * k, 15 * k, 7 * k, hc], ['c', X(hx), Y(-125 + hy), 3.5 * k, hc]);
    if (o.hair === 'hat') s.push(['e', X(hx), Y(-111 + hy), 17 * k, 3.5 * k, 0, hc], ['r', X(hx - 9), Y(-123 + hy), 18 * k, 12 * k, 4 * k, hc]);
    if (o.front) o.front(s, X, Y, k);
  }
  function person(spec) { var s = []; body(s, spec); return s; }

  var PEOPLE = [
    { who: 'The commuter', pct: 4, line: 'Has checked the 18:05 four times tonight. Could recite the timetable backwards.',
      shapes: person({ skin: SK[1], hc: '#2b2633', hair: 'short', top: '#3f5a7a', bot: '#2b2f3c', coat: 1, hr: [16, -46],
        front: function (s, X, Y, k) { s.push(['r', X(10), Y(-46), 24 * k, 17 * k, 3 * k, '#6b3f2a'], ['l', X(16), Y(-47), X(28), Y(-47), 2.2 * k, '#2b2633']); } }) },
    { who: 'The student', pct: 9, line: 'Saving for a new laptop. Trips are for after the exams, and the exams never end.',
      shapes: person({ skin: SK[4], hc: '#5a3a2a', hair: 'bun', top: '#e2a33b', bot: '#46506a', hl: [-15, -62],
        mid: function (s, X, Y, k) { s.push(['l', X(9), Y(-90), X(20), Y(-56), 2 * k, '#d9614c'], ['r', X(13), Y(-60), 16 * k, 20 * k, 3 * k, '#f2e6d0']); },
        front: function (s, X, Y, k) { s.push(['q', X(-12), Y(-106), X(0), Y(-124), X(12), Y(-106), 2.6 * k, '#2b2633'], ['c', X(-11), Y(-104), 3.5 * k, '#2b2633'], ['c', X(11), Y(-104), 3.5 * k, '#2b2633']); } }) },
    { who: 'The busker', pct: 6, line: 'Already on tour. This platform, every Tuesday, same three songs.',
      shapes: person({ skin: SK[3], hc: '#1d1a22', hair: 'curly', top: '#7a4fa0', bot: '#2b2f3c', hl: [-4, -66], hr: [10, -70],
        back: function (s, X, Y, k) { s.push(['r', X(-48), Y(-6), 30 * k, 7 * k, 3 * k, '#6b3f2a'], ['c', X(-40), Y(-7), 1.8 * k, '#ffd36b'], ['c', X(-30), Y(-7), 1.8 * k, '#ffd36b']); },
        front: function (s, X, Y, k) { s.push(['e', X(2), Y(-58), 15 * k, 12 * k, -.5, '#c98a45'], ['c', X(2), Y(-58), 4 * k, '#3b2a1e'], ['l', X(10), Y(-64), X(32), Y(-88), 4 * k, '#6b3f2a']); } }) },
    { who: 'Grandparent and grandchild', pct: 12, line: 'Promised the zoo. The zoo is two stops away.',
      shapes: (function () { var s = []; body(s, { skin: SK[0], hc: '#d8d4dc', hair: 'short', top: '#4f7a62', bot: '#6a5a4a', hr: [18, -54], coat: 1 });
        body(s, { k: .56, ox: 26, skin: SK[0], hc: '#c27a3a', hair: 'curly', top: '#e2553f', bot: '#3f5a7a', hl: [-18, -78] }); return s; })() },
    { who: 'The one asleep on the bench', pct: 1, bench: 1, line: 'Missed the last train. And the one before. Dreaming of the one after.',
      shapes: [['r', -44, -62, 46, 22, 9, '#5b7aa0'], ['l', 0, -50, 50, -48, 10, '#3a3346'], ['e', 54, -48, 4, 7, 0, '#2b2633'], ['c', -55, -54, 11, SK[2]], ['e', -56, -62, 14, 4, .2, '#e9b949'], ['r', -64, -72, 16, 10, 4, '#e9b949'], ['l', -30, -52, -20, -36, 7, '#5b7aa0'], ['t', -70, -84, 13, 'z z', '#ffffff']] },
    { who: 'The cleaner', pct: 3, line: 'Has watched every train leave this year. Never once felt the urge.',
      shapes: person({ skin: SK[2], hc: '#1d1a22', hair: 'cap', top: '#2f7f7a', bot: '#2f7f7a', hl: [-16, -64], hr: [-6, -54],
        front: function (s, X, Y, k) { s.push(['l', X(-26), Y(-96), X(4), Y(-8), 3.2 * k, '#b07a4f'], ['p', [[X(-4), Y(-12)], [X(12), Y(-12)], [X(18), Y(0)], [X(-10), Y(0)]], '#e9b949']); } }) },
    { who: 'The tourist with the map', pct: 7, line: 'Already on a trip. Trying to find the way back to the hotel. Map upside down.',
      shapes: person({ skin: SK[0], hc: '#e3b260', hair: 'hat', top: '#f2e6d0', bot: '#c98a45', hl: [-16, -72], hr: [16, -72],
        front: function (s, X, Y, k) { s.push(['p', [[X(-24), Y(-90)], [X(24), Y(-86)], [X(22), Y(-62)], [X(-22), Y(-66)]], '#9fd0c4'], ['l', X(-8), Y(-89), X(-8), Y(-65), 1.4 * k, '#4f7a62'], ['l', X(8), Y(-87), X(8), Y(-63), 1.4 * k, '#4f7a62'], ['c', X(-15), Y(-78), 3 * k, '#d9614c']); } }) },
    { who: 'The cyclist', pct: 5, line: 'Thinks trains are slow. Has strong opinions about gears.',
      shapes: person({ skin: SK[4], hc: '#f2e6d0', hair: 'short', top: '#d9614c', bot: '#2b2f3c', hr: [34, -56], legs: 'walk',
        back: function (s, X, Y, k) { s.push(['o', X(6), Y(-17), 17 * k, 3 * k, '#2b2633'], ['o', X(62), Y(-17), 17 * k, 3 * k, '#2b2633'], ['l', X(6), Y(-17), X(28), Y(-46), 3 * k, '#2f7f7a'], ['l', X(28), Y(-46), X(54), Y(-46), 3 * k, '#2f7f7a'], ['l', X(54), Y(-46), X(62), Y(-17), 3 * k, '#2f7f7a'], ['l', X(28), Y(-46), X(34), Y(-17), 3 * k, '#2f7f7a'], ['l', X(34), Y(-17), X(6), Y(-17), 3 * k, '#2f7f7a'], ['l', X(54), Y(-46), X(52), Y(-58), 3 * k, '#2b2633'], ['l', X(46), Y(-58), X(36), Y(-56), 3 * k, '#2b2633'], ['e', X(26), Y(-50), 7 * k, 2.5 * k, 0, '#2b2633']); },
        front: function (s, X, Y, k) { s.push(['e', X(0), Y(-114), 13 * k, 7 * k, 0, '#e9b949']); } }) },
    { who: 'The big backpack', pct: 14, line: 'Huge pack, very convincing. It is laundry. Every Sunday, to their mum\'s.',
      shapes: person({ skin: SK[5], hc: '#3a2a22', hair: 'beanie', top: '#4f7a62', bot: '#46506a', hl: [-14, -70], hr: [12, -60],
        back: function (s, X, Y, k) { s.push(['r', X(-24), Y(-108), 34 * k, 70 * k, 12 * k, '#c98a45'], ['r', X(-22), Y(-70), 30 * k, 16 * k, 6 * k, '#a8714d'], ['e', X(-8), Y(-110), 14 * k, 5 * k, 0, '#5b7aa0']); } }) },
    { who: 'The dog walker', pct: 6, line: 'The dog has never left town. The dog is fine with that, so they are too.',
      shapes: person({ skin: SK[2], hc: '#1d1a22', hair: 'long', top: '#5b7aa0', bot: '#2b2f3c', hr: [18, -54],
        front: function (s, X, Y, k) { s.push(['q', X(18), Y(-54), X(34), Y(-20), X(46), Y(-28), 1.6 * k, '#2b2633'], ['e', X(56), Y(-18), 17 * k, 8 * k, 0, '#c98a45'], ['l', X(44), Y(-14), X(44), Y(-2), 4 * k, '#c98a45'], ['l', X(66), Y(-14), X(66), Y(-2), 4 * k, '#c98a45'], ['c', X(46), Y(-28), 7 * k, '#c98a45'], ['e', X(42), Y(-31), 3 * k, 6 * k, .4, '#6b3f2a'], ['l', X(72), Y(-20), X(80), Y(-30), 3 * k, '#c98a45']); } }) },
    { who: 'The reader', pct: 4, line: 'Reads the travel pages every evening, for the crossword on the back.',
      shapes: person({ skin: SK[1], hc: '#8a8a96', hair: 'short', top: '#a8714d', bot: '#3b3550', hl: [-18, -82], hr: [18, -82], coat: 1,
        front: function (s, X, Y, k) { s.push(['r', X(-25), Y(-114), 50 * k, 38 * k, 2 * k, '#f2efe8'], ['l', X(0), Y(-114), X(0), Y(-76), 1 * k, '#b9b4aa'], ['l', X(-20), Y(-106), X(-5), Y(-106), 2 * k, '#6c6f88'], ['l', X(-20), Y(-99), X(-6), Y(-99), 1.4 * k, '#b9b4aa'], ['l', X(5), Y(-106), X(20), Y(-106), 1.4 * k, '#b9b4aa'], ['l', X(5), Y(-99), X(18), Y(-99), 1.4 * k, '#b9b4aa']); } }) },
    { who: 'Coffee, phone, sunglasses', pct: 91, top: 1, line: 'Three beach tabs open, sunglasses on in December, and a calendar that just went very quiet.',
      shapes: person({ skin: SK[4], hc: '#6b3f2a', hair: 'short', top: '#f2e6d0', bot: '#5b7aa0', tilt: 1, hl: [-14, -58], hr: [12, -98],
        mid: function (s, X, Y, k) { s.push(['l', X(-8), Y(-90), X(8), Y(-48), 2 * k, '#e2553f']); },
        front: function (s, X, Y, k) { s.push(['r', X(8), Y(-112), 9 * k, 14 * k, 2 * k, '#2b2633'], ['r', X(-19), Y(-64), 9 * k, 12 * k, 2 * k, '#e9b949'], ['r', X(-9), Y(-116), 9 * k, 4 * k, 2 * k, '#2b2633'], ['r', X(2), Y(-116), 9 * k, 4 * k, 2 * k, '#2b2633'], ['l', X(-1), Y(-114), X(3), Y(-114), 1.5 * k, '#2b2633']); } }) },
    { who: 'The skater', pct: 8, line: 'Going wherever the next good ramp is. Which is the car park.',
      shapes: person({ skin: SK[0], hc: '#2b2633', hair: 'beanie', top: '#e2553f', bot: '#2b2f3c', hl: [-18, -52], hr: [14, -40],
        front: function (s, X, Y, k) { s.push(['r', X(14), Y(-58), 7 * k, 50 * k, 3.5 * k, '#9fd0c4'], ['c', X(17.5), Y(-52), 2.6 * k, '#2b2633'], ['c', X(17.5), Y(-14), 2.6 * k, '#2b2633']); } }) },
    { who: 'The one with flowers', pct: 10, line: 'Meeting someone off the 18:40. That someone is the one who travelled.',
      shapes: person({ skin: SK[3], hc: '#1d1a22', hair: 'bun', top: '#e9b949', bot: '#3b3550', hl: [-6, -70], hr: [8, -66],
        front: function (s, X, Y, k) { s.push(['p', [[X(-4), Y(-66)], [X(8), Y(-66)], [X(14), Y(-92)], [X(-10), Y(-92)]], '#9fd0c4'], ['c', X(-6), Y(-96), 5 * k, '#e2553f'], ['c', X(4), Y(-99), 5 * k, '#f2a0b4'], ['c', X(12), Y(-94), 5 * k, '#e2553f'], ['c', X(2), Y(-91), 4 * k, '#fff3d2']); } }) },
    { who: 'The new parent', pct: 5, line: 'Sleep first. Holiday later. Much, much later.',
      shapes: person({ skin: SK[5], hc: '#5a3a2a', hair: 'short', top: '#9fd0c4', bot: '#46506a', hr: [22, -60], legs: 'walk',
        front: function (s, X, Y, k) { s.push(['l', X(22), Y(-60), X(32), Y(-34), 3 * k, '#2b2633'], ['p', [[X(28), Y(-50)], [X(64), Y(-50)], [X(60), Y(-22)], [X(32), Y(-22)]], '#d9614c'], ['q', X(30), Y(-50), X(42), Y(-74), X(64), Y(-50), 3 * k, '#d9614c'], ['o', X(36), Y(-10), 7 * k, 2.6 * k, '#2b2633'], ['o', X(58), Y(-10), 7 * k, 2.6 * k, '#2b2633']); } }) },
    { who: 'The courier', pct: 11, line: 'Delivers suitcases all day long. Has never used one.',
      shapes: person({ skin: SK[1], hc: '#2b2633', hair: 'cap', top: '#e9b949', bot: '#2b2f3c', hl: [-16, -68], hr: [16, -68],
        front: function (s, X, Y, k) { s.push(['r', X(-20), Y(-92), 40 * k, 30 * k, 2 * k, '#c98a45'], ['l', X(-20), Y(-80), X(20), Y(-80), 2.4 * k, '#e9d3a8'], ['r', X(-8), Y(-88), 12 * k, 6 * k, 1 * k, '#f7efe3']); } }) },
    { who: 'The runner', pct: 3, line: 'Runs past the station every evening. Never once runs into it.',
      shapes: person({ skin: SK[2], hc: '#1d1a22', hair: 'short', top: '#2f7f7a', bot: '#2b2633', legs: 'run', hl: [-18, -66], hr: [16, -72],
        front: function (s, X, Y, k) { s.push(['r', X(-12), Y(-110), 24 * k, 4 * k, 2 * k, '#e2553f']); } }) },
    { who: 'The open umbrella', pct: 7, line: 'Not a cloud in the sky. Plans for every kind of weather, books for none.',
      shapes: person({ skin: SK[0], hc: '#8a8a96', hair: 'short', top: '#3f5a7a', bot: '#6a5a4a', hr: [10, -70], coat: 1,
        front: function (s, X, Y, k) { var pts = []; for (var i = 0; i <= 10; i++) { var a = Math.PI + i / 10 * Math.PI; pts.push([X(8 + Math.cos(a) * 38), Y(-132 + Math.sin(a) * 22)]); } pts.push([X(46), Y(-132)]); s.push(['l', X(10), Y(-70), X(8), Y(-132), 2.4 * k, '#2b2633'], ['p', pts, '#d9614c'], ['l', X(8), Y(-154), X(8), Y(-132), 1.2 * k, '#f7efe3']); } }) },
  ];
  var N = PEOPLE.length, TOP = 11;
  PEOPLE.forEach(function (p, i) { p.x = 50 + i * 100; p.row = i % 2 === 0 ? 1 : 0; if (p.bench) p.row = 0; p.k = p.row ? 1.56 : 1.3; p.y = p.row ? 446 : 404; p.seen = false; p.lift = 0; p.box = bbox(p.shapes); });
  PEOPLE[4].x = 476; PEOPLE[4].row = 0; PEOPLE[4].k = 1.15; PEOPLE[4].y = 412;

  function bbox(sh) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    function add(x, y, r) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); }
    sh.forEach(function (s) {
      if (s[0] === 'r') { add(s[1], s[2], 0); add(s[1] + s[3], s[2] + s[4], 0); }
      else if (s[0] === 'c') add(s[1], s[2], s[3]);
      else if (s[0] === 'e') add(s[1], s[2], Math.max(s[3], s[4]));
      else if (s[0] === 'o') add(s[1], s[2], s[3]);
      else if (s[0] === 'l') { add(s[1], s[2], s[5] / 2); add(s[3], s[4], s[5] / 2); }
      else if (s[0] === 'q') { add(s[1], s[2], 4); add(s[5], s[6], 4); add((s[1] + s[5]) / 2 * .5 + s[3] * .5, (s[2] + s[6]) / 2 * .5 + s[4] * .5, 4); }
      else if (s[0] === 'p') s[1].forEach(function (q) { add(q[0], q[1], 0); });
    });
    return [x0, y0, x1, y1];
  }

  // ---- drawing helpers
  function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else g.rect(x, y, w, h); }
  function shape(s, outline) {
    var L = outline;
    switch (s[0]) {
      case 'r': rr(s[1], s[2], s[3], s[4], s[5]); if (L) { g.lineWidth = L; g.stroke(); } g.fill(); break;
      case 'c': g.beginPath(); g.arc(s[1], s[2], s[3], 0, 6.2832); if (L) { g.lineWidth = L; g.stroke(); } g.fill(); break;
      case 'e': g.beginPath(); g.ellipse(s[1], s[2], s[3], s[4], s[5], 0, 6.2832); if (L) { g.lineWidth = L; g.stroke(); } g.fill(); break;
      case 'o': g.beginPath(); g.arc(s[1], s[2], s[3], 0, 6.2832); g.lineWidth = s[4] + (L || 0); g.stroke(); break;
      case 'l': g.beginPath(); g.moveTo(s[1], s[2]); g.lineTo(s[3], s[4]); g.lineWidth = s[5] + (L || 0); g.stroke(); break;
      case 'q': g.beginPath(); g.moveTo(s[1], s[2]); g.quadraticCurveTo(s[3], s[4], s[5], s[6]); g.lineWidth = s[7] + (L || 0); g.stroke(); break;
      case 'p': g.beginPath(); s[1].forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); if (L) { g.lineWidth = L; g.stroke(); } g.fill(); break;
      case 't': if (!L) { g.font = 'italic 600 ' + s[3] + 'px "Inter Tight",sans-serif'; g.fillText(s[4], s[1], s[2]); } break;
    }
  }
  function drawPerson(p, outline) {
    g.save(); g.translate(p.x, p.y - p.lift * 8); g.scale(p.k, p.k);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (outline) {
      g.globalAlpha = Math.min(1, outline); g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff';
      p.shapes.forEach(function (s) { shape(s, 9); });
      g.globalAlpha = 1;
    }
    p.shapes.forEach(function (s) { g.fillStyle = s[s.length - 1]; g.strokeStyle = s[s.length - 1]; shape(s, 0); });
    g.restore();
  }

  // ---- the departures board (row three is blank until the high scorer is found)
  var ROWS = [['18:05', 'NORTHFIELD', 'ON TIME'], ['18:12', 'HARBOUR ST', 'ON TIME'], ['18:20', '', '']];
  var FOUND_ROW = ['18:20', 'SUNNY BAY', 'BOARDING'];
  var flaps = null, flapStart = 0, CH = 'ABCDEFGHIJKLMNOPRSTUVWXYZ';

  function background() {
    var sk = g.createLinearGradient(0, -200, 0, 360);
    sk.addColorStop(0, P.sky0); sk.addColorStop(.55, P.sky1); sk.addColorStop(1, P.sky2);
    g.fillStyle = sk; g.fillRect(-400, -1200, VW + 800, 1600);
  }
  function far(px) {
    g.save(); g.translate(px * .25, 0);
    var sg = g.createRadialGradient(1290, 300, 10, 1290, 300, 260); sg.addColorStop(0, P.sun); sg.addColorStop(.25, P.sun); sg.addColorStop(.26, 'rgba(255,255,255,.18)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(900, 0, 800, 420);
    g.translate(px * .2, 0);
    g.fillStyle = P.far; var x = -300, i = 0;
    while (x < VW + 300) { var w = 50 + (i * 37) % 70, h = 60 + (i * 53) % 110; g.fillRect(x, 330 - h, w, h + 40); if (i % 4 === 1) g.fillRect(x + w / 2 - 3, 330 - h - 30, 6, 30); x += w + 6; i++; }
    g.fillStyle = P.near; x = -260; i = 0;
    while (x < VW + 300) { var w2 = 70 + (i * 41) % 60, h2 = 30 + (i * 29) % 60; g.fillRect(x, 352 - h2, w2, h2 + 20); x += w2 + 20; i++; }
    g.restore();
  }
  function hall(px) {
    g.save(); g.translate(px * .7, 0);
    // back wall of the platform
    g.fillStyle = P.wall; g.fillRect(-300, 344, VW + 600, 20);
    // café kiosk
    g.fillStyle = P.kiosk; g.fillRect(40, 236, 250, 132);
    g.fillStyle = P.glass; g.fillRect(60, 280, 210, 46);
    g.fillStyle = P.face; g.font = '700 15px "Space Grotesk",sans-serif'; g.textAlign = 'center'; g.fillText('C A F É', 165, 309);
    for (var i = 0; i < 9; i++) { g.fillStyle = i % 2 ? P.awn2 : P.awn1; g.beginPath(); g.moveTo(28 + i * 30, 214); g.lineTo(58 + i * 30, 214); g.lineTo(58 + i * 30, 240); g.arc(43 + i * 30, 240, 15, 0, Math.PI); g.fill(); }
    g.fillStyle = P.awn2; g.fillRect(24, 206, 278, 10);
    // canopy columns and roof
    g.fillStyle = P.col; [20, 620, 1220, 1780].forEach(function (cx) { g.fillRect(cx - 7, 30, 14, 340); g.fillRect(cx - 13, 360, 26, 10); });
    g.fillStyle = P.roofIn; g.beginPath(); g.moveTo(-300, 0); g.lineTo(VW + 300, 0); g.lineTo(VW + 300, 44); g.lineTo(-300, 44); g.fill();
    g.strokeStyle = P.roof; g.lineWidth = 3;
    for (var t = -300; t < VW + 300; t += 60) { g.beginPath(); g.moveTo(t, 44); g.lineTo(t + 30, 6); g.lineTo(t + 60, 44); g.stroke(); }
    g.fillStyle = P.roof; g.fillRect(-300, 40, VW + 600, 10); g.fillRect(-300, -60, VW + 600, 64);
    // the clock, hung from the canopy
    g.fillStyle = P.col; g.fillRect(806, 48, 4, 26);
    g.beginPath(); g.arc(808, 112, 38, 0, 6.2832); g.fill();
    g.fillStyle = P.face; g.beginPath(); g.arc(808, 112, 31, 0, 6.2832); g.fill();
    g.strokeStyle = P.col; g.lineCap = 'round';
    for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832; g.lineWidth = i % 3 ? 1.5 : 3; g.beginPath(); g.moveTo(808 + Math.cos(a) * 25, 112 + Math.sin(a) * 25); g.lineTo(808 + Math.cos(a) * 29, 112 + Math.sin(a) * 29); g.stroke(); }
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(808, 112); g.lineTo(808 + Math.cos(-1.05) * 15, 112 + Math.sin(-1.05) * 15); g.stroke();
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(808, 112); g.lineTo(808 + Math.cos(1.57) * 23, 112 + Math.sin(1.57) * 23); g.stroke();
    g.strokeStyle = P.hot; g.lineWidth = 1.2; g.beginPath(); g.moveTo(808, 112); g.lineTo(808 + Math.cos(2.6) * 26, 112 + Math.sin(2.6) * 26); g.stroke();
    board();
    g.restore();
  }
  function board() {
    var bx = 1040, by = 82, bw = 400, bh = 132;
    g.fillStyle = P.col; g.fillRect(bx + 60, 48, 5, by - 48); g.fillRect(bx + bw - 65, 48, 5, by - 48);
    g.fillStyle = P.board; rr(bx, by, bw, bh, 8); g.fill();
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(bx + 12, by + 12, bw - 24, 18);
    g.font = '600 11px "Space Grotesk",sans-serif'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.55)';
    g.fillText('DEPARTURES', bx + 18, by + 25); g.textAlign = 'right'; g.fillText('PLATFORM 3', bx + bw - 18, by + 25);
    var now = performance.now();
    for (var r = 0; r < 3; r++) {
      var row = ROWS[r], y = by + 54 + r * 28, cells = [[row[0], 5, bx + 18], [row[1], 11, bx + 104], [row[2], 8, bx + 274]];
      cells.forEach(function (c, ci) {
        var txt = c[0];
        for (var i = 0; i < c[1]; i++) {
          var x = c[2] + i * 14.5, ch = txt[i] || ' ';
          if (r === 2 && flaps) {
            var f = flaps[ci][i]; ch = now >= f.at ? f.ch : CH[(Math.floor(now / 55) + i * 7 + ci * 3) % CH.length];
            if (f.ch === ' ' && now >= f.at) ch = ' ';
          }
          g.fillStyle = r === 2 && flaps && now >= flaps[ci][i].at && ch !== ' ' ? P.hot : '#2f2c3d'; g.fillRect(x, y - 15, 13, 21);
          g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y - 5, 13, 1);
          if (ch !== ' ') { g.fillStyle = r === 2 && flaps ? '#ffffff' : P.amber; g.font = '700 15px "Space Grotesk",monospace'; g.textAlign = 'center'; g.fillText(ch, x + 6.5, y + 1); }
        }
      });
    }
  }
  function front(px) {
    g.save(); g.translate(px, 0);
    g.fillStyle = P.plat; g.fillRect(-400, 364, VW + 800, 94);
    g.fillStyle = P.platTop; g.fillRect(-400, 364, VW + 800, 6);
    g.fillStyle = P.edge; g.fillRect(-400, 450, VW + 800, 7);
    g.fillStyle = 'rgba(0,0,0,.25)'; for (var x = -400; x < VW + 400; x += 18) g.fillRect(x, 450, 9, 7);
    g.fillStyle = P.edge; g.fillRect(-400, 452, VW + 800, 3);
    g.fillStyle = P.bed; g.fillRect(-400, 457, VW + 800, 200);
    // benches (on the people's layer, so the sleeper stays on the bench)
    [[392, 560], [1480, 1640]].forEach(function (b) {
      g.fillStyle = P.col; g.fillRect(b[0] + 10, 368, 6, 36); g.fillRect(b[1] - 16, 368, 6, 36);
      g.fillStyle = P.wood; for (var j = 0; j < 3; j++) g.fillRect(b[0], 334 + j * 11, b[1] - b[0], 7); g.fillRect(b[0] - 4, 366, b[1] - b[0] + 8, 8);
    });

    g.fillStyle = 'rgba(255,255,255,.06)'; for (x = -400; x < VW + 400; x += 40) g.fillRect(x, 478, 22, 34);
    g.fillStyle = P.rail; g.fillRect(-400, 484, VW + 800, 4); g.fillRect(-400, 506, VW + 800, 4);
    g.restore();
  }

  // ---- layout and the render loop
  var W = 0, H = 0, sc = 1, ox = 0, oy = 0, over = 0, pan = 0, dirty = true;
  var askBox = document.querySelector('.ask');
  function fit() {
    var room = innerHeight - 46 - (askBox.getBoundingClientRect().bottom + 14);
    stage.style.height = Math.max(220, room) + 'px';
    W = stage.clientWidth; H = stage.clientHeight; DEMO.fitCanvas(cv, g);
    sc = Math.max(W / VW, (H * .92) / VH); over = Math.max(0, VW * sc - W);
    oy = H - VH * sc; dirty = true;
  }
  addEventListener('resize', fit); fit();
  DEMO.fonts(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '800 40px Syne', '500 20px "Inter Tight"', '400 40px Fraunces']).then(fit);

  var hover = -1, shown = -1, dimA = 0, tweenPct = { from: 0, to: 0, t0: 0 }, found = false, ring = null;
  function render(now) {
    var px = pan; // pointer pan in scene units
    ox = -over / 2 - px * sc * (over > 0 ? 1 : 0);
    g.setTransform(1, 0, 0, 1, 0, 0); var dpr = cv.width / Math.max(1, W);
    g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    var shift = over > 0 ? 0 : px;
    background(); far(shift * 1.4); hall(shift); front(0);
    // people: back row first, each with a soft shadow
    var order = PEOPLE.slice().sort(function (a, b) { return a.row - b.row || a.x - b.x; });
    order.forEach(function (p) {
      g.fillStyle = P.shadow; g.beginPath(); g.ellipse(p.x + (p.bench ? 0 : 6), p.y + (p.bench ? -2 : 0), (p.box[2] - p.box[0]) * p.k * .42, 5, 0, 0, 6.2832); g.fill();
      if (PEOPLE.indexOf(p) !== shown || dimA < .02) drawPerson(p, false);
    });
    if (dimA > .01) {
      g.fillStyle = P.dim; g.globalAlpha = dimA; g.fillRect(-400, -1200, VW + 800, 1900); g.globalAlpha = 1;
      if (shown >= 0) drawPerson(PEOPLE[shown], dimA);
    }
    if (ring) {
      var q = (now - ring.t0) / 900;
      if (q < 1) { g.strokeStyle = P.hot; g.globalAlpha = 1 - q; g.lineWidth = 4 * (1 - q) + 1; g.beginPath(); g.arc(ring.x, ring.y, 30 + q * 140, 0, 6.2832); g.stroke(); g.globalAlpha = 1; }
      else ring = null;
    }
  }

  function toScene(cx, cy) { return [(cx - ox) / sc, (cy - oy) / sc]; }
  function hit(cx, cy) {
    var q = toScene(cx, cy), best = -1;
    for (var i = 0; i < N; i++) {
      var p = PEOPLE[i], b = p.box, x0 = p.x + b[0] * p.k - 6, x1 = p.x + b[2] * p.k + 6, y0 = p.y + b[1] * p.k - 6, y1 = p.y + b[3] * p.k + 6;
      if (q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1) { if (best < 0 || p.row >= PEOPLE[best].row) best = i; }
    }
    return best;
  }

  // ---- tally, card and the found moment
  for (var d = 0; d < N; d++) dotsEl.appendChild(document.createElement('i'));
  function tally() {
    var n = PEOPLE.filter(function (p) { return p.seen; }).length; seenEl.textContent = (n < 10 ? '0' : '') + n;
    PEOPLE.forEach(function (p, i) { dotsEl.children[i].className = p.seen ? (p.top ? 'hit' : 'on') : ''; });
  }
  function show(i) {
    if (i === hover) return; hover = i; dirty = true;
    cv.classList.toggle('on', i >= 0);
    if (i < 0) { card.classList.remove('show'); return; }
    var p = PEOPLE[i]; shown = i;
    if (!p.seen) { p.seen = true; tally(); }
    cWho.textContent = p.who; cLine.textContent = p.line; card.classList.toggle('top', !!p.top);
    tweenPct = { from: 0, to: p.pct, t0: performance.now() };
    placeCard(); card.classList.add('show');
    if (p.top && !found) foundIt(p);
  }
  function placeCard() {
    if (shown < 0) return; var p = PEOPLE[shown];
    var sr = stage.getBoundingClientRect(), askB = askBox.getBoundingClientRect().bottom - sr.top + 8;
    var cx = ox + (p.x + (p.box[0] + p.box[2]) / 2 * p.k) * sc, top = oy + (p.y + p.box[1] * p.k - 10) * sc;
    var cw = card.offsetWidth || 230, ch = card.offsetHeight || 150, side = top - ch - 14 < askB;
    if (side) { // no room above the person: sit beside them instead
      var l = ox + (p.x + p.box[0] * p.k) * sc, r = ox + (p.x + p.box[2] * p.k) * sc, mid = oy + (p.y + (p.box[1] + p.box[3]) / 2 * p.k) * sc;
      cx = r + 16 + cw / 2 < W - 10 ? r + 16 + cw / 2 : l - 16 - cw / 2;
      top = Math.max(askB + ch, Math.min(H - 6, mid + ch / 2));
    }
    cx = Math.max(cw / 2 + 10, Math.min(W - cw / 2 - 10, cx));
    card.classList.toggle('side', side); card.style.left = cx + 'px'; card.style.top = top + 'px';
  }
  function foundIt(p) {
    found = true; ROWS[2] = FOUND_ROW.slice(); var now = performance.now();
    flaps = FOUND_ROW.map(function (txt, ci) { var len = [5, 11, 8][ci], arr = []; for (var i = 0; i < len; i++) arr.push({ ch: txt[i] || ' ', at: now + (reduce ? 0 : 260 + ci * 160 + i * 70) }); return arr; });
    flapStart = now;
    ring = reduce ? null : { x: p.x, y: p.y - 60, t0: now };
    askEm.textContent = 'You found them.';
    chip.disabled = false; chip.classList.add('ready'); chipText.textContent = 'See how we spot it';
  }
  var SIGNALS = [['Fare searches after midnight, five nights running', 38], ['A week off just appeared in the calendar', 31], ['A packing list shared with a friend', 22]];
  SIGNALS.forEach(function (s) { var li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = s[0]; li.lastChild.textContent = '+' + s[1]; howList.appendChild(li); });
  var sumT0 = 0;
  chip.addEventListener('click', function () {
    if (!found) return; how.classList.add('show'); sumT0 = performance.now();
    [].forEach.call(howList.children, function (li, i) { li.style.transitionDelay = (reduce ? 0 : .15 + i * .18) + 's'; });
  });
  document.getElementById('howX').addEventListener('click', function () { how.classList.remove('show'); });

  // ---- input: point, tap, keys
  var lastClient = null;
  stage.addEventListener('pointermove', function (e) { var r = stage.getBoundingClientRect(); lastClient = [e.clientX - r.left, e.clientY - r.top]; show(hit(lastClient[0], lastClient[1])); });
  stage.addEventListener('pointerdown', function (e) { var r = stage.getBoundingClientRect(); lastClient = [e.clientX - r.left, e.clientY - r.top]; show(hit(lastClient[0], lastClient[1])); });
  stage.addEventListener('pointerleave', function () { show(-1); });
  var kbd = -1;
  stage.addEventListener('keydown', function (e) {
    var dir = 0;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') dir = 1;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') dir = -1;
    if (e.key === 'Tab') { var nx = kbd + (e.shiftKey ? -1 : 1); if (nx >= 0 && nx < N) { dir = e.shiftKey ? -1 : 1; } else { show(-1); kbd = -1; return; } }
    if (e.key === 'Escape') { show(-1); kbd = -1; how.classList.remove('show'); return; }
    if (!dir) return; e.preventDefault();
    kbd = kbd < 0 ? (dir > 0 ? 0 : N - 1) : Math.max(0, Math.min(N - 1, kbd + dir));
    var p = PEOPLE[kbd]; panTarget = over > 0 ? Math.max(-over / 2 / sc, Math.min(over / 2 / sc, (p.x - VW / 2))) : 0;
    show(kbd);
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') how.classList.remove('show'); });

  // ---- loop: redraw only when something changes
  var panTarget = 0, lastPx = null;
  function loop(now) {
    var pt = DEMO.pointer;
    if (pt.active && kbd < 0) {
      var r = stage.getBoundingClientRect(), nx = (pt.sx - r.left) / Math.max(1, W) - .5;
      panTarget = over > 0 ? nx * over / sc : nx * 18;
    }
    var np = reduce ? panTarget : pan + (panTarget - pan) * .12;
    if (Math.abs(np - pan) > .01) { pan = np; dirty = true; } else if (pan !== panTarget && Math.abs(np - pan) <= .01) { pan = panTarget; dirty = true; }
    var targetDim = hover >= 0 ? 1 : 0, nd = reduce ? targetDim : dimA + (targetDim - dimA) * .18;
    if (Math.abs(nd - dimA) > .002) { dimA = nd; dirty = true; } else if (dimA !== targetDim) { dimA = targetDim; dirty = true; }
    if (hover < 0 && dimA === 0) shown = -1;
    PEOPLE.forEach(function (p, i) { var tl = i === hover ? 1 : 0, nl = reduce ? tl : p.lift + (tl - p.lift) * .2; if (Math.abs(nl - p.lift) > .002) { p.lift = nl; dirty = true; } else if (p.lift !== tl) { p.lift = tl; dirty = true; } });
    if (flaps && now - flapStart < 2400) dirty = true;
    if (ring) dirty = true;
    if (tweenPct.to && hover >= 0) {
      var q = Math.min(1, (now - tweenPct.t0) / (reduce ? 1 : 520)), v = Math.round(tweenPct.from + (tweenPct.to - tweenPct.from) * (1 - Math.pow(1 - q, 3)));
      cPct.textContent = v + '%';
    }
    if (sumT0) { var sq = Math.min(1, (now - sumT0) / (reduce ? 1 : 1100)); howSum.textContent = Math.round(91 * (1 - Math.pow(1 - sq, 3))); if (sq >= 1) sumT0 = 0; }
    if (dirty) { render(now); placeCard(); dirty = false; }
    requestAnimationFrame(loop);
  }
  DEMO.fonts(['600 11px "Space Grotesk"', '700 15px "Space Grotesk"', 'italic 600 13px "Inter Tight"']).then(function () { dirty = true; });
  requestAnimationFrame(loop);
})();
