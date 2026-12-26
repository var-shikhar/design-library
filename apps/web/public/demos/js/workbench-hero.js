// Workbench hero: the opening screen of a made-up type and print studio is a desk of tool windows, like objects in
// a design app: a specimen word drawn from our own monoline letters, a pear printed as halftone dots, and a tile
// pattern of our own glyphs. A fourth window, Knobs, holds four sliders, and dotted wires run from each slider to the
// window it drives: Weight thickens the letters, Dot size changes the halftone screen, Rotate turns the pattern, Mix
// pours the second ink into all three. Windows drag by their title bars, snap to the dot grid and come to the front;
// pointing at the pear moves its light. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  function hx(c) { c = c.replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); var n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b); return '#' + A.map(function (v, i) { var x = Math.round(v + (B[i] - v) * t); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function rgba(c, a) { var A = hx(c); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
  var dark = !!(T && T.mode === 'dark');
  var C = T ? { paper: T.bg, txt: T.fg, inkA: T.fg, inkB: T.acc, acc: T.acc, surf: dark ? mix(T.bg, T.fg, .07) : mix(T.bg, '#ffffff', .6) }
    : { paper: '#efe5d0', txt: '#1e1b2e', inkA: '#22306e', inkB: '#c8553d', acc: '#c8553d', surf: '#fbf6ea' };
  var rs = document.documentElement.style;
  rs.setProperty('--paper', C.paper); rs.setProperty('--txt', C.txt); rs.setProperty('--acc', C.acc); rs.setProperty('--surf', C.surf); rs.setProperty('--line', rgba(C.txt, dark ? .2 : .16));

  var V = { weight: 45, dot: 40, rot: 17, mix: 20 };
  var wins = { spec: document.getElementById('spec'), tone: document.getElementById('tone'), pat: document.getElementById('pat'), knobs: document.getElementById('knobs') };
  var cvs = {}; ['spec', 'tone', 'pat'].forEach(function (k) { cvs[k] = wins[k].querySelector('canvas'); });
  var W = 0, H = 0;
  function ink(m) { return mix(C.inkA, C.inkB, m); }

  // ---- Specimen: a word from our own monoline skeleton letters; Weight sets the stroke.
  // Units: a 100-unit body, cap line 18, x-height line 38, baseline 80.
  var LET = {
    S: { adv: 34, draw: function (g) { g.arc(17, 33, 15, -.5, Math.PI / 2, true); g.arc(17, 64, 16, -Math.PI / 2, Math.PI * .86, false); }, pts: [[30, 25], [17, 48], [3, 72]] },
    o: { adv: 44, draw: function (g) { g.moveTo(43, 59); g.arc(22, 59, 21, 0, Math.PI * 2); }, pts: [[22, 38], [43, 59], [22, 80], [1, 59]] },
    l: { adv: 14, draw: function (g) { g.moveTo(4, 14); g.lineTo(4, 70); g.quadraticCurveTo(4, 80, 13, 80); }, pts: [[4, 14], [13, 80]] },
    a: { adv: 46, draw: function (g) { g.moveTo(43, 59); g.arc(22, 59, 21, 0, Math.PI * 2); g.moveTo(43, 38); g.lineTo(43, 80); }, pts: [[43, 38], [43, 80], [1, 59]] },
  };
  var WORD = 'Sola';
  function drawSpec() {
    var c = cvs.spec, g = c.getContext('2d'), dpr = DEMO.fitCanvas(c, g), w = c.clientWidth, h = c.clientHeight;
    var m = V.mix / 100, col = ink(m), sw = 3 + V.weight / 100 * 15, gapU = 8 + sw * .8;
    g.clearRect(0, 0, w, h); g.fillStyle = C.surf; g.fillRect(0, 0, w, h);
    var tw = 0; for (var i = 0; i < WORD.length; i++) tw += LET[WORD[i]].adv + (i ? gapU : 0);
    var s = Math.min((w - 56) / (tw + sw), (h - 46) / 76), ox = (w - tw * s) / 2, oy = h * .5 - 49 * s;
    // guides
    g.lineWidth = 1; g.font = '500 9px "Space Grotesk",monospace'; g.textBaseline = 'bottom';
    [['cap', 18], ['x', 38], ['base', 80]].forEach(function (gl) { var y = Math.round(oy + gl[1] * s) + .5; g.strokeStyle = rgba(C.acc, .35); g.setLineDash(gl[0] === 'base' ? [] : [3, 4]); g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); g.fillStyle = rgba(C.acc, .8); g.fillText(gl[0].toUpperCase(), 10, y - 2); });
    g.setLineDash([]);
    g.save(); g.translate(ox, oy); g.scale(s, s);
    g.strokeStyle = col; g.lineWidth = sw; g.lineCap = 'round'; g.lineJoin = 'round';
    var x = 0, pts = [];
    for (var j = 0; j < WORD.length; j++) { var L = LET[WORD[j]]; g.save(); g.translate(x, 0); g.beginPath(); L.draw(g); g.stroke(); g.restore(); L.pts.forEach(function (p) { pts.push([x + p[0], p[1]]); }); x += L.adv + gapU; }
    g.restore();
    // anchor points, as in a vector editor
    g.fillStyle = C.surf; g.strokeStyle = C.acc; g.lineWidth = 1.2;
    pts.forEach(function (p) { var px = ox + p[0] * s, py = oy + p[1] * s; g.fillRect(px - 3, py - 3, 6, 6); g.strokeRect(px - 3, py - 3, 6, 6); });
    g.fillStyle = rgba(C.txt, .55); g.textBaseline = 'alphabetic'; g.font = '500 9.5px "Space Grotesk",monospace';
    g.fillText(('Sola Display · ' + Math.round(200 + V.weight * 7) + ' · ' + Math.round(s * 100) + ' pt').toUpperCase(), 12, h - 10);
    document.getElementById('specMeta').textContent = 'wght ' + Math.round(200 + V.weight * 7);
    void dpr;
  }

  // ---- Halftone: a pear as dots on a 45° screen; Dot size sets the screen, the pointer moves the light.
  var light = { x: -.55, y: -.6 };
  function pearSD(x, y) { // signed distance (negative inside), units: canvas fraction of height
    var d1 = Math.hypot(x - 0, y - .1) - .25, d2 = Math.hypot(x - 0, y + .2) - .15, k = .12;
    var hh = Math.max(k - Math.abs(d1 - d2), 0) / k; return Math.min(d1, d2) - hh * hh * k * .25;
  }
  function drawTone() {
    var c = cvs.tone, g = c.getContext('2d'); DEMO.fitCanvas(c, g); var w = c.clientWidth, h = c.clientHeight;
    var m = V.mix / 100, col = ink(m), col2 = ink(1 - m);
    g.fillStyle = C.surf; g.fillRect(0, 0, w, h); g.fillStyle = rgba(col2, .06); g.fillRect(0, 0, w, h);
    var pitch = 4 + V.dot / 100 * 12, cx = w / 2, cy = h * .5, S = Math.min(h * .98, w * 1.35), ang = Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang);
    var Lx = light.x, Ly = light.y, Lz = .75, ln = Math.hypot(Lx, Ly, Lz); Lx /= ln; Ly /= ln; Lz /= ln;
    var R = Math.hypot(w, h) / 2 + pitch, n = Math.ceil(R / pitch);
    g.fillStyle = col;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) {
      var gx = i * pitch, gy = j * pitch, x = cx + gx * ca - gy * sa, y = cy + gx * sa + gy * ca;
      if (x < -pitch || y < -pitch || x > w + pitch || y > h + pitch) continue;
      var u = (x - cx) / S, v = (y - cy) / S, d = pearSD(u, v), dk;
      if (d < 0) {
        var e = .004, nx = pearSD(u + e, v) - pearSD(u - e, v), ny = pearSD(u, v + e) - pearSD(u, v - e), gl = Math.hypot(nx, ny) || 1;
        var kk = 1 - Math.min(1, -d / .2), nz = Math.sqrt(1 - kk * kk); nx = nx / gl * kk; ny = ny / gl * kk;
        var lit = Math.max(0, nx * Lx + ny * Ly + nz * Lz), spec = Math.pow(lit, 30) * .3;
        dk = .14 + (1 - lit) * .8 - spec;
        if (d > -.014) dk = Math.max(dk, .8);
      } else {
        var sh = Math.hypot((u + Lx * .2) / .3, (v - .36) / .045); dk = sh < 1 ? .55 * (1 - sh * sh) : 0;
        var stem = Math.abs(u + (v + .36) * .5) < .012 && v < -.34 && v > -.46 ? .9 : 0;
        var leaf = Math.hypot((u - .08 - (v + .41) * .1) / .09, (v + .43) / .035) < 1 ? .55 : 0; dk = Math.max(dk, stem, leaf);
      }
      if (dk <= .02) continue;
      var r = pitch * .55 * Math.sqrt(Math.min(1, dk)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.fillStyle = C.surf; g.fillRect(0, h - 26, w, 26);
    g.fillStyle = rgba(C.txt, .55); g.font = '500 9.5px "Space Grotesk",monospace'; g.fillText(('pear_04 · ' + Math.round(110 / pitch * 2) + ' lpi · 45°').toUpperCase(), 12, h - 10);
    document.getElementById('toneMeta').textContent = 'lpi ' + Math.round(110 / pitch * 2);
  }

  // ---- Pattern: a tile grid of our own glyphs; Rotate turns the grid and the glyphs inside it.
  function drawPat() {
    var c = cvs.pat, g = c.getContext('2d'); DEMO.fitCanvas(c, g); var w = c.clientWidth, h = c.clientHeight;
    var m = V.mix / 100, a = ink(m), b = ink(1 - m), ang = V.rot / 100 * Math.PI / 2, ts = Math.max(30, Math.min(w, h) / 5.2);
    g.fillStyle = C.surf; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.rotate(ang);
    var n = Math.ceil(Math.hypot(w, h) / ts / 2) + 1;
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) {
      var hsh = Math.abs((i * 73856093) ^ (j * 19349663)) % 997, kind = hsh % 5, rot = (hsh % 4) * Math.PI / 2 + ang * ((i + j) % 2 ? 1 : -1);
      var x = i * ts, y = j * ts, q = ts / 2;
      g.save(); g.translate(x + q, y + q); g.rotate(rot);
      if (kind === 0) { g.fillStyle = a; g.beginPath(); g.moveTo(-q, -q); g.arc(-q, -q, ts, 0, Math.PI / 2); g.closePath(); g.fill(); }
      else if (kind === 1) { g.strokeStyle = b; g.lineWidth = ts * .12; g.beginPath(); g.arc(-q, -q, q, 0, Math.PI / 2); g.stroke(); g.beginPath(); g.arc(q, q, q, Math.PI, Math.PI * 1.5); g.stroke(); }
      else if (kind === 2) { g.fillStyle = b; g.beginPath(); g.arc(0, 0, q * .62, 0, Math.PI); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(0, -q * .1, q * .2, 0, 7); g.fill(); }
      else if (kind === 3) { g.fillStyle = a; g.fillRect(-q * .1, -q * .62, q * .2, q * 1.24); g.fillRect(-q * .62, -q * .1, q * 1.24, q * .2); }
      else { g.strokeStyle = a; g.lineWidth = ts * .07; g.beginPath(); g.arc(0, 0, q * .55, 0, 7); g.stroke(); g.fillStyle = b; g.beginPath(); g.arc(0, 0, q * .18, 0, 7); g.fill(); }
      g.restore();
    }
    g.restore();
    var deg = Math.round(V.rot / 100 * 90); document.getElementById('patMeta').textContent = deg + '°';
  }

  // ---- window layout, drag, snap, front
  var DEF = {};
  function defaults() {
    var k = Math.max(.62, Math.min(1.25, Math.min(W / 1240, H / 760)));
    var narrow = W < 820;
    var sz = { spec: [420 * k, 236 * k], tone: [250 * k, 300 * k], pat: [320 * k, 250 * k], knobs: [300, 222] };
    if (narrow) { sz = { spec: [W * .62, W * .34], tone: [W * .4, W * .46], pat: [W * .46, W * .38], knobs: [Math.min(300, W * .7), 222] }; }
    var pos = narrow ? { spec: [W * .06, H * .36], tone: [W * .55, H * .42], pat: [W * .1, H * .58], knobs: [W * .26, H - 222 - 80] }
      : { spec: [W * .4, H * .11], tone: [W * .96 - sz.tone[0], H * .2], pat: [W * .45, H * .52], knobs: [Math.max(32, W * .05), Math.max(H - 222 - 86, document.querySelector('.hero').getBoundingClientRect().bottom + 18)] };
    if (!narrow && pos.pat[1] + sz.pat[1] > H - 70) pos.pat[1] = H - 70 - sz.pat[1];
    Object.keys(sz).forEach(function (n) { DEF[n] = { x: pos[n][0], y: pos[n][1], w: sz[n][0], h: sz[n][1] }; });
  }
  var place = {};
  function apply(n) { var p = place[n], el = wins[n]; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; el.style.width = p.w + 'px'; el.style.height = p.h + 'px'; el.querySelector('.size').textContent = Math.round(p.w) + ' × ' + Math.round(p.h); }
  function clampP(p) { p.x = Math.max(28, Math.min(W - p.w - 8, p.x)); p.y = Math.max(28, Math.min(H - p.h - 30, p.y)); }
  var zTop = 10, sel = null;
  function front(n) { wins[n].style.zIndex = ++zTop; if (sel) wins[sel].classList.remove('sel'); sel = n; wins[n].classList.add('sel'); }
  var drag = null;
  Object.keys(wins).forEach(function (n) {
    var el = wins[n];
    el.addEventListener('pointerdown', function () { front(n); });
    el.querySelector('.bar').addEventListener('pointerdown', function (e) {
      drag = { n: n, dx: e.clientX - place[n].x, dy: e.clientY - place[n].y }; el.classList.remove('snap');
      el.querySelector('.bar').setPointerCapture(e.pointerId); document.body.classList.add('dragging'); e.preventDefault();
    });
    el.querySelector('.bar').addEventListener('pointermove', function (e) {
      if (!drag || drag.n !== n) return; var p = place[n]; p.x = e.clientX - drag.dx; p.y = e.clientY - drag.dy; clampP(p); apply(n); wiresDirty = true;
    });
    var end = function () { if (!drag || drag.n !== n) return; drag = null; document.body.classList.remove('dragging'); var p = place[n]; p.x = Math.round((p.x - 8) / 24) * 24 + 8; p.y = Math.round((p.y - 8) / 24) * 24 + 8; clampP(p); if (!reduce) el.classList.add('snap'); apply(n); wiresSettle(); };
    el.querySelector('.bar').addEventListener('pointerup', end); el.querySelector('.bar').addEventListener('pointercancel', end);
  });
  document.getElementById('reset').addEventListener('click', function () {
    Object.keys(wins).forEach(function (n) { place[n] = Object.assign({}, DEF[n]); if (!reduce) wins[n].classList.add('snap'); apply(n); });
    wiresSettle();
  });

  // ---- wires from each slider to the windows it drives
  var svg = document.getElementById('wires'), NS = 'http://www.w3.org/2000/svg', wiresDirty = true, hotUntil = {}, wireEls = [];
  var inputs = [].slice.call(document.querySelectorAll('.knob input'));
  inputs.forEach(function (inp) {
    inp.getAttribute('data-to').split(' ').forEach(function (to) {
      var p = document.createElementNS(NS, 'path'), c0 = document.createElementNS(NS, 'circle'), c1 = document.createElementNS(NS, 'circle');
      c0.setAttribute('r', 3.5); c1.setAttribute('r', 3.5); svg.appendChild(p); svg.appendChild(c0); svg.appendChild(c1);
      wireEls.push({ inp: inp, to: to, p: p, c0: c0, c1: c1 });
    });
  });
  function drawWires() {
    var now = performance.now();
    wireEls.forEach(function (wr) {
      var a = wr.inp.getBoundingClientRect(), kb = wins.knobs.getBoundingClientRect(), t = wins[wr.to].getBoundingClientRect();
      var sx = kb.right, sy = a.top + a.height / 2, right = t.left + t.width / 2 > kb.left + kb.width / 2;
      if (!right) sx = kb.left;
      var tx = right ? t.left : t.right, ty = t.top + 46, dx = Math.max(40, Math.abs(tx - sx) * .5) * (right ? 1 : -1);
      wr.p.setAttribute('d', 'M' + sx + ',' + sy + ' C' + (sx + dx) + ',' + sy + ' ' + (tx - dx) + ',' + ty + ' ' + tx + ',' + ty);
      wr.c0.setAttribute('cx', sx); wr.c0.setAttribute('cy', sy); wr.c1.setAttribute('cx', tx); wr.c1.setAttribute('cy', ty);
      var hot = (hotUntil[wr.inp.id] || 0) > now; wr.p.classList.toggle('hot', hot); wr.c0.classList.toggle('hot', hot); wr.c1.classList.toggle('hot', hot);
      wr.p.style.strokeDashoffset = hot ? (-(+wr.inp.value) * 1.6).toFixed(1) : '0';
    });
  }
  var settleUntil = 0; function wiresSettle() { settleUntil = performance.now() + 420; wiresDirty = true; }

  inputs.forEach(function (inp) {
    var key = { 'k-weight': 'weight', 'k-dot': 'dot', 'k-rot': 'rot', 'k-mix': 'mix' }[inp.id], out = inp.parentNode.querySelector('output');
    function sync() { inp.style.setProperty('--p', inp.value + '%'); out.textContent = inp.value; }
    sync();
    inp.addEventListener('input', function () {
      V[key] = +inp.value; sync(); hotUntil[inp.id] = performance.now() + 700; wiresDirty = true; setTimeout(function () { wiresDirty = true; }, 720);
      if (key === 'weight' || key === 'mix') drawSpec(); if (key === 'dot' || key === 'mix') drawTone(); if (key === 'rot' || key === 'mix') drawPat();
    });
    inp.addEventListener('pointerdown', function () { front('knobs'); });
  });

  // ---- rulers and the pointer readout
  var rt = document.getElementById('rt'), rl = document.getElementById('rl'), mx = document.getElementById('mx'), my = document.getElementById('my'), xy = document.getElementById('xy');
  function rulers() {
    [[rt, true], [rl, false]].forEach(function (r) {
      var c = r[0], g = c.getContext('2d'); DEMO.fitCanvas(c, g); var w = c.clientWidth, h = c.clientHeight, len = r[1] ? w : h;
      g.clearRect(0, 0, w, h); g.strokeStyle = rgba(C.txt, .45); g.fillStyle = rgba(C.txt, .6); g.font = '500 8px "Space Grotesk",monospace'; g.lineWidth = 1;
      for (var p = 0; p < len; p += 8) {
        var big = (p + 20) % 96 === 0 || p === 0, mid = (p + 20) % 24 === 0, L = big ? 10 : mid ? 6 : 3, q = Math.round(p) + .5;
        g.beginPath(); if (r[1]) { g.moveTo(q, h); g.lineTo(q, h - L); } else { g.moveTo(w, q); g.lineTo(w - L, q); } g.stroke();
        if (big && p > 0) { if (r[1]) g.fillText(String(p + 20), q + 2, 9); else { g.save(); g.translate(9, q + 2); g.rotate(-Math.PI / 2); g.fillText(String(p + 20), -16, 0); g.restore(); } }
      }
    });
  }
  addEventListener('pointermove', function (e) {
    mx.style.transform = 'translateX(' + (e.clientX - 20) + 'px)'; my.style.transform = 'translateY(' + (e.clientY - 20) + 'px)';
    xy.textContent = 'x ' + Math.round(e.clientX) + ' · y ' + Math.round(e.clientY);
    var t = cvs.tone.getBoundingClientRect();
    if (e.clientX > t.left && e.clientX < t.right && e.clientY > t.top && e.clientY < t.bottom) {
      light.x = ((e.clientX - t.left) / t.width - .5) * 2.4; light.y = ((e.clientY - t.top) / t.height - .5) * 2.4; toneDirty = true;
    }
  }, { passive: true });

  // ---- frame: redraws only what an input changed
  var toneDirty = false;
  function frame() {
    requestAnimationFrame(frame);
    if (toneDirty) { toneDirty = false; drawTone(); }
    if (wiresDirty || performance.now() < settleUntil) { wiresDirty = false; drawWires(); }
  }
  function layout() {
    var first = !W; W = innerWidth; H = innerHeight; defaults();
    Object.keys(wins).forEach(function (n) { if (first || !place[n]) place[n] = Object.assign({}, DEF[n]); else { place[n].w = DEF[n].w; place[n].h = DEF[n].h; clampP(place[n]); } apply(n); });
    drawSpec(); drawTone(); drawPat(); rulers(); wiresDirty = true;
  }
  DEMO.fonts(['500 10px "Space Grotesk"', '400 40px Fraunces']).then(function () {
    layout(); front('spec'); addEventListener('resize', layout); requestAnimationFrame(frame);
  });
})();
