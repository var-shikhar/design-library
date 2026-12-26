// Pebble cairn: a language app's opening, told by stones. Nine painted pebbles lie scattered round the headline.
// Scrolling carries them down the page with you while the headline leaves, and a pencil sketch of an empty cairn
// rises from below. Then, biggest first, each pebble drops into its place in the sketch, lands with a small wobble
// and two ink dashes, and a tick appears beside it on a day scale. When the small coral stone lands on top, three
// figures roll up under the cairn. Scroll back and the stones lift off and drift back to the headline. Point at a
// landed stone to read its lesson. Our own code, drawings and words; nothing moves until you scroll.
(function () {
  var reduce = DEMO.reduce, T = DEMO.v;
  var cv = document.getElementById('fx'), g = cv.getContext('2d'), world = document.getElementById('world');
  var stats = document.getElementById('stats'), tip = document.getElementById('tip'), tipDay = document.getElementById('tipDay'), tipName = document.getElementById('tipName');
  var s1 = document.getElementById('s1'), s2 = document.getElementById('s2'), s3 = document.getElementById('s3');

  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mixA(a, b, t) { var A = hex(a), B = hex(b); return A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }); }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a == null ? 1 : a) + ')'; }
  var BG = DEMO.col('bg', '#cdd6dc'), INK = DEMO.col('fg', '#1d2328'), ACC = DEMO.col('acc', '#e8664f'), dark = T && T.mode === 'dark';
  function toHex(c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  var STONES = T ? [.3, .42, .24, .5, .36, .2, .46, .32].map(function (t, i) { return mixA(toHex(mixA(BG, INK, dark ? t + .12 : t + .08)), i % 2 ? '#a08a72' : '#7d8a92', .18); })
    : [[165, 157, 147], [143, 135, 128], [183, 174, 162], [127, 122, 116], [154, 148, 139], [194, 184, 170], [138, 131, 122], [170, 161, 150]];
  var CORAL = hex(ACC);

  var LESSONS = ['Hello and goodbye', 'Numbers to ten', 'Ordering a coffee', 'Asking the way', 'Days of the week', 'At the market', 'Talking about family', 'The past, gently', 'Your first short chat'];
  var N = 9;
  // biggest first: width and flatness of each stone, in units
  var SIZE = [[250, .40], [214, .46], [188, .44], [160, .5], [136, .48], [114, .55], [94, .56], [76, .62], [62, .72]];
  // where each stone lies in the hero (fractions of the screen) and how strongly the scroll carries it
  var SCATTER = [[.13, .7, -.5], [.86, .66, .4], [.1, .28, .3], [.89, .3, -.3], [.24, .14, .6], [.76, .13, -.7], [.3, .86, .9], [.69, .87, -.4], [.6, .72, .2]];
  // where each one waits, out of the way of the words, once the page has moved on
  var PARK = [[.12, .6, -.2], [.8, .2, .3], [.13, .3, .4], [.92, .33, -.2], [.21, .12, .7], [.68, .11, -.5], [.05, .44, 1.1], [.95, .13, -.6], [.83, .4, .3]];

  // ---- a stone shape: a wobbly oval, painted with a shade, speckles, a highlight and an inked edge
  var seed = 3; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function outline(rx, ry, ph) {
    var pts = [];
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * Math.PI * 2, r = 1 + .05 * Math.sin(a + ph[0]) + .045 * Math.sin(2 * a + ph[1]) + .025 * Math.sin(3 * a + ph[2]);
      var flat = Math.sin(a) > 0 ? 1 - .18 * Math.pow(Math.sin(a), 6) : 1; // a slightly flatter underside, so stones sit
      pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r * flat]);
    }
    return pts;
  }
  function path(c, pts) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
  var stones = [];
  function build(u) {
    seed = 3; var dpr = Math.min(devicePixelRatio || 1, 2);
    stones = SIZE.map(function (sz, i) {
      var rx = sz[0] * u / 2, ry = rx * sz[1], ph = [rnd() * 6, rnd() * 6, rnd() * 6], pts = outline(rx, ry, ph);
      var col = i === N - 1 ? CORAL : STONES[i % STONES.length];
      var pad = 8, w = Math.ceil(rx * 2 + pad * 2), h = Math.ceil(ry * 2 + pad * 2);
      var c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr; var x = c.getContext('2d');
      x.scale(dpr, dpr); x.translate(w / 2, h / 2);
      path(x, pts); x.fillStyle = rgb(col); x.fill();
      x.save(); path(x, pts); x.clip();
      var sh = x.createRadialGradient(-rx * .35, -ry * .55, 2, -rx * .1, -ry * .1, rx * 1.25);
      sh.addColorStop(0, 'rgba(255,255,255,.34)'); sh.addColorStop(.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.32)');
      x.fillStyle = sh; x.fillRect(-w, -h, w * 2, h * 2);
      for (var k = 0; k < rx * ry / 30; k++) { x.fillStyle = rnd() > .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.18)'; x.beginPath(); x.arc((rnd() - .5) * rx * 2, (rnd() - .5) * ry * 2, rnd() * 1.3 + .3, 0, 6.29); x.fill(); }
      // a vein across some stones
      if (i % 3 === 1) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-rx, ry * (rnd() - .5)); x.bezierCurveTo(-rx * .3, -ry * .6, rx * .3, ry * .6, rx, ry * (rnd() - .5)); x.stroke(); }
      x.restore();
      x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-rx * .42, -ry * .5, rx * .12, ry * .09, -.4, 0, 6.29); x.fill();
      x.strokeStyle = rgb(hex(INK), .85); x.lineWidth = 1.4; x.lineJoin = 'round';
      x.beginPath(); pts.forEach(function (p, j) { var jx = p[0] + (rnd() - .5) * .9, jy = p[1] + (rnd() - .5) * .9; if (j) x.lineTo(jx, jy); else x.moveTo(jx, jy); }); x.closePath(); x.stroke();
      return { c: c, w: w, h: h, rx: rx, ry: ry, pts: pts, tilt: (rnd() - .5) * .16, dx: (rnd() - .5) * rx * .16, land: -1, was: false, x: 0, y: 0, a: 0 };
    });
  }

  // ---- layout
  var W, H, u, cx, groundY, slots = [], dpr;
  function fit() {
    W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(cv, g);
    u = Math.min(W / 1100, H / 860) * (W < 700 ? 1.15 : 1);
    cx = W < 760 ? W * .5 : W * .44; groundY = H * .76;
    build(u);
    // stack the slots from the ground up, each resting a little into the one below
    var y = groundY; slots = [];
    stones.forEach(function (s, i) {
      var sy = y - s.ry * .86; slots.push([cx + s.dx, sy, s.tilt]); y = sy - s.ry * .78;
    });
    dirty = true;
  }

  // ---- background: mist, faint far hills that move slower than the page, and paper grain
  var grain = document.createElement('canvas');
  (function () { grain.width = grain.height = 160; var x = grain.getContext('2d'), d = x.createImageData(160, 160); for (var i = 0; i < d.data.length; i += 4) { var v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 14; } x.putImageData(d, 0, 0); })();
  var inkC = hex(INK);
  function hills(cam) {
    var off = H * .92 - cam * .62; // far hills rise slowly, behind the cairn
    g.strokeStyle = rgb(inkC, .22); g.lineWidth = 1.2;
    for (var l = 0; l < 3; l++) {
      g.beginPath();
      for (var x = -20; x <= W + 20; x += 12) { var y = off + H * (.32 + l * .07) - Math.sin(x * .004 + l * 1.7) * H * .05 - Math.sin(x * .011 + l) * H * .02; if (x === -20) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      g.fillStyle = rgb(mixA(BG, INK, .05 + l * .03), .5); g.lineTo(W + 20, H * 3); g.lineTo(-20, H * 3); g.closePath(); g.fill();
    }
  }
  function sketch(cam, landed) {
    var gy = groundY + H - cam;
    // ground line with tufts
    g.strokeStyle = rgb(inkC, .9); g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath(); for (var x = cx - W * .34; x <= cx + W * .34; x += 8) { var y = gy + Math.sin(x * .07) * .8; if (x === cx - W * .34) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
    g.lineWidth = 1.1;
    for (var t = 0; t < 14; t++) { var tx = cx - W * .3 + t * W * .046 + Math.sin(t * 7) * 12; if (Math.abs(tx - cx) < 120 * u) continue; g.beginPath(); g.moveTo(tx, gy); g.lineTo(tx - 4, gy - 9); g.moveTo(tx + 3, gy); g.lineTo(tx + 5, gy - 12); g.moveTo(tx + 6, gy); g.lineTo(tx + 11, gy - 7); g.stroke(); }
    for (t = 0; t < 22; t++) { var hx = cx - W * .3 + t * W * .028; g.beginPath(); g.moveTo(hx, gy + 6); g.lineTo(hx - 7, gy + 12); g.stroke(); }
    // the empty cairn, as dashed pencil outlines, for each stone not yet in place
    g.setLineDash([5, 6]); g.lineWidth = 1.2; g.strokeStyle = rgb(inkC, .5);
    stones.forEach(function (s, i) {
      if (landed[i]) return; var sl = slots[i];
      g.save(); g.translate(sl[0], sl[1] + H - cam); g.rotate(sl[2]); path(g, s.pts); g.stroke(); g.restore();
    });
    g.setLineDash([]);
    // day scale beside the cairn
    var lx = cx - 190 * u - 40;
    g.strokeStyle = rgb(inkC, .7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(lx, gy); g.lineTo(lx, slots[N - 1][1] + H - cam - 10); g.stroke();
    g.font = '500 ' + Math.max(10, 11 * u + 1) + 'px "Space Grotesk",monospace'; g.textAlign = 'right'; g.textBaseline = 'middle';
    stones.forEach(function (s, i) {
      var y = slots[i][1] + H - cam; g.strokeStyle = rgb(inkC, .7); g.beginPath(); g.moveTo(lx - 6, y); g.lineTo(lx, y); g.stroke();
      g.fillStyle = rgb(inkC, landed[i] ? .95 : .45); g.fillText('DAY ' + (i + 1), lx - 14, y);
      var k = landed[i];
      if (k) { // a hand-drawn tick that draws in
        var q = Math.min(1, k), a = [lx + 8, y], b = [lx + 13, y + 5], c = [lx + 24, y - 8];
        g.strokeStyle = i === N - 1 ? rgb(CORAL) : rgb(inkC); g.lineWidth = 2.2; g.beginPath(); g.moveTo(a[0], a[1]);
        if (q < .4) g.lineTo(a[0] + (b[0] - a[0]) * q / .4, a[1] + (b[1] - a[1]) * q / .4);
        else { g.lineTo(b[0], b[1]); var r = (q - .4) / .6; g.lineTo(b[0] + (c[0] - b[0]) * r, b[1] + (c[1] - b[1]) * r); }
        g.stroke();
      }
    });
  }

  // ---- scroll drives everything
  var vs = DEMO.vscroll({ max: 1, wheel: .0009, touch: .0026, ease: reduce ? 1 : .09 });
  var dirty = true, lastCur = -1, allIn = false, statT0 = 0, hoverI = -1;
  function win(i) { var a = .3 + i * .068; return [a, a + .13]; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function frame(now) {
    var p = vs.cur, cam = clamp(p / .3) * H; // the page moves one screen over the first part of the scroll
    world.style.transform = 'translateY(' + (-cam).toFixed(1) + 'px)';
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    hills(cam);
    var landed = [], count = 0;
    stones.forEach(function (s, i) {
      var w = win(i), l = clamp((p - w[0]) / (w[1] - w[0]));
      var sc = SCATTER[i], hx = sc[0] * W, hy = sc[1] * H;
      // carried: the stone sinks with the scroll, staying in view, and drifts toward the cairn's column
      var pk = PARK[i], c0 = clamp((p - i * .012) / .3), c = c0 * c0 * (3 - 2 * c0);
      var carriedX = hx + (pk[0] * W - hx) * c, carriedY = hy + (pk[1] * H - hy) * c - Math.sin(c * Math.PI) * H * .06;
      var sl = slots[i], tx = sl[0], ty = sl[1] + H - cam;
      var ex = l < .5 ? 2 * l * l : 1 - Math.pow(-2 * l + 2, 2) / 2, ey = l * l; // across smoothly, down with gravity
      var lift = Math.sin(Math.min(1, l * 1.6) * Math.PI) * 40 * u; // a small hop up before the drop
      s.x = carriedX + (tx - carriedX) * ex; s.y = carriedY + (ty - carriedY) * ey - lift * (1 - ey);
      var ca = sc[2] + (pk[2] - sc[2]) * c; s.a = ca + (sl[2] - ca) * ex;
      if (l >= 1) { if (!s.was) { s.was = true; s.land = now; } count++; landed[i] = reduce ? 1 : Math.min(1, (now - s.land) / 380) + .001; }
      else { s.was = false; landed[i] = 0; }
    });
    sketch(cam, landed);
    // stones: landed ones first (bottom up), the falling ones on top
    var order = stones.map(function (s, i) { return i; }).sort(function (a, b) { return (landed[a] ? 0 : 1) - (landed[b] ? 0 : 1) || a - b; });
    order.forEach(function (i) {
      var s = stones[i], wob = 0, sq = 1, since = landed[i] ? now - s.land : 1e9;
      if (!reduce && since < 900) { var e = Math.exp(-since / 180); wob = Math.sin(since / 55) * .09 * e; sq = 1 - .08 * Math.sin(Math.min(1, since / 140) * Math.PI) ; }
      if (landed[i]) { g.fillStyle = rgb(inkC, .14); g.beginPath(); g.ellipse(s.x + s.rx * .1, s.y + s.ry * .82, s.rx * .9, s.ry * .22, 0, 0, 6.29); g.fill(); }
      g.save(); g.translate(s.x, s.y + s.ry * (1 - sq)); g.rotate(s.a + wob); g.scale(1 + (1 - sq) * .6, sq);
      if (i === hoverI) g.scale(1.04, 1.04);
      g.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); g.restore();
      if (!reduce && since < 420) { // two ink dashes at the moment of landing
        var q = since / 420; g.strokeStyle = rgb(inkC, 1 - q); g.lineWidth = 1.6;
        [-1, 1].forEach(function (d) { var bx = s.x + d * (s.rx + 8 + q * 14), by = s.y + s.ry * .3; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + d * 10, by - 6); g.moveTo(bx, by + 8); g.lineTo(bx + d * 12, by + 8); g.stroke(); });
      }
    });
    g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    // the figures under the cairn, once the last stone is on
    var all = count === N;
    if (all && !allIn) { allIn = true; statT0 = now; stats.classList.add('on'); }
    if (!all && allIn) { allIn = false; stats.classList.remove('on'); }
    if (allIn) {
      var r = reduce ? 1 : clamp((now - statT0) / 1100), e3 = 1 - Math.pow(1 - r, 3);
      s1.textContent = Math.round(9 * e3) + ' min'; s2.textContent = Math.round(48 * e3); s3.textContent = Math.round(1 * e3);
      if (r < 1) dirty = true;
    }
    var busy = stones.some(function (s) { return s.was && now - s.land < 950; });
    return busy;
  }
  function pick(x, y) {
    for (var i = N - 1; i >= 0; i--) {
      var s = stones[i]; if (!s.was) continue;
      var dx = x - s.x, dy = y - s.y, ca = Math.cos(-s.a), sa = Math.sin(-s.a), lx = dx * ca - dy * sa, ly = dx * sa + dy * ca;
      if ((lx * lx) / (s.rx * s.rx) + (ly * ly) / (s.ry * s.ry) <= 1) return i;
    }
    return -1;
  }
  addEventListener('pointermove', function (e) {
    var i = pick(e.clientX, e.clientY);
    if (i !== hoverI) { hoverI = i; dirty = true; cv.style.cursor = i >= 0 ? 'help' : ''; }
    if (i >= 0) { tipDay.textContent = 'Day ' + (i + 1); tipName.textContent = LESSONS[i]; tip.style.left = e.clientX + 'px'; tip.style.top = (e.clientY - 12) + 'px'; tip.classList.add('show'); }
    else tip.classList.remove('show');
  }, { passive: true });

  function loop(now) {
    var moved = Math.abs(vs.cur - lastCur) > 1e-5;
    if (moved || dirty) { lastCur = vs.cur; dirty = false; if (frame(now)) dirty = true; if (hoverI >= 0 && !stones[hoverI].was) { hoverI = -1; tip.classList.remove('show'); } }
    requestAnimationFrame(loop);
  }
  addEventListener('resize', fit); fit();
  DEMO.fonts(['500 12px "Space Grotesk"', '400 40px Fraunces', 'italic 400 40px Fraunces']).then(function () { dirty = true; });
  requestAnimationFrame(loop);
})();
