// Sound fan: a drawn instrument in the middle of a fan of long, tapered blades that sweep round it like a burst of
// sound. Scrolling turns the volume up: the fan opens further round the object and every blade grows, louder
// towards the end of the sweep. Sweeping the pointer across the fan plucks the blades under it, which shoot out
// and settle back. A click changes the track: a new object, a new colour run, and the fan opens again.
// Our own code and drawings; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fan'), g = cv.getContext('2d');
  var volEl = document.getElementById('voln'), items = [].slice.call(document.querySelectorAll('#tracks li'));
  var dark = !T || T.mode === 'dark';
  var BG = T ? T.bg : '#0b0d18';
  if (T) { document.body.style.background = T.bg; document.body.style.color = T.fg; }

  // ---- colour runs, one per track (ours): lime to violet, copper, ice
  var RUNS = [
    ['#e8ff6a', '#4fe3c1', '#3a7bff', '#7a3cff'],
    ['#ffe9c9', '#f3a85c', '#c9562c', '#6e2219'],
    ['#ffffff', '#bcd4ff', '#6f8cff', '#2f2f96'],
  ];
  if (T) {
    RUNS = [[T.fg, T.acc, T.muted, T.acc], [T.acc, T.fg, T.acc, T.muted], [T.muted, T.acc, T.fg, T.acc]];
  }
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  var RUNRGB = RUNS.map(function (r) { return r.map(hex); });
  function runCol(run, t, a, lift) {
    var s = RUNRGB[run], x = Math.max(0, Math.min(.9999, t)) * (s.length - 1), i = Math.floor(x), f = x - i, c0 = s[i], c1 = s[i + 1];
    var r = c0[0] + (c1[0] - c0[0]) * f, gg = c0[1] + (c1[1] - c0[1]) * f, b = c0[2] + (c1[2] - c0[2]) * f;
    if (lift) { r += (255 - r) * lift; gg += (255 - gg) * lift; b += (255 - b) * lift; }
    return 'rgba(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ',' + a + ')';
  }

  // ---- state
  var N = 46, pluck = new Float32Array(N), run = 0, obj = 0;
  var vs = DEMO.vscroll({ max: 1, wheel: .0007, touch: .0022, ease: reduce ? 1 : .09 });
  vs.target = vs.cur = .3;
  var open = 1, openT = 1, W, H, M, cx, cy;
  function resize() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; M = Math.min(W, H);
    cx = W > 760 ? W * .6 : W * .5; cy = W > 760 ? H * .47 : H * .44;
  }
  addEventListener('resize', resize); resize();

  var down = null;
  addEventListener('pointerdown', function (e) { if (e.button === 0) down = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', function (e) { if (down && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) < 8) next(); down = null; });
  addEventListener('keydown', function (e) { if (e.key === 'Enter') next(); });
  function next() {
    run = (run + 1) % RUNS.length; obj = (obj + 1) % 3; open = reduce ? 1 : .15; openT = 1;
    items.forEach(function (li, i) { li.classList.toggle('on', i === run); });
    if (!T) document.body.style.setProperty('--run', RUNS[run][run === 0 ? 0 : 1]);
  }
  var lpx = null, lpy = null;
  addEventListener('pointermove', function (e) {
    var x = e.clientX, y = e.clientY;
    if (lpx !== null) {
      var dist = Math.hypot(x - lpx, y - lpy), sp = Math.min(1.4, dist / 26), L = geom(), n = Math.max(1, Math.min(10, Math.ceil(dist / 30)));
      for (var k = 1; k <= n; k++) {
        var qx = lpx + (x - lpx) * k / n, qy = lpy + (y - lpy) * k / n, a = Math.atan2(qy - cy, qx - cx), r = Math.hypot(qx - cx, qy - cy);
        for (var i = 0; i < N; i++) {
          var b = blade(i, L); if (r < b.r0 * .7 || r > b.r1 + M * .12) continue;
          var w = Math.max(0, 1 - Math.abs(angDiff(a, b.a)) / .16);
          if (w > 0) pluck[i] = Math.min(1.2, pluck[i] + w * Math.max(sp, .25) * .55);
        }
      }
    }
    lpx = x; lpy = y;
  }, { passive: true });
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

  // ---- geometry of the fan for the current volume
  function geom() {
    var p = vs.cur, o = open;
    return { p: p, sweep: (1.9 + p * 3.55) * (.35 + .65 * o), len: M * (.2 + p * .34) * (.4 + .6 * o), r0: M * .2, start: Math.PI * .78 };
  }
  function blade(i, L) {
    var t = i / (N - 1), a = L.start + t * L.sweep;
    var r0 = L.r0 * (1 + .28 * t), len = L.len * (.32 + .68 * Math.pow(t, .8)) * (1 + .6 * pluck[i]) * (1 + Math.min(.25, Math.abs(vs.v) * 6));
    return { t: t, a: a, r0: r0, r1: r0 + len };
  }

  // ---- the three drawn objects (ours): a capsule microphone, headphones, a speaker
  function metal(x0, y0, x1, y1, lightness) {
    var gr = g.createLinearGradient(x0, y0, x1, y1), k = dark ? 1 : .78;
    gr.addColorStop(0, 'rgba(' + (70 * k | 0) + ',' + (74 * k | 0) + ',' + (88 * k | 0) + ',1)');
    gr.addColorStop(.35, 'rgba(' + (230 * k | 0) + ',' + (232 * k | 0) + ',' + (238 * k | 0) + ',1)');
    gr.addColorStop(.55, 'rgba(' + (150 * k | 0) + ',' + (154 * k | 0) + ',' + (168 * k | 0) + ',1)');
    gr.addColorStop(1, 'rgba(' + (40 * k | 0) + ',' + (42 * k | 0) + ',' + (52 * k | 0) + ',1)');
    return gr;
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function shadow(s, dy) { g.save(); g.fillStyle = 'rgba(0,0,0,' + (dark ? .45 : .18) + ')'; g.beginPath(); g.ellipse(cx, cy + s * (dy || 1.05), s * .62, s * .1, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  function mic(s, tilt) {
    shadow(s);
    g.save(); g.translate(cx, cy); g.rotate(tilt);
    // yoke and stand
    g.lineWidth = s * .07; g.strokeStyle = metal(-s * .5, 0, s * .5, 0); g.beginPath(); g.arc(0, s * .05, s * .46, .15, Math.PI - .15); g.stroke();
    g.fillStyle = metal(-s * .08, 0, s * .08, 0); g.fillRect(-s * .05, s * .5, s * .1, s * .45);
    g.fillStyle = metal(-s * .4, 0, s * .4, 0); rr(-s * .34, s * .92, s * .68, s * .1, s * .05); g.fill();
    // body
    g.fillStyle = metal(-s * .32, 0, s * .32, 0); rr(-s * .3, -s * .1, s * .6, s * .55, s * .08); g.fill();
    // grille capsule
    rr(-s * .34, -s * .82, s * .68, s * .8, s * .34); g.fillStyle = metal(-s * .34, 0, s * .34, 0); g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = Math.max(1, s * .012);
    for (var y = -s * .8; y < 0; y += s * .045) { g.beginPath(); g.moveTo(-s * .4, y); g.lineTo(s * .4, y); g.stroke(); }
    for (var x = -s * .34; x < s * .36; x += s * .045) { g.beginPath(); g.moveTo(x, -s * .85); g.lineTo(x, 0); g.stroke(); }
    var hl = g.createLinearGradient(-s * .3, 0, s * .1, 0); hl.addColorStop(0, 'rgba(255,255,255,0)'); hl.addColorStop(.5, 'rgba(255,255,255,.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(-s * .3, -s * .85, s * .4, s * .9);
    g.restore();
    g.fillStyle = runCol(run, .5, 1); g.fillRect(-s * .3, -s * .06, s * .6, s * .06);
    g.restore();
  }
  function phones(s, tilt) {
    shadow(s, .72);
    g.save(); g.translate(cx, cy); g.rotate(tilt);
    g.lineCap = 'round';
    g.lineWidth = s * .13; g.strokeStyle = dark ? '#1c1f2b' : '#2b2e38'; g.beginPath(); g.arc(0, s * .05, s * .62, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
    g.lineWidth = s * .05; g.strokeStyle = metal(-s * .6, 0, s * .6, 0); g.beginPath(); g.arc(0, s * .05, s * .62, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    [-1, 1].forEach(function (sd) {
      g.save(); g.translate(sd * s * .6, s * .2); g.rotate(sd * -.12);
      g.fillStyle = metal(-s * .1, 0, s * .1, 0); g.fillRect(-s * .035, -s * .42, s * .07, s * .3);
      rr(-s * .2, -s * .22, s * .4, s * .6, s * .18); g.fillStyle = dark ? '#151824' : '#2a2c35'; g.fill();
      rr(-s * .17, -s * .18, s * .34, s * .52, s * .15); g.fillStyle = metal(-s * .2, 0, s * .2, 0); g.fill();
      g.fillStyle = runCol(run, .3 + sd * .2, 1); g.beginPath(); g.arc(0, s * .08, s * .07, 0, Math.PI * 2); g.fill();
      g.restore();
    });
    g.restore();
  }
  function speaker(s, tilt) {
    shadow(s);
    g.save(); g.translate(cx, cy); g.rotate(tilt);
    rr(-s * .62, -s * .78, s * 1.24, s * 1.62, s * .1); g.fillStyle = dark ? '#171a26' : '#2a2c36'; g.fill();
    rr(-s * .58, -s * .74, s * 1.16, s * 1.54, s * .08); g.fillStyle = metal(-s * .6, -s * .7, s * .6, s * .8); g.globalAlpha = .25; g.fill(); g.globalAlpha = 1;
    [[0, -s * .4, s * .2], [0, s * .28, s * .4]].forEach(function (c) {
      var rad = g.createRadialGradient(c[0] - c[2] * .3, c[1] - c[2] * .3, c[2] * .05, c[0], c[1], c[2]);
      rad.addColorStop(0, dark ? '#4a4f62' : '#5a5d68'); rad.addColorStop(.7, '#12141c'); rad.addColorStop(1, '#000');
      g.fillStyle = metal(c[0] - c[2], c[1], c[0] + c[2], c[1]); g.beginPath(); g.arc(c[0], c[1], c[2] * 1.12, 0, Math.PI * 2); g.fill();
      g.fillStyle = rad; g.beginPath(); g.arc(c[0], c[1], c[2], 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (var k = 1; k < 4; k++) { g.beginPath(); g.arc(c[0], c[1], c[2] * k / 4, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = runCol(run, .45, 1); g.beginPath(); g.arc(c[0], c[1], c[2] * .22, 0, Math.PI * 2); g.fill();
    });
    g.restore();
  }

  // ---- draw
  function frame() {
    if (openT) { open += (1 - open) * .085; if (1 - open < .002) { open = 1; openT = 0; } }
    var still = true;
    for (var i = 0; i < N; i++) if (pluck[i]) { pluck[i] *= reduce ? 0 : .92; if (pluck[i] < .003) pluck[i] = 0; still = false; }
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    var L = geom();
    // a soft glow behind the object, in the run's middle colour
    var glow = g.createRadialGradient(cx, cy, M * .05, cx, cy, M * (.35 + L.p * .4));
    glow.addColorStop(0, runCol(run, .5, dark ? .28 : .18)); glow.addColorStop(1, runCol(run, .5, 0));
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    for (var j = 0; j < N; j++) {
      var b = blade(j, L), step = L.sweep / N, wOut = step * b.r1 * .78, sh = .07 + .05 * b.t;
      var ca = Math.cos(b.a), sa = Math.sin(b.a), cb = Math.cos(b.a + sh), sb = Math.sin(b.a + sh);
      var tx = cx + ca * b.r0, ty = cy + sa * b.r0, bx = cx + cb * b.r1, by = cy + sb * b.r1, nx = -sb * wOut / 2, ny = cb * wOut / 2;
      var gr = g.createLinearGradient(tx, ty, bx, by);
      gr.addColorStop(0, runCol(run, b.t, 0)); gr.addColorStop(.35, runCol(run, b.t, .9, pluck[j] * .35)); gr.addColorStop(1, runCol(run, b.t, 1, pluck[j] * .5));
      g.fillStyle = gr; g.beginPath(); g.moveTo(tx, ty); g.lineTo(bx + nx, by + ny); g.lineTo(bx - nx, by - ny); g.closePath(); g.fill();
    }
    var s = M * .17 * (1 + L.p * .12), tilt = Math.sin(L.p * 3) * .05 + (vs.v || 0) * .8;
    if (obj === 0) mic(s, tilt); else if (obj === 1) phones(s, tilt); else speaker(s, tilt);
    var v = Math.round(L.p * 11); volEl.textContent = (v < 10 ? '0' : '') + v;
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () { requestAnimationFrame(frame); });
})();
