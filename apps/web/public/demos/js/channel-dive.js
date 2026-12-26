// Channel dive: a small mint-and-cream pocket television, drawn in code, sits on a desk in front of a cork wall.
// Scrolling pushes the camera into it: the casing grows and slides out past the edges until the glass fills the
// screen. Once inside, each scroll step turns the dial: a short burst of static, then the next channel (a test card,
// a forecast of made-up islands, a pixel clock that shows how far you have come, a good-night card). Scroll back
// and the camera pulls out again. Before you dive in, drag the dial to flip channels on the small screen.
// Our own code, drawings, pixel font and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('scene'), g = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, L = {}, wallC = null;
  var NCH = 5;

  // ---- colours
  function hx(c) { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); var n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b); return '#' + A.map(function (v, i) { var x = Math.round(v + (B[i] - v) * t); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function rgba(c, a) { var A = hx(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
  var dark = !!(T && T.mode === 'dark');
  var C = T ? {
    wall: T.bg, ink: T.fg, acc: T.acc,
    body: mix(T.acc, dark ? '#000000' : '#ffffff', dark ? .1 : .42),
    face: dark ? mix(T.fg, T.bg, .06) : mix(T.bg, '#ffffff', .72),
    desk: mix(T.bg, T.fg, dark ? .2 : .58), deskTop: mix(T.bg, T.fg, dark ? .3 : .42),
  } : { wall: '#c99a63', ink: '#2b1d12', acc: '#ff5a36', body: '#93d4bb', face: '#f5ecd8', desk: '#6a3f25', deskTop: '#8f5a37' };
  C.pink = T && dark ? T.bg : C.ink; // ink on the light control panel
  if (T) document.body.style.color = T.fg;
  var PHOS = '#c4ff5c', TVBLUE = '#2f3dff', SEA = '#1d4fd6';
  var BRAND = (T ? T.words[0] : 'Lorem').toUpperCase();

  // ---- a 5x7 pixel font of our own
  var GL = {
    A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.', C: '.###. #...# #.... #.... #.... #...# .###.',
    D: '####. #...# #...# #...# #...# #...# ####.', E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....',
    G: '.###. #...# #.... #.### #...# #...# .####', H: '#...# #...# #...# ##### #...# #...# #...#', I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
    J: '..### ...#. ...#. ...#. ...#. #..#. .##..', K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
    M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# ##..# #.#.# #..## #...# #...# #...#', O: '.###. #...# #...# #...# #...# #...# .###.',
    P: '####. #...# #...# ####. #.... #.... #....', Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#',
    S: '.#### #.... #.... .###. ....# ....# ####.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', U: '#...# #...# #...# #...# #...# #...# .###.',
    V: '#...# #...# #...# #...# #...# .#.#. ..#..', W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
    0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.', 2: '.###. #...# ....# ...#. ..#.. .#... #####',
    3: '####. ....# ....# .###. ....# ....# ####.', 4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.',
    6: '.###. #.... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. .#... .#... .#...', 8: '.###. #...# #...# .###. #...# #...# .###.',
    9: '.###. #...# #...# .#### ....# ....# .###.', '.': '..... ..... ..... ..... ..... .##.. .##..', ':': '..... .##.. .##.. ..... .##.. .##.. .....',
    '-': '..... ..... ..... .###. ..... ..... .....', '°': '.##.. #..#. .##.. ..... ..... ..... .....', '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
    '?': '.###. #...# ....# ...#. ..#.. ..... ..#..', '/': '....# ...#. ...#. ..#.. .#... .#... #....', '>': '.#... ..#.. ...#. ....# ...#. ..#.. .#...',
    '<': '...#. ..#.. .#... #.... .#... ..#.. ...#.', '·': '..... ..... ..... ..#.. ..... ..... .....', '^': '..#.. .#.#. #...# ..... ..... ..... .....',
  };
  for (var k in GL) GL[k] = GL[k].replace(/ /g, '');
  // Pixel text: one path of squares, filled once (and glowed once). y is the top of the line.
  function ptext(s, x, y, px, col, align, glow) {
    s = String(s).toUpperCase(); var step = px * 6, tw = s.length * step - px;
    var x0 = align === 'center' ? x - tw / 2 : align === 'right' ? x - tw : x, q = px * .86;
    g.beginPath();
    for (var i = 0; i < s.length; i++) { var gl = GL[s[i]]; if (!gl) continue; for (var j = 0; j < 35; j++) if (gl.charCodeAt(j) === 35) g.rect(x0 + i * step + (j % 5) * px, y + ((j / 5) | 0) * px, q, q); }
    g.fillStyle = col; if (glow) { g.shadowColor = col; g.shadowBlur = px * glow; } g.fill(); g.shadowBlur = 0;
    return tw;
  }
  function rr(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---- layout (world units = pixels at camera scale 1)
  function layout() {
    W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(cv);
    var bw = Math.min(W * .5, H * .56 * 1.42, 780); if (W < 760) bw = Math.min(W * .84, H * .5 * 1.42);
    var bh = bw / 1.42;
    L.bw = bw; L.bh = bh; L.cx = W < 760 ? W / 2 : W * .585; L.bx = L.cx - bw / 2; L.by = H * .49 - bh / 2;
    L.legH = bh * .08; L.deskY = L.by + bh + L.legH;
    L.sx = L.bx + bw * .07; L.sy = L.by + bh * .12; L.sw = bw * .58; L.sh = bh * .76; L.sr = bh * .1;
    L.px = L.bx + bw * .7; L.py = L.by + bh * .09; L.pw = bw * .255; L.ph = bh * .82;
    L.dx = L.px + L.pw / 2; L.dy = L.py + L.ph * .3; L.dr = Math.min(L.pw * .36, L.ph * .19);
    // the cork wall: speckles drawn once
    wallC = document.createElement('canvas'); wallC.width = Math.ceil(W * dpr); wallC.height = Math.ceil(H * dpr);
    var w = wallC.getContext('2d'); w.scale(dpr, dpr); w.fillStyle = C.wall; w.fillRect(0, 0, W, H); seed = 11;
    var lite = dark ? 'rgba(255,255,255,' : 'rgba(255,240,215,', shade = dark ? 'rgba(0,0,0,' : 'rgba(70,35,10,';
    for (var i = 0; i < W * H / 260; i++) {
      w.fillStyle = (rnd() < .55 ? shade : lite) + (.05 + rnd() * .16).toFixed(3) + ')';
      var s = .8 + rnd() * 2.6; w.beginPath(); w.ellipse(rnd() * W, rnd() * H, s, s * (.5 + rnd() * .6), rnd() * 3, 0, 7); w.fill();
    }
    var vg = w.createRadialGradient(W * .55, H * .45, H * .2, W * .55, H * .45, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, dark ? 'rgba(0,0,0,.45)' : 'rgba(60,30,10,.28)'); w.fillStyle = vg; w.fillRect(0, 0, W, H);
    noiseC.width = 160; noiseC.height = 100;
    dirty = true;
  }
  var noiseC = document.createElement('canvas'), ng = noiseC.getContext('2d');
  var scan = document.createElement('canvas'); scan.width = 1; scan.height = 3;
  (function () { var s = scan.getContext('2d'); s.fillStyle = 'rgba(0,0,0,.28)'; s.fillRect(0, 2, 1, 1); s.fillStyle = 'rgba(255,255,255,.035)'; s.fillRect(0, 0, 1, 1); })();
  var scanPat = g.createPattern(scan, 'repeat');

  // ---- the world: wall, pinned notes, desk, props, the set
  function pin(x, y, r) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + r * .4, y + r * .5, r, 0, 7); g.fill(); g.fillStyle = C.acc; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .32, 0, 7); g.fill(); }
  function world(ox, oy) {
    var bw = L.bw, bh = L.bh, bx = L.bx, by = L.by, u = bh;
    g.drawImage(wallC, 0, 0, W, H);
    // a postcard and a schedule pinned to the wall (they shift a little with the pointer)
    g.save(); g.translate(ox * .6, oy * .6);
    var pcx = bx + bw * .9, pcy = by - bh * .36;
    if (W >= 760) {
      g.save(); g.translate(L.bx - bw * .02, by - u * .3); g.rotate(-.07);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-u * .2 + 4, -u * .13 + 6, u * .4, u * .27);
      g.fillStyle = '#fbf3e2'; g.fillRect(-u * .2, -u * .13, u * .4, u * .27);
      var bands = ['#ffb347', '#ff7a4d', '#e2456b', '#7a3b8f'];
      for (var b = 0; b < 4; b++) { g.fillStyle = bands[b]; g.fillRect(-u * .18, -u * .11 + b * u * .045, u * .36, u * .045); }
      g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(0, -u * .02, u * .05, Math.PI, 0); g.fill();
      g.fillStyle = '#2b1d12'; g.font = '500 ' + Math.round(u * .03) + 'px "Space Grotesk",monospace'; g.textAlign = 'center'; g.fillText('GREETINGS FROM CH 02', 0, u * .115);
      g.restore(); pin(L.bx - bw * .02, by - u * .42, u * .018);
    }
    g.save(); g.translate(pcx, pcy); g.rotate(.05);
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(-u * .18 + 4, -u * .02 + 6, u * .36, u * .3);
    g.fillStyle = '#fffbea'; g.fillRect(-u * .18, -u * .02, u * .36, u * .3);
    g.strokeStyle = 'rgba(60,120,200,.25)'; g.lineWidth = 1; for (var ln = 1; ln < 7; ln++) { g.beginPath(); g.moveTo(-u * .16, ln * u * .04); g.lineTo(u * .16, ln * u * .04); g.stroke(); }
    g.fillStyle = '#2b1d12'; g.textAlign = 'left'; g.font = '700 ' + Math.round(u * .034) + 'px "Space Grotesk",monospace'; g.fillText('TONIGHT', -u * .15, u * .03);
    g.font = '500 ' + Math.round(u * .026) + 'px "Space Grotesk",monospace';
    ['19:00  TEST CARD', '20:00  ISLES', '22:00  CLOCK', '23:00  GOOD NIGHT'].forEach(function (s, i) { g.fillText(s, -u * .15, u * .075 + i * u * .04); });
    g.restore(); pin(pcx, pcy - u * .005, u * .018);
    g.restore();
    // desk
    var dy = L.deskY;
    g.fillStyle = C.deskTop; g.fillRect(-W, dy, W * 3, u * .05);
    var dg = g.createLinearGradient(0, dy + u * .05, 0, H + u); dg.addColorStop(0, C.desk); dg.addColorStop(1, mix(C.desk, '#000000', .45));
    g.fillStyle = dg; g.fillRect(-W, dy + u * .05, W * 3, H + u * 2);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(-W, dy, W * 3, 2);
    g.save(); g.translate(ox, oy * .3);
    // plant (right) and a stack of tapes (left)
    var plx = bx + bw * 1.12, ply = dy;
    if (plx < W + u * .3) {
      var leaves = [[-.9, .34], [-.5, .42], [-.15, .46], [.2, .44], [.55, .38], [.9, .3], [-.3, .3], [.35, .28]];
      leaves.forEach(function (l, i) { g.save(); g.translate(plx, ply - u * .2); g.rotate(l[0] * .9); g.fillStyle = i % 2 ? '#3f8f4e' : '#57a85f'; g.beginPath(); g.ellipse(0, -u * l[1] * .5, u * .045, u * l[1] * .5, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -u * l[1] * .9); g.stroke(); g.restore(); });
      g.fillStyle = '#c8603c'; g.beginPath(); g.moveTo(plx - u * .13, ply - u * .22); g.lineTo(plx + u * .13, ply - u * .22); g.lineTo(plx + u * .1, ply); g.lineTo(plx - u * .1, ply); g.closePath(); g.fill();
      g.fillStyle = '#a84a2c'; g.fillRect(plx - u * .14, ply - u * .25, u * .28, u * .05);
    }
    var tx = bx - bw * .2, cols = ['#2f3dff', '#ffd23f', '#e2456b'];
    if (tx > -u * .4) for (var t = 0; t < 3; t++) {
      var ty = dy - (t + 1) * u * .065, off = (t % 2 ? .02 : -.015) * u;
      g.fillStyle = 'rgba(0,0,0,.2)'; rr(tx - u * .17 + off + 3, ty + 3, u * .34, u * .06, u * .01); g.fill();
      g.fillStyle = cols[t]; rr(tx - u * .17 + off, ty, u * .34, u * .06, u * .01); g.fill();
      g.fillStyle = '#fbf3e2'; g.fillRect(tx - u * .11 + off, ty + u * .015, u * .22, u * .03);
      g.fillStyle = '#2b1d12'; g.font = '500 ' + Math.round(u * .02) + 'px "Space Grotesk",monospace'; g.textAlign = 'center'; g.fillText(['SIDE A', 'MIX 02', 'ISLES'][t], tx + off, ty + u * .037);
    }
    g.restore();
    // the set: shadow, legs, antennas
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(L.cx, dy + u * .01, bw * .52, u * .05, 0, 0, 7); g.fill();
    g.fillStyle = mix(C.pink, '#000000', .2);
    [[.18, -1], [.82, 1]].forEach(function (lg) { var lx = bx + bw * lg[0]; g.beginPath(); g.moveTo(lx - u * .05, by + bh - 2); g.lineTo(lx + u * .05, by + bh - 2); g.lineTo(lx + u * .03 + lg[1] * u * .03, dy); g.lineTo(lx - u * .03 + lg[1] * u * .03, dy); g.closePath(); g.fill(); });
    var ax = bx + bw * .64; g.strokeStyle = mix(C.ink, '#888888', .35); g.lineCap = 'round'; g.lineWidth = u * .014;
    [[-.5, -.46], [.42, -.38]].forEach(function (a) { g.beginPath(); g.moveTo(ax, by + 2); g.lineTo(ax + bw * a[0] * .5, by + bh * a[1]); g.stroke(); g.fillStyle = C.ink; g.beginPath(); g.arc(ax + bw * a[0] * .5, by + bh * a[1], u * .022, 0, 7); g.fill(); });
    g.fillStyle = C.ink; g.beginPath(); g.ellipse(ax, by + 2, u * .07, u * .04, 0, Math.PI, 0); g.fill();
    // body
    rr(bx, by, bw, bh, bh * .17); g.fillStyle = C.body; g.fill();
    var hl = g.createLinearGradient(0, by, 0, by + bh); hl.addColorStop(0, 'rgba(255,255,255,.34)'); hl.addColorStop(.18, 'rgba(255,255,255,0)'); hl.addColorStop(.8, 'rgba(0,0,0,0)'); hl.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = hl; g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1.5; g.stroke();
    // bezel
    var pad = bh * .035; rr(L.sx - pad, L.sy - pad, L.sw + pad * 2, L.sh + pad * 2, L.sr + pad); g.fillStyle = '#16140f'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.stroke();
    // control panel: dial, grille, label, lamp
    rr(L.px, L.py, L.pw, L.ph, bh * .07); g.fillStyle = C.face; g.fill(); g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 1; g.stroke();
    var dx = L.dx, dyy = L.dy, R = L.dr;
    g.fillStyle = C.pink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 ' + Math.round(R * .22) + 'px "Space Grotesk",monospace';
    for (var n = 0; n < NCH; n++) { var an = -Math.PI * .5 + (n - 2) * .62; g.fillText('0' + n, dx + Math.cos(an) * R * 1.3, dyy + Math.sin(an) * R * 1.3); }
    for (var tk = 0; tk < 25; tk++) { var a2 = -Math.PI * .5 + (tk - 12) * .124; g.strokeStyle = rgba(C.pink, tk % 3 ? .28 : .6); g.lineWidth = 1.2; g.beginPath(); g.moveTo(dx + Math.cos(a2) * R * 1.04, dyy + Math.sin(a2) * R * 1.04); g.lineTo(dx + Math.cos(a2) * R * (tk % 3 ? 1.1 : 1.15), dyy + Math.sin(a2) * R * (tk % 3 ? 1.1 : 1.15)); g.stroke(); }
    g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(dx + R * .06, dyy + R * .1, R * .92, 0, 7); g.fill();
    var kg = g.createRadialGradient(dx - R * .3, dyy - R * .35, R * .1, dx, dyy, R); kg.addColorStop(0, mix(C.acc, '#ffffff', .35)); kg.addColorStop(1, mix(C.acc, '#000000', .15));
    g.fillStyle = kg; g.beginPath(); g.arc(dx, dyy, R * .9, 0, 7); g.fill();
    for (var rd = 0; rd < 28; rd++) { var a3 = dial.ang + rd / 28 * Math.PI * 2; g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(dx + Math.cos(a3) * R * .78, dyy + Math.sin(a3) * R * .78); g.lineTo(dx + Math.cos(a3) * R * .9, dyy + Math.sin(a3) * R * .9); g.stroke(); }
    g.fillStyle = mix(C.face, '#ffffff', .4); g.beginPath(); g.arc(dx, dyy, R * .5, 0, 7); g.fill();
    g.strokeStyle = C.pink; g.lineWidth = R * .1; g.lineCap = 'round'; g.beginPath(); g.moveTo(dx + Math.cos(dial.ang) * R * .12, dyy + Math.sin(dial.ang) * R * .12); g.lineTo(dx + Math.cos(dial.ang) * R * .44, dyy + Math.sin(dial.ang) * R * .44); g.stroke();
    g.fillStyle = C.pink; g.font = '700 ' + Math.round(L.pw * .075) + 'px "Space Grotesk",monospace'; g.textAlign = 'center';
    g.fillText(BRAND.slice(0, 8) + ' · 7', dx, L.py + L.ph * .6);
    var gx0 = L.px + L.pw * .16, gy0 = L.py + L.ph * .67, gw = L.pw * .68, gh = L.ph * .26, gc = 7, grw = 5;
    g.fillStyle = rgba(C.pink, .62);
    for (var gy = 0; gy < grw; gy++) for (var gx = 0; gx < gc; gx++) { g.beginPath(); g.arc(gx0 + gx * gw / (gc - 1), gy0 + gy * gh / (grw - 1), L.pw * .022, 0, 7); g.fill(); }
    g.fillStyle = PHOS; g.shadowColor = PHOS; g.shadowBlur = 8; g.beginPath(); g.arc(L.px + L.pw * .86, L.py + L.ph * .6 - L.pw * .03, L.pw * .025, 0, 7); g.fill(); g.shadowBlur = 0;
  }

  // ---- channels, drawn in screen pixels so they stay sharp at any zoom
  function chHero(x, y, w, h, u) {
    var bg = g.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * .7); bg.addColorStop(0, '#16261c'); bg.addColorStop(1, '#040806');
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    var px = u / 100, cx = x + w / 2, cy = y + h / 2;
    ptext('Tune in to', cx, cy - px * 10.5, px, PHOS, 'center', 2.2);
    ptext('something new.', cx, cy + px * 1.5, px, PHOS, 'center', 2.2);
    var sp = px * .5; ptext(cam.e > .6 ? 'scroll to change channel' : 'scroll to climb in  ^', cx, cy + px * 15, sp, rgba(PHOS, .55), 'center');
    for (var i = 0; i < NCH; i++) { g.fillStyle = i === 0 ? PHOS : rgba(PHOS, .22); g.fillRect(cx + (i - 2) * px * 2.6 - px * .7, cy + px * 21, px * 1.4, px * 1.4); }
  }
  function chTest(x, y, w, h, u) {
    var bars = ['#f4efe0', '#f2c230', '#5fd3c0', '#7ec850', '#ef6f9c', '#ef5a3a', '#5263f0', '#1c1a22'];
    var bh = h * .68, bw = w / bars.length;
    bars.forEach(function (c, i) { g.fillStyle = c; g.fillRect(x + i * bw, y, bw + 1, bh); });
    for (var s = 0; s < 8; s++) { var v = Math.round(s / 7 * 235 + 10); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x + s * w / 8, y + bh, w / 8 + 1, h * .14); }
    for (var r = 0; r < 8; r++) { g.fillStyle = bars[7 - r]; g.fillRect(x + r * bw, y + bh + h * .14, bw + 1, h * .18); }
    var cx = x + w / 2, cy = y + h * .42, R = Math.min(w, h) * .3;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.fillStyle = '#26232c'; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1; var st = R / 4;
    for (var gx = -4; gx <= 4; gx++) { g.beginPath(); g.moveTo(cx + gx * st, cy - R); g.lineTo(cx + gx * st, cy + R); g.stroke(); g.beginPath(); g.moveTo(cx - R, cy + gx * st); g.lineTo(cx + R, cy + gx * st); g.stroke(); }
    g.fillStyle = '#f2c230'; g.fillRect(cx - R, cy + R * .45, R * 2, R * .55);
    g.restore();
    g.strokeStyle = '#f4efe0'; g.lineWidth = Math.max(2, u * .006); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    var px = R / 26; g.fillStyle = '#111'; g.fillRect(cx - R * .78, cy - px * 5.5, R * 1.56, px * 11);
    ptext(BRAND.slice(0, 7), cx, cy - px * 3.5, px, '#f4efe0', 'center');
    ptext('test card 01', cx, cy + R * .58, px * .62, '#1c1a22', 'center');
  }
  function island(cx, cy, r, sd, sand, land) {
    seed = sd; var n = 22, rad = [];
    for (var i = 0; i < n; i++) rad.push(r * (.72 + rnd() * .38));
    [[sand, 1.12], [land, .9]].forEach(function (lay) {
      var pts = rad.map(function (q, j) { var a = j / n * Math.PI * 2; return [cx + Math.cos(a) * q * lay[1] * 1.3, cy + Math.sin(a) * q * lay[1] * .8]; });
      g.fillStyle = lay[0]; g.beginPath();
      for (var j = 0; j <= n; j++) { var p0 = pts[j % n], p1 = pts[(j + 1) % n], mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2; if (j === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p0[0], p0[1], mx, my); }
      g.closePath(); g.fill();
    });
  }
  function icon(kind, x, y, px) {
    var sun = ['..#..', '#.#.#', '.###.', '#####', '.###.', '#.#.#', '..#..'], cloud = ['.....', '..##.', '.####', '######', '######', '.....', '.....'];
    var rows = kind === 'sun' ? sun : cloud, col = kind === 'sun' ? '#ffd23f' : '#f4f6ff';
    g.fillStyle = col; rows.forEach(function (rw, j) { for (var i = 0; i < rw.length; i++) if (rw[i] === '#') g.fillRect(x + i * px, y + j * px, px * .9, px * .9); });
    if (kind === 'rain') { g.fillStyle = '#7fd2ff'; for (var d = 0; d < 3; d++) g.fillRect(x + (1 + d * 2) * px, y + 6 * px, px * .9, px * 1.6); }
  }
  function chIsles(x, y, w, h, u, loc) {
    var bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#2a5ff0'); bg.addColorStop(1, '#173aa8'); g.fillStyle = bg; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = Math.max(1, u * .003);
    for (var r = 0; r < 12; r++) { var yy = y + h * (.15 + r * .075); g.beginPath(); for (var xx = 0; xx <= w; xx += w / 40) { var v = yy + Math.sin(xx / w * 18 + r * 1.7 + loc * 6) * h * .008; if (xx === 0) g.moveTo(x + xx, v); else g.lineTo(x + xx, v); } g.stroke(); }
    var isl = [[.27, .52, .14, 3, 'Mora', '24°', 'sun'], [.62, .38, .1, 9, 'Tess', '19°', 'cloud'], [.72, .72, .12, 21, 'Ulu', '16°', 'rain']];
    isl.forEach(function (s) {
      island(x + w * s[0], y + h * s[1], Math.min(w, h * 1.4) * s[2], s[3], '#f3dc9a', '#4fb06a');
      var px = u / 150, lx = x + w * s[0], ly = y + h * s[1];
      icon(s[6], lx - px * 9, ly - px * 4, px * 1.3);
      ptext(s[5], lx + px * 1, ly - px * 3.5, px * 1.1, '#ffffff', 'left', 1.4);
      ptext(s[4], lx, ly + Math.min(w, h * 1.4) * s[2] * .85 + px * 2, px * .7, '#ffffff', 'center');
    });
    // clouds drift across with the scroll
    g.fillStyle = 'rgba(255,255,255,.18)';
    for (var c = 0; c < 3; c++) { var ccx = x + w * (((c * .37 + loc * .5 + .2) % 1 + 1) % 1), ccy = y + h * (.25 + c * .22); g.beginPath(); g.ellipse(ccx, ccy, w * .09, h * .035, 0, 0, 7); g.ellipse(ccx + w * .05, ccy - h * .02, w * .06, h * .03, 0, 0, 7); g.fill(); }
    var bandH = Math.max(18, h * .1); g.fillStyle = '#ffd23f'; g.fillRect(x, y + h * .05, w * .46, bandH);
    var px2 = bandH / 11; ptext('isle forecast', x + w * .03, y + h * .05 + (bandH - px2 * 7) / 2, px2, '#14143a', 'left');
    g.fillStyle = 'rgba(10,20,70,.75)'; g.fillRect(x, y + h - bandH, w, bandH);
    ptext('wind nw 12 · seas calm · ferry on time', x + w * .03, y + h - bandH + (bandH - px2 * .7 * 7) / 2, px2 * .7, '#dfe6ff', 'left');
  }
  function chClock(x, y, w, h, u, p) {
    var bg = g.createRadialGradient(x + w / 2, y + h * .45, 0, x + w / 2, y + h * .45, Math.max(w, h) * .7); bg.addColorStop(0, '#4250ff'); bg.addColorStop(1, '#1a1f9e');
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    var mins = Math.round(clamp((p - 1) / 4, 0, 1) * 240), hh = 19 + Math.floor(mins / 60), mm = mins % 60;
    var s = hh + ':' + (mm < 10 ? '0' : '') + mm, px = Math.min(w * .66 / 29, h * .32 / 7, u * .03), cx = x + w / 2, cy = y + h * .46;
    ptext('on air since 19:00', cx, cy - px * 6.2, px * .14, 'rgba(240,238,255,.8)', 'center');
    ptext(s, cx, cy - px * 3.5, px, '#f3f0ff', 'center', 1.2);
    var n = 24, fill = Math.round(clamp((p - 1) / 4, 0, 1) * n), bw2 = w * .6 / n;
    for (var i = 0; i < n; i++) { g.fillStyle = i < fill ? '#c4ff5c' : 'rgba(240,238,255,.18)'; g.fillRect(cx - w * .3 + i * bw2, cy + px * 5, bw2 * .7, px * .55); }
    ptext('time on this page', cx, cy + px * 6.6, px * .12, 'rgba(240,238,255,.7)', 'center');
  }
  var backBtn = null;
  function chEnd(x, y, w, h, u) {
    var bg = g.createLinearGradient(x, y, x + w * .4, y + h); bg.addColorStop(0, T ? mix(T.acc, '#ffffff', .1) : '#ff7a4d'); bg.addColorStop(1, T ? mix(T.acc, '#000000', .55) : '#5b1f4a');
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    var cx = x + w / 2, cy = y + h * .46, fs = u * .15;
    ptext('that is all for tonight', cx, cy - fs * .95, u / 260, 'rgba(255,246,232,.85)', 'center');
    g.fillStyle = '#fff6e8'; g.textAlign = 'center'; g.font = 'italic 400 ' + Math.round(fs) + 'px "Instrument Serif",serif'; g.fillText('Good night.', cx, cy + fs * .25);
    var px = u / 300, label = 'back to the desk', tw = label.length * px * 6, bw = tw + px * 14, bh = px * 15, bx = cx - bw / 2, by = cy + fs * .6;
    rr(bx, by, bw, bh, bh / 2); g.fillStyle = backHover ? '#fff6e8' : 'rgba(255,246,232,.0)'; g.fill(); g.strokeStyle = '#fff6e8'; g.lineWidth = Math.max(1.5, px * .8); g.stroke();
    ptext(label, cx, by + (bh - px * 7) / 2, px, backHover ? '#3a1530' : '#fff6e8', 'center');
    backBtn = [bx, by, bw, bh];
  }
  var CH = [chHero, chTest, chIsles, chClock, chEnd];

  // ---- input: scroll (with a snap to the nearest channel), the dial, the channel buttons
  var MAX = NCH; // 0 = on the desk, 1 = inside on channel 0, 2..5 = channels 1..4
  var sc = DEMO.vscroll({ max: MAX, wheel: .00075, touch: .0016, ease: reduce ? .5 : .1 });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') sc.target = clamp(Math.round(sc.target) + 1, 0, MAX);
    if (e.key === 'ArrowUp' || e.key === 'PageUp') sc.target = clamp(Math.round(sc.target) - 1, 0, MAX);
  });
  var dial = { ang: -Math.PI / 2 + (0 - 2) * .62, ch: 0, st: 0, drag: false, acc: 0, last: 0, moved: 0 };
  function setDial(ch) { dial.ch = ch; dial.st = 1; dialTarget = -Math.PI / 2 + (ch - 2) * .62; }
  var dialTarget = dial.ang, cam = { S: 1, Fx: 0, Fy: 0, e: 0 }, backHover = false, ptr = { x: -1, y: -1 };
  function toScreen(x, y) { return [(x - cam.Fx) * cam.S + W / 2, (y - cam.Fy) * cam.S + H / 2]; }
  function overDial(x, y) { if (cam.e > .35) return false; var d = toScreen(L.dx, L.dy); return Math.hypot(x - d[0], y - d[1]) < L.dr * cam.S * 1.25; }
  function overBack(x, y) { return backBtn && shownCh === 4 && cam.e > .9 && x > backBtn[0] && x < backBtn[0] + backBtn[2] && y > backBtn[1] && y < backBtn[1] + backBtn[3]; }
  cv.addEventListener('pointerdown', function (e) {
    if (overDial(e.clientX, e.clientY)) {
      var d = toScreen(L.dx, L.dy); dial.drag = true; dial.moved = 0; dial.acc = 0; dial.last = Math.atan2(e.clientY - d[1], e.clientX - d[0]);
      cv.setPointerCapture(e.pointerId); document.body.style.cursor = 'grabbing';
    } else if (overBack(e.clientX, e.clientY)) { sc.target = 0; }
  });
  cv.addEventListener('pointermove', function (e) {
    ptr.x = e.clientX; ptr.y = e.clientY;
    if (dial.drag) {
      var d = toScreen(L.dx, L.dy), a = Math.atan2(e.clientY - d[1], e.clientX - d[0]), da = a - dial.last;
      if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; dial.last = a; dial.moved += Math.abs(da);
      dial.acc += da; dial.ang += da; dialTarget = dial.ang;
      while (Math.abs(dial.acc) > .62) { var sgn = dial.acc > 0 ? 1 : -1; dial.acc -= sgn * .62; dial.ch = (dial.ch + sgn + NCH) % NCH; dial.st = 1; }
      dirty = true; return;
    }
    var hb = overBack(e.clientX, e.clientY); if (hb !== backHover) { backHover = hb; dirty = true; }
    cv.style.cursor = overDial(e.clientX, e.clientY) ? 'grab' : hb ? 'pointer' : '';
  });
  function endDrag(e) {
    if (!dial.drag) return; dial.drag = false; document.body.style.cursor = '';
    if (dial.moved < .05) setDial((dial.ch + 1) % NCH); else dialTarget = -Math.PI / 2 + (dial.ch - 2) * .62 + Math.round((dial.ang - (-Math.PI / 2 + (dial.ch - 2) * .62)) / (Math.PI * 2)) * Math.PI * 2;
    dirty = true;
  }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  var btns = [].slice.call(document.querySelectorAll('#chs button'));
  btns.forEach(function (b) { b.addEventListener('click', function () { var k = +b.getAttribute('data-ch'); sc.target = k === 0 ? 1 : k + 1; sc.last = performance.now(); }); });

  // ---- frame
  var dirty = true, lastSig = '', shownCh = 0, shownBtn = -1, inside = false;
  function frame() {
    requestAnimationFrame(frame);
    if (performance.now() - sc.last > 220 && !dial.drag) sc.target = Math.round(sc.target);
    if (!dial.drag) { var dd = dialTarget - dial.ang; dial.ang += Math.abs(dd) < 1e-3 ? dd : dd * .2; }
    dial.st = dial.st < .02 ? 0 : dial.st * (reduce ? .5 : .88);
    var P = DEMO.pointer, p = sc.cur;
    var sig = p.toFixed(4) + '|' + P.sx.toFixed(1) + '|' + P.sy.toFixed(1) + '|' + dial.ang.toFixed(4) + '|' + dial.st.toFixed(3) + '|' + dial.ch + '|' + backHover;
    if (sig === lastSig && !dirty) return; lastSig = sig; dirty = false;
    var d = clamp(p, 0, 1), e = d * d * (3 - 2 * d);
    var scx = L.sx + L.sw / 2, scy = L.sy + L.sh / 2, Sf = Math.max(W / L.sw, H / L.sh) * 1.03, S = Math.exp(Math.log(Sf) * e);
    var tx = scx + (W / 2 - scx) * e, ty = scy + (H / 2 - scy) * e;
    cam.S = S; cam.e = e; cam.Fx = scx - (tx - W / 2) / S; cam.Fy = scy - (ty - H / 2) / S;
    var ox = (P.sx / W - .5) * -22 * (1 - e), oy = (P.sy / H - .5) * -12 * (1 - e);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (e < .999) {
      g.setTransform(dpr * S, 0, 0, dpr * S, dpr * (W / 2 - cam.Fx * S), dpr * (H / 2 - cam.Fy * S));
      world(ox, oy);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (e > 0) { g.fillStyle = 'rgba(0,0,0,' + (e * .5).toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
    }
    // the screen
    var s0 = toScreen(L.sx, L.sy), sx = s0[0], sy = s0[1], sw = L.sw * S, sh = L.sh * S, r = L.sr * S * (1 - e);
    var f = p - Math.floor(p), st = p > 1.2 ? clamp(1 - Math.abs(f - .5) / .13, 0, 1) : 0;
    st = Math.max(st, dial.st * (p < 1.5 ? 1 : 0)); if (reduce) st *= .35;
    var ch = p < 1.5 ? dial.ch : clamp(Math.floor(p - .5), 1, 4);
    shownCh = ch;
    // lay the picture out in the part of the glass that is on screen, so it stays whole as the glass outgrows the view
    var cx0 = Math.max(sx, 0), cy0 = Math.max(sy, 0), cw = Math.min(sx + sw, W) - cx0, chh = Math.min(sy + sh, H) - cy0;
    var u = Math.min(cw, chh * 1.38) * (1 - .25 * e);
    g.save(); rr(sx, sy, sw, sh, r); g.clip();
    var roll = reduce ? 0 : st * sh * .07;
    g.save(); g.translate(0, roll);
    g.fillStyle = '#050806'; g.fillRect(sx, sy, sw, sh);
    CH[ch](cx0, cy0, cw, chh, u, ch === 3 ? p : p - (ch + 1));
    g.restore();
    if (roll > 0) { g.fillStyle = '#050505'; g.fillRect(sx, sy, sw, roll); }
    // OSD
    var opx = Math.max(1.6, u / 260);
    ptext('ch 0' + ch, Math.min(sx + sw, W) - Math.max(12, sw * .035) - (e > .6 ? 14 : 0), Math.max(sy + Math.max(10, sh * .05), e > .6 ? 62 : -1e4), opx * (1 + e * .6), PHOS, 'right', 1.5);
    // static
    if (st > .01) {
      var id = ng.createImageData(160, 100), dta = id.data;
      for (var i = 0; i < dta.length; i += 4) { var v = Math.random() * 255 | 0; dta[i] = dta[i + 1] = dta[i + 2] = v; dta[i + 3] = 255; }
      ng.putImageData(id, 0, 0); g.globalAlpha = st * .92; g.imageSmoothingEnabled = false; g.drawImage(noiseC, sx, sy, sw, sh); g.imageSmoothingEnabled = true; g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,' + (st * .25).toFixed(3) + ')'; g.fillRect(sx, sy + ((p * 3.7) % 1) * sh, sw, sh * .04);
    }
    // glass: scanlines, curve, gloss
    g.fillStyle = scanPat; g.fillRect(sx, sy, sw, sh);
    var vg = g.createRadialGradient(sx + sw / 2, sy + sh / 2, Math.min(sw, sh) * .35, sx + sw / 2, sy + sh / 2, Math.hypot(sw, sh) * .58);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(sx, sy, sw, sh);
    if (e < .98) { var gl = g.createLinearGradient(sx, sy, sx + sw * .5, sy + sh * .7); gl.addColorStop(0, 'rgba(255,255,255,' + (.16 * (1 - e)).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(sx, sy, sw, sh); }
    g.restore();
    // page state
    var isIn = e > .6; if (isIn !== inside) { inside = isIn; document.body.classList.toggle('inside', inside); }
    if (ch !== shownBtn) { shownBtn = ch; btns.forEach(function (b, i) { b.classList.toggle('on', i === ch); }); }
  }
  DEMO.fonts(['500 20px "Space Grotesk"', '700 20px "Space Grotesk"', '600 20px "Space Grotesk"', 'italic 400 40px "Instrument Serif"']).then(function () {
    layout(); addEventListener('resize', layout); requestAnimationFrame(frame);
  });
})();
