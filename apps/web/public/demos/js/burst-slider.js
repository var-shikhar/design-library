// Burst slider: a looping row of painted tiles, each holding one object in a pocket. Drag, scroll or fling the
// row and it answers your speed: tiles lean against the motion, spread apart, and their objects burst up out of
// the pockets, each a beat behind its neighbour, then sink back as the row snaps onto the nearest tile.
// Our own code and our own drawings; nothing moves until you do.
(function () {
  var cv = document.getElementById('stage'), g = cv.getContext('2d');
  var countEl = document.getElementById('count'), mbar = document.getElementById('mbar');
  var T = DEMO.v, reduce = DEMO.reduce;
  var BG = DEMO.col('bg', '#0e0e10'), FG = DEMO.col('fg', '#f3efe6'), MUTED = DEMO.col('muted', '#8d8a84');
  var FONT = T ? T.font : 'Syne';
  var NAMES = ['Lorem', 'Ipsum', 'Dolor', 'Sitamet', 'Tempor', 'Magna', 'Aliqua', 'Veniam', 'Nostrud', 'Fugiat'];
  var KINDS = ['sphere', 'torus', 'cube', 'cone', 'capsule', 'star', 'stack', 'sphere', 'cube', 'torus'];

  // colour helpers
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hsl(c) { var r = c[0] / 255, gg = c[1] / 255, b = c[2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (gg - b) / d + (gg < b ? 6 : 0) : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4; h *= 60; }
    return [h, s, l]; }
  function hsl(h, s, l) { return 'hsl(' + ((h % 360) + 360) % 360 + ',' + Math.round(s * 100) + '%,' + Math.round(l * 100) + '%)'; }
  function shade(hex, amt) { var c = hex2rgb(hex), t = amt < 0 ? 0 : 255, p = Math.abs(amt); return 'rgb(' + c.map(function (v) { return Math.round(v + (t - v) * p); }).join(',') + ')'; }
  function hslHex(h, s, l) { h = ((h % 360) + 360) % 360; var a = s * Math.min(l, 1 - l); function f(n) { var k = (n + h / 30) % 12, c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); } return '#' + f(0) + f(8) + f(4); }
  function lum(hex) { var c = hex2rgb(hex); return (c[0] * .299 + c[1] * .587 + c[2] * .114) / 255; }

  var ORIG = [['#ff6a3d', '#2b2bd9'], ['#2f6bff', '#ffd23f'], ['#e9e3d6', '#ff6a3d'], ['#1fbf8f', '#f3efe6'], ['#ffd23f', '#e5375b'],
    ['#c9b8ff', '#1d1d22'], ['#ff9fc2', '#1fbf8f'], ['#f3efe6', '#2f6bff'], ['#e5375b', '#ffd23f'], ['#7fd6ff', '#ff6a3d']];
  var PAL = ORIG;
  if (T) {
    var ah = rgb2hsl(hex2rgb(T.acc)), light = T.mode === 'light';
    PAL = NAMES.map(function (_, i) {
      if (i % 3 === 0) return [T.acc, light ? T.fg : T.bg === '#0c0c0d' ? '#f1eee8' : T.fg];
      var h = ah[0] + (i * 47) % 160 - 60, s = Math.min(.75, .35 + ah[1] * .4);
      return [hslHex(h, s, light ? .74 : .6), hslHex(h + 170, Math.min(.85, s + .15), light ? .38 : .7)];
    });
  }
  var ITEMS = NAMES.map(function (n, i) { return { name: n, kind: KINDS[i], tile: PAL[i][0], obj: PAL[i][1], b: 0, bv: 0, spin: i * .7 }; });
  var N = ITEMS.length;

  // motion state
  var pos = 0, vel = 0, target = 0, drag = null, lastIn = -1e9, sp = 0, lean = 0, dirty = true;
  var W, H, dpr, tw, th, gap, baseY;
  function layout() {
    dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    tw = Math.max(140, Math.min(W * .22, H * .3)); th = tw * 1.28; gap = tw * 1.16;
    baseY = Math.min(H - 80, H * .56 + th * .5 + 16); dirty = true;
  }
  layout(); addEventListener('resize', layout);

  // input: drag with fling, wheel or trackpad, arrow keys
  addEventListener('pointerdown', function (e) { if (e.button !== 0) return; drag = { x: e.clientX, t: performance.now(), v: 0 }; document.body.classList.add('grabbing'); lastIn = performance.now(); });
  addEventListener('pointermove', function (e) {
    if (!drag) return; var now = performance.now(), dx = e.clientX - drag.x, d = -dx / gap;
    pos += d; target = pos; var dt = Math.max(1, now - drag.t); drag.v = drag.v * .5 + (d / dt * 16.7) * .5; vel = drag.v;
    drag.x = e.clientX; drag.t = now; lastIn = now; dirty = true;
  });
  function release() { if (!drag) return; var fling = drag.v; if (performance.now() - drag.t > 90) fling = 0; target = Math.round(pos + fling * 11); vel = fling; drag = null; document.body.classList.remove('grabbing'); }
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('wheel', function (e) { var d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); if (e.deltaMode === 1) d *= 30; target += d * .0042; lastIn = performance.now(); dirty = true; }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { target = Math.round(target) + 1; lastIn = performance.now(); dirty = true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { target = Math.round(target) - 1; lastIn = performance.now(); dirty = true; }
  });

  // drawing
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function object(kind, r, a, col) {
    var hi = shade(col, .55), lo = shade(col, -.45), mid = col, grad;
    g.save(); g.rotate(a * .35);
    if (kind === 'sphere') {
      grad = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); grad.addColorStop(0, hi); grad.addColorStop(.45, mid); grad.addColorStop(1, lo);
      g.fillStyle = grad; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-r * .38, -r * .45, r * .18, r * .1, -.6, 0, 7); g.fill();
    } else if (kind === 'torus') {
      var k = .38 + .28 * Math.abs(Math.sin(a)); g.lineWidth = r * .42;
      grad = g.createLinearGradient(0, -r, 0, r); grad.addColorStop(0, hi); grad.addColorStop(.5, mid); grad.addColorStop(1, lo);
      g.strokeStyle = lo; g.beginPath(); g.ellipse(0, r * .06, r * .78, r * .78 * k, 0, 0, 7); g.stroke();
      g.strokeStyle = grad; g.beginPath(); g.ellipse(0, 0, r * .78, r * .78 * k, 0, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = r * .07; g.beginPath(); g.ellipse(0, -r * .1, r * .74, r * .74 * k, 0, Math.PI * 1.1, Math.PI * 1.7); g.stroke();
    } else if (kind === 'cube') {
      var s = r * .95, c = Math.cos(a * .6), sn = Math.sin(a * .6), px = [], i;
      for (i = 0; i < 6; i++) { var ang = Math.PI / 3 * i + Math.PI / 6 + a * .25; px.push([Math.cos(ang) * s, Math.sin(ang) * s * .92]); }
      g.fillStyle = hi; g.beginPath(); g.moveTo(0, 0); g.lineTo(px[3][0], px[3][1]); g.lineTo(px[4][0], px[4][1]); g.lineTo(px[5][0], px[5][1]); g.closePath(); g.fill();
      g.fillStyle = mid; g.beginPath(); g.moveTo(0, 0); g.lineTo(px[5][0], px[5][1]); g.lineTo(px[0][0], px[0][1]); g.lineTo(px[1][0], px[1][1]); g.closePath(); g.fill();
      g.fillStyle = lo; g.beginPath(); g.moveTo(0, 0); g.lineTo(px[1][0], px[1][1]); g.lineTo(px[2][0], px[2][1]); g.lineTo(px[3][0], px[3][1]); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.stroke(); void c; void sn;
    } else if (kind === 'cone') {
      grad = g.createLinearGradient(-r, 0, r, 0); grad.addColorStop(0, hi); grad.addColorStop(.55, mid); grad.addColorStop(1, lo);
      g.fillStyle = lo; g.beginPath(); g.ellipse(0, r * .7, r * .8, r * .24, 0, 0, 7); g.fill();
      g.fillStyle = grad; g.beginPath(); g.moveTo(0, -r * 1.05); g.lineTo(r * .8, r * .7); g.ellipse(0, r * .7, r * .8, r * .24, 0, 0, Math.PI); g.closePath(); g.fill();
    } else if (kind === 'capsule') {
      g.rotate(.5 + a * .4); grad = g.createLinearGradient(-r * .5, 0, r * .5, 0); grad.addColorStop(0, hi); grad.addColorStop(.5, mid); grad.addColorStop(1, lo);
      g.fillStyle = grad; rr(-r * .45, -r * 1.05, r * .9, r * 2.1, r * .45); g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)'; rr(-r * .28, -r * .85, r * .14, r * 1.1, r * .07); g.fill();
    } else if (kind === 'star') {
      grad = g.createRadialGradient(-r * .2, -r * .3, r * .05, 0, 0, r * 1.1); grad.addColorStop(0, hi); grad.addColorStop(.5, mid); grad.addColorStop(1, lo);
      g.fillStyle = grad; g.beginPath();
      for (var j = 0; j <= 10; j++) { var rad = j % 2 ? r * .5 : r * 1.05, an = -Math.PI / 2 + j * Math.PI / 5 + a * .3; var x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
      g.closePath(); g.lineJoin = 'round'; g.fill(); g.strokeStyle = grad; g.lineWidth = r * .14; g.stroke();
    } else if (kind === 'stack') {
      for (var q = 2; q >= 0; q--) {
        var yy = (q - 1) * r * .52, ww = r * (1 - q * .16) + Math.sin(a + q) * r * .04;
        g.fillStyle = lo; g.beginPath(); g.ellipse(0, yy + r * .14, ww, ww * .34, 0, 0, 7); g.fill(); g.fillRect(-ww, yy, ww * 2, r * .14);
        grad = g.createLinearGradient(-ww, 0, ww, 0); grad.addColorStop(0, hi); grad.addColorStop(1, mid);
        g.fillStyle = grad; g.beginPath(); g.ellipse(0, yy, ww, ww * .34, 0, 0, 7); g.fill();
      }
    }
    g.restore();
  }
  function tile(it, i, d, x, reflect) {
    var depth = Math.min(Math.abs(d), 3), sc = 1 - depth * .07, w = tw * sc, h = th * sc;
    var b = reduce ? 0 : it.b, L = reduce ? 0 : lean;
    g.save(); g.translate(x, baseY);
    if (reflect) g.scale(1, -1);
    g.transform(1, 0, L * .3, 1, 0, 0); // lean: the top trails the motion
    g.scale(1 - sp * .04, 1 + sp * .07);
    var dark = lum(it.tile) < .45, ink = dark ? 'rgba(255,255,255,.9)' : 'rgba(15,14,12,.88)';
    // body
    var body = g.createLinearGradient(0, -h, 0, 0); body.addColorStop(0, shade(it.tile, .12)); body.addColorStop(1, shade(it.tile, -.12));
    g.fillStyle = body; rr(-w / 2, -h, w, h, w * .07); g.fill();
    // pocket
    var px = -w * .4, py = -h * .9, pw = w * .8, ph = h * .58;
    var pk = g.createLinearGradient(0, py, 0, py + ph); pk.addColorStop(0, shade(it.tile, -.42)); pk.addColorStop(1, shade(it.tile, -.18));
    g.fillStyle = pk; rr(px, py, pw, ph, w * .05); g.fill();
    // object shadow on the pocket floor: shrinks as the object rises
    g.fillStyle = 'rgba(0,0,0,' + (.32 * (1 - Math.min(1, b))).toFixed(3) + ')';
    g.beginPath(); g.ellipse(0, py + ph * .86, pw * .3 * (1 - b * .5), ph * .06, 0, 0, 7); g.fill();
    // object, clipped to the pocket while at rest, free once it bursts out of the top
    if (!reflect) {
      g.save(); var spread = b * w; g.beginPath(); g.rect(px - spread, py - 4000, pw + spread * 2, 4000 + ph); g.clip();
      g.translate(Math.sin(it.spin) * b * w * .08, py + ph * .52 - b * h * .6);
      var r = w * .22 * (1 + b * .55); object(it.kind, r, it.spin, it.obj); g.restore();
      // the pocket's front lip
      g.fillStyle = shade(it.tile, -.05); g.fillRect(px, py + ph - 3, pw, 3);
    }
    // label
    g.fillStyle = ink; g.textBaseline = 'alphabetic';
    g.font = '500 ' + Math.round(w * .052) + 'px "Space Grotesk",monospace'; g.fillText('(' + String((((i % N) + N) % N) + 1).padStart(2, '0') + ')', px, -h * .14);
    g.textAlign = 'right'; g.fillText('LOREM · 26', px + pw, -h * .14); g.textAlign = 'left';
    var fs = Math.round(w * .135); g.font = '800 ' + fs + 'px "' + FONT + '",sans-serif'; var mw = g.measureText(it.name).width; if (mw > pw) { fs = Math.floor(fs * pw / mw); g.font = '800 ' + fs + 'px "' + FONT + '",sans-serif'; } g.fillText(it.name, px, -h * .035);
    g.restore();
  }
  function draw() {
    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    // floor line and soft glow under the row
    var glow = g.createRadialGradient(W / 2, baseY, 10, W / 2, baseY, W * .6); glow.addColorStop(0, T ? 'rgba(127,127,127,.12)' : 'rgba(255,106,61,.10)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, baseY - H, W, H * 2);
    var spacing = gap * (1 + (reduce ? 0 : sp * .32)), base = Math.floor(pos), list = [];
    for (var i = base - 5; i <= base + 5; i++) { var d = i - pos, x = W / 2 + d * spacing; if (x < -tw * 1.5 || x > W + tw * 1.5) continue; list.push([Math.abs(d), i, d, x]); }
    list.sort(function (a, b) { return b[0] - a[0]; });
    // reflections, faded into the floor
    g.globalAlpha = .16; list.forEach(function (l) { tile(ITEMS[((l[1] % N) + N) % N], l[1], l[2], l[3], true); }); g.globalAlpha = 1;
    var fade = g.createLinearGradient(0, baseY, 0, baseY + th * .7); fade.addColorStop(0, 'rgba(0,0,0,0)');
    var bgc = hex2rgb(BG); fade.addColorStop(1, 'rgb(' + bgc.join(',') + ')'); g.fillStyle = fade; g.fillRect(0, baseY, W, H - baseY);
    g.strokeStyle = MUTED; g.globalAlpha = .35; g.lineWidth = 1; g.beginPath(); g.moveTo(0, baseY + .5); g.lineTo(W, baseY + .5); g.stroke(); g.globalAlpha = 1;
    list.forEach(function (l) { tile(ITEMS[((l[1] % N) + N) % N], l[1], l[2], l[3], false); });
  }

  var shownIdx = -1, lastSp = -1;
  function frame() {
    var now = performance.now();
    if (!drag) {
      if (now - lastIn > 170 && Math.abs(target - Math.round(target)) > 1e-6) target = Math.round(target);
      var k = reduce ? .2 : .05;
      vel += (target - pos) * k; vel *= reduce ? .6 : .8; pos += vel;
      if (Math.abs(target - pos) < 1e-4 && Math.abs(vel) < 1e-4) { pos = target; vel = 0; }
    }
    var moving = Math.abs(vel) > 0 || drag;
    var want = Math.min(1, Math.abs(vel) / .22);
    sp += (want - sp) * .2; if (sp < 1e-4 && !moving) sp = 0;
    lean += (Math.max(-1, Math.min(1, -vel / .25)) - lean) * .18; if (Math.abs(lean) < 1e-4 && !moving) lean = 0;
    var busy = moving || sp > 0 || lean !== 0;
    ITEMS.forEach(function (it, i) {
      var d = Math.abs(((i - pos) % N + N + N / 2) % N - N / 2), stiff = .14 - Math.min(d, 4) * .022;
      it.bv += (sp - it.b) * stiff; it.bv *= .8; it.b += it.bv; it.spin += vel * 2.2;
      if (Math.abs(it.b) < 1e-4 && Math.abs(it.bv) < 1e-4 && sp === 0) { it.b = 0; it.bv = 0; } else busy = true;
      if (it.b < 0) it.b *= .5;
    });
    if (busy || dirty) { draw(); dirty = false; }
    var idx = ((Math.round(pos) % N) + N) % N;
    if (idx !== shownIdx) { shownIdx = idx; countEl.firstChild.nodeValue = String(idx + 1).padStart(2, '0'); }
    if (Math.abs(sp - lastSp) > .002 || (sp === 0 && lastSp !== 0)) { lastSp = sp; mbar.style.transform = 'scaleX(' + sp.toFixed(3) + ')'; }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['800 40px ' + (FONT === 'Instrument Serif' ? '"Instrument Serif"' : FONT === 'Inter Tight' ? '"Inter Tight"' : FONT), '500 12px "Space Grotesk"']).then(function () { dirty = true; requestAnimationFrame(frame); });
})();
