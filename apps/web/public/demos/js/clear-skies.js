// Clear skies: relief sold by the weather. A bill-splitting app for house-shares opens under a low, heavy bank
// of soft painted clouds in a grey-lilac dawn. Scroll and the cloud layers part outward at different speeds
// (the near ones fast, the far ones slow) while the sky warms to a clear blue and the sun comes through; the
// product card rises out of the cloud bank into the open sky, with a few near clouds still lapping its edges.
// Once the card is fully in view, its bills tick off one by one and the "unsettled" total runs down to £0.
// The pointer pushes nearby clouds gently aside. All clouds are drawn by this code (layered soft puffs with
// grain); scroll back and the weather closes in again. Nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var back = document.getElementById('back'), bg = back.getContext('2d'), front = document.getElementById('front'), fg = front.getContext('2d');
  var card = document.getElementById('card'), copy = document.getElementById('copy'), dueEl = document.getElementById('due'), dueL = document.getElementById('dueL'), barEl = document.getElementById('bar'), btn = document.getElementById('btn');
  var rowEls = [].slice.call(document.querySelectorAll('#rows li')), AMT = [120, 46, 30, 18], TOTAL = 214;

  // ---- our scalloped stamp logo
  (function () { var d = '', n = 14; for (var i = 0; i <= n * 8; i++) { var a = i / (n * 8) * Math.PI * 2, r = 21 + Math.cos(a * n) * 2.2; d += (i ? 'L' : 'M') + (24 + Math.cos(a) * r).toFixed(2) + ' ' + (24 + Math.sin(a) * r).toFixed(2); } document.getElementById('scallop').setAttribute('d', d + 'Z'); })();

  // ---- colours: the dawn and the clear sky, or the same story told in the look's colours
  function rgb(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mx(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function css(c, al) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (al == null ? 1 : al) + ')'; }
  var WHITE = [255, 255, 255], SKY;
  if (!T) SKY = { t0: rgb('#8e98b6'), b0: rgb('#e8bfa8'), t1: rgb('#4f9fe6'), m1: rgb('#a9d4f5'), b1: rgb('#fde0c4'), cl0: rgb('#c9c3cf'), sh0: rgb('#7f7a93'), cl1: WHITE, sh1: rgb('#c6d3e6'), sun: rgb('#fff3d6') };
  else if (T.mode === 'dark') { var B = rgb(T.bg), F = rgb(T.fg), A = rgb(T.acc); SKY = { t0: B, b0: mx(B, F, .12), t1: mx(B, A, .12), m1: mx(B, F, .1), b1: mx(B, A, .28), cl0: mx(B, F, .22), sh0: B, cl1: mx(B, F, .55), sh1: mx(B, F, .2), sun: F }; }
  else { var B2 = rgb(T.bg), M = rgb(T.muted), A2 = rgb(T.acc); SKY = { t0: mx(M, B2, .35), b0: mx(B2, M, .2), t1: mx(A2, B2, .45), m1: mx(A2, B2, .78), b1: B2, cl0: mx(M, B2, .55), sh0: mx(M, rgb(T.fg), .25), cl1: mx(B2, WHITE, .75), sh1: mx(M, B2, .5), sun: mx(B2, WHITE, .8) }; }
  if (T) {
    var dark = T.mode === 'dark', bb = rgb(T.bg), ff = rgb(T.fg);
    document.documentElement.style.setProperty('--card', css(dark ? mx(bb, ff, .09) : mx(bb, WHITE, .75)));
    document.documentElement.style.setProperty('--cardfg', T.fg);
    document.documentElement.style.setProperty('--line', css(ff, .1));
    document.body.style.background = css(SKY.t0);
  }

  // ---- one painted cloud: soft puffs on a flat base, lit from above, with grain
  var seed = 4; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function paint(w, h, sd, light, shade) {
    var pad = 12, n, base = h * .84, puffs = [];
    seed = sd; n = 9 + ((rnd() * 6) | 0);
    for (var i = 0; i < n; i++) {
      var u = (i + .5) / n, bell = Math.sin(u * Math.PI), top = i % 3 === 1;
      var r = h * (top ? .2 + bell * .26 : .12 + bell * .16) * (.8 + rnd() * .45), cx = w * (.08 + u * .84) + (rnd() - .5) * w * .07;
      var cy = top ? base - r * .9 - h * bell * .14 : base - r * (.55 + rnd() * .2);
      puffs.push([cx, cy, r]);
    }
    var lift = Math.max(0, -Math.min.apply(null, puffs.map(function (q) { return q[1] - q[2]; })));
    var c = document.createElement('canvas'); c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h + lift + pad * 2); c.oy = lift + pad;
    var tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height; var x = tmp.getContext('2d');
    x.translate(pad, lift + pad);
    // one soft silhouette, so the puffs merge instead of reading as separate balls
    x.fillStyle = css(light); puffs.forEach(function (q) { x.beginPath(); x.arc(q[0], q[1], q[2], 0, 6.283); x.fill(); });
    x.globalCompositeOperation = 'source-atop';
    var body = x.createLinearGradient(0, -lift, 0, base); body.addColorStop(0, css(light)); body.addColorStop(.55, css(mx(light, shade, .18))); body.addColorStop(1, css(mx(light, shade, .7)));
    x.fillStyle = body; x.fillRect(0, -lift, w, h + lift);
    puffs.forEach(function (q) {
      var hl = x.createRadialGradient(q[0] - q[2] * .3, q[1] - q[2] * .45, 0, q[0] - q[2] * .3, q[1] - q[2] * .45, q[2] * .95);
      hl.addColorStop(0, 'rgba(255,255,255,.5)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hl; x.fillRect(0, -lift, w, h + lift);
      var sh = x.createRadialGradient(q[0] + q[2] * .35, q[1] + q[2] * .4, 0, q[0] + q[2] * .35, q[1] + q[2] * .4, q[2]);
      sh.addColorStop(0, css(shade, .2)); sh.addColorStop(1, css(shade, 0)); x.fillStyle = sh; x.fillRect(0, -lift, w, h + lift);
    });
    x.globalCompositeOperation = 'destination-out'; x.fillRect(-pad, base, w + pad * 2, h);
    x.globalCompositeOperation = 'source-over';
    // grain
    var im = x.getImageData(0, 0, tmp.width, tmp.height), d = im.data;
    for (var p = 0; p < d.length; p += 4) { if (!d[p + 3]) continue; var nn = (rnd() - .5) * 18; d[p] += nn; d[p + 1] += nn; d[p + 2] += nn; }
    x.putImageData(im, 0, 0);
    var g = c.getContext('2d'); g.filter = 'blur(3px)'; g.drawImage(tmp, 0, 0); g.filter = 'none';
    return c;
  }

  // ---- the clouds: [x, y, width, layer, how far it parts] as shares of the screen
  var DEF = [
    // far layer, behind the card
    [.08, .2, .22, 0, .25], [.36, .12, .18, 0, .3], [.62, .26, .2, 0, .2], [.88, .16, .2, 0, .35], [.5, .44, .26, 0, .4], [.78, .5, .24, 0, .3], [.2, .5, .24, 0, .35],
    // near layer: the bank over the card, and two that stay lapping its edges
    [.0, .62, .46, 1, .55], [.3, .7, .5, 1, .75], [.64, .6, .44, 1, .9], [.95, .66, .48, 1, .7], [.5, .82, .6, 1, .8], [.12, .86, .5, 1, .6], [.86, .88, .54, 1, .65],
    [.66, .42, .36, 1, 1.1], [.84, .32, .3, 1, .9], [.52, .3, .28, 1, 1.0],
    [.6, .78, .32, 1, .1], [.93, .58, .26, 1, .08],
  ];
  var W, H, clouds = [], CX;
  function layout() {
    DEMO.fitCanvas(back, bg); DEMO.fitCanvas(front, fg); W = back.clientWidth; H = back.clientHeight;
    CX = (card.offsetLeft + card.offsetWidth / 2) / W;
    clouds = DEF.map(function (d, i) {
      var w = Math.max(160, d[2] * W), h = w * (.42 + (i % 3) * .05);
      return { hx: d[0], hy: d[1], w: w, h: h, layer: d[3], part: d[4], dir: d[0] < CX - .02 ? -1 : d[0] > CX + .02 ? 1 : (i % 2 ? 1 : -1),
        heavy: paint(w, h, 31 + i * 7, SKY.cl0, SKY.sh0), soft: paint(w, h, 31 + i * 7, SKY.cl1, SKY.sh1), ox: 0, oy: 0, tx: 0, ty: 0, x: 0, y: 0 };
    });
    dirty = true;
  }

  var vs = DEMO.vscroll({ max: 1, wheel: .00055, touch: .0018, ease: reduce ? 1 : .075 });
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function money(v) { return '£' + v.toFixed(2); }

  var ptr = { x: -9999, y: -9999 }, dirty = true, lastP = -1;
  addEventListener('pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; dirty = true; });
  addEventListener('pointerleave', function () { ptr.x = ptr.y = -9999; dirty = true; });

  function sky(p) {
    var top = mx(SKY.t0, SKY.t1, p), mid = mx(mx(SKY.t0, SKY.b0, .5), SKY.m1, p), bot = mx(SKY.b0, SKY.b1, p);
    var gr = bg.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(top)); gr.addColorStop(.55, css(mid)); gr.addColorStop(1, css(bot));
    bg.fillStyle = gr; bg.fillRect(0, 0, W, H);
    // the sun comes through as the clouds part
    var sx = W * .56, sy = H * .13, sr = Math.min(W, H) * .065, a = sm(.2, .9, p);
    var gl = bg.createRadialGradient(sx, sy, 0, sx, sy, sr * 6); gl.addColorStop(0, css(SKY.sun, .55 * a)); gl.addColorStop(1, css(SKY.sun, 0));
    bg.fillStyle = gl; bg.fillRect(0, 0, W, H);
    bg.fillStyle = css(SKY.sun, a); bg.beginPath(); bg.arc(sx, sy, sr * (.85 + .15 * a), 0, 6.283); bg.fill();
  }
  function frame() {
    var p = vs.cur, moving = Math.abs(p - lastP) > 1e-5;
    // clouds ease toward their pushed-aside offsets
    var spring = reduce ? 1 : .09;
    clouds.forEach(function (c) {
      var cx = c.x + c.w / 2, cy = c.y + c.h * .55, dx = cx - ptr.x, dy = cy - ptr.y, d = Math.hypot(dx, dy), R = c.w * .7;
      var push = d < R ? (1 - d / R) * (c.layer ? 70 : 34) : 0;
      c.tx = d > 0 ? dx / d * push : 0; c.ty = d > 0 ? dy / d * push * .5 : 0;
      c.ox += (c.tx - c.ox) * spring; c.oy += (c.ty - c.oy) * spring;
      if (Math.abs(c.tx - c.ox) > .1 || Math.abs(c.ty - c.oy) > .1) moving = true;
    });
    if (!moving && !dirty) { requestAnimationFrame(frame); return; }
    lastP = p; dirty = false;
    var open = sm(0, .75, p), soft = sm(.1, .85, p);
    sky(p);
    fg.clearRect(0, 0, W, H);
    clouds.forEach(function (c) {
      var spd = c.layer ? 1 : .45, x = c.hx * W - c.w / 2 + c.dir * c.part * W * open * spd, y = c.hy * H - c.h * .6 + (c.layer ? H * .1 : -H * .05) * open;
      c.x = x; c.y = y; x += c.ox; y += c.oy;
      var g = c.layer ? fg : bg;
      if (soft < 1) { g.globalAlpha = 1 - soft; g.drawImage(c.heavy, x - 12, y - c.heavy.oy); }
      if (soft > 0) { g.globalAlpha = soft; g.drawImage(c.soft, x - 12, y - c.soft.oy); }
      g.globalAlpha = 1;
    });
    // the card rises out of the bank into clear sky
    var rise = sm(.05, .68, p), ty = (1 - rise) * H * .62, fit = Math.min(1, (H - card.offsetTop - 60) / card.offsetHeight), sc = (.9 + .1 * rise) * fit;
    card.style.transform = 'translateY(' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ') rotate(' + ((1 - rise) * -3).toFixed(2) + 'deg)';
    copy.style.transform = 'translateY(' + (-p * 24).toFixed(1) + 'px)';
    // once it is fully in view, the bills tick off one by one and the total runs down
    var s = sm(.7, .97, p), left = 0;
    rowEls.forEach(function (li, j) { var rs = Math.max(0, Math.min(1, s * AMT.length - j)); li.style.setProperty('--s', rs.toFixed(3)); li.style.opacity = (1 - rs * .45).toFixed(3); left += AMT[j] * (1 - rs); });
    dueEl.textContent = money(left); barEl.style.width = ((1 - left / TOTAL) * 100).toFixed(1) + '%';
    var done = left < .005; card.classList.toggle('done', done);
    dueL.textContent = done ? 'All square this month' : 'Unsettled this month'; btn.textContent = done ? 'All square ✓' : 'Settle up';
    requestAnimationFrame(frame);
  }

  addEventListener('resize', layout);
  DEMO.fonts(['300 40px Fraunces', '700 20px Syne']).then(function () { layout(); requestAnimationFrame(frame); });
})();
