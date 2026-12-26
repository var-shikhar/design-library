// Lit districts: a made-up island ferry line. The island is drawn in code as a grid of square cells, split into five
// districts, with a dotted ferry line round the coast and one little pixel boat. Choosing a stop in the list (or
// clicking any cell of the map, or the wheel and arrow keys) flips that district's cells on one by one in a ripple
// that starts at its pier, dims the rest, sails the boat along the line to the stop and deals two or three postcards
// of the place over the map. Pointing at the map names the district under the pointer. List and map stay in step.
// Our own code, drawings and words; the island, the stops and the times are made up.
(function () {
  var reduce = DEMO.reduce, t = DEMO.v;
  var map = document.getElementById('map'), cv = document.getElementById('cv'), g = cv.getContext('2d');
  var tip = document.getElementById('tip'), cardsEl = document.getElementById('cards'), list = document.getElementById('stops');

  // ----- colours (hex, so they can be mixed here; the looks swap them) -----
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
  var BG = hex(DEMO.col('bg', '#f3f0e7')), FG = hex(DEMO.col('fg', '#143533')), ACC = hex(DEMO.col('acc', '#ff6a4d'));
  var LAND = t ? mix(FG, ACC, .18) : hex('#1d5c58'), SEA = t ? hex(t.muted) : hex('#8fb0aa');
  var dark = t && t.mode === 'dark';

  // ----- the island, in cells -----
  var COLS = 44, ROWS = 38, CX = 19.5, CY = 20.5, SX = 15.5, SY = 14;
  function R(a) { return 1 + .16 * Math.sin(3 * a + .6) + .1 * Math.sin(5 * a + 1.9) + .07 * Math.sin(9 * a + .4) + .045 * Math.sin(14 * a + 2.2) + .03 * Math.sin(23 * a + .9); }
  function mainLand(x, y) { var u = (x - CX) / SX, v = (y - CY) / SY; return Math.hypot(u, v) < R(Math.atan2(v, u)); }
  function isletLand(x, y) { var u = (x - 38.5) / 4.2, v = (y - 7.5) / 3.6; return Math.hypot(u, v) < 1 + .14 * Math.sin(3 * Math.atan2(v, u) + 1); }
  var STOPS = [
    { n: 'Harbour Ness', seed: [28, 23], want: [30, 27], line: 'Where every crossing starts: a ticket hut, a tea urn and the gull who owns the bollard.', meta: ['First boat 07:10', 'Every 40 min'],
      cards: [['pier', 'The slipway at first light', 'Stop 01 · the start'], ['boat', 'The Skerry, our only boat', 'Forty seats · dogs welcome'], ['hut', 'Tea hut by the bollard', 'Opens with the first boat']] },
    { n: 'Fennel Market', seed: [17, 28], want: [17, 35], line: 'Saturday stalls under striped awnings, ten minutes up the lane from the slip.', meta: ['12 min from Ness', 'Market on Saturdays'],
      cards: [['market', 'Saturday stalls', 'Ten minutes uphill'], ['fennel', 'Fennel on every verge', 'Late summer']] },
    { n: 'Gull Steps', seed: [8, 17], want: [3, 18], line: 'A long stair cut into the cliff, and a bench at the top that faces the sunset.', meta: ['25 min from Ness', 'Bring good shoes'],
      cards: [['steps', 'The cliff stair', 'Mind the gulls'], ['bench', 'The bench at the top', 'Best at sunset'], ['gulls', 'Residents', 'Loud before eight']] },
    { n: 'Lantern Head', seed: [21, 11], want: [20, 5], line: 'The old light is a reading room now, with the best view of the weather coming in.', meta: ['38 min from Ness', 'Open ten till four'],
      cards: [['light', 'The old light', 'Climb to the lamp'], ['books', 'The reading room', 'Quiet, please']] },
    { n: 'Little Wend', seed: [38.5, 7.5], want: [35, 9], line: 'One pier, one tree, one café. The last boat back leaves at six, so watch the clock.', meta: ['50 min from Ness', 'Last boat 18:00'],
      cards: [['islet', 'Little Wend from the boat', 'The end of the line'], ['cafe', 'The one café', 'Cake until it runs out']] },
  ];
  var cells = [], grid = [];
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
    var x = c + .5, y = r + .5, d = -1;
    var bay = Math.hypot(x - 29.6, y - 27.4) < 2.5 || Math.hypot(x - 4.5, y - 26) < 1.6;
    if (isletLand(x, y)) d = 4;
    else if (mainLand(x, y) && !bay) { var best = 1e9; for (var k = 0; k < 4; k++) { var dd = Math.hypot(x - STOPS[k].seed[0], (y - STOPS[k].seed[1]) * 1.15); if (dd < best) { best = dd; d = k; } } }
    var cell = { c: c, r: r, d: d };
    grid[r * COLS + c] = cell; if (d >= 0) cells.push(cell);
  }
  function at(c, r) { return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : grid[r * COLS + c]; }
  function land(c, r) { var q = at(c, r); return q && q.d >= 0; }
  // how far inland each cell sits (for a little relief), and which cells touch the sea
  cells.forEach(function (q) { q.coast = !land(q.c + 1, q.r) || !land(q.c - 1, q.r) || !land(q.c, q.r + 1) || !land(q.c, q.r - 1); });
  cells.forEach(function (q) { var m = 9; cells.forEach(function (o) { if (o.coast) { var dd = Math.max(Math.abs(o.c - q.c), Math.abs(o.r - q.r)); if (dd < m) m = dd; } }); q.inland = m; q.n = (Math.sin(q.c * 12.9898 + q.r * 78.233) * 43758.5453) % 1; if (q.n < 0) q.n += 1; });
  STOPS.forEach(function (s, i) {
    var best = 1e9; cells.forEach(function (q) { if (q.d === i && q.coast) { var dd = Math.hypot(q.c + .5 - s.want[0], q.r + .5 - s.want[1]); if (dd < best) { best = dd; s.port = q; } } });
    s.count = cells.filter(function (q) { return q.d === i; }).length;
    var sx = 0, sy = 0; cells.forEach(function (q) { if (q.d === i) { sx += q.c + .5; sy += q.r + .5; } }); s.mid = [sx / s.count, sy / s.count];
  });
  cells.forEach(function (q) { var p = STOPS[q.d].port; q.dist = Math.hypot(q.c - p.c, q.r - p.r); });

  // ----- the ferry line: round the main island just offshore, then across to the islet -----
  function ring(a) { var k = R(a) + .3; return [CX + k * SX * Math.cos(a), CY + k * SY * Math.sin(a)]; }
  var th = STOPS.slice(0, 4).map(function (s) { return Math.atan2((s.port.r + .5 - CY) / SY, (s.port.c + .5 - CX) / SX); });
  for (var i = 1; i < 4; i++) while (th[i] <= th[i - 1]) th[i] += Math.PI * 2;
  var route = [], stopS = [];
  function push(p) { var L = route.length ? route[route.length - 1] : null; route.push({ x: p[0], y: p[1], s: L ? L.s + Math.hypot(p[0] - L.x, p[1] - L.y) : 0 }); }
  for (i = 0; i < 3; i++) { stopS[i] = route.length; for (var a = th[i]; a < th[i + 1]; a += .02) push(ring(a)); }
  stopS[3] = route.length; var p4 = ring(th[3]);
  var P5 = STOPS[4].port, i5 = [P5.c + .5 - 2.2, P5.r + .5 + 1.2], ctl = [(p4[0] + i5[0]) / 2 + 2, Math.min(p4[1], i5[1]) - 1.5];
  for (var u = 0; u <= 1.0001; u += .02) push([(1 - u) * (1 - u) * p4[0] + 2 * u * (1 - u) * ctl[0] + u * u * i5[0], (1 - u) * (1 - u) * p4[1] + 2 * u * (1 - u) * ctl[1] + u * u * i5[1]]);
  stopS[4] = route.length - 1;
  stopS = stopS.map(function (ix) { return route[ix].s; });
  var dock = STOPS.map(function (s, k) { return pointAt(stopS[k]); });
  function pointAt(s) {
    if (s <= 0) return route[0]; var L = route[route.length - 1]; if (s >= L.s) return L;
    var lo = 0, hi = route.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (route[m].s < s) lo = m; else hi = m; }
    var A = route[lo], B = route[hi], f = (s - A.s) / (B.s - A.s || 1);
    return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, dx: B.x - A.x };
  }
  // dotted cells along the line (and short spurs to each pier), each with its place along the line
  var dots = [], seen = {};
  function dotLine(ax, ay, bx, by, s0, s1) {
    var n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4);
    for (var j = 0; j <= n; j++) { var f = j / (n || 1), x = ax + (bx - ax) * f, y = ay + (by - ay) * f, c = Math.floor(x), r = Math.floor(y), key = c + ',' + r; if (!seen[key] && at(c, r) && !land(c, r)) { seen[key] = 1; dots.push({ c: c, r: r, s: s0 + (s1 - s0) * f }); } }
  }
  for (i = 1; i < route.length; i++) dotLine(route[i - 1].x, route[i - 1].y, route[i].x, route[i].y, route[i - 1].s, route[i].s);
  STOPS.forEach(function (s, k) { dotLine(dock[k].x, dock[k].y, s.port.c + .5, s.port.r + .5, -1, -1); });

  // ----- layout -----
  var W = 0, H = 0, cs = 10, ox = 0, oy = 0, base = document.createElement('canvas'), bg2 = base.getContext('2d');
  function layout() {
    var dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    cs = Math.max(5, Math.floor(Math.min(W * .95 / COLS, (H - 76) / ROWS)));
    ox = Math.round((W - cs * COLS) / 2); oy = Math.max(8, Math.round((H - 64 - cs * ROWS) / 2) + 4);
    base.width = cv.width; base.height = cv.height; bg2.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg2.clearRect(0, 0, W, H);
    bg2.fillStyle = css(SEA, dark ? .5 : .6);
    var dsz = Math.max(1.2, cs * .13);
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (!land(c, r)) bg2.fillRect(ox + c * cs + cs / 2 - dsz / 2, oy + r * cs + cs / 2 - dsz / 2, dsz, dsz);
    // a few rocks offshore
    bg2.fillStyle = css(FG, .45);
    [[3, 8], [4, 9], [40, 31], [41, 31], [27, 36], [11, 4], [34, 16], [1, 30]].forEach(function (p) { if (!land(p[0], p[1])) bg2.fillRect(ox + p[0] * cs + cs * .2, oy + p[1] * cs + cs * .2, cs * .6, cs * .6); });
    // the island's name in the sea, a north arrow and a scale bar, all in the same square language
    bg2.fillStyle = css(FG, .62); bg2.font = '500 ' + Math.max(9, cs * .62) + 'px "Space Grotesk",monospace';
    bg2.textBaseline = 'middle'; spaced(bg2, 'ISLE OF WEND', ox + cs * 1, oy + cs * 1.5, cs * .32);
    bg2.fillStyle = css(FG, .4); bg2.font = '500 ' + Math.max(8, cs * .5) + 'px "Space Grotesk",monospace';
    spaced(bg2, '56°N · ONE BOAT · FIVE STOPS', ox + cs * 1, oy + cs * 2.6, cs * .18);
    var nx = ox + cs * (COLS - 2), ny = oy + cs * (ROWS - 5.5);
    bg2.fillStyle = css(FG, .7); [[0, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [0, 3]].forEach(function (p) { bg2.fillRect(nx + p[0] * cs * .45, ny + p[1] * cs * .45, cs * .4, cs * .4); });
    bg2.font = '600 ' + Math.max(9, cs * .6) + 'px "Space Grotesk",monospace'; bg2.textAlign = 'center'; bg2.fillText('N', nx + cs * .2, ny - cs * .55); bg2.textAlign = 'left';
    var sx = ox + cs * (COLS - 6), sy = oy + cs * (ROWS - 1.4);
    for (var k = 0; k < 4; k++) { bg2.fillStyle = css(FG, k % 2 ? .25 : .7); bg2.fillRect(sx + k * cs, sy, cs, cs * .3); }
    bg2.fillStyle = css(FG, .55); bg2.font = '500 ' + Math.max(8, cs * .48) + 'px "Space Grotesk",monospace'; bg2.fillText('1 KM', sx, sy - cs * .45);
    placeCards(true);
    dirty = true;
  }
  function spaced(ctx, s, x, y, gap) { for (var i = 0; i < s.length; i++) { ctx.fillText(s[i], x, y); x += ctx.measureText(s[i]).width + gap; } }

  // ----- state -----
  var sel = -1, prev = -1, selT = 0, unselT = 0, hover = -1, dim = 0, dirty = true, busyUntil = 0;
  var FLIP = reduce ? 1 : 300, DLY = reduce ? 0 : 26;
  var boat = { s: stopS[0], from: stopS[0], to: stopS[0], t0: 0, dur: 1, face: 1, trail0: stopS[0] };
  function choose(i, how) {
    if (i === sel || i < 0 || i >= STOPS.length) return;
    var now = performance.now();
    prev = sel; sel = i; unselT = selT = now;
    busyUntil = now + 40 * DLY + FLIP + 900;
    boat.from = boat.s; boat.to = stopS[i]; boat.t0 = now; boat.trail0 = boat.s;
    boat.dur = reduce ? 1 : Math.min(1700, 520 + Math.abs(boat.to - boat.from) * 22);
    [].forEach.call(list.children, function (li, k) { li.classList.toggle('on', k === i); li.querySelector('.stop').setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    if (how === 'map' || how === 'key') { var li = list.children[i]; if (li.scrollIntoView && li.parentNode.parentNode.scrollHeight > li.parentNode.parentNode.clientHeight) li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); }
    dealCards(i); dirty = true;
    if (tip.classList.contains('on') && hover >= 0) tipText(hover);
  }

  // ----- the list -----
  STOPS.forEach(function (s, i) {
    var li = document.createElement('li');
    li.innerHTML = '<button class="stop" type="button" aria-expanded="false"><span class="n">0' + (i + 1) + '</span><span class="nm"></span><span class="pl" aria-hidden="true"></span></button>' +
      '<div class="more"><div><p></p><div class="row"><span>' + s.meta[0] + '</span><span>' + s.meta[1] + '</span><span class="pill">Sailings</span></div></div></div>';
    li.querySelector('.nm').textContent = s.n; li.querySelector('p').textContent = s.line;
    li.querySelector('.stop').addEventListener('click', function () { choose(i, 'list'); });
    li.querySelector('.stop').addEventListener('pointerenter', function () { hover = i; dirty = true; });
    li.querySelector('.stop').addEventListener('pointerleave', function () { hover = -1; dirty = true; });
    list.appendChild(li);
  });

  // ----- pointer on the map -----
  function cellAt(e) { var b = cv.getBoundingClientRect(), c = Math.floor((e.clientX - b.left - ox) / cs), r = Math.floor((e.clientY - b.top - oy) / cs); return at(c, r); }
  cv.addEventListener('pointermove', function (e) {
    var q = cellAt(e), d = q && q.d >= 0 ? q.d : -1;
    if (d !== hover) { hover = d; dirty = true; }
    cv.classList.toggle('hot', d >= 0);
    if (d >= 0) {
      var b = map.getBoundingClientRect();
      tipText(d);
      var tx = e.clientX - b.left, ty = e.clientY - b.top; if (tx > b.width - 230) tx -= 250;
      tip.style.left = tx + 'px'; tip.style.top = ty + 'px'; tip.classList.add('on');
    } else tip.classList.remove('on');
  });
  function tipText(d) { tip.innerHTML = '<b>0' + (d + 1) + '</b>' + STOPS[d].n + '<small>' + (d === sel ? 'chosen' : 'click to choose') + '</small>'; }
  cv.addEventListener('pointerleave', function () { hover = -1; tip.classList.remove('on'); dirty = true; });
  cv.addEventListener('click', function (e) { var q = cellAt(e); if (q && q.d >= 0) choose(q.d, 'map'); });
  // the wheel and the arrow keys step along the line
  var acc = 0, lastStep = 0;
  addEventListener('wheel', function (e) {
    var side = e.target.closest && e.target.closest('.side'); if (side && side.scrollHeight > side.clientHeight + 4) return;
    acc += e.deltaY; var now = performance.now();
    if (Math.abs(acc) > 80 && now - lastStep > 480) { choose(sel < 0 ? (acc > 0 ? 0 : 4) : (sel + (acc > 0 ? 1 : -1) + 5) % 5, 'key'); acc = 0; lastStep = now; }
  }, { passive: true });
  addEventListener('keydown', function (e) {
    var k = e.key, step = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 0;
    if (!step) return; e.preventDefault();
    var n = sel < 0 ? (step > 0 ? 0 : 4) : (sel + step + 5) % 5; choose(n, 'key'); list.children[n].querySelector('.stop').focus({ preventScroll: true });
  });

  // ----- postcards: our own flat drawings -----
  var P = { sky: '#cfe3df', sea: '#2e7b80', sea2: '#3f9196', sand: '#f0d6a0', co: '#ff6a4d', cr: '#fbf6ea', ink: '#173a37', gr: '#7fae7a', gr2: '#5d9160', sun: '#ffc857' };
  function rect(x, y, w, h, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"/>'; }
  function waves(y, n) { var s = ''; for (var i = 0; i < n; i++) s += '<path d="M' + (6 + i * 23) + ' ' + (y + (i % 2) * 7) + 'h12" stroke="' + P.cr + '" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'; return s; }
  function gull(x, y, s) { return '<path d="M' + x + ' ' + y + 'q' + 3 * s + ' ' + -3 * s + ' ' + 6 * s + ' 0q' + 3 * s + ' ' + -3 * s + ' ' + 6 * s + ' 0" fill="none" stroke="' + P.ink + '" stroke-width="1.4" stroke-linecap="round"/>'; }
  var ART = {
    pier: function () { return rect(0, 0, 120, 84, P.sky) + '<circle cx="92" cy="22" r="11" fill="' + P.sun + '"/>' + rect(0, 50, 120, 34, P.sea) + waves(64, 5) + rect(0, 44, 84, 5, P.ink) + [8, 26, 44, 62, 80].map(function (x) { return rect(x, 49, 3, 18, P.ink); }).join('') + rect(56, 30, 18, 14, P.co) + '<path d="M54 31l11-8 11 8z" fill="' + P.ink + '"/>' + gull(24, 20, 1) + gull(40, 14, .8); },
    boat: function () { return rect(0, 0, 120, 84, P.sky) + rect(0, 52, 120, 32, P.sea) + waves(70, 5) + '<path d="M18 52h84l-9 13H27z" fill="' + P.co + '"/>' + rect(36, 38, 40, 14, P.cr) + [40, 50, 60].map(function (x) { return rect(x, 42, 6, 5, P.sea); }).join('') + rect(64, 26, 8, 12, P.ink) + rect(64, 26, 8, 3, P.co) + '<path d="M18 52h84" stroke="' + P.ink + '" stroke-width="2"/>' + gull(84, 18, 1); },
    hut: function () { return rect(0, 0, 120, 84, P.sky) + rect(0, 60, 120, 24, P.sand) + rect(30, 30, 50, 32, P.cr) + '<path d="M26 32l29-16 29 16z" fill="' + P.co + '"/><path d="M26 32l29-16 29 16" fill="none" stroke="' + P.ink + '" stroke-width="2"/>' + rect(40, 38, 16, 12, P.sea2) + rect(62, 40, 10, 22, P.ink) + rect(86, 46, 8, 16, P.ink) + '<circle cx="90" cy="44" r="5" fill="' + P.ink + '"/>' + gull(92, 30, .9); },
    market: function () { var s = rect(0, 0, 120, 84, P.sky) + rect(0, 62, 120, 22, P.sand); [[8, P.co], [44, P.sea2], [80, P.co]].forEach(function (a) { var x = a[0]; s += rect(x, 24, 32, 8, a[1]) + rect(x + 8, 24, 8, 8, P.cr) + rect(x + 24, 24, 8, 8, P.cr); for (var k = 0; k < 4; k++) s += '<circle cx="' + (x + 4 + k * 8) + '" cy="32" r="4" fill="' + (k % 2 ? P.cr : a[1]) + '"/>'; s += rect(x + 2, 36, 2, 26, P.ink) + rect(x + 28, 36, 2, 26, P.ink) + rect(x + 4, 50, 24, 12, '#c98f52'); for (k = 0; k < 4; k++) s += '<circle cx="' + (x + 8 + k * 5.5) + '" cy="49" r="2.6" fill="' + [P.co, P.sun, P.gr, P.co][k] + '"/>'; }); return s; },
    fennel: function () { var s = rect(0, 0, 120, 84, P.sky) + '<circle cx="24" cy="20" r="9" fill="' + P.sun + '"/>' + rect(0, 66, 120, 18, P.gr2); [16, 34, 52, 70, 88, 104].forEach(function (x, i) { var top = 22 + (i % 3) * 7; s += '<path d="M' + x + ' 70V' + top + '" stroke="' + P.gr2 + '" stroke-width="2"/>'; for (var k = -2; k <= 2; k++) s += '<path d="M' + x + ' ' + (top + 6) + 'L' + (x + k * 5) + ' ' + top + '" stroke="' + P.gr2 + '" stroke-width="1"/><circle cx="' + (x + k * 5) + '" cy="' + top + '" r="2.4" fill="' + P.sun + '"/>'; }); return s; },
    steps: function () { var s = rect(0, 0, 120, 84, P.sky) + rect(0, 60, 120, 24, P.sea) + waves(72, 5) + '<path d="M40 84V20h80v64z" fill="' + P.gr2 + '"/><path d="M40 20h80v8H40z" fill="' + P.gr + '"/>'; for (var k = 0; k < 7; k++) s += rect(44 + (k % 2) * 30, 30 + k * 7, 34, 3, P.cr); return s + gull(12, 24, 1) + gull(22, 34, .7); },
    bench: function () { return rect(0, 0, 120, 84, P.co) + '<circle cx="60" cy="56" r="20" fill="' + P.sun + '"/>' + rect(0, 56, 120, 28, P.sea) + waves(66, 5) + '<path d="M0 62c30-8 50-6 70-2v24H0z" fill="' + P.gr2 + '"/>' + rect(14, 52, 34, 4, P.ink) + rect(14, 44, 34, 3, P.ink) + rect(16, 56, 3, 8, P.ink) + rect(43, 56, 3, 8, P.ink); },
    gulls: function () { return rect(0, 0, 120, 84, P.sky) + rect(0, 64, 120, 20, P.sea) + rect(52, 50, 16, 34, P.ink) + rect(48, 48, 24, 4, P.ink) + '<path d="M60 48c-12 0-14-12-4-14 6-1 10 3 12 8 8 0 10 4 8 6z" fill="' + P.cr + '" stroke="' + P.ink + '" stroke-width="1.6"/><path d="M71 44l8-1-7 4z" fill="' + P.sun + '"/>' + gull(18, 22, 1.2) + gull(34, 14, .9) + gull(86, 20, 1.1); },
    light: function () { return rect(0, 0, 120, 84, P.ink) + '<path d="M60 22L0 6v30z" fill="' + P.sun + '" opacity=".55"/><path d="M60 22l60-16v30z" fill="' + P.sun + '" opacity=".35"/>' + '<path d="M0 84V66c30-10 80-10 120 0v18z" fill="' + P.gr2 + '"/>' + '<path d="M50 70l4-44h12l4 44z" fill="' + P.cr + '"/>' + '<path d="M51.2 56h17.6l.7 8H50.5zM52.6 40h14.8l.6 8H52z" fill="' + P.co + '"/>' + rect(54, 16, 12, 10, P.sun) + '<path d="M52 16l8-7 8 7z" fill="' + P.co + '"/>'; },
    books: function () { var s = rect(0, 0, 120, 84, P.cr) + rect(66, 10, 42, 40, P.sky) + rect(66, 34, 42, 16, P.sea) + '<path d="M66 10h42v40H66zM87 10v40M66 30h42" fill="none" stroke="' + P.ink + '" stroke-width="2.4"/>' + rect(0, 66, 120, 18, '#c98f52'); var cols = [P.co, P.sea, P.sun, P.ink, P.gr2, P.co]; for (var k = 0; k < 6; k++) s += rect(10 + k * 8, 34 + (k % 3) * 4, 7, 32 - (k % 3) * 4, cols[k]); return s + rect(62, 58, 30, 8, P.co) + rect(64, 54, 26, 4, P.sun); },
    islet: function () { return rect(0, 0, 120, 84, P.sun) + '<circle cx="86" cy="40" r="15" fill="' + P.co + '"/>' + rect(0, 48, 120, 36, P.sea) + waves(66, 5) + '<path d="M20 50c10-12 40-14 56 0z" fill="' + P.gr2 + '"/>' + rect(46, 26, 3, 16, P.ink) + '<circle cx="47.5" cy="24" r="9" fill="' + P.gr + '"/>' + rect(74, 47, 26, 3, P.ink) + rect(80, 50, 2, 8, P.ink) + rect(94, 50, 2, 8, P.ink); },
    cafe: function () { return rect(0, 0, 120, 84, P.sky) + rect(0, 64, 120, 20, P.sand) + rect(24, 30, 56, 34, P.cr) + rect(20, 24, 64, 8, P.ink) + rect(32, 40, 16, 24, P.sea2) + rect(56, 40, 16, 12, P.sea2) + '<path d="M86 64V38" stroke="' + P.ink + '" stroke-width="2"/><path d="M70 40c4-14 28-14 32 0z" fill="' + P.co + '"/>' + rect(78, 56, 16, 3, P.ink) + '<path d="M40 14h10l-1 6h-8z" fill="' + P.co + '"/><path d="M50 15c3 0 3 4 0 4" fill="none" stroke="' + P.co + '" stroke-width="1.4"/>'; },
  };
  function card(c, k) {
    var el = document.createElement('div'); el.className = 'pc';
    el.innerHTML = '<svg viewBox="0 0 120 84" aria-hidden="true">' + ART[c[0]]() + '</svg><span class="stamp">0' + (k + 1) + '</span><p></p><small></small>';
    el.querySelector('p').textContent = c[1]; el.querySelector('small').textContent = c[2];
    return el;
  }
  var live = [];
  function anchor(i) {
    var s = STOPS[i], mx = ox + s.mid[0] * cs, my = oy + s.mid[1] * cs, cw = Math.min(176, Math.max(120, innerWidth * .13)), best = null, bd = -1;
    // the fan goes where it hides least of the chosen district: the spot on the map farthest from it
    [[.28, .3], [.72, .3], [.28, .7], [.72, .7], [.5, .5]].forEach(function (c) { var d = Math.hypot(c[0] * W - mx, (c[1] * H - my) * 1.2); if (d > bd) { bd = d; best = c; } });
    return [best[0] * W, best[1] * H, cw];
  }
  function placeCards(now) {
    if (sel < 0) return;
    var A = anchor(sel), n = live.length, cw = A[2], ch = cw * 1.02;
    live.forEach(function (el, k) {
      var f = k - (n - 1) / 2, x = A[0] + f * cw * .6 - cw / 2, y = A[1] + Math.abs(f) * 16 - ch / 2, rot = f * 9 + (k % 2 ? 2 : -2);
      x = Math.max(12, Math.min(W - cw - 22, x)); y = Math.max(8, Math.min(H - ch - 50, y));
      el.dataset.x = x; el.dataset.y = y; el.dataset.r = rot;
      if (now) { el.style.transitionDelay = '0ms'; el.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg)'; }
    });
  }
  function dealCards(i) {
    live.forEach(function (el, k) {
      el.style.transitionDelay = k * 40 + 'ms'; el.classList.add('out');
      el.style.transform = 'translate(' + el.dataset.x + 'px,' + (+el.dataset.y + 70) + 'px) rotate(' + (+el.dataset.r - 14) + 'deg)';
      setTimeout(function () { el.remove(); }, 700);
    });
    live = STOPS[i].cards.map(function (c, k) { var el = card(c, i); cardsEl.appendChild(el); return el; });
    placeCards(false);
    live.forEach(function (el, k) {
      el.style.transition = 'none';
      el.style.transform = 'translate(' + (W + 40) + 'px,' + (+el.dataset.y - 60) + 'px) rotate(' + (24 + k * 6) + 'deg)';
      el.getBoundingClientRect();
      el.style.transition = ''; el.style.transitionDelay = (reduce ? 0 : 160 + k * 90) + 'ms';
      el.style.transform = 'translate(' + el.dataset.x + 'px,' + el.dataset.y + 'px) rotate(' + el.dataset.r + 'deg)';
    });
  }

  // ----- drawing -----
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function landCol(q) { var k = q.d * .055 + Math.min(3, q.inland) * .03; return dark ? mix(LAND, BG, k * .9) : mix(LAND, FG, k * .8); }
  function draw(now) {
    g.clearRect(0, 0, W, H); g.drawImage(base, 0, 0, W, H);
    var busy = now < busyUntil;
    var dt = sel >= 0 ? 1 : 0; dim += (dt - dim) * (reduce ? 1 : .12); if (Math.abs(dt - dim) > .01) busy = true; else dim = dt;
    // boat
    if (now < boat.t0 + boat.dur) { var f = ease(Math.min(1, (now - boat.t0) / boat.dur)); boat.s = boat.from + (boat.to - boat.from) * f; busy = true; } else boat.s = boat.to;
    // the dotted line, lit behind the boat on the leg it just sailed
    var lo = Math.min(boat.trail0, boat.s), hi = Math.max(boat.trail0, boat.s), ds = cs * .32;
    dots.forEach(function (o) {
      var on = o.s >= 0 && sel >= 0 && o.s >= lo - .01 && o.s <= hi + .01;
      g.fillStyle = on ? css(ACC) : css(FG, .5);
      var z = on ? ds * 1.35 : ds; g.fillRect(ox + o.c * cs + cs / 2 - z / 2, oy + o.r * cs + cs / 2 - z / 2, z, z);
    });
    var gap = Math.max(1, cs * .1), sz = cs - gap;
    for (var i = 0; i < cells.length; i++) {
      var q = cells[i], col = landCol(q), a = 1, sy = 1, lit = mix(ACC, FG, q.inland >= 3 ? .14 : q.inland === 2 ? .07 : 0);
      if (q.d === hover && q.d !== sel) col = dark ? mix(col, FG, .2) : mix(col, FG, .25);
      if (q.d === sel) {
        var p = Math.max(0, Math.min(1, (now - selT - q.dist * DLY) / FLIP));
        sy = Math.max(.08, Math.abs(Math.cos(p * Math.PI))); col = p < .5 ? col : mix(lit, [255, 255, 255], p < .8 ? (.8 - p) * .9 : 0);
      } else if (q.d === prev) {
        var p2 = Math.max(0, Math.min(1, (now - unselT - q.dist * DLY * .6) / FLIP));
        sy = Math.max(.08, Math.abs(Math.cos(p2 * Math.PI))); col = p2 < .5 ? lit : mix(col, BG, .5 * dim);
      } else col = mix(col, BG, .5 * dim * (q.d === hover ? .3 : 1));
      g.fillStyle = css(col, a);
      var h = sz * sy; g.fillRect(ox + q.c * cs + gap / 2, oy + q.r * cs + gap / 2 + (sz - h) / 2, sz, h);
      if (q.d === sel && sy > .9 && now - selT > q.dist * DLY + FLIP * .5) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(ox + q.c * cs + gap / 2, oy + q.r * cs + gap / 2, sz, Math.max(1, sz * .14)); }
    }
    // district borders: a wider seam between cells of different districts
    g.fillStyle = css(BG);
    var seam = Math.max(1.5, cs * .2);
    for (i = 0; i < cells.length; i++) { var o = cells[i], rt = at(o.c + 1, o.r), dn = at(o.c, o.r + 1);
      if (rt && rt.d >= 0 && rt.d !== o.d) g.fillRect(ox + (o.c + 1) * cs - seam / 2, oy + o.r * cs - .5, seam, cs + 1);
      if (dn && dn.d >= 0 && dn.d !== o.d) g.fillRect(ox + o.c * cs - .5, oy + (o.r + 1) * cs - seam / 2, cs + 1, seam); }
    if (hover >= 0 && hover !== sel) { g.fillStyle = css(ACC); var hz = cs * .3; for (i = 0; i < cells.length; i++) if (cells[i].d === hover) g.fillRect(ox + cells[i].c * cs + cs / 2 - hz / 2, oy + cells[i].r * cs + cs / 2 - hz / 2, hz, hz); }
    // piers: a square with the stop number; the chosen one is filled and carries its name
    g.textAlign = 'center'; g.textBaseline = 'middle';
    STOPS.forEach(function (s, k) {
      var px = ox + (s.port.c + .5) * cs, py = oy + (s.port.r + .5) * cs, z = cs * 1.55, on = k === sel;
      g.fillStyle = on ? css(ACC) : css(BG); g.fillRect(px - z / 2, py - z / 2, z, z);
      g.strokeStyle = css(FG); g.lineWidth = Math.max(1.2, cs * .1); g.strokeRect(px - z / 2, py - z / 2, z, z);
      g.fillStyle = on ? '#1b120e' : css(FG); g.font = '600 ' + Math.round(cs * .78) + 'px "Space Grotesk",monospace'; g.fillText(String(k + 1), px, py + 1);
      if (on || k === hover) {
        var label = s.n.toUpperCase(); g.font = '600 ' + Math.max(9, Math.round(cs * .62)) + 'px "Space Grotesk",monospace';
        var w = g.measureText(label).width + cs * .9, left = s.port.c > COLS * .55 || k === 0, lx = left ? px - z / 2 - w - cs * .3 : px + z / 2 + cs * .3;
        g.fillStyle = on ? css(FG) : css(BG, .92); g.fillRect(lx, py - cs * .55, w, cs * 1.1);
        if (!on) { g.strokeStyle = css(FG, .5); g.lineWidth = 1; g.strokeRect(lx, py - cs * .55, w, cs * 1.1); }
        g.fillStyle = on ? css(BG) : css(FG); g.fillText(label, lx + w / 2, py + 1);
      }
    });
    // the boat, a small sprite made of squares
    var bp = pointAt(boat.s), moving = now < boat.t0 + boat.dur; if (moving && bp.dx) boat.face = (bp.dx * (boat.to - boat.from)) >= 0 ? 1 : -1;
    var u = cs * .3, bx = ox + bp.x * cs, by = oy + bp.y * cs + (moving && !reduce ? Math.sin((now - boat.t0) / 90) * u * .4 : 0);
    var hull = [[-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [3, 1], [4, 0], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]], cab = [[-1, 0], [0, 0], [1, 0], [-1, -1], [0, -1]], fun = [[1, -1], [1, -2]];
    function sq(list, c) { g.fillStyle = c; list.forEach(function (p) { g.fillRect(bx + p[0] * u * boat.face - u / 2, by + p[1] * u - u / 2, u + .5, u + .5); }); }
    g.fillStyle = css(BG); g.fillRect(bx - u * 4.2, by - u * 2.8, u * 9.4, u * 5.6);
    sq(hull, css(ACC)); sq(cab, css(FG)); sq(fun, css(FG));
    if (moving && !reduce) { g.fillStyle = css(FG, .35); for (var w2 = 1; w2 < 4; w2++) g.fillRect(bx - boat.face * u * (4 + w2 * 1.3), by + u * 1.5, u * .8, u * .4); }
    return busy;
  }
  function loop(now) { if (dirty || now < busyUntil || draw.busy) { draw.busy = draw(now); dirty = false; } requestAnimationFrame(loop); }
  addEventListener('resize', function () { layout(); });
  DEMO.fonts(['500 12px "Space Grotesk"', '600 12px "Space Grotesk"']).then(function () { layout(); requestAnimationFrame(loop); });
})();
