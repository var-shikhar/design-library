// Lift to read: a made-up kite maker's cutting mat. Six things lie on the green grid: a kite, a spool of cotton, a
// paper tag, a tide card, a fabric swatch and a sketch held by two pins. Each one hides a note chalked on the mat.
// Drag a thing (pointer or touch; Tab and the arrow keys too) and it lifts with a deeper shadow and tilts with the
// hand; the spot it leaves shows the note, the doodle chalks itself in and the counter fills. Drop a thing back over
// its note and it settles home and hides it again. The sketch is pinned: pull one pin and it swings on the other,
// pull both and it lifts like the rest. Our own code, drawings and words; the maker and the notes are made up.
(function () {
  var reduce = DEMO.reduce, t = DEMO.v;
  function hex(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { a = hex(a); b = hex(b); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(a[i] + (b[i] - a[i]) * k).toString(16)).slice(-2); }).join(''); }
  if (t) document.documentElement.style.setProperty('--mat', mix(t.acc, '#101010', .56));
  var layer = document.getElementById('layer'), say = document.getElementById('say'), nEl = document.getElementById('n'), dots = document.getElementById('dots').children;
  var guides = document.getElementById('guides'), rx = document.getElementById('rx'), ry = document.getElementById('ry');

  // ----- the six things, drawn in code -----
  function zig(w, h, m, step) {
    var p = [], x, y;
    for (x = m; x <= w - m; x += step) p.push([x, x % (step * 2) < step ? m : m + 5]);
    for (y = m; y <= h - m; y += step) p.push([y % (step * 2) < step ? w - m : w - m - 5, y]);
    for (x = w - m; x >= m; x -= step) p.push([x, x % (step * 2) < step ? h - m : h - m - 5]);
    for (y = h - m; y >= m; y -= step) p.push([y % (step * 2) < step ? m : m + 5, y]);
    return 'M' + p.map(function (q) { return q[0] + ' ' + q[1]; }).join('L') + 'Z';
  }
  var MONO = 'font-family="Space Grotesk,monospace"', SERIF = 'font-family="Instrument Serif,serif" font-style="italic"';
  var ITEMS = [
    { id: 'kite', label: 'Kite', w: 210, h: 290, rot: -9, home: [.705, .43], narrow: [.68, .62],
      inside: function (x, y) { var dx = Math.abs(x - 105) / 95; return y <= 100 ? dx + (100 - y) / 92 <= 1 : y <= 250 && dx + (y - 100) / 150 <= 1; },
      note: { x: 50, y: 82, w: 110, h: 72, t: 'Spars of split ash,<br>ninety centimetres', s: 'Measure twice', d: 'M6 12h88M6 5v14M94 5v14M16 12l-6-4M16 12l-6 4M84 12l6-4M84 12l6 4' },
      art: '<path d="M105 8L10 100h95z" fill="var(--acc)"/><path d="M105 8l95 92h-95z" fill="var(--paper)"/><path d="M10 100l95 150V100z" fill="var(--paper)"/><path d="M200 100l-95 150V100z" fill="var(--acc)"/>' +
        '<path d="M105 21L25 98M105 21l80 77M25 103l80 133M185 103l-80 133" fill="none" stroke="var(--ink)" stroke-width=".9" stroke-dasharray="3 3" opacity=".45"/>' +
        '<path d="M105 12v234" stroke="var(--wood)" stroke-width="4" stroke-linecap="round"/><path d="M16 100q89-12 178 0" fill="none" stroke="var(--wood)" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M105 8L10 100l95 150 95-150z" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<circle cx="105" cy="8" r="4" fill="var(--ink)"/><circle cx="10" cy="100" r="4" fill="var(--ink)"/><circle cx="200" cy="100" r="4" fill="var(--ink)"/><circle cx="105" cy="250" r="4" fill="var(--ink)"/>' +
        '<path d="M105 250c-13 12 17 18 1 34" fill="none" stroke="var(--ink)" stroke-width="1.6"/><path d="M95 258l9 4-9 4zM113 258l-9 4 9 4z" fill="var(--sun)"/><path d="M98 272l9 4-9 4zM116 272l-9 4 9 4z" fill="var(--acc)"/>' },
    { id: 'spool', label: 'Spool of cotton', w: 120, h: 150, rot: 7, home: [.9, .3], narrow: [.8, .4],
      inside: function (x, y) { return x > 4 && x < 116 && y > 6 && y < 144; },
      note: { x: 18, y: 36, w: 84, h: 84, t: 'Cotton tail,<br>three metres', s: 'Not nylon', d: 'M8 16c14-14 26 10 40-2s20-14 30 0 10 10 14 0' },
      art: '<defs><linearGradient id="spg" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient></defs>' +
        '<path d="M4 128v7a56 13 0 0 0 112 0v-7z" fill="#7d5629"/><ellipse cx="60" cy="128" rx="56" ry="13" fill="var(--wood)"/>' +
        '<rect x="16" y="20" width="88" height="108" fill="var(--paper)"/>' + (function () { var s = ''; for (var y = 26; y < 126; y += 4) s += '<path d="M16 ' + y + 'q44 3 88 0" stroke="#d4c7a8" stroke-width="1" fill="none"/>'; return s; })() +
        '<rect x="16" y="20" width="88" height="108" fill="url(#spg)"/>' +
        '<path d="M4 18v7a56 13 0 0 0 112 0v-7z" fill="#7d5629"/><ellipse cx="60" cy="18" rx="56" ry="13" fill="var(--wood)"/><ellipse cx="60" cy="18" rx="38" ry="8.5" fill="none" stroke="#9b6c3c" stroke-width="1.2"/><ellipse cx="60" cy="18" rx="9" ry="3" fill="#4d3418"/>' +
        '<path d="M104 62c10 4 12 14 6 22s-2 18 6 24" fill="none" stroke="var(--paper)" stroke-width="2"/>' },
    { id: 'tag', label: 'Paper tag', w: 170, h: 96, rot: -13, home: [.47, .73], narrow: [.27, .6],
      inside: function (x, y) { return x > 10 && x < 166 && y > 4 && y < 92; },
      note: { x: 40, y: 12, w: 122, h: 74, t: 'For Ines,<br>before June', s: 'Red tail, please', d: 'M10 14c20-4 50-4 80 2M70 20c8-2 14-2 20 0' },
      art: '<path d="M32 4h134v88H32L4 68V28z" fill="var(--kraft)" stroke="#9b7444" stroke-width="1.2"/><circle cx="24" cy="48" r="10" fill="#ead4a6"/><circle cx="24" cy="48" r="5" fill="var(--mat)"/>' +
        '<path d="M24 48c-14-10-18-30-6-42" fill="none" stroke="var(--paper)" stroke-width="1.6"/>' +
        '<text x="48" y="30" ' + MONO + ' font-weight="600" font-size="12" letter-spacing="2" fill="var(--ink)">No. 0213</text>' +
        '<text x="48" y="48" ' + MONO + ' font-size="8.5" letter-spacing="1.6" fill="var(--ink)" opacity=".7">DELTA · 1.2 M · RED</text>' +
        '<path d="M48 60h104" stroke="var(--ink)" stroke-width=".7" opacity=".35"/><text x="48" y="81" ' + SERIF + ' font-size="19" fill="var(--ink)">for the hill</text>' },
    { id: 'tide', label: 'Tide card', w: 210, h: 150, rot: 6, home: [.885, .74], narrow: [.28, .8],
      inside: function (x, y) { return x > 2 && x < 208 && y > 2 && y < 148; },
      note: { x: 18, y: 44, w: 174, h: 96, t: 'First flight: May,<br>on the ebb', s: 'Low tide, wide beach', d: 'M4 14c8-10 16-10 24 0s16 10 24 0 16-10 24 0 16 10 20 0' },
      art: '<rect x="2" y="2" width="206" height="146" rx="6" fill="var(--paper)"/><path d="M2 36V8a6 6 0 0 1 6-6h194a6 6 0 0 1 6 6v28z" fill="var(--blue)"/>' +
        '<text x="14" y="24" ' + MONO + ' font-weight="600" font-size="10.5" letter-spacing="2.4" fill="#fff">TIDES · SANDY BAY</text><path d="M152 22c6-8 12-8 18 0s12 8 18 0" fill="none" stroke="#fff" stroke-width="1.8"/>' +
        [['SAT', '06:12', '12:30'], ['SUN', '06:58', '13:15'], ['MON', '07:41', '13:59'], ['TUE', '08:25', '14:44']].map(function (r, i) {
          var y = 60 + i * 23; return '<text x="14" y="' + y + '" ' + MONO + ' font-weight="600" font-size="10" letter-spacing="1.5" fill="var(--ink)">' + r[0] + '</text><text x="58" y="' + y + '" ' + MONO + ' font-size="10" letter-spacing="1" fill="var(--ink)" opacity=".75">HIGH ' + r[1] + '</text><text x="134" y="' + y + '" ' + MONO + ' font-size="10" letter-spacing="1" fill="var(--ink)" opacity=".75">LOW ' + r[2] + '</text>' + (i < 3 ? '<path d="M14 ' + (y + 8) + 'h182" stroke="var(--ink)" stroke-width=".5" opacity=".25"/>' : '');
        }).join('') + '<ellipse cx="25" cy="79" rx="17" ry="10" fill="none" stroke="var(--acc)" stroke-width="1.6" transform="rotate(-6 25 79)"/>' },
    { id: 'swatch', label: 'Fabric swatch', w: 140, h: 140, rot: -10, home: [.655, .815], narrow: [.73, .86],
      inside: function (x, y) { return x > 8 && x < 132 && y > 8 && y < 132; },
      note: { x: 18, y: 40, w: 104, h: 80, t: 'The red one<br>sings in a gust', s: 'Rip-stop, 40 g', d: 'M6 18l10-12 10 12 10-12 10 12 10-12 10 12 10-12 10 12' },
      art: '<defs><pattern id="swp" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="16" height="16" fill="var(--paper)"/><rect width="8" height="16" fill="var(--acc)"/></pattern><pattern id="swg" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0V8" fill="none" stroke="#fff" stroke-width=".5" opacity=".35"/></pattern></defs>' +
        '<path d="' + zig(140, 140, 4, 8) + '" fill="url(#swp)"/><path d="' + zig(140, 140, 4, 8) + '" fill="url(#swg)"/>' +
        '<rect x="14" y="16" width="70" height="20" fill="#fff"/><path d="M16 16v20M82 16v20" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="2 2"/><text x="21" y="30" ' + MONO + ' font-weight="600" font-size="8.5" letter-spacing="1.4" fill="var(--ink)">No. 7 · RIP-STOP</text>' },
    { id: 'sketch', label: 'Pinned sketch', w: 230, h: 175, rot: 3, home: [.49, .31], narrow: [.3, .42], pins: [[20, 16], [210, 16]],
      inside: function (x, y) { return x > 2 && x < 228 && y > 2 && y < 173; },
      note: { x: 26, y: 36, w: 178, h: 120, t: 'The one that<br>got away', s: 'Gale Hill, last March', d: 'M30 22V10M30 12c-10 0-12-10-2-10 2-6 12-4 10 2 8 0 6 10-2 8M70 4l8 8-8 8-8-8zM70 20c-4 2-8 2-12 0' },
      art: '<rect x="2" y="2" width="226" height="171" fill="#fbf9f2"/><rect x="2" y="2" width="226" height="171" fill="none" stroke="#e5dfcf"/>' +
        '<g fill="none" stroke="#5c5c56" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M70 34L32 82l38 64 38-64z"/><path d="M70 34v112M34 82q36-6 72 0" stroke-width=".9"/><path d="M70 146c-10 10 10 14 0 24" stroke-width="1"/>' +
        '<path d="M122 34v112M117 34h10M117 146h10" stroke-width=".9"/><path d="M146 116h40M154 127h44M146 138h30" stroke-width="1"/></g>' +
        '<text x="128" y="94" ' + MONO + ' font-size="9" fill="#5c5c56">90</text><text x="150" y="60" ' + SERIF + ' font-size="20" fill="#44443f">v.3</text><text x="150" y="84" ' + SERIF + ' font-size="16" fill="#44443f">longer tail?</text>' +
        '<ellipse cx="163" cy="54" rx="22" ry="14" fill="none" stroke="var(--acc)" stroke-width="1.5" transform="rotate(-8 163 54)"/>' },
  ];

  // ----- build -----
  var NS = 'http://www.w3.org/2000/svg', found = 0, z = 10;
  ITEMS.forEach(function (it, i) {
    var home = document.createElement('div'); home.className = 'home'; home.style.width = it.w + 'px'; home.style.height = it.h + 'px';
    var n = it.note, note = document.createElement('div'); note.className = 'note';
    note.style.cssText = 'left:' + n.x + 'px;top:' + n.y + 'px;width:' + n.w + 'px;height:' + n.h + 'px';
    note.innerHTML = '<span>' + n.t + '</span><small>' + n.s + '</small><svg viewBox="0 0 100 24" aria-hidden="true"><path pathLength="1" d="' + n.d + '"/></svg>';
    home.appendChild(note); layer.appendChild(home);
    var el = document.createElement('div'); el.className = 'obj'; el.tabIndex = 0; el.setAttribute('role', 'button');
    el.setAttribute('aria-label', it.label + (it.pins ? ', pinned' : '') + '. Drag or use the arrow keys to move it.');
    el.style.width = it.w + 'px'; el.style.height = it.h + 'px';
    el.innerHTML = '<svg viewBox="0 0 ' + it.w + ' ' + it.h + '" aria-hidden="true">' + it.art + '</svg>';
    layer.appendChild(el);
    it.el = el; it.homeEl = home; it.noteEl = note; it.seen = false;
    it.ox = it.w / 2; it.oy = it.h / 2; it.tx = 0; it.ty = 0; it.r = it.rot; it.rest = it.rot; it.vr = 0; it.sc = 1; it.vs = 0; it.lift = 0; it.k = .12; it.damp = .72;
    if (it.pins) {
      it.pinned = 2; it.pinEls = it.pins.map(function (p, k) {
        var b = document.createElement('button'); b.className = 'pin'; b.type = 'button'; b.setAttribute('aria-label', 'Pull the ' + (k ? 'right' : 'left') + ' pin');
        b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; b.innerHTML = '<i></i>'; el.appendChild(b);
        b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        b.addEventListener('click', function (e) { e.stopPropagation(); pull(it, k); });
        return b;
      });
    }
    el.addEventListener('pointerdown', function (e) { grab(it, e); });
    // a light lift on hover says it can be picked up
    el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { it.hover = true; kick(); } });
    el.addEventListener('pointerleave', function () { it.hover = false; kick(); });
    el.addEventListener('keydown', function (e) { keyMove(it, e); });
  });

  // ----- layout -----
  var W = 0, H = 0, S = 1;
  function mat3(it, tx, ty, r, s) { return 'translate(' + (tx + it.ox) + 'px,' + (ty + it.oy) + 'px) rotate(' + r + 'deg) scale(' + s + ') translate(' + -it.ox + 'px,' + -it.oy + 'px)'; }
  function layout() {
    var oW = W, oH = H; W = innerWidth; H = innerHeight;
    var narrow = W < 760;
    S = narrow ? Math.max(.5, Math.min(.8, W / 560, H / 1100)) : Math.max(.5, Math.min(1.15, Math.min(W / 1200, H / 720)));
    ITEMS.forEach(function (it) {
      var h = narrow ? it.narrow : it.home, cx = h[0] * W, cy = h[1] * H;
      // the home transform is always about the centre
      it.hx = cx - it.w / 2; it.hy = cy - it.h / 2;
      var hc = { ox: it.w / 2, oy: it.h / 2 };
      it.homeEl.style.transform = mat3(hc, it.hx, it.hy, it.rot, S);
      it.homeM = { tx: it.hx, ty: it.hy, ox: hc.ox, oy: hc.oy, r: it.rot, s: S };
      if (!oW || !it.moved) { setOrigin(it, it.pinned === 1 ? it.pins[it.pins.length - 1 - it.pulledIdx] : null, true); it.tx = it.hx; it.ty = it.hy; if (!it.pinned || it.pinned === 2) it.r = it.rest = it.rot; }
      else { it.tx = it.tx / oW * W; it.ty = it.ty / oH * H; }
      apply(it);
    });
    drawGuides(); kick();
  }
  function apply(it) {
    it.el.style.transform = mat3(it, it.tx, it.ty, it.r, S * it.sc);
    it.el.style.setProperty('--lift', it.lift.toFixed(3));
  }
  // screen point of a local point, and the local point under a screen point
  function toScreen(m, x, y) { var a = m.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = (x - m.ox) * m.s, dy = (y - m.oy) * m.s; return [m.tx + m.ox + dx * c - dy * s, m.ty + m.oy + dx * s + dy * c]; }
  function toLocal(it, X, Y) { var a = -it.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = X - it.tx - it.ox, dy = Y - it.ty - it.oy, sc = S * it.sc; return [it.ox + (dx * c - dy * s) / sc, it.oy + (dx * s + dy * c) / sc]; }
  function cur(it) { return { tx: it.tx, ty: it.ty, ox: it.ox, oy: it.oy, r: it.r, s: S * it.sc }; }
  // move the turning point without moving the picture
  function setOrigin(it, p, quiet) {
    var nx = p ? p[0] : it.w / 2, ny = p ? p[1] : it.h / 2;
    if (!quiet) { var at = toScreen(cur(it), nx, ny); it.tx = at[0] - nx; it.ty = at[1] - ny; }
    it.ox = nx; it.oy = ny;
  }

  // ----- the notes underneath -----
  function coverage(it) {
    var n = it.note, hidden = 0;
    for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var P = toScreen(it.homeM, n.x + n.w * (.15 + .35 * i), n.y + n.h * (.15 + .35 * j)), L = toLocal(it, P[0], P[1]);
      if (it.inside(L[0], L[1])) hidden++;
    }
    return 1 - hidden / 9;
  }
  function check(it) {
    if (it.seen) return;
    if (coverage(it) >= .66) {
      it.seen = true; it.noteEl.classList.add('seen'); dots[found].classList.add('on'); found++;
      nEl.textContent = found; nEl.classList.remove('pop'); void nEl.offsetWidth; nEl.classList.add('pop');
      if (found === ITEMS.length) { document.body.classList.add('done'); document.getElementById('eyebrow').textContent = 'All six notes found · thank you'; }
    }
  }

  // ----- dragging -----
  var held = null, gx = 0, gy = 0, lastX = 0, vx = 0, swing = null;
  function grab(it, e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault(); it.el.focus({ preventScroll: true });
    it.el.style.zIndex = ++z;
    if (it.pinned === 2) { tell(it, e, 'Pinned · pull a pin first'); it.vr += (e.clientX > it.tx + it.ox ? 1 : -1) * 1.6; kick(); return; }
    it.el.setPointerCapture(e.pointerId);
    held = it; lastX = e.clientX; vx = 0;
    if (it.pinned === 1) { var pc = toScreen(cur(it), it.ox, it.oy); swing = { a0: Math.atan2(e.clientY - pc[1], e.clientX - pc[0]), r0: it.r, px: pc[0], py: pc[1] }; it.target = { r: it.r }; }
    else { swing = null; gx = e.clientX - it.tx; gy = e.clientY - it.ty; it.target = { tx: it.tx, ty: it.ty }; it.moved = true; }
    it.el.classList.add('held'); kick();
  }
  addEventListener('pointermove', function (e) {
    if (!held) return;
    vx = vx * .6 + (e.clientX - lastX) * .4; lastX = e.clientX;
    if (swing) { var a = Math.atan2(e.clientY - swing.py, e.clientX - swing.px); var d = (a - swing.a0) * 180 / Math.PI; if (d > 180) d -= 360; if (d < -180) d += 360; held.target.r = swing.r0 + Math.max(-50, Math.min(50, d)); }
    else {
      var cx = e.clientX - gx + held.ox, cy = e.clientY - gy + held.oy;
      cx = Math.max(24, Math.min(W - 24, cx)); cy = Math.max(70, Math.min(H - 24, cy));
      held.target.tx = cx - held.ox; held.target.ty = cy - held.oy;
    }
    kick();
  });
  function drop() {
    if (!held) return;
    var it = held; held = null; it.el.classList.remove('held');
    if (swing) { it.rest = it.swingRest; it.k = .03; it.damp = .94; swing = null; kick(); return; }
    var c = toScreen(cur(it), it.w / 2, it.h / 2), hc = toScreen(it.homeM, it.w / 2, it.h / 2);
    if (!it.pinned && Math.hypot(c[0] - hc[0], c[1] - hc[1]) < 54 * S && it.ox === it.w / 2) { it.target = { tx: it.hx, ty: it.hy }; it.rest = it.rot; it.k = .1; it.damp = .7; }
    else { it.target = null; it.rest = it.r - Math.max(-8, Math.min(8, vx * 1.2)) * .3; it.k = .12; it.damp = .72; }
    it.vs -= .03; kick();
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  function keyMove(it, e) {
    var step = (e.shiftKey ? 48 : 16) * S, dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step; else if (e.key === 'ArrowRight') dx = step; else if (e.key === 'ArrowUp') dy = -step; else if (e.key === 'ArrowDown') dy = step; else return;
    e.preventDefault(); it.el.style.zIndex = ++z;
    if (it.pinned === 2) { tell(it, null, 'Pinned · Tab to a pin, Enter to pull'); it.vr += dx ? Math.sign(dx) * 1.6 : 1; kick(); return; }
    if (it.pinned === 1) { it.vr += (dx || dy) > 0 ? 3 : -3; kick(); return; }
    it.moved = true; it.target = { tx: (it.target ? it.target.tx : it.tx) + dx, ty: (it.target ? it.target.ty : it.ty) + dy }; it.vs += .02; kick();
  }
  function tell(it, e, text) {
    say.textContent = text;
    var p = e ? [e.clientX, e.clientY] : toScreen(cur(it), it.w / 2, 0);
    say.style.left = Math.min(W - 230, p[0] + 14) + 'px'; say.style.top = (p[1] - 40) + 'px'; say.classList.add('on');
    clearTimeout(tell.t); tell.t = setTimeout(function () { say.classList.remove('on'); }, 1500);
  }
  // ----- the pins -----
  function pull(it, k) {
    var b = it.pinEls[k]; if (b.classList.contains('out')) return;
    var p = toScreen(cur(it), it.pins[k][0], it.pins[k][1]);
    b.classList.add('out');
    var loose = document.createElement('span'); loose.className = 'loose'; loose.innerHTML = '<i></i>'; layer.appendChild(loose);
    loose.style.transform = 'translate(' + (p[0] - 13) + 'px,' + (p[1] - 13) + 'px)';
    var away = k ? 1 : -1; loose.getBoundingClientRect();
    loose.style.transform = 'translate(' + (p[0] - 13 + away * 52) + 'px,' + (p[1] - 13 - 14) + 'px) rotate(' + away * 40 + 'deg)';
    it.pinned--;
    if (it.pinned === 1) {
      it.pulledIdx = k; setOrigin(it, it.pins[1 - k]);
      // it now hangs on the other pin and swings there
      it.swingRest = it.rot + (k ? 21 : -21); it.rest = it.swingRest; it.k = .03; it.damp = .94; it.vr += k ? 2.2 : -2.2;
      it.el.setAttribute('aria-label', it.label + ', hanging on one pin. Pull the other pin to free it.');
    } else {
      setOrigin(it, null); it.moved = true; it.rest = it.r; it.k = .12; it.damp = .72; it.vs += .06;
      it.el.setAttribute('aria-label', it.label + '. Drag or use the arrow keys to move it.');
      if (document.activeElement === b) it.el.focus({ preventScroll: true });
    }
    kick();
  }

  // ----- motion: springs that run only after input and stop when everything has settled -----
  var running = false;
  function kick() { if (!running) { running = true; requestAnimationFrame(step); } }
  function step() {
    var busy = false;
    ITEMS.forEach(function (it) {
      var isHeld = it === held, f = reduce ? 1 : isHeld ? .55 : .2;
      if (it.target && it.target.tx != null) {
        it.tx += (it.target.tx - it.tx) * f; it.ty += (it.target.ty - it.ty) * f;
        if (Math.abs(it.target.tx - it.tx) + Math.abs(it.target.ty - it.ty) > .3) busy = true; else if (!isHeld) { it.tx = it.target.tx; it.ty = it.target.ty; }
      }
      var restR = isHeld ? (swing ? it.target.r : it.rest + Math.max(-14, Math.min(14, vx * .9))) : it.rest;
      if (reduce) { it.r = restR; it.vr = 0; } else { it.vr += (restR - it.r) * (isHeld ? .2 : it.k); it.vr *= isHeld ? .6 : it.damp; it.r += it.vr; }
      if (Math.abs(restR - it.r) + Math.abs(it.vr) > .02) busy = true;
      var hov = it.hover && !held && it.pinned !== 2, ts = isHeld && !swing ? 1.07 : hov ? 1.025 : 1;
      if (reduce) { it.sc = ts; it.vs = 0; } else { it.vs += (ts - it.sc) * .2; it.vs *= .68; it.sc += it.vs; }
      if (Math.abs(ts - it.sc) + Math.abs(it.vs) > .0005) busy = true;
      var tl = isHeld && !swing ? 1 : hov ? .35 : 0; it.lift += (tl - it.lift) * (reduce ? 1 : .2); if (Math.abs(tl - it.lift) > .002) busy = true; else it.lift = tl;
      apply(it); check(it);
    });
    if (busy || held) requestAnimationFrame(step); else running = false;
  }

  // ----- the mat's printing: rulers, angle lines and a protractor in the corner -----
  function drawGuides() {
    var s = '', i;
    for (i = 1; i * 120 < W; i++) s += '<span style="left:' + i * 120 + 'px">' + i * 5 + '</span>'; rx.innerHTML = s; s = '';
    for (i = 1; i * 120 < H; i++) s += '<span style="top:' + i * 120 + 'px">' + i * 5 + '</span>'; ry.innerHTML = s;
    var g = '<g stroke="rgba(255,255,255,.16)" fill="none" stroke-width="1">';
    [30, 45, 60].forEach(function (a) { var r = a * Math.PI / 180, L = Math.hypot(W, H); g += '<path d="M14 ' + H + 'L' + (14 + Math.cos(r) * L) + ' ' + (H - Math.sin(r) * L) + '"/>'; });
    [150, 190].forEach(function (r) { g += '<path d="M' + (14 + r) + ' ' + H + 'A' + r + ' ' + r + ' 0 0 0 14 ' + (H - r) + '"/>'; });
    for (i = 0; i <= 90; i += 5) { var a = i * Math.PI / 180, r1 = i % 15 ? 182 : 174; g += '<path d="M' + (14 + Math.cos(a) * r1) + ' ' + (H - Math.sin(a) * r1) + 'L' + (14 + Math.cos(a) * 190) + ' ' + (H - Math.sin(a) * 190) + '"/>'; }
    g += '</g><g fill="rgba(255,255,255,.4)" font-family="Space Grotesk,monospace" font-size="9" letter-spacing="1">';
    [30, 45, 60].forEach(function (d) { var a = d * Math.PI / 180; g += '<text x="' + (14 + Math.cos(a) * 204) + '" y="' + (H - Math.sin(a) * 204) + '">' + d + '°</text>'; });
    guides.innerHTML = g + '</g>';
  }
  addEventListener('resize', layout);
  layout();
  if (DEMO.fonts) DEMO.fonts(['italic 400 17px "Instrument Serif"', '500 12px "Space Grotesk"', '600 12px "Space Grotesk"']);
})();
