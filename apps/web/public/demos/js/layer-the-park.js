// Layer the park: a made-up city park's "Sounds of Sunday" page. A flat, drawn park at golden hour fills the screen:
// low sun, a pond with a stone fountain, a curving path, a bench and lamp post, round trees and a bandstand. It starts
// as a quiet still. Five round toggles in the dock (or keys 1 to 5) each add one layer to the picture, and every
// layer is plain to see without sound: birds fly in to the trees and hop on the lawn with little notes, the fountain's
// jets rise with ripples, two bikes roll along the path ringing "ding", picnic blankets pop onto the grass with
// people chatting in bubbles, and wind sways the trees, flaps the bandstand flag, blows leaves and lifts a kite.
// Each layer stops when switched off; Clear mix stops them all. Space (or a click on the bandstand) rings its bell.
// Sound is off until the visitor turns it on; then each layer adds a soft loop made in code with the Web Audio API
// (chirps, water, a bike bell, a murmur, a whoosh). No audio files. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce;
  var cv = document.getElementById('scene'), ctx = cv.getContext('2d');
  var tg = document.getElementById('tg'), btns = [].slice.call(tg.querySelectorAll('button'));
  var mixN = document.getElementById('mixN'), bars = [].slice.call(document.querySelectorAll('#bars span'));
  var sndBtn = document.getElementById('snd'), clearBtn = document.getElementById('clear');
  var W = 0, H = 0;
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---- layers: on/off and a 0..1 value that eases in and out
  var L = [0, 1, 2, 3, 4].map(function () { return { on: false, v: 0, t0: 0 }; });
  var bell = { t0: -99 };
  function setLayer(i, on) {
    if (L[i].on === on) return;
    L[i].on = on; if (on) L[i].t0 = now();
    btns[i].setAttribute('aria-pressed', on);
    var n = L.filter(function (l) { return l.on; }).length;
    mixN.textContent = n; bars.forEach(function (b, k) { b.classList.toggle('on', k < n); });
    audioLayer(i, on); wake();
  }
  // a pointer press leaves no focus behind, so Space keeps ringing the bell; keyboard focus stays for Enter
  btns.forEach(function (b, i) { b.addEventListener('click', function (e) { setLayer(i, !L[i].on); if (e.detail > 0) b.blur(); }); });
  clearBtn.addEventListener('click', function (e) { L.forEach(function (l, i) { setLayer(i, false); }); if (e.detail > 0) clearBtn.blur(); });
  function ring() { bell.t0 = now(); bellSound(); wake(); }
  addEventListener('keydown', function (e) {
    if (e.key >= '1' && e.key <= '5') setLayer(+e.key - 1, !L[+e.key - 1].on);
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ring(); }
  });
  function now() { return performance.now() / 1000; }

  // ---- geometry of the scene, in canvas pixels
  var G = {};
  function bez(p0, p1, p2, p3, t) { var u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }
  function pathAt(t) { // the walking path, t 0..1 from bottom left to the far right
    var A = G.path; return t < .5 ? bez(A[0], A[1], A[2], A[3], t * 2) : bez(A[3], A[4], A[5], A[6], t * 2 - 1);
  }
  function layout() {
    DEMO.fitCanvas(cv, ctx); W = cv.clientWidth; H = cv.clientHeight;
    var hz = H * .5;
    G = {
      hz: hz, sun: [W * .66, hz - H * .02, Math.min(W, H) * .15],
      pond: [W * .25, H * .79, W * .15, H * .085],
      band: [W * .8, H * .6, Math.min(W * .11, H * .24)],
      path: [[-W * .05, H * 1.02], [W * .25, H * .9], [W * .42, H * .7], [W * .58, H * .67], [W * .72, H * .645], [W * .86, H * .58], [W * 1.05, H * .56]],
      trees: [[W * .015, H * 1.07, H * .3], [W * .46, hz + H * .06, H * .17], [W * .975, hz + H * .12, H * .27], [W * .6, hz + H * .02, H * .1]],
      bench: [W * .56, H * .78], lamp: [W * .41, H * .62],
      blankets: [[W * .46, H * .92, 0], [W * .67, H * .86, 1], [W * .9, H * .9, 2]],
    };
    var r = rng(7); G.perch = [];
    [[0, 4], [1, 2], [2, 3]].forEach(function (tp) { var t = G.trees[tp[0]]; for (var k = 0; k < tp[1]; k++) G.perch.push([t[0] + (r() - .5) * t[2] * 1.1, t[1] - t[2] * (.75 + r() * .55), r()]); });
    G.hop = [[W * .18, H * .95], [W * .55, H * .9], [W * .36, H * .66]];
    G.leaves = []; for (var k2 = 0; k2 < 18; k2++) G.leaves.push([r(), r(), .6 + r() * .8, r() * 6]);
    wake();
  }

  // ---- drawing helpers
  function circ(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function ell(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); ctx.fill(); }
  function back(t) { var c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function drawBase(t, wind) {
    var hz = G.hz, s = G.sun;
    var g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#f2a46a'); g.addColorStop(.55, '#ffcf8c'); g.addColorStop(1, '#ffeec4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 2);
    var hg = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], s[2] * 3.2); hg.addColorStop(0, 'rgba(255,248,220,.9)'); hg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, hz);
    circ(s[0], s[1], s[2], '#fff5d8');
    // far tree line, two hazy rows
    [['#e2b07a', .055, 11], ['#c39a5c', .03, 7]].forEach(function (row, k) {
      ctx.fillStyle = row[0]; ctx.beginPath(); ctx.moveTo(0, hz + 2);
      for (var x = 0; x <= W + 20; x += 18) ctx.lineTo(x, hz - H * row[1] - Math.abs(Math.sin(x / (40 + k * 23) + k)) * H * .03 - Math.sin(x / row[2] / 13) * H * .012);
      ctx.lineTo(W, hz + 2); ctx.fill();
    });
    // lawn
    var lg = ctx.createLinearGradient(0, hz, 0, H); lg.addColorStop(0, '#cdbf68'); lg.addColorStop(1, '#94a24c');
    ctx.fillStyle = lg; ctx.fillRect(0, hz, W, H - hz);
    // long golden-hour shadows of the trees, falling away from the sun
    G.trees.forEach(function (tr) { ctx.save(); ctx.globalAlpha = .16; ell(tr[0] - tr[2] * .9, tr[1] + tr[2] * .02, tr[2] * 1.3, tr[2] * .12, '#3e3a14'); ctx.restore(); });
    // path
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function strokePath(w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); var A = G.path; ctx.moveTo(A[0][0], A[0][1]); ctx.bezierCurveTo(A[1][0], A[1][1], A[2][0], A[2][1], A[3][0], A[3][1]); ctx.bezierCurveTo(A[4][0], A[4][1], A[5][0], A[5][1], A[6][0], A[6][1]); ctx.stroke(); }
    strokePath(H * .075, '#d8b97f'); strokePath(H * .062, '#f3dcab');
    // pond
    var p = G.pond;
    ell(p[0], p[1], p[2] * 1.06, p[3] * 1.18, '#e9d39f');
    var pg = ctx.createLinearGradient(0, p[1] - p[3], 0, p[1] + p[3]); pg.addColorStop(0, '#8cc0c6'); pg.addColorStop(1, '#5f9fae');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); ctx.clip();
    ctx.fillStyle = 'rgba(255,240,200,.55)';
    for (var k = 0; k < 5; k++) { var yy = p[1] - p[3] * .6 + k * p[3] * .3, ww = p[2] * (.5 - k * .07), sx = p[0] + p[2] * .25 + Math.sin(k * 2.1 + wind * t * 2) * wind * 8; ctx.fillRect(sx - ww / 2, yy, ww, 2); }
    if (wind > .01) { ctx.strokeStyle = 'rgba(255,255,255,' + (.35 * wind) + ')'; ctx.lineWidth = 1.5; for (var q = 0; q < 6; q++) { var x0 = ((t * 60 + q * 97) % (p[2] * 2.4)) + p[0] - p[2] * 1.2; ctx.beginPath(); ctx.moveTo(x0, p[1] - p[3] * .5 + q * p[3] * .2); ctx.lineTo(x0 + 26, p[1] - p[3] * .5 + q * p[3] * .2); ctx.stroke(); } }
    ctx.restore();
    // fountain basin (always there; the jets are a layer)
    ell(p[0], p[1] + 4, p[2] * .2, p[3] * .32, '#cdbb92'); ell(p[0], p[1], p[2] * .17, p[3] * .24, '#7fb3be');
    ctx.fillStyle = '#d9c79c'; ctx.fillRect(p[0] - 5, p[1] - p[3] * .55, 10, p[3] * .55); ell(p[0], p[1] - p[3] * .55, 13, 4, '#e8d8b0');
  }
  function tree(tr, t, wind, k) {
    var x = tr[0], y = tr[1], r = tr[2], sway = wind * Math.sin(t * 1.7 + k * 1.3) * r * .07;
    ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.moveTo(x - r * .08, y); ctx.lineTo(x + r * .08, y); ctx.lineTo(x + r * .05 + sway * .4, y - r * .7); ctx.lineTo(x - r * .05 + sway * .4, y - r * .7); ctx.fill();
    var blobs = [[0, -.95, .55], [-.42, -.72, .42], [.42, -.74, .44], [-.18, -1.32, .4], [.24, -1.24, .42]];
    blobs.forEach(function (b, j) { circ(x + b[0] * r + sway * (1 + b[1] * -.6), y + b[1] * r, b[2] * r, j % 2 ? '#62722f' : '#6e7e36'); });
    blobs.forEach(function (b) { circ(x + b[0] * r + sway * (1 + b[1] * -.6) + b[2] * r * .28, y + b[1] * r - b[2] * r * .2, b[2] * r * .55, 'rgba(196,186,92,.45)'); });
  }
  function benchLamp() {
    var b = G.bench, s = H * .06;
    ctx.fillStyle = '#7a4b2c'; ctx.fillRect(b[0] - s, b[1] - s * .55, s * 2, s * .14); ctx.fillRect(b[0] - s, b[1] - s * .3, s * 2, s * .14);
    ctx.fillRect(b[0] - s * .9, b[1] - s * .2, s * .1, s * .5); ctx.fillRect(b[0] + s * .8, b[1] - s * .2, s * .1, s * .5);
    var l = G.lamp; ctx.fillStyle = '#3d3226'; ctx.fillRect(l[0] - 2, l[1] - H * .17, 4, H * .17); ell(l[0], l[1], 7, 2.5, '#3d3226');
    ctx.fillStyle = '#3d3226'; ctx.beginPath(); ctx.moveTo(l[0] - 8, l[1] - H * .17); ctx.lineTo(l[0] + 8, l[1] - H * .17); ctx.lineTo(l[0] + 5, l[1] - H * .2); ctx.lineTo(l[0] - 5, l[1] - H * .2); ctx.fill();
    circ(l[0], l[1] - H * .185, 4, '#fff1c4');
  }
  function bandstand(t, wind) {
    var b = G.band, x = b[0], y = b[1], r = b[2];
    ell(x, y + r * .05, r * 1.1, r * .22, '#d9c08c'); ctx.fillStyle = '#c4a774'; ctx.fillRect(x - r * 1.1, y - r * .02, r * 2.2, r * .1); ell(x, y - r * .02, r * 1.1, r * .2, '#ead6a6');
    ctx.fillStyle = '#f7ecd4';
    [-1, -.55, 0, .55, 1].forEach(function (k) { ctx.fillRect(x + k * r * .92 - r * .035, y - r * .82, r * .07, r * .8); });
    ctx.strokeStyle = '#f7ecd4'; ctx.lineWidth = r * .03; ctx.beginPath(); ctx.moveTo(x - r, y - r * .25); ctx.lineTo(x + r, y - r * .25); ctx.stroke();
    // roof with a scalloped edge
    ctx.fillStyle = '#2f5e57'; ctx.beginPath(); ctx.moveTo(x - r * 1.18, y - r * .8); ctx.quadraticCurveTo(x - r * .4, y - r * 1.2, x, y - r * 1.62); ctx.quadraticCurveTo(x + r * .4, y - r * 1.2, x + r * 1.18, y - r * .8); ctx.fill();
    for (var k = 0; k < 8; k++) circ(x - r * 1.04 + k * r * .297, y - r * .8, r * .15, k % 2 ? '#d9462b' : '#f7ecd4');
    ctx.fillStyle = '#2f5e57'; ctx.fillRect(x - r * 1.18, y - r * .95, r * 2.36, r * .15);
    // flag: droops when still, flaps in the wind
    var fx = x, fy = y - r * 1.62; ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - r * .5); ctx.stroke();
    ctx.fillStyle = '#d9462b'; ctx.beginPath(); ctx.moveTo(fx, fy - r * .5);
    var fl = r * .42;
    for (var s = 0; s <= 6; s++) { var u = s / 6, dx = fl * u * (.3 + wind * .7), dy = (1 - wind) * fl * u * .85 + Math.sin(t * 9 - u * 5) * wind * r * .05 * u; ctx.lineTo(fx + dx, fy - r * .5 + dy); }
    for (s = 6; s >= 0; s--) { var u2 = s / 6, dx2 = fl * u2 * (.3 + wind * .7) - (1 - wind) * r * .1 * u2, dy2 = (1 - wind) * fl * u2 * .85 + r * .2 + Math.sin(t * 9 - u2 * 5 + .6) * wind * r * .05 * u2; ctx.lineTo(fx + dx2 * .96, fy - r * .5 + dy2); }
    ctx.fill();
    // the bell under the roof
    var bt = t - bell.t0, sw = bt < 4 ? Math.sin(bt * 11) * Math.exp(-bt * 1.6) * .55 : 0;
    ctx.save(); ctx.translate(x, y - r * .78); ctx.rotate(sw);
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, r * .14); ctx.stroke();
    ctx.fillStyle = '#e6b23a'; ctx.beginPath(); ctx.moveTo(-r * .12, r * .34); ctx.quadraticCurveTo(-r * .12, r * .12, 0, r * .12); ctx.quadraticCurveTo(r * .12, r * .12, r * .12, r * .34); ctx.fill(); circ(0, r * .36, r * .035, '#8a5a1c');
    ctx.restore();
    if (bt < 2.2) for (var q = 0; q < 3; q++) { var rr = (bt * 1.4 - q * .22); if (rr <= 0 || rr > 1) continue; ctx.strokeStyle = 'rgba(255,248,224,' + (1 - rr) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - r * .5, r * (.4 + rr * 1.4), -Math.PI * .9, -Math.PI * .1); ctx.stroke(); }
  }

  // ---- the five layers
  function birds(v, t, t0) {
    if (v <= 0) return;
    var all = G.perch.concat(G.hop);
    all.forEach(function (p, i) {
      var arrive = clamp((t - t0 - i * .07) / .9), e = 1 - Math.pow(1 - arrive, 3), sx = -W * .1 + i * 20, sy = -H * .1;
      if (!L[0].on) e = v;
      var x = sx + (p[0] - sx) * e, y = sy + (p[1] - sy) * e - Math.sin(e * Math.PI) * H * .12;
      var onLawn = i >= G.perch.length, hop = 0;
      if (e >= 1 && onLawn) { hop = Math.abs(Math.sin(t * 5 + i * 1.7)) * H * .02; x += Math.sin(t * .8 + i) * 10; }
      var s = (onLawn ? H * .012 : H * .011) * (.9 + (p[2] || .5) * .3), flap = e < 1 ? Math.sin(t * 30 + i) : 0;
      ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.4); ctx.translate(x, y - hop);
      ell(0, 0, s * 1.3, s, '#5b3f2a'); circ(s * 1.05, -s * .6, s * .62, '#5b3f2a');
      if (i % 3 === 0) ell(s * .5, s * .15, s * .6, s * .5, '#d9572f');
      ctx.fillStyle = '#e6a33a'; ctx.beginPath(); ctx.moveTo(s * 1.6, -s * .65); ctx.lineTo(s * 2.1, -s * .5); ctx.lineTo(s * 1.6, -s * .4); ctx.fill();
      circ(s * 1.2, -s * .75, s * .12, '#fff');
      ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.moveTo(-s * 1.1, -s * .2); ctx.lineTo(-s * 2.1, -s * .7); ctx.lineTo(-s * 1.9, s * .1); ctx.fill();
      if (flap) { ctx.beginPath(); ctx.moveTo(-s * .3, -s * .3); ctx.lineTo(-s * .6, -s * (1.2 + flap * 1.2)); ctx.lineTo(s * .6, -s * .4); ctx.fill(); }
      ctx.restore();
      // a little note rises from a different bird every so often, so the song shows without sound
      if (e >= 1 && L[0].on) {
        var cyc = (t * .9 + i * .37) % 3.2;
        if (cyc < 1) { ctx.save(); ctx.globalAlpha = (1 - cyc) * v; ctx.fillStyle = '#3a1f12'; ctx.font = '600 ' + Math.round(H * .035) + 'px "Instrument Serif",serif'; ctx.fillText(i % 2 ? '♪' : '♫', x + s * 1.4 + cyc * 10, y - hop - s * 2 - cyc * H * .05); ctx.restore(); }
      }
    });
  }
  function fountain(v, t) {
    if (v <= 0) return;
    var p = G.pond, cx = p[0], top = p[1] - p[3] * .6, h = H * .2 * v;
    ctx.save(); ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); ctx.clip();
    for (var q = 0; q < 4; q++) { var rr = ((t * .5 + q / 4) % 1); ctx.strokeStyle = 'rgba(255,255,255,' + (.55 * (1 - rr) * v) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, p[1], p[2] * (.2 + rr * .85), p[3] * (.28 + rr * .8), 0, 0, 7); ctx.stroke(); }
    ctx.restore();
    var jets = [[0, 1], [-1, .62], [1, .62], [-.5, .8], [.5, .8]];
    jets.forEach(function (j, k) {
      for (var d = 0; d < 26; d++) {
        var u = ((t * .9 + d / 26 + k * .13) % 1), spread = j[0] * p[2] * .38 * u;
        var x = cx + spread, y = top - (4 * u * (1 - u)) * h * j[1];
        if (y > p[1]) continue;
        circ(x, y, (1.4 + (1 - u) * 1.8) * (H / 600), 'rgba(236,250,255,' + (.9 * v) + ')');
      }
    });
    ctx.save(); ctx.globalAlpha = .35 * v; ell(cx, top - h * .5, p[2] * .1, h * .55, '#ffffff'); ctx.restore();
  }
  function bikes(v, t, t0) {
    if (v <= 0) return;
    [[0, '#2f6bff', 1], [.47, '#d9462b', .85]].forEach(function (b, k) {
      var u = ((t - t0) * .07 * b[2] + b[0]) % 1.15 - .08, pt = pathAt(clamp(u)), pt2 = pathAt(clamp(u + .01));
      if (u < 0 || u > 1) return;
      var ang = Math.atan2(pt2[1] - pt[1], pt2[0] - pt[0]), s = H * .045 * (.55 + pt[1] / H * .7), spin = (t - t0) * 12 * b[2];
      ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.5); ctx.translate(pt[0], pt[1] - s * .55); ctx.rotate(ang);
      [-1, 1].forEach(function (w) {
        ctx.strokeStyle = '#2c1a12'; ctx.lineWidth = Math.max(1.4, s * .09); ctx.beginPath(); ctx.arc(w * s * .7, 0, s * .45, 0, 7); ctx.stroke();
        ctx.lineWidth = 1; for (var sp = 0; sp < 3; sp++) { var a = spin + sp * 1.05; ctx.beginPath(); ctx.moveTo(w * s * .7 - Math.cos(a) * s * .42, -Math.sin(a) * s * .42); ctx.lineTo(w * s * .7 + Math.cos(a) * s * .42, Math.sin(a) * s * .42); ctx.stroke(); }
      });
      ctx.strokeStyle = b[1]; ctx.lineWidth = Math.max(2, s * .12); ctx.beginPath(); ctx.moveTo(-s * .7, 0); ctx.lineTo(-s * .1, -s * .55); ctx.lineTo(s * .45, -s * .55); ctx.lineTo(s * .7, 0); ctx.moveTo(-s * .1, -s * .55); ctx.lineTo(.05 * s, 0); ctx.lineTo(-s * .7, 0); ctx.stroke();
      // rider
      var pedal = Math.sin(spin) * s * .12;
      ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = Math.max(2, s * .13); ctx.beginPath(); ctx.moveTo(-s * .12, -s * .7); ctx.lineTo(s * .05 + pedal, -s * .15); ctx.stroke();
      ctx.fillStyle = b[1]; ctx.beginPath(); ctx.moveTo(-s * .3, -s * .7); ctx.lineTo(s * .1, -s * .7); ctx.lineTo(s * .25, -s * 1.35); ctx.lineTo(-s * .05, -s * 1.4); ctx.fill();
      ctx.strokeStyle = b[1]; ctx.lineWidth = Math.max(2, s * .1); ctx.beginPath(); ctx.moveTo(s * .15, -s * 1.2); ctx.lineTo(s * .45, -s * .62); ctx.stroke();
      circ(s * .16, -s * 1.6, s * .22, '#e7b48a'); ell(s * .16, -s * 1.74, s * .25, s * .1, '#2c1a12');
      ctx.restore();
      var ding = ((t - t0) * .45 + k * .5) % 2.4;
      if (ding < .7) { ctx.save(); ctx.globalAlpha = (1 - ding / .7) * v; ctx.fillStyle = '#2c1a12'; ctx.font = '700 ' + Math.round(H * .026) + 'px "Space Grotesk",monospace'; ctx.fillText('ding!', pt[0] + s * .3, pt[1] - s * 2.2 - ding * 18); ctx.restore(); }
    });
  }
  function picnic(v, t, t0) {
    if (v <= 0) return;
    G.blankets.forEach(function (bl, k) {
      var a = clamp((t - t0 - k * .15) / .45), sc = L[3].on ? back(a) : v;
      if (sc <= 0) return;
      var x = bl[0], y = bl[1], s = H * .085 * (.7 + y / H * .4);
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
      var cols = [['#d9462b', '#fff4e0'], ['#2f6bff', '#fff4e0'], ['#f2b632', '#fff4e0']][k];
      ctx.save(); ctx.transform(1, 0, -.5, .45, 0, 0);
      for (var gx = 0; gx < 4; gx++) for (var gy = 0; gy < 4; gy++) { ctx.fillStyle = (gx + gy) % 2 ? cols[0] : cols[1]; ctx.fillRect(-s + gx * s * .5, -s + gy * s * .5, s * .5, s * .5); }
      ctx.restore();
      // two people sitting and a basket
      [[-.45, '#2f5e57', 0], [.4, k === 1 ? '#d9462b' : '#6a3df0', 1]].forEach(function (pp, j) {
        var px = pp[0] * s, nod = Math.sin(t * 3 + k + j * 2) * s * .03;
        ctx.fillStyle = pp[1]; ctx.beginPath(); ctx.moveTo(px - s * .22, -s * .02); ctx.quadraticCurveTo(px - s * .24, -s * .52, px, -s * .55); ctx.quadraticCurveTo(px + s * .24, -s * .52, px + s * .22, -s * .02); ctx.fill();
        circ(px, -s * .72 + nod, s * .15, j ? '#8a5a3c' : '#e7b48a');
        if (j === 0 && k !== 2) { ell(px, -s * .84 + nod, s * .24, s * .06, '#f2d7a0'); ell(px, -s * .88 + nod, s * .13, s * .08, '#f2d7a0'); }
      });
      ctx.fillStyle = '#a8743f'; ctx.fillRect(-s * .08, -s * .2, s * .26, s * .18); ctx.strokeStyle = '#a8743f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s * .05, -s * .2, s * .09, Math.PI, 0); ctx.stroke();
      ctx.restore();
      // chat bubbles take turns
      if (L[3].on && a >= 1) {
        var turn = ((t - t0) * .6 + k * .8) % 2.4, j2 = Math.floor(((t - t0) * .6 + k * .8) / 2.4) % 2, bx = x + (j2 ? .4 : -.45) * s, by = y - s * 1.2;
        if (turn < 1.5) {
          var al = Math.min(1, turn * 5, (1.5 - turn) * 4);
          ctx.save(); ctx.globalAlpha = al * v; ctx.fillStyle = '#fffaf0';
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - s * .34, by - s * .26, s * .68, s * .3, s * .15) : ctx.rect(bx - s * .34, by - s * .26, s * .68, s * .3); ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - s * .05, by + s * .03); ctx.lineTo(bx + s * .05, by + s * .03); ctx.lineTo(bx, by + s * .13); ctx.fill();
          for (var d = 0; d < 3; d++) circ(bx - s * .14 + d * s * .14, by - s * .11 + (Math.floor(turn * 4) % 3 === d ? -s * .03 : 0), s * .04, '#2c1a12');
          ctx.restore();
        }
      }
    });
  }
  function windLayer(v, t) {
    if (v <= 0) return;
    // leaves blowing across
    G.leaves.forEach(function (l, i) {
      var u = ((t * .12 * l[2] + l[0]) % 1), x = -W * .05 + u * W * 1.1, y = H * (.25 + l[1] * .65) + Math.sin(t * 2 * l[2] + l[3]) * H * .04;
      ctx.save(); ctx.globalAlpha = v; ctx.translate(x, y); ctx.rotate(t * 3 * l[2] + l[3]); ell(0, 0, H * .012, H * .005, i % 3 ? '#b8862e' : '#8e9a45'); ctx.restore();
    });
    // a kite lifted by the wind, with its line down to the lawn
    var kx = W * .6 + Math.sin(t * .9) * W * .02, ky = H * .14 + Math.sin(t * 1.3) * H * .03 + (1 - v) * H * .4, ks = H * .05;
    ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.3);
    ctx.strokeStyle = 'rgba(58,31,18,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(kx, ky + ks); ctx.quadraticCurveTo(kx + W * .05, ky + H * .3, G.blankets[0][0] - H * .02, G.blankets[0][1] - H * .07); ctx.stroke();
    ctx.translate(kx, ky); ctx.rotate(Math.sin(t * 1.6) * .18);
    ctx.fillStyle = '#d9462b'; ctx.beginPath(); ctx.moveTo(0, -ks); ctx.lineTo(ks * .7, 0); ctx.lineTo(0, ks * 1.2); ctx.lineTo(-ks * .7, 0); ctx.fill();
    ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.moveTo(0, -ks); ctx.lineTo(ks * .7, 0); ctx.lineTo(0, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, ks * 1.2); ctx.lineTo(-ks * .7, 0); ctx.lineTo(0, 0); ctx.fill();
    ctx.strokeStyle = '#3a1f12'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, ks * 1.2);
    for (var s = 1; s <= 8; s++) ctx.lineTo(Math.sin(t * 5 + s * .8) * ks * .25 - s * ks * .08, ks * 1.2 + s * ks * .32);
    ctx.stroke();
    ctx.restore();
    // grass tufts lean
    ctx.strokeStyle = 'rgba(92,110,40,.7)'; ctx.lineWidth = 1.6;
    for (var g = 0; g < 26; g++) { var gx = (g * 137) % W, gy = G.hz + H * .08 + ((g * 71) % 100) / 100 * H * .4, lean = v * (6 + Math.sin(t * 3 + g) * 4); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + lean * .4, gy - 6, gx + lean, gy - 11); ctx.moveTo(gx + 4, gy); ctx.quadraticCurveTo(gx + 4 + lean * .3, gy - 5, gx + 4 + lean * .8, gy - 9); ctx.stroke(); }
  }

  // ---- one frame; the loop only draws while something is on or settling
  var awake = true, lastT = now();
  function wake() { awake = true; }
  function frame() {
    var t = now(), dt = Math.min(.05, t - lastT); lastT = t;
    var moving = false;
    L.forEach(function (l) { var target = l.on ? 1 : 0; if (l.v !== target) { l.v += (target - l.v) * Math.min(1, dt * (reduce ? 99 : 5)); if (Math.abs(l.v - target) < .004) l.v = target; moving = true; } if (l.on) moving = true; });
    if (t - bell.t0 < 4) moving = true;
    if (moving || awake) {
      awake = false;
      var wind = L[4].v;
      ctx.clearRect(0, 0, W, H);
      drawBase(t, wind);
      tree(G.trees[3], t, wind, 3); tree(G.trees[1], t, wind, 1);
      bandstand(t, wind); benchLamp();
      fountain(L[1].v, t);
      windLayer(wind, t);
      tree(G.trees[0], t, wind, 0); tree(G.trees[2], t, wind, 2);
      picnic(L[3].v, t, L[3].t0);
      bikes(L[2].v, t, L[2].t0);
      birds(L[0].v, t, L[0].t0);
    }
    requestAnimationFrame(frame);
  }
  // the bandstand rings when clicked too
  function overBand(e) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = G.band; return Math.abs(x - b[0]) < b[2] * 1.2 && y > b[1] - b[2] * 1.7 && y < b[1] + b[2] * .2; }
  cv.addEventListener('pointermove', function (e) { cv.classList.toggle('overBand', overBand(e)); });
  cv.addEventListener('click', function (e) { if (overBand(e)) ring(); });

  // ---- sound: nothing until the visitor turns it on; every loop is made in code
  var A = null, master = null, noiseBuf = null, soundOn = false, nodes = [null, null, null, null, null], sched = { bird: 0, bike: 0 };
  function initAudio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    A = new AC(); master = A.createGain(); master.gain.value = .9; master.connect(A.destination);
    noiseBuf = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function noiseChain(type, freq, q, gain) {
    var src = A.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    var f = A.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = A.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start();
    g.gain.setTargetAtTime(gain, A.currentTime, .25);
    return { src: src, f: f, g: g, extra: [] };
  }
  function audioLayer(i, on) {
    if (!soundOn || !A) return;
    if (!on) { var n = nodes[i]; if (n) { n.g.gain.setTargetAtTime(0, A.currentTime, .15); (function (nn) { setTimeout(function () { try { nn.src.stop(); nn.extra.forEach(function (x) { x.stop(); }); } catch (e) {} }, 900); })(n); nodes[i] = null; } return; }
    if (nodes[i]) return;
    if (i === 1) nodes[i] = noiseChain('bandpass', 1400, .6, .07);
    if (i === 3) { var m = noiseChain('lowpass', 420, .8, .06); var lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 2.3; lg.gain.value = .03; lfo.connect(lg); lg.connect(m.g.gain); lfo.start(); m.extra.push(lfo); nodes[i] = m; }
    if (i === 4) { var w = noiseChain('bandpass', 600, 1.2, .08); var lfo2 = A.createOscillator(), lg2 = A.createGain(); lfo2.frequency.value = .17; lg2.gain.value = 380; lfo2.connect(lg2); lg2.connect(w.f.frequency); lfo2.start(); w.extra.push(lfo2); nodes[i] = w; }
    if (i === 0 || i === 2) { var g = A.createGain(); g.gain.value = 1; g.connect(master); nodes[i] = { src: { stop: function () {} }, g: g, extra: [] }; }
  }
  function chirp(at) {
    var o = A.createOscillator(), g = A.createGain(), f0 = 2600 + Math.random() * 1400;
    o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f0 * 1.5, at + .07); o.frequency.exponentialRampToValueAtTime(f0 * .9, at + .12);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.05, at + .01); g.gain.exponentialRampToValueAtTime(.0005, at + .14);
    o.connect(g); g.connect(nodes[0].g); o.start(at); o.stop(at + .16);
  }
  function ding(at) {
    [2100, 3140].forEach(function (f, k) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(k ? .025 : .05, at + .004); g.gain.exponentialRampToValueAtTime(.0004, at + .9); o.connect(g); g.connect(nodes[2].g); o.start(at); o.stop(at + 1); });
  }
  function bellSound() {
    if (!soundOn || !A) return;
    var at = A.currentTime;
    [[392, .12], [784, .06], [1176, .04], [1568, .025], [987, .03]].forEach(function (p) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = p[0]; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(p[1], at + .006); g.gain.exponentialRampToValueAtTime(.0004, at + 3); o.connect(g); g.connect(master); o.start(at); o.stop(at + 3.1); });
  }
  function audioTick() {
    if (soundOn && A) {
      var at = A.currentTime;
      if (nodes[0] && at > sched.bird) { var n = 2 + Math.floor(Math.random() * 3); for (var k = 0; k < n; k++) chirp(at + .02 + k * .13); sched.bird = at + .6 + Math.random() * 1.1; }
      if (nodes[2] && at > sched.bike) { ding(at + .02); sched.bike = at + 2.6 + Math.random() * 1.5; }
    }
    requestAnimationFrame(audioTick);
  }
  sndBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    if (soundOn && !A) initAudio();
    if (A && A.state === 'suspended') A.resume();
    sndBtn.classList.toggle('on', soundOn); sndBtn.setAttribute('aria-pressed', soundOn); sndBtn.innerHTML = '<i></i>Sound ' + (soundOn ? 'on' : 'off');
    L.forEach(function (l, i) { if (soundOn && l.on) audioLayer(i, true); });
    if (!soundOn && A) nodes.forEach(function (n, i) { if (n) { soundOn = true; audioLayer(i, false); soundOn = false; } });
  });

  addEventListener('resize', layout);
  layout();
  DEMO.fonts(['400 40px "Instrument Serif"', '700 20px "Space Grotesk"']).then(wake);
  requestAnimationFrame(frame); requestAnimationFrame(audioTick);
})();
