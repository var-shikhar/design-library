// Exploded view: a desk lamp of our own design, drawn in code as flat-shaded parts on a white table. Drag the
// Explode slider (or scroll, or use the arrow keys) and every part slides out along its own axis, with a dashed
// line back to where it sat, a leader line and a numbered balloon. The bill of materials beside it is linked
// both ways: point at a row and that part lights while the rest fade, point at a part and its row lights. Press
// Flat lay and the parts settle into neat rows on the table, sorted by size; press it again to go back to the
// drawing. Our own code, drawing and words; nothing moves until you drag, scroll, point, click or press a key.
(function () {
  var reduce = DEMO.reduce;
  var cv = document.getElementById('cv'), g = cv.getContext('2d');
  var hit = document.createElement('canvas'), hg = hit.getContext('2d', { willReadFrequently: true });
  var rowsEl = document.getElementById('rows'), bom = document.getElementById('bom');
  var track = document.getElementById('track'), fillEl = document.getElementById('fill'), knob = document.getElementById('knob'), pct = document.getElementById('pct'), flatBtn = document.getElementById('flat');
  var INK = DEMO.col('fg', '#14171a'), ACC = DEMO.col('acc', '#2a48ff'), BG = DEMO.col('bg', '#f3f5f6');
  var M1 = '#e3e6e9', M2 = '#c3c8cd', M3 = '#949ba2', M4 = '#5d646b', RUB = '#2b2f33', BRASS = '#d2a85a';

  // ---- paint helpers: in hit mode every fill and line is the part's id colour
  var MONO = null;
  function F(c) { g.fillStyle = MONO || c; g.fill(); }
  function S(c, w) { g.strokeStyle = MONO || c; g.lineWidth = w; g.stroke(); }
  function OL() { if (!MONO) { g.strokeStyle = INK; g.globalAlpha *= .55; g.lineWidth = 1; g.stroke(); g.globalAlpha /= .55; } }
  function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function ell(x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function shade2(c1, c2, rect) { if (MONO) return MONO; var gr = g.createLinearGradient(0, rect[0], 0, rect[1]); gr.addColorStop(0, c1); gr.addColorStop(.5, c1); gr.addColorStop(.5, c2); gr.addColorStop(1, c2); return gr; }
  // a tube along x, flat-shaded in two tones with a highlight line and end caps
  function tube(L, r) {
    rr(-L / 2, -r, L, r * 2, r); g.fillStyle = shade2(M1, M2, [-r, r]); g.fill(); OL();
    g.beginPath(); g.moveTo(-L / 2 + r, -r * .45); g.lineTo(L / 2 - r, -r * .45); S('#fff', 1.2);
    ell(-L / 2 + 2, 0, 3, r); F(M3); ell(L / 2 - 2, 0, 3, r); F(M3);
  }
  function hex(x, y, r, c) { g.beginPath(); for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2 + Math.PI / 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); F(c); OL(); }

  // ---- the lamp: anchor (home), how it explodes (v), where it lies in the flat lay (fx, fy, fr), and how it is drawn
  var A1 = Math.atan2(-200, 90), A2 = Math.atan2(-95, 170), A3 = Math.PI / 3;
  var P = [
    { n: 'Rubber foot', m: 'Natural rubber', q: 3, x: 280, y: 533, v: [0, 92], lo: [-150, -4], fx: 150, fy: 500, fr: 0, d: function () {
      [-88, 0, 88].forEach(function (dx) { rr(dx - 15, -6, 30, 12, 6); F(RUB); OL(); });
    } },
    { n: 'Weighted base', m: 'Cast iron', q: 1, x: 280, y: 498, v: [0, 50], lo: [-168, -10], fx: 175, fy: 330, fr: 0, d: function () {
      g.beginPath(); g.moveTo(-120, 0); g.lineTo(-120, 24); g.ellipse(0, 24, 120, 24, 0, Math.PI, 0, true); g.lineTo(120, 0); g.closePath(); F(M4); OL();
      ell(0, 0, 120, 24); F(M2); OL(); ell(0, -2, 98, 18); F(M1);
      g.beginPath(); g.ellipse(0, 0, 112, 21, 0, Math.PI * 1.05, Math.PI * 1.45); S('#fff', 1.4);
    } },
    { n: 'Toggle switch', m: 'Brass', q: 1, x: 356, y: 491, v: [92, 36], lo: [62, 22], fx: 625, fy: 500, fr: 0, d: function () {
      rr(-11, -6, 22, 12, 3); F(M4); OL(); g.beginPath(); g.moveTo(0, -3); g.lineTo(7, -15); S(MONO || BRASS, 4); ell(7, -15, 3.5, 3.5); F(BRASS);
    } },
    { n: 'Base bracket', m: 'Folded steel', q: 1, x: 280, y: 468, v: [0, -8], lo: [-130, -34], fx: 300, fy: 500, fr: 0, d: function () {
      g.beginPath(); g.moveTo(-24, 22); g.lineTo(-24, -6); g.arc(0, -6, 24, Math.PI, 0); g.lineTo(24, 22); g.closePath(); F(M2); OL();
      rr(-24, 14, 48, 8, 2); F(M3); ell(0, -6, 7, 7); F(M4);
    } },
    { n: 'Pivot bolts & washers', m: 'Zinc steel', q: 6, x: 280, y: 462, v: [-128, -6], lo: [-40, 40], fx: 505, fy: 500, fr: 0, d: function () {
      rr(-26, -3, 52, 6, 2); F(M3); OL();
      hex(-30, 0, 8, M2); ell(-19, 0, 3, 9); F(M1); OL(); ell(19, 0, 3, 9); F(M1); OL(); hex(30, 0, 7, M3);
    } },
    { n: 'Balance spring', m: 'Spring steel', q: 2, x: 309, y: 352, v: [-150, 14], lo: [-70, 50], fx: 660, fy: 140, fr: 0, r: A1, d: function () {
      g.beginPath(); g.moveTo(-78, 0); for (var i = 0; i <= 26; i++) g.lineTo(-62 + i * 124 / 26, i % 2 ? -7 : 7); g.lineTo(78, 0); S(M4, 2.2);
      ell(-78, 0, 4, 4); F(M3); ell(78, 0, 4, 4); F(M3);
    } },
    { n: 'Lower arm', m: 'Aluminium tube', q: 1, x: 325, y: 360, v: [-58, -44], lo: [-90, -50], fx: 200, fy: 140, fr: 0, r: A1, d: function () { tube(214, 7); } },
    { n: 'Upper arm', m: 'Aluminium tube', q: 1, x: 455, y: 212, v: [18, -118], lo: [-100, -36], fx: 450, fy: 140, fr: 0, r: A2, d: function () { tube(190, 6.5); } },
    { n: 'Elbow joint', m: 'Turned brass', q: 1, x: 370, y: 260, v: [-36, -82], lo: [-70, -28], fx: 392, fy: 500, fr: 0, d: function () {
      ell(0, 0, 17, 17); F(BRASS); OL(); ell(0, 0, 11, 11); F('#e6c27c'); hex(0, 0, 5.5, M3);
    } },
    { n: 'Bulb, E14', m: 'Glass', q: 1, x: 602, y: 272, v: [58, 104], lo: [64, 30], fx: 660, fy: 330, fr: -Math.PI / 2, r: A3, d: function () {
      rr(-46, -9, 18, 18, 2); F(M3); OL(); for (var i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-44 + i * 6, -9); g.lineTo(-44 + i * 6, 9); S(M4, 1); }
      g.beginPath(); g.moveTo(-28, -10); g.quadraticCurveTo(-10, -12, -2, -24); g.arc(16, 0, 30, -2.3, 2.3); g.quadraticCurveTo(-10, 12, -28, 10); g.closePath();
      F('rgba(255,236,190,.95)'); OL(); g.beginPath(); g.arc(18, -8, 14, -2.6, -1.4); S('#fff', 2.4);
    } },
    { n: 'Shade', m: 'Enamelled steel', q: 1, x: 540, y: 165, v: [104, -96], lo: [-30, -80], fx: 400, fy: 330, fr: 0, r: A3, d: function () {
      rr(-24, -20, 26, 40, 5); F(shade2(M2, M3, [-20, 20])); OL();
      g.beginPath(); g.moveTo(0, -21); g.lineTo(18, -23); g.bezierCurveTo(60, -28, 110, -52, 134, -72); g.lineTo(134, 72); g.bezierCurveTo(110, 52, 60, 28, 18, 23); g.lineTo(0, 21); g.closePath();
      g.fillStyle = MONO || (function () { var gr = g.createLinearGradient(0, -72, 0, 72); gr.addColorStop(0, ACC); gr.addColorStop(.48, ACC); gr.addColorStop(.48, shadeDark); gr.addColorStop(1, shadeDark); return gr; })(); g.fill(); OL();
      g.beginPath(); g.moveTo(22, -16); g.bezierCurveTo(60, -22, 100, -40, 128, -60); S('rgba(255,255,255,.55)', 2);
      ell(134, 0, 12, 72); F('#fff4dc'); OL(); ell(132, 0, 7, 44); F('#ffe3a8');
      ell(-8, 0, 5, 5); F(M4);
    } },
  ];
  var shadeDark = (function (hex) { var m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return '#1b2c9e'; var n = parseInt(m[1], 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255; return 'rgb(' + Math.round(r * .62) + ',' + Math.round(gg * .62) + ',' + Math.round(b * .62) + ')'; })(ACC);
  var NP = P.length;
  // explode order: the top of the lamp lets go first
  var ORDER = [10, 9, 7, 8, 6, 5, 4, 3, 2, 1, 0];
  P.forEach(function (p, i) { p.i = i; p.no = ('0' + (i + 1)).slice(-2); p.delay = ORDER.indexOf(i) / NP * .35; p.r = p.r || 0; });

  // ---- bill of materials
  var totalQ = 0;
  P.forEach(function (p, i) {
    totalQ += p.q;
    var tr = document.createElement('tr'); tr.className = 'r';
    tr.innerHTML = '<td class="n">' + p.no + '</td><td>' + p.n.replace('&', '&amp;') + '</td><td class="m">' + p.m + '</td><td class="q">×' + p.q + '</td>';
    tr.addEventListener('pointerenter', function () { setHot(i); });
    tr.addEventListener('pointerleave', function () { setHot(-1); });
    rowsEl.appendChild(tr); p.row = tr;
  });
  document.getElementById('tot').textContent = totalQ + ' pieces';
  var hot = -1;
  function setHot(i) {
    if (i === hot) return; hot = i; dirty = true;
    P.forEach(function (p, k) { p.row.classList.toggle('hot', k === i); });
    bom.classList.toggle('dim', i >= 0);
    cv.style.cursor = i >= 0 ? 'pointer' : 'default';
  }

  // ---- state: explode (0..1, eased toward its target) and flat lay (0..1)
  var ex = 0, exT = 0, fl = 0, flT = 0, dirty = true;
  function setEx(v) { exT = Math.max(0, Math.min(1, v)); paintTrack(); }
  function paintTrack() { var t = exT * 100; knob.style.left = t + '%'; fillEl.style.width = t + '%'; pct.textContent = Math.round(t) + '%'; track.setAttribute('aria-valuenow', Math.round(t)); }
  for (var k = 0; k <= 10; k++) { var tk = document.createElement('i'); tk.className = 'tk'; tk.style.left = (k * 10) + '%'; track.appendChild(tk); }
  var dragging = false;
  function fromX(e) { var r = track.getBoundingClientRect(); setEx((e.clientX - r.left) / r.width); }
  track.addEventListener('pointerdown', function (e) { dragging = true; track.setPointerCapture(e.pointerId); fromX(e); if (flT) toggleFlat(); });
  track.addEventListener('pointermove', function (e) { if (dragging) fromX(e); });
  track.addEventListener('pointerup', function () { dragging = false; });
  track.addEventListener('pointercancel', function () { dragging = false; });
  addEventListener('wheel', function (e) { if (flT) return; setEx(exT + e.deltaY * .0011); }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setEx(exT + .1); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setEx(exT - .1); e.preventDefault(); }
    if (e.key === 'f' || e.key === 'F') toggleFlat();
  });
  function toggleFlat() { flT = flT ? 0 : 1; flatBtn.classList.toggle('on', !!flT); flatBtn.textContent = flT ? 'Back to drawing' : 'Flat lay'; if (flT && exT < .5) setEx(1); }
  flatBtn.addEventListener('click', toggleFlat);

  // ---- layout: the lamp lives in an 800 x 640 space, fitted to the room left of the parts list
  var VW, VH, dpr, sc = 1, ox = 0, oy = 0;
  function layout() {
    VW = innerWidth; VH = innerHeight; dpr = DEMO.fitCanvas(cv, g);
    hit.width = VW; hit.height = VH;
    var right = bom.offsetWidth && getComputedStyle(bom).display !== 'none' ? bom.getBoundingClientRect().left - 10 : VW;
    var top = VH * .12, bottom = VH - 130, left = Math.min(220, VW * .14);
    sc = Math.min((right - left) / 800, (bottom - top) / 640); ox = left + (right - left - 800 * sc) / 2; oy = top + (bottom - top - 640 * sc) / 2;
    dirty = true;
  }
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pose(p) {
    var e = easeIO(Math.max(0, Math.min(1, (ex - p.delay) / (1 - .35))));
    var x = p.x + p.v[0] * e, y = p.y + p.v[1] * e, r = p.r;
    var f = easeIO(fl);
    return { e: e, x: x + (p.fx - x) * f, y: y + (p.fy - y) * f, r: r + (p.fr - r) * f, hx: p.x, hy: p.y };
  }
  function drawPart(p, q) { g.save(); g.translate(q.x, q.y); g.rotate(q.r); p.d(); g.restore(); }

  function render() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, VW, VH);
    g.translate(ox, oy); g.scale(sc, sc);
    var Q = P.map(pose), f = easeIO(fl);
    // the table's shadow under the lamp, fading as it opens or lies flat
    g.save(); g.globalAlpha = .08 * (1 - f); ell(280, 530 + 40 * ex, 170, 18); g.fillStyle = INK; g.fill(); g.restore();
    // dashed travel lines back to where each part sat
    g.save(); g.setLineDash([3, 4]); g.strokeStyle = INK; g.lineWidth = 1 / sc * .9;
    Q.forEach(function (q) { var d = Math.hypot(q.x - q.hx, q.y - q.hy); if (d < 6 || f > .02) return; g.globalAlpha = .45 * (1 - f); g.beginPath(); g.moveTo(q.hx, q.hy); g.lineTo(q.x, q.y); g.stroke(); });
    g.restore();
    // the parts, back to front; when one is picked the rest fade
    P.forEach(function (p, i) {
      g.save();
      if (hot >= 0 && hot !== i) g.globalAlpha = .2;
      if (hot === i) { g.shadowColor = ACC; g.shadowBlur = 22; }
      drawPart(p, Q[i]);
      g.restore();
    });
    // leaders and numbered balloons
    P.forEach(function (p, i) {
      var q = Q[i], a = Math.max(0, Math.min(1, (q.e - .35) / .4)) * (1 - f) + f;
      if (a <= .01) return;
      var lx = q.x + p.lo[0] * (1 - f), ly = q.y + p.lo[1] * (1 - f) + 58 * f;
      g.save(); g.globalAlpha = a * (hot >= 0 && hot !== i ? .3 : 1);
      g.strokeStyle = hot === i ? ACC : INK; g.lineWidth = 1;
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(lx, ly); g.stroke();
      g.beginPath(); g.arc(q.x, q.y, 2.2, 0, Math.PI * 2); g.fillStyle = hot === i ? ACC : INK; g.fill();
      g.beginPath(); g.arc(lx, ly, 12, 0, Math.PI * 2); g.fillStyle = hot === i ? ACC : BG; g.fill(); g.stroke();
      g.fillStyle = hot === i ? BG : INK; g.font = '600 10px "Space Grotesk", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(p.no, lx, ly + .5);
      if (f > .5) { g.globalAlpha *= (f - .5) * 2; g.font = '500 10px "Space Grotesk", monospace'; g.fillStyle = INK; g.fillText(p.n.toUpperCase(), lx, ly + 24); }
      g.restore();
    });
    // the hit map: each part in its own colour
    hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, VW, VH); hg.translate(ox, oy); hg.scale(sc, sc);
    var keep = g; g = hg;
    P.forEach(function (p, i) { MONO = 'rgb(' + (i + 1) + ',0,0)'; drawPart(p, Q[i]); });
    MONO = null; g = keep;
  }
  cv.addEventListener('pointermove', function (e) {
    var d = hg.getImageData(Math.round(e.clientX), Math.round(e.clientY), 1, 1).data;
    var id = d[3] > 200 && d[1] === 0 && d[2] === 0 ? d[0] - 1 : -1;
    setHot(id >= 0 && id < NP ? id : -1);
  });
  cv.addEventListener('pointerleave', function () { setHot(-1); });

  function frame() {
    var pe = ex, pf = fl;
    ex += (exT - ex) * (reduce ? 1 : .1); if (Math.abs(exT - ex) < .0005) ex = exT;
    fl += (flT - fl) * (reduce ? 1 : .075); if (Math.abs(flT - fl) < .0005) fl = flT;
    if (dirty || pe !== ex || pf !== fl) { dirty = false; render(); }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['600 10px "Space Grotesk"', '500 10px "Space Grotesk"', '500 40px "Inter Tight"']).then(function () {
    layout(); paintTrack();
    addEventListener('resize', layout);
    requestAnimationFrame(frame);
  });
})();
