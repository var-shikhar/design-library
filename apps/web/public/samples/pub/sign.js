// Hero, from the library's "Dot matrix reveal": the pub's name is a sign built from hundreds of bulbs. The sign
// starts lit and holds still. Bulbs near the pointer scatter on their springs and burn white-hot, then swing back.
// "Flick the sign" (or a click on it) switches it off and lights it again in a wave, left to right. The marquee
// border chases only as you scroll. Our own code.
(function () {
  var wrap = document.querySelector('.sign-wrap'), c = document.getElementById('sign'), g = c.getContext('2d');
  var W = 0, H = 0, step = 12, dots = [], border = [], P = { x: -1e4, y: -1e4, on: false };
  var wave = { t0: -1e9 }, dirty = true, lastScroll = scrollY, chase = 0;
  var reduce = S.reduce;

  function textPoints(lines, w, h, st) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var x = cv.getContext('2d'); x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var pts = [];
    // Syne is very wide, so a long word is drawn condensed (down to 55%) to let the bulbs fill the board's height.
    lines.forEach(function (L) {
      var size = L.h * h; x.font = '800 ' + size + 'px Syne, sans-serif';
      var sx = Math.min(1, w * L.w / x.measureText(L.t).width);
      while (sx < .55 && size > 8) { size *= .95; x.font = '800 ' + size + 'px Syne, sans-serif'; sx = Math.min(1, w * L.w / x.measureText(L.t).width); }
      x.save(); x.translate(w / 2, L.y * h); x.scale(sx, 1); x.fillText(L.t, 0, 0); x.restore();
    });
    var d = x.getImageData(0, 0, w, h).data;
    for (var yy = Math.round(st / 2); yy < h; yy += st) for (var xx = Math.round(st / 2); xx < w; xx += st) if (d[(yy * w + xx) * 4 + 3] > 120) pts.push([xx, yy]);
    return pts;
  }
  function build() {
    S.fit(c, g); W = c.clientWidth; H = c.clientHeight;
    var phone = W < 700;
    step = Math.max(7, Math.round(Math.min(W / (phone ? 46 : 120), H / 34)));
    var pad = step * 2.2, bw = Math.round(W - pad * 2), bh = Math.round(H - pad * 2);
    var lines = phone
      ? [{ t: 'THE', y: .13, h: .17, w: .4 }, { t: 'LAMP', y: .43, h: .36, w: .92 }, { t: 'LIGHTER', y: .78, h: .3, w: .94 }]
      : [{ t: 'THE', y: .17, h: .22, w: .2 }, { t: 'LAMPLIGHTER', y: .64, h: .64, w: .95 }];
    var pts = textPoints(lines, bw, bh, step);
    dots = pts.map(function (p) { var hx = p[0] + pad, hy = p[1] + pad; return { hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0, d: (p[0] / bw) * .75 + ((p[0] * 7 + p[1] * 13) % 100) / 100 * .2, glow: 0 }; });
    border = [];
    var bs = step * 1.6, inset = step * .9;
    for (var x = inset; x <= W - inset; x += bs) { border.push([x, inset]); border.push([x, H - inset]); }
    for (var y = inset + bs; y < H - inset; y += bs) { border.push([inset, y]); border.push([W - inset, y]); }
    dirty = true;
  }
  function backOut(t) { var s = 2.2; t -= 1; return t * t * ((s + 1) * t + s) + 1; }
  function litAt(d, now) {
    var t = (now - wave.t0) / 1000;
    if (t < 0 || t > 2.4) return 1;
    if (t < .28) return 0;                     // the switch goes off
    var k = Math.min(1, Math.max(0, ((t - .28) / 1.6 * 1.35 - d) / .25));
    return k;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!S.inView(wrap)) return;
    var waving = now - wave.t0 < 2600;
    if (scrollY !== lastScroll) { chase += (scrollY - lastScroll) / 40; lastScroll = scrollY; dirty = true; }
    var moving = false, R = Math.min(W, H) * .2, r0 = step * .36;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      if (!reduce && P.on) {
        var dx = d.x - P.x, dy = d.y - P.y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < R) { var f = (1 - dist / R); f = f * f * 5; d.vx += dx / (dist + .01) * f; d.vy += dy / (dist + .01) * f; d.glow = Math.min(1, d.glow + .22); }
      }
      d.vx += (d.hx - d.x) * .06; d.vy += (d.hy - d.y) * .06; d.vx *= .78; d.vy *= .78; d.x += d.vx; d.y += d.vy; d.glow *= .94;
      if (Math.abs(d.vx) + Math.abs(d.vy) > .02 || d.glow > .01) moving = true;
    }
    if (!moving && !waving && !dirty) return;
    dirty = false;
    g.clearRect(0, 0, W, H);
    // the board: dark wood with a brass frame
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#24170f'); bg.addColorStop(1, '#170e09');
    g.fillStyle = bg; rr(2, 2, W - 4, H - 4, step * 1.6); g.fill();
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; rr(step * .35, step * .35, W - step * .7, H - step * .7, step * 1.3); g.stroke();
    // marquee border
    var off = [], on = [];
    border.forEach(function (b, k) { ((Math.floor(k / 2 + chase) % 3) === 0 ? off : on).push(b); });
    g.fillStyle = '#3a2a1e'; g.beginPath(); off.forEach(function (b) { g.moveTo(b[0] + r0 * .8, b[1]); g.arc(b[0], b[1], r0 * .8, 0, 6.2832); }); g.fill();
    g.save(); g.fillStyle = '#ffcf7a'; g.shadowColor = '#ffb547'; g.shadowBlur = 10; g.beginPath(); on.forEach(function (b) { g.moveTo(b[0] + r0 * .8, b[1]); g.arc(b[0], b[1], r0 * .8, 0, 6.2832); }); g.fill(); g.restore();
    // the letters
    var dim = [], warm = [], hot = [];
    for (var j = 0; j < dots.length; j++) {
      var q = dots[j], k = litAt(q.d, now), r = r0 * (k > 0 && k < 1 ? backOut(k) : 1) * (1 + q.glow * .4);
      if (k <= .02) { dim.push(q.hx, q.hy, r0); continue; }
      (q.glow > .25 ? hot : warm).push(q.x, q.y, r);
    }
    g.fillStyle = '#3d2c20'; g.beginPath(); for (var a = 0; a < dim.length; a += 3) { g.moveTo(dim[a] + dim[a + 2], dim[a + 1]); g.arc(dim[a], dim[a + 1], dim[a + 2], 0, 6.2832); } g.fill();
    g.save();
    g.fillStyle = '#ffbf57'; g.shadowColor = '#ff9d2e'; g.shadowBlur = step * 1.1; g.beginPath();
    for (var b2 = 0; b2 < warm.length; b2 += 3) { g.moveTo(warm[b2] + warm[b2 + 2], warm[b2 + 1]); g.arc(warm[b2], warm[b2 + 1], warm[b2 + 2], 0, 6.2832); } g.fill();
    g.fillStyle = '#fff4d6'; g.shadowColor = '#ffd98a'; g.shadowBlur = step * 2; g.beginPath();
    for (var h2 = 0; h2 < hot.length; h2 += 3) { g.moveTo(hot[h2] + hot[h2 + 2], hot[h2 + 1]); g.arc(hot[h2], hot[h2 + 1], hot[h2 + 2], 0, 6.2832); } g.fill();
    g.restore();
    // a little filament highlight on each lit bulb
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath();
    for (var w2 = 0; w2 < warm.length; w2 += 3) { g.moveTo(warm[w2] - warm[w2 + 2] * .3 + warm[w2 + 2] * .28, warm[w2 + 1] - warm[w2 + 2] * .3); g.arc(warm[w2] - warm[w2 + 2] * .3, warm[w2 + 1] - warm[w2 + 2] * .3, warm[w2 + 2] * .28, 0, 6.2832); }
    g.fill();
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function flick() { if (reduce) { dirty = true; return; } wave.t0 = performance.now(); }
  c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.on = true; });
  c.addEventListener('pointerleave', function () { P.on = false; });
  c.addEventListener('click', flick);
  document.getElementById('flick').addEventListener('click', flick);
  addEventListener('resize', build);
  S.fonts(['800 100px Syne']).then(function () { build(); requestAnimationFrame(frame); });
})();
