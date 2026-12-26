// Void figure: a made-up night-shift bakery's zine, "Who's awake at 4am". Six flat scenes of an invented city at
// dawn are painted in code, one per screen, and each holds a single person filled flat with ink black, so the empty
// shape is the first thing the eye finds. Scroll moves one scene at a time with a short hold. Point at the figure (or
// tap it) and a thin ring draws round the silhouette while a one-line story types in beside it with a place and time
// stamp; move away and it fades. "Show them" fills every silhouette with plain colour, to show that the void is what
// drew you in. The page ends on a contact sheet of all six. Our own scenes, figures, words and code; nothing moves
// until you scroll, point, tap or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var c = document.getElementById('c'), g = c.getContext('2d');
  var rc = document.getElementById('ring'), rg = rc.getContext('2d');
  var hero = document.getElementById('hero'), sheet = document.getElementById('sheet'), grid = document.getElementById('grid');
  var cap = document.getElementById('cap'), say = document.getElementById('say'), stampEl = document.getElementById('stamp');
  var idx = document.getElementById('idx'), showBtn = document.getElementById('show'), showT = document.getElementById('showT'), note = document.getElementById('note');
  var ACC = T ? T.acc : '#ff9d42';
  // In the looks the painted scenes shift hue with the brand; the figures stay black because black has no hue.
  if (T) c.style.filter = 'hue-rotate(' + Math.round(T.hue * .55) + 'deg) saturate(' + (.75 + T.sat * .25).toFixed(2) + ')' + (T.mode === 'light' ? ' brightness(1.06)' : '');

  var SCENES = [
    { name: 'Tram depot', place: 'Tram depot, platform 3', time: '04:12', line: 'First tram out at five. Somebody has to wake it.' },
    { name: 'Launderette', place: 'Wash & fold, Mill Lane', time: '03:47', line: 'The drum keeps better time than the clock above it.' },
    { name: 'Back door', place: 'Bakery yard, Cole Row', time: '04:30', line: 'Ten minutes, one cup, then the second bake.' },
    { name: 'Ferry ramp', place: 'East pier, ramp B', time: '05:05', line: 'Waiting for a boat that is not on any timetable.' },
    { name: 'Car park roof', place: 'Car park, level 6', time: '05:38', line: 'Up here the morning turns up a little early.' },
    { name: 'Lido', place: 'Lido, closed for winter', time: '04:58', line: 'An empty pool still sounds like water if you sit long enough.' },
  ];
  var N = SCENES.length; // positions 0..N-1 are scenes, N is the contact sheet

  // ---------- small painting helpers (G is the context being painted)
  var G = g;
  function R(x, y, w, h, f) { G.fillStyle = f; G.fillRect(x, y, w, h); }
  function P(pts, f) { G.beginPath(); G.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) G.lineTo(pts[i], pts[i + 1]); G.closePath(); G.fillStyle = f; G.fill(); }
  function lin(y0, y1, stops) { var gr = G.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }
  function glow(x, y, r, col, a) { var gr = G.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); G.fillStyle = gr; G.fillRect(x - r, y - r, r * 2, r * 2); }
  function ell(x, y, rx, ry, f) { G.beginPath(); G.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); G.fillStyle = f; G.fill(); }
  function line(x1, y1, x2, y2, col, lw) { G.beginPath(); G.moveTo(x1, y1); G.lineTo(x2, y2); G.strokeStyle = col; G.lineWidth = lw; G.stroke(); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function lamp(x, top, base, h, k) {
    R(x - h * .004, top, h * .008, base - top, '#1a2a2f');
    R(x - h * .028, top - h * .008, h * .056, h * .014, '#1a2a2f');
    glow(x, top + h * .01, h * .2 * k, '255,178,90', .5);
    ell(x, top + h * .008, h * .016, h * .006, '#ffd59a');
    G.save(); G.globalAlpha = .22; ell(x, base, h * .22 * k, h * .035 * k, '#ffb35a'); G.restore();
  }

  // ---------- six scenes; p is the parallax shift for far layers (px)
  var PAINT = [
    function depot(w, h, p) {
      R(0, 0, w, h * .64, lin(0, h * .64, [[0, '#183842'], [.55, '#3d6c6d'], [1, '#eaa66c']]));
      var r = rnd(7), x = -10;
      while (x < w) { var bw = h * (.05 + r() * .07), bh = h * (.06 + r() * .16); R(x, h * .6 - bh + p * .5, bw, bh + h * .1, '#4a6970'); x += bw + h * .01; }
      // the shed: an arched roof with three openings
      G.beginPath(); G.moveTo(w * .04, h * .66); G.lineTo(w * .04, h * .33 + p * .25); G.quadraticCurveTo(w * .5, h * .06 + p * .25, w * .96, h * .33 + p * .25); G.lineTo(w * .96, h * .66); G.closePath(); G.fillStyle = '#22404a'; G.fill();
      for (var i = 0; i < 3; i++) {
        var ax = w * (.13 + i * .27), aw = w * .2, at = h * .38 + p * .25;
        G.beginPath(); G.moveTo(ax, h * .66); G.lineTo(ax, at + aw * .3); G.quadraticCurveTo(ax + aw / 2, at - aw * .12, ax + aw, at + aw * .3); G.lineTo(ax + aw, h * .66); G.closePath(); G.fillStyle = '#10232a'; G.fill();
        if (i === 1) { // a tram resting inside, windows lit
          R(ax + aw * .08, h * .47 + p * .25, aw * .84, h * .17, '#c8553d');
          for (var k = 0; k < 4; k++) R(ax + aw * (.13 + k * .2), h * .495 + p * .25, aw * .15, h * .06, '#ffd28c');
          R(ax + aw * .08, h * .6 + p * .25, aw * .84, h * .012, '#7a2f22');
        }
      }
      R(0, h * .66, w, h * .34, '#2a3a3e');
      for (var t = -3; t <= 3; t++) line(w * .5 + t * w * .03, h * .66, w * .5 + t * w * .5, h, 'rgba(160,178,170,.45)', 1.2);
      P([0, h * .8, w, h * .755, w, h, 0, h], '#56696a');
      R(0, h * .79, w, h * .008, '#e8c46b');
      for (var q = 0; q < 3; q++) line(0, h * (.05 + q * .03), w, h * (.08 + q * .03), 'rgba(12,28,32,.6)', 1);
      lamp(w * .14, h * .38, h * .79, h, 1); lamp(w * .86, h * .36, h * .77, h, 1);
    },
    function launderette(w, h, p) {
      R(0, 0, w, h, '#294850');
      R(0, 0, w, h * .1, lin(0, h * .1, [[0, '#132a33'], [1, '#1d3a43']]));
      // striped awning
      for (var i = 0; i < 22; i++) R(w * .06 + i * w * .04, h * .13, w * .04, h * .06, i % 2 ? '#e9ddc3' : '#2f7a72');
      for (var j = 0; j < 22; j++) ell(w * .08 + j * w * .04, h * .19, w * .02, h * .012, j % 2 ? '#e9ddc3' : '#2f7a72');
      // the lit window and the machines inside
      var wx = w * .08, wy = h * .24, ww = w * .84, wh = h * .45;
      R(wx, wy, ww, wh, lin(wy, wy + wh, [[0, '#f4f6d6'], [1, '#d4ecd1']]));
      for (var t = 0; t < 4; t++) { R(wx + ww * (.08 + t * .25), wy + h * .025, ww * .14, h * .008, '#ffffff'); glow(wx + ww * (.15 + t * .25), wy + h * .03, h * .09, '255,255,240', .35); }
      var n = 6, mw = ww / n;
      for (var m = 0; m < n; m++) {
        var mx = wx + m * mw + mw * .08, my = wy + wh * .32;
        R(mx, my, mw * .84, wh * .5, '#c6d3cc'); R(mx, my, mw * .84, wh * .06, '#aebdb6');
        var cx = mx + mw * .42, cy = my + wh * .29, rr = Math.min(mw * .3, wh * .17);
        ell(cx, cy, rr, rr, '#7ea4a4'); ell(cx, cy, rr * .76, rr * .76, '#3c6266'); ell(cx - rr * .2, cy - rr * .25, rr * .25, rr * .14, 'rgba(255,255,255,.35)');
      }
      R(wx + ww * .3, wy + wh * .7, ww * .52, h * .016, '#1b2f35'); // the bench inside
      R(wx + ww * .32, wy + wh * .71, h * .01, wh * .29, '#1b2f35'); R(wx + ww * .79, wy + wh * .71, h * .01, wh * .29, '#1b2f35');
      for (var f = 1; f < 3; f++) R(wx + ww * f / 3 - 3, wy, 6, wh, '#1b2f35');
      R(wx - 6, wy - 6, ww + 12, 8, '#1b2f35'); R(wx - 6, wy + wh - 2, ww + 12, 10, '#1b2f35');
      R(0, h * .7, w, h * .3, '#38494c');
      P([wx, h * .705, wx + ww, h * .705, w * 1.1, h, -w * .1, h], 'rgba(236,242,200,.16)');
      R(0, h * .86, w, h * .012, '#7b8b86');
    },
    function backdoor(w, h, p) {
      R(0, 0, w, h * .16, lin(0, h * .16, [[0, '#24485a'], [1, '#d99a78']]));
      R(0, h * .12 + p * .3, w, h * .05, '#3a2b2c');
      R(0, h * .16, w, h * .64, '#9a4d39');
      G.globalAlpha = .28; G.strokeStyle = '#5c2a1f'; G.lineWidth = 1;
      for (var y = h * .16, row = 0; y < h * .8; y += h * .035, row++) { line(0, y, w, y, '#5c2a1f', 1); for (var x = (row % 2) * h * .045; x < w; x += h * .09) line(x, y, x, y + h * .035, '#5c2a1f', 1); }
      G.globalAlpha = 1;
      R(w * .2, h * .16, h * .018, h * .64, '#5a3a33');
      // the open door and its light
      var dx = w * .56, dw = w * .16, dt = h * .3, db = h * .8;
      R(dx - h * .012, dt - h * .012, dw + h * .024, db - dt + h * .012, '#3d211b');
      R(dx, dt, dw, db - dt, lin(dt, db, [[0, '#ffd08a'], [1, '#ffaf5a']]));
      P([dx + dw, dt, dx + dw + w * .07, dt - h * .03, dx + dw + w * .07, db + h * .03, dx + dw, db], '#5a2f25');
      glow(dx + dw / 2, dt - h * .04, h * .14, '255,190,110', .55);
      R(dx + dw / 2 - h * .02, dt - h * .06, h * .04, h * .02, '#2b1814');
      R(0, h * .8, w, h * .2, '#463634');
      P([dx, db, dx + dw, db, dx + dw + w * .22, h, dx - w * .18, h], 'rgba(255,184,100,.32)');
      // crates and a bin
      function crate(x, y, s) { R(x, y, s, s * .7, '#b98450'); for (var i = 1; i < 4; i++) R(x, y + s * .7 * i / 4, s, s * .02, '#8a5d34'); R(x, y, s * .05, s * .7, '#8a5d34'); R(x + s * .95, y, s * .05, s * .7, '#8a5d34'); }
      crate(w * .25, h * .72, h * .13); crate(w * .27, h * .63, h * .13); crate(w * .41, h * .735, h * .12);
      R(w * .78, h * .64, h * .13, h * .18, '#2c4846'); R(w * .775, h * .625, h * .14, h * .025, '#223a38');
    },
    function ferry(w, h, p) {
      R(0, 0, w, h * .56, lin(0, h * .56, [[0, '#283f57'], [.5, '#8a6b7f'], [.8, '#d98d7c'], [1, '#f2c48e']]));
      G.beginPath(); G.moveTo(0, h * .56); for (var x = 0; x <= w; x += w / 8) G.lineTo(x, h * (.5 + Math.sin(x / w * 7) * .015) + p * .4); G.lineTo(w, h * .56); G.closePath(); G.fillStyle = '#4f6274'; G.fill();
      R(0, h * .56, w, h * .44, lin(h * .56, h, [[0, '#4b7078'], [1, '#1d3940']]));
      var r = rnd(11);
      for (var i = 0; i < 40; i++) R(r() * w, h * (.57 + r() * .28), w * (.02 + r() * .08), 2, 'rgba(242,190,150,' + (.15 + r() * .3).toFixed(2) + ')');
      // the ferry: hull, cabin with lit windows, mast
      var fy = p * .2;
      P([w * .55, h * .44 + fy, w * 1.05, h * .44 + fy, w * 1.05, h * .62 + fy, w * .6, h * .62 + fy], '#1c2b32');
      R(w * .68, h * .33 + fy, w * .34, h * .11, '#d8d1c0');
      for (var k = 0; k < 7; k++) R(w * (.7 + k * .045), h * .36 + fy, w * .03, h * .035, '#ffcf88');
      R(w * .8, h * .2 + fy, h * .008, h * .13, '#1c2b32'); line(w * .8, h * .2 + fy, w * .69, h * .33 + fy, 'rgba(28,43,50,.7)', 1);
      R(w * .56, h * .48 + fy, w * .5, h * .012, '#c4483a');
      // ramp from the pier to the boat, and the pier deck
      P([w * .06, h * .86, w * .58, h * .6, w * .64, h * .62, w * .2, h * .9], '#75807c');
      for (var s = 0; s < 9; s++) { var t = s / 9; line(w * (.06 + t * .52), h * (.86 - t * .26), w * (.2 + t * .44), h * (.9 - t * .28), 'rgba(40,50,50,.35)', 1); }
      R(0, h * .86, w, h * .14, '#596360'); R(0, h * .86, w, h * .01, '#a5aaa0');
      for (var b = 0; b < 3; b++) { var bx = w * (.55 + b * .17); R(bx, h * .82, h * .03, h * .05, '#1f2a2e'); ell(bx + h * .015, h * .82, h * .02, h * .008, '#1f2a2e'); }
      lamp(w * .1, h * .5, h * .86, h, .8);
    },
    function roof(w, h, p) {
      R(0, 0, w, h * .52, lin(0, h * .52, [[0, '#1f445a'], [.55, '#6e8d95'], [1, '#f2a65f']]));
      glow(w * .7, h * .36, h * .42, '255,210,150', .5); ell(w * .7, h * .36 + p * .3, h * .085, h * .085, '#ffe1aa');
      var r = rnd(3), x = -5;
      while (x < w) { var bw = h * (.04 + r() * .09), bh = h * (.04 + r() * .12); R(x, h * .52 - bh + p * .45, bw, bh + h * .05, '#36525f'); for (var k = 0; k < 6; k++) if (r() > .55) R(x + bw * r() * .8, h * .52 - bh * r() + p * .45, h * .008, h * .01, '#ffcf88'); x += bw + h * .006; }
      R(0, h * .52, w, h * .08, '#8b908a'); R(0, h * .52, w, h * .01, '#b7b8ae');
      for (var q = 0; q < 14; q++) R(q * w / 13, h * .5, h * .01, h * .1, '#6f746f');
      R(0, h * .6, w, h * .4, lin(h * .6, h, [[0, '#6c716d'], [1, '#474d4b']]));
      for (var l = -5; l <= 5; l++) line(w * .5 + l * w * .09, h * .62, w * .5 + l * w * .3, h, 'rgba(240,236,214,.55)', 2);
      line(0, h * .79, w, h * .79, 'rgba(240,236,214,.35)', 2);
      G.globalAlpha = .35; ell(w * .32, h * .9, w * .12, h * .03, '#2a2f2e'); G.globalAlpha = 1;
      lamp(w * .14, h * .22, h * .95, h, 1.2);
    },
    function lido(w, h, p) {
      R(0, 0, w, h * .44, lin(0, h * .44, [[0, '#1d3b4b'], [.7, '#b77c72'], [1, '#e5a273']]));
      var r = rnd(5);
      for (var i = 0; i < 26; i++) { var tx = r() * w, ts = h * (.04 + r() * .06); ell(tx, h * .42 - ts * .4 + p * .4, ts, ts * 1.1, '#1f3538'); }
      R(w * .08, h * .3 + p * .3, w * .16, h * .14, '#d7cab3'); P([w * .07, h * .3 + p * .3, w * .25, h * .3 + p * .3, w * .16, h * .24 + p * .3], '#9b4f3e');
      R(0, h * .44, w, h * .56, '#d4cab6');
      // the empty basin in perspective, with its far wall and tiles
      var fx0 = w * .14, fx1 = w * .86, fy = h * .54, nx0 = -w * .08, nx1 = w * 1.08, ny = h * 1.02;
      P([fx0, fy, fx1, fy, fx1 - w * .015, fy + h * .1, fx0 + w * .015, fy + h * .1], '#7fb0b6');
      P([fx0 + w * .015, fy + h * .1, fx1 - w * .015, fy + h * .1, nx1, ny, nx0, ny], lin(fy, ny, [[0, '#8fbfc3'], [1, '#b9dcdc']]));
      G.globalAlpha = .35;
      for (var c2 = 0; c2 <= 12; c2++) { var t = c2 / 12; line(fx0 + w * .015 + (fx1 - fx0 - w * .03) * t, fy + h * .1, nx0 + (nx1 - nx0) * t, ny, '#5f9298', 1); }
      for (var rw = 1; rw < 8; rw++) { var yy = fy + h * .1 + (ny - fy - h * .1) * Math.pow(rw / 8, 1.5); line(0, yy, w, yy, '#5f9298', 1); }
      for (var v = 0; v <= 16; v++) line(fx0 + (fx1 - fx0) * v / 16, fy, fx0 + (fx1 - fx0) * v / 16, fy + h * .1, '#5f9298', 1);
      G.globalAlpha = 1;
      R(fx0 - w * .01, fy - h * .012, fx1 - fx0 + w * .02, h * .014, '#efe8da');
      G.strokeStyle = '#c9cfcd'; G.lineWidth = h * .009; G.beginPath(); G.moveTo(w * .78, fy - h * .08); G.quadraticCurveTo(w * .8, fy - h * .02, w * .79, fy + h * .1); G.moveTo(w * .815, fy - h * .08); G.quadraticCurveTo(w * .835, fy - h * .02, w * .825, fy + h * .1); G.stroke();
      R(w * .2, fy - h * .03, w * .1, h * .012, '#efe8da'); R(w * .22, fy - h * .03, h * .012, h * .03, '#b7ab96');
    },
  ];

  // ---------- figures, built from simple parts; units: feet at 0, a standing person is about 100 tall
  // parts: [kind, colour tag, ...]  c=circle, l=limb, r=rounded rect, e=ellipse, w=wheel (ring)
  var POSES = {
    walk: [['l', 't', -3, -48, -8, -25, 6, 5], ['l', 't', -8, -25, -14, -4, 5, 4], ['e', 'k', -11, -2, 6.5, 3], ['l', 't', 3, -48, 8, -26, 6, 5], ['l', 't', 8, -26, 9, -3, 5, 4], ['e', 'k', 13, -2, 6.5, 3],
      ['l', 'c', 1, -80, 0, -46, 10.5, 9.5], ['l', 's', 1, -86, 1, -79, 3.5, 3.5], ['c', 's', 2, -91, 7.5], ['r', 'h', -6, -100, 15, 6, 3], ['r', 'h', 3, -97, 10, 2.6, 1.3],
      ['l', 'c', -5, -77, -11, -60, 4, 3.6], ['l', 'c', -11, -60, -8, -44, 3.6, 3], ['l', 'c', 6, -77, 10, -60, 4, 3.6], ['l', 'c', 10, -60, 15, -50, 3.6, 3], ['r', 'o', 10, -53, 16, 11, 2]],
    read: [['l', 't', 0, -46, 22, -44, 7.5, 6.5], ['l', 't', 22, -44, 24, -4, 5.5, 4.5], ['e', 'k', 28, -2, 7, 3], ['l', 't', -2, -45, 18, -41, 7, 6], ['l', 't', 18, -41, 17, -3, 5, 4], ['e', 'k', 21, -2, 6.5, 3],
      ['l', 'c', 0, -48, 5, -77, 10.5, 9.5], ['c', 's', 9, -86, 7.5], ['c', 'h', 7, -89, 7], ['l', 'c', 6, -73, 15, -58, 4, 3.6], ['l', 'c', 15, -58, 24, -64, 3.6, 3], ['l', 'c', 2, -73, 11, -56, 4, 3.6], ['l', 'c', 11, -56, 22, -60, 3.6, 3], ['r', 'o', 21, -74, 11, 14, 1]],
    baker: [['l', 't', 0, -42, 20, -40, 7.5, 6.5], ['l', 't', 20, -40, 18, -3, 5.5, 4.5], ['e', 'k', 22, -2, 7, 3], ['l', 't', -1, -41, 16, -36, 7, 6], ['l', 't', 16, -36, 11, -3, 5, 4], ['e', 'k', 14, -2, 6.5, 3],
      ['l', 'c', 0, -44, 2, -74, 11.5, 10], ['c', 's', 3, -84, 7.5], ['r', 'h', -5, -103, 16, 12, 2], ['c', 'h', -1, -104, 6.5], ['c', 'h', 7, -104, 6.5], ['c', 'h', 3, -108, 7],
      ['l', 'c', 7, -70, 15, -54, 4, 3.6], ['l', 'c', 15, -54, 13, -64, 3.6, 3], ['r', 'o', 9, -71, 7, 8, 1.5], ['l', 'c', -3, -70, 6, -52, 4, 3.6], ['l', 'c', 6, -52, 18, -44, 3.6, 3]],
    bike: [['w', 'o', 12, -16, 16, 2.8], ['w', 'o', 60, -16, 16, 2.8],
      ['l', 'o', 12, -16, 32, -16, 1.8, 1.8], ['l', 'o', 32, -16, 26, -44, 1.8, 1.8], ['l', 'o', 26, -42, 52, -42, 1.8, 1.8], ['l', 'o', 32, -16, 52, -42, 2, 2], ['l', 'o', 52, -42, 60, -16, 1.8, 1.8], ['l', 'o', 12, -16, 26, -42, 1.6, 1.6], ['l', 'o', 52, -42, 50, -52, 1.6, 1.6], ['l', 'o', 50, -52, 43, -54, 1.6, 1.6], ['e', 'o', 25, -45, 6.5, 2.2],
      ['l', 't', -3, -48, -5, -3, 6, 4], ['l', 't', 3, -48, 5, -3, 6, 4], ['e', 'k', -3, -2, 6, 3], ['e', 'k', 8, -2, 6, 3],
      ['l', 'c', 0, -80, 0, -46, 10.5, 10], ['c', 's', 0, -90, 7.5], ['c', 'h', -1, -93, 7], ['r', 'o', -17, -82, 9, 23, 3],
      ['l', 'c', 5, -77, 13, -60, 4, 3.6], ['l', 'c', 13, -60, 24, -47, 3.6, 3], ['l', 'c', -5, -77, -8, -52, 4, 3.6], ['l', 'c', -8, -52, -6, -40, 3.6, 3]],
    rail: [['l', 't', -4, -46, -7, -3, 6.5, 4.5], ['l', 't', 4, -46, 7, -3, 6.5, 4.5], ['e', 'k', -7, -2, 5, 3], ['e', 'k', 7, -2, 5, 3],
      ['l', 'c', 0, -80, 0, -38, 10.5, 13.5], ['c', 's', 0, -90, 8], ['c', 'h', 0, -91, 8.3], ['r', 'h', -9, -92, 18, 12, 5],
      ['l', 'c', -8, -76, -17, -62, 4.2, 3.6], ['l', 'c', -17, -62, -8, -56, 3.6, 3], ['l', 'c', 8, -76, 17, -62, 4.2, 3.6], ['l', 'c', 17, -62, 8, -56, 3.6, 3]],
    edge: [['l', 't', -2, -2, 19, 1, 7, 6], ['l', 't', 19, 1, 18, 31, 5, 4], ['e', 'k', 21, 33, 6, 3], ['l', 't', 0, -3, 22, -1, 7.5, 6.5], ['l', 't', 22, -1, 27, 29, 5.5, 4.5], ['e', 'k', 30, 31, 6, 3],
      ['l', 'c', 0, -3, -4, -34, 11, 9.5], ['l', 's', -4, -38, -4, -34, 3.4, 3.4], ['c', 's', -3, -45, 7.5], ['c', 'h', -5, -47, 7.4],
      ['l', 'c', -6, -31, -14, -15, 4, 3.6], ['l', 'c', -14, -15, -17, 0, 3.6, 3], ['l', 'c', 0, -31, 9, -18, 4, 3.6], ['l', 'c', 9, -18, 16, -6, 3.6, 3]],
  };
  // where each scene's figure stands: x, y (fractions), height (fraction of the screen), pose, flip, colours
  var FIGS = [
    { x: .36, y: .87, s: .34, pose: 'walk', pal: { s: '#c98d6b', h: '#2f4d7a', c: '#3d6d9e', t: '#2b3443', k: '#1d1d22', o: '#d9b24c' } },
    { x: .52, y: .677, s: .27, pose: 'read', pal: { s: '#8a5a43', h: '#1e1a1a', c: '#c75b4a', t: '#3c4f6b', k: '#ece4d4', o: '#f2e3b5' } },
    { x: .44, y: .86, s: .3, pose: 'baker', pal: { s: '#e2b08e', h: '#f4f1ea', c: '#ece6da', t: '#4a4f5a', k: '#2a2a2e', o: '#5aa1b7' } },
    { x: .3, y: .92, s: .3, pose: 'bike', pal: { s: '#b07a58', h: '#3a2a22', c: '#d9a33a', t: '#2f3b4a', k: '#1d1d22', o: '#3f8a7c' } },
    { x: .6, y: .67, s: .2, flip: true, pose: 'rail', pal: { s: '#d6a07c', h: '#7a3b2b', c: '#7b5ea6', t: '#2b2f3a', k: '#1d1d22', o: '#eee' } },
    { x: .42, y: .539, s: .25, pose: 'edge', pal: { s: '#9b6a50', h: '#2a1e1a', c: '#e07b5a', t: '#2f6a8a', k: '#f1e9d8', o: '#eee' } },
  ];
  function parts(i, w, h, oy) {
    var f = FIGS[i], s = h * f.s / 100, X = w * f.x, Y = h * f.y + oy, fl = f.flip ? -1 : 1, out = [];
    function px(x) { return X + x * s * fl; } function py(y) { return Y + y * s; }
    POSES[f.pose].forEach(function (q) {
      var p = new Path2D(), k = q[0];
      if (k === 'c') p.arc(px(q[2]), py(q[3]), q[4] * s, 0, Math.PI * 2);
      else if (k === 'e') p.ellipse(px(q[2]), py(q[3]), q[4] * s, q[5] * s, 0, 0, Math.PI * 2);
      else if (k === 'r') { var x0 = px(q[2]), x1 = px(q[2] + q[4]); p.roundRect(Math.min(x0, x1), py(q[3]), Math.abs(x1 - x0), q[5] * s, q[6] * s); }
      else if (k === 'w') { p.arc(px(q[2]), py(q[3]), q[4] * s, 0, Math.PI * 2); p.arc(px(q[2]), py(q[3]), (q[4] - q[5]) * s, 0, Math.PI * 2, true); }
      else if (k === 'l') {
        var x1 = px(q[2]), y1 = py(q[3]), x2 = px(q[4]), y2 = py(q[5]), r1 = q[6] * s, r2 = q[7] * s, a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
        p.moveTo(x1 + nx * r1, y1 + ny * r1); p.lineTo(x2 + nx * r2, y2 + ny * r2); p.arc(x2, y2, r2, a + Math.PI / 2, a - Math.PI / 2, true);
        p.lineTo(x1 - nx * r1, y1 - ny * r1); p.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2, true); p.closePath();
      }
      out.push({ p: p, col: f.pal[q[1]] });
    });
    return out;
  }
  function bbox(i, w, h, oy) { var f = FIGS[i], s = h * f.s; var tall = f.pose === 'edge' ? [-.5, .38] : [-1.06, 0]; return { x: w * f.x, top: h * f.y + oy + tall[0] * s, bot: h * f.y + oy + tall[1] * s, half: s * (f.pose === 'bike' ? .8 : .2) }; }

  // paint figure i: black, or filled with colour up to `shown` (0..1, rising from the feet)
  function drawFigure(i, w, h, oy, shown) {
    var ps = parts(i, w, h, oy), b = bbox(i, w, h, oy);
    G.fillStyle = '#0b0c0e'; ps.forEach(function (q) { G.fill(q.p); });
    if (shown > 0) {
      G.save(); var cut = b.bot - (b.bot - b.top + 20) * shown; G.beginPath(); G.rect(0, cut, w, h * 2); G.clip();
      ps.forEach(function (q) { G.fillStyle = q.col; G.fill(q.p); });
      G.restore();
    }
    return ps;
  }
  function paintScene(i, w, h, oy, par, shown) {
    G.save(); G.beginPath(); G.rect(0, oy, w, h); G.clip(); G.translate(0, oy);
    PAINT[i](w, h, par); G.restore();
    G.save(); G.beginPath(); G.rect(0, oy, w, h); G.clip();
    var ps = drawFigure(i, w, h, oy, shown);
    G.restore();
    return ps;
  }

  // ---------- scroll: one scene per screen with a short hold, snapping when the wheel rests
  var S = DEMO.vscroll({ max: N, wheel: .00034 / (N / 6), touch: .0016, ease: reduce ? 1 : .075 });
  var snapT = 0;
  function nudge() { clearTimeout(snapT); snapT = setTimeout(function () { S.target = Math.round(S.target); }, 220); }
  addEventListener('wheel', nudge, { passive: true });
  addEventListener('touchend', nudge, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { S.target = Math.min(N, Math.round(S.cur) + 1); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { S.target = Math.max(0, Math.round(S.cur) - 1); }
    if (e.key === 'Home') S.target = 0; if (e.key === 'End') S.target = N;
  });
  function held(v) { var f = Math.floor(v), t = v - f; t = t < .12 ? 0 : t > .88 ? 1 : (t - .12) / .76; t = t * t * (3 - 2 * t); return f + t; }

  // index of places
  SCENES.forEach(function (s, i) { var li = document.createElement('li'); li.innerHTML = '<b>0' + (i + 1) + '</b>'; li.appendChild(document.createTextNode(s.name)); li.addEventListener('click', function () { S.target = i; }); idx.appendChild(li); });
  var li = document.createElement('li'); li.innerHTML = '<b>07</b>All six'; li.addEventListener('click', function () { S.target = N; }); idx.appendChild(li);

  // contact sheet thumbnails
  var thumbs = SCENES.map(function (s, i) {
    var f = document.createElement('figure'), cv = document.createElement('canvas'), fc = document.createElement('figcaption');
    cv.setAttribute('data-v-keep', ''); if (T) cv.style.filter = c.style.filter;
    fc.innerHTML = '<span></span><b></b>'; fc.firstChild.textContent = s.place; fc.lastChild.textContent = s.time;
    f.appendChild(cv); f.appendChild(fc); grid.appendChild(f);
    f.addEventListener('click', function () { S.target = i; });
    return cv;
  });
  function paintThumbs() {
    thumbs.forEach(function (cv, i) {
      var tg = cv.getContext('2d'); DEMO.fitCanvas(cv, tg); var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      // paint the scene at a screen-like ratio and crop to the thumbnail
      G = tg; var sh = Math.max(h, w * .62); tg.save(); tg.translate(0, (h - sh) * .55);
      PAINT[i](w, sh, 0); drawFigure(i, w, sh, 0, showP); tg.restore(); G = g;
    });
  }

  // ---------- the toggle
  var shown = false, showP = 0, showFrom = 0, showAt = -1;
  showBtn.addEventListener('click', function () {
    shown = !shown; showBtn.setAttribute('aria-pressed', shown); showT.textContent = shown ? 'Hide them' : 'Show them';
    note.classList.toggle('on', shown); showFrom = showP; showAt = performance.now();
  });

  // ---------- pointing at the figure
  var W = 0, H = 0, dpr = 1, hover = -1, pinned = -1, ringK = 0, typed = 0, lastHov = -2, curParts = null, curIdx = -1;
  function hit(x, y) {
    if (!curParts) return false;
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineWidth = 16; g.lineJoin = 'round';
    var ok = curParts.some(function (q) { return g.isPointInPath(q.p, x * dpr, y * dpr) || g.isPointInStroke(q.p, x * dpr, y * dpr); });
    g.restore(); return ok;
  }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; hover = hit(e.clientX, e.clientY) ? curIdx : -1; c.style.cursor = hover >= 0 ? 'pointer' : ''; });
  c.addEventListener('pointerdown', function (e) { var on = hit(e.clientX, e.clientY); pinned = on ? (pinned === curIdx ? -1 : curIdx) : -1; if (on && e.pointerType !== 'touch') hover = curIdx; });

  function fitTitle() { var h1 = hero.querySelector('h1'); h1.style.fontSize = ''; var fs = parseFloat(getComputedStyle(h1).fontSize); while (h1.scrollWidth > h1.clientWidth + 1 && fs > 18) { fs *= .95; h1.style.fontSize = fs + 'px'; } }
  function layout() { fitTitle(); dpr = DEMO.fitCanvas(c, g); DEMO.fitCanvas(rc, rg); W = c.clientWidth; H = c.clientHeight; paintThumbs(); sig = ''; }

  var sig = '';
  function frame(now) {
    var pos = reduce ? Math.round(S.cur) : held(Math.max(0, Math.min(N, S.cur)));
    // colour fill progress
    if (showAt >= 0) { var t = Math.min(1, (now - showAt) / (reduce ? 1 : 900)); var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; showP = showFrom + ((shown ? 1 : 0) - showFrom) * e; if (t >= 1) showAt = -1; paintThumbs(); }
    var settled = Math.abs(pos - Math.round(pos)) < .004 && Math.round(pos) < N ? Math.round(pos) : -1;
    if (settled !== curIdx) { hover = -1; if (pinned !== settled) pinned = -1; }
    var active = settled >= 0 && (hover === settled || pinned === settled) ? settled : -1;
    ringK += ((active >= 0 ? 1 : 0) - ringK) * (reduce ? 1 : .16); if (Math.abs(ringK - (active >= 0 ? 1 : 0)) < .002) ringK = active >= 0 ? 1 : 0;
    if (active !== lastHov) { if (active >= 0) typed = reduce ? 999 : 0; lastHov = active; }
    if (active >= 0 && typed < 999) typed += .9;
    var s = pos.toFixed(4) + '|' + showP.toFixed(3) + '|' + ringK.toFixed(3) + '|' + Math.floor(typed) + '|' + active + '|' + W + 'x' + H;
    if (s !== sig) {
      sig = s; g.clearRect(0, 0, W, H);
      var f = Math.floor(pos);
      curParts = null; curIdx = settled;
      for (var i = f; i <= f + 1 && i < N; i++) {
        var oy = (i - pos) * H; if (oy >= H || oy <= -H) continue;
        var ps = paintScene(i, W, H, oy, -oy * .22, showP);
        if (i === settled) curParts = ps;
      }
      hero.style.transform = 'translateY(' + (-pos * H).toFixed(1) + 'px)';
      sheet.style.transform = 'translateY(' + ((N - pos) * H).toFixed(1) + 'px)';
      [].forEach.call(idx.children, function (el, k) { el.classList.toggle('on', Math.round(pos) === k); });
      var io = Math.max(0, Math.min(1, pos * 2.5 - .25)); idx.style.opacity = io.toFixed(3); idx.style.pointerEvents = io > .5 ? '' : 'none';
      // the ring round the figure and the leader line to the caption
      rg.clearRect(0, 0, W, H);
      var ci = active >= 0 ? active : (ringK > 0 ? curIdx : -1);
      if (ringK > 0 && ci >= 0 && curParts) {
        var gap = 3 + 5 * ringK, lw = 1.6;
        rg.save(); rg.lineJoin = 'round'; rg.strokeStyle = ACC; rg.lineWidth = 2 * (gap + lw); rg.globalAlpha = ringK;
        curParts.forEach(function (q) { rg.stroke(q.p); });
        rg.globalCompositeOperation = 'destination-out'; rg.lineWidth = 2 * gap; rg.globalAlpha = 1;
        curParts.forEach(function (q) { rg.stroke(q.p); rg.fill(q.p); });
        rg.restore();
        var b = bbox(ci, W, H, 0), right = b.x < W * .47, lx = right ? b.x + b.half + 18 : b.x - b.half - 18, ly = b.top + (b.bot - b.top) * .2;
        var cw = cap.offsetWidth, tx = Math.max(12, Math.min(W - cw - 12, right ? lx + 40 : lx - 40 - cw)), ty = Math.max(70, Math.min(H - 190, ly - 24));
        rg.save(); rg.strokeStyle = ACC; rg.globalAlpha = ringK; rg.lineWidth = 1.2; rg.beginPath(); rg.moveTo(lx, ly); rg.lineTo(right ? tx - 8 : tx + cw + 8, ty + 14); rg.stroke();
        rg.beginPath(); rg.arc(lx, ly, 3, 0, Math.PI * 2); rg.fillStyle = ACC; rg.fill(); rg.restore();
        cap.style.transform = 'translate(' + Math.max(12, Math.min(W - cw - 12, tx)).toFixed(0) + 'px,' + ty.toFixed(0) + 'px)'; cap.style.textAlign = right ? 'left' : 'right';
        var sc = SCENES[ci], n = Math.min(sc.line.length, Math.floor(typed));
        say.textContent = sc.line.slice(0, n); if (n < sc.line.length) say.appendChild(document.createElement('i'));
        stampEl.textContent = sc.place + ' · ' + sc.time;
      }
      cap.classList.toggle('on', active >= 0);
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['italic 400 40px "Instrument Serif"', '800 40px Syne']).then(function () { layout(); addEventListener('resize', layout); requestAnimationFrame(frame); });
})();
