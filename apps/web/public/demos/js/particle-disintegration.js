// Particle disintegration: a sculpture on a plinth breaks into drifting dust as you scroll, and gathers again on the way back.
// Our own code: a low-poly sculpture painted on a canvas, sampled into particles that a scroll-driven wind carries away.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr, parts = [], base;
  var sc = DEMO.vscroll({ max: 1, speed: .16, wheel: .0009 });
  function rnd(a) { var x = Math.sin(a * 999.13) * 43758.5453; return x - Math.floor(x); }
  function sculpture(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
    var cx = w / 2, cy = h * .5, R = Math.min(w, h) * .36, pts = [], n = 26;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, r = R * (.72 + rnd(i + 1) * .32) * (1 + .25 * Math.sin(a * 2)); pts.push([cx + Math.cos(a) * r * .82, cy + Math.sin(a) * r]); }
    // shaded facets from a light at the top left
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n], inner = [cx + (p[0] - cx) * .45 + (rnd(i + 7) - .5) * R * .2, cy + (p[1] - cy) * .45 + (rnd(i + 9) - .5) * R * .2];
      var nx = (p[0] + q[0]) / 2 - cx, ny = (p[1] + q[1]) / 2 - cy, l = Math.hypot(nx, ny), lit = Math.max(0, (-nx * .6 - ny * .8) / l);
      var v = Math.round(120 + lit * 120 + rnd(i) * 20);
      x.fillStyle = 'rgb(' + v + ',' + (v + 4) + ',' + (v + 12) + ')'; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.lineTo(inner[0], inner[1]); x.fill();
      v = Math.round(150 + lit * 90); x.fillStyle = 'rgb(' + v + ',' + (v + 4) + ',' + (v + 10) + ')'; x.beginPath(); x.moveTo(inner[0], inner[1]); x.lineTo(q[0], q[1]); x.lineTo(cx + (rnd(i + 3) - .5) * R * .25, cy + (rnd(i + 4) - .5) * R * .25); x.fill();
    }
    return cv;
  }
  function build() {
    var sw = Math.round(Math.min(W, H) * .62), sh = sw, step = Math.max(2, Math.round(sw / 150));
    var cv = sculpture(sw, sh), d = cv.getContext('2d').getImageData(0, 0, sw, sh).data;
    var ox = W / 2 - sw / 2, oy = H * .44 - sh / 2; parts = [];
    for (var y = 0; y < sh; y += step) for (var x = 0; x < sw; x += step) {
      var k = (y * sw + x) * 4; if (d[k + 3] < 200) continue;
      var u = x / sw;
      parts.push({ x: ox + x, y: oy + y, c: 'rgb(' + d[k] + ',' + d[k + 1] + ',' + d[k + 2] + ')', s: step, th: u * .7 + rnd(x * 7.3 + y) * .3, sx: .6 + rnd(x + y * 3.1), sy: rnd(x * 1.7 + y) - .5, sp: rnd(x * 2.9 + y * 1.3) });
    }
    base = { y: oy + sh, w: sw };
  }
  function frame(t) {
    var p = Math.max(0, Math.min(1, sc.cur)), time = DEMO.time() / 1000;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // plinth with a glowing ring
    var py = base.y + H * .04, pw = base.w * .9;
    var pg = g.createLinearGradient(0, py - 20, 0, py + 60); pg.addColorStop(0, 'rgba(255,255,255,.85)'); pg.addColorStop(1, 'rgba(160,170,185,.5)');
    g.fillStyle = pg; g.beginPath(); g.ellipse(W / 2, py, pw / 2, pw * .07, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(140,220,255,' + (.35 + .25 * Math.sin(time * 2)) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(W / 2, py, pw * .42, pw * .055, 0, 0, Math.PI * 2); g.stroke();
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i], k = (p * 1.35 - q.th) / .35; // 0 = whole, 1 = fully gone
      if (k <= 0) { g.fillStyle = q.c; g.fillRect(q.x, q.y, q.s, q.s); continue; }
      if (k >= 1.6) continue;
      var e = k * k, dx = e * W * .55 * q.sx + Math.sin(time * 1.3 + q.sp * 9) * 14 * k, dy = e * H * (.18 * q.sy - .22) + Math.cos(time * 1.1 + q.sp * 7) * 10 * k;
      g.globalAlpha = Math.max(0, 1 - k / 1.6); g.fillStyle = q.c; var s = q.s * (1 - k * .4); g.fillRect(q.x + dx, q.y + dy, s, s);
    }
    g.globalAlpha = 1;
    document.getElementById('pct').textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, g); build(); }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
