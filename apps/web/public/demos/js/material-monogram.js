// Material monogram: four letters in a square, each made in a different craft (pixels, vector paths with
// anchor points, extruded chrome, halftone print, or a blueprint). Point at a letter and it wipes into the next
// craft; the chrome reflects where your cursor is. Our own code; nothing changes until you point.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr, S, X0, Y0;
  var LETTERS = (DEMO.word ? DEMO.word('LORE', 0) : 'LORE').toUpperCase().replace(/[^A-Z]/g, '').padEnd(4, 'E').slice(0, 4).split('');
  var CRAFTS = ['pixels', 'paths', 'chrome', 'halftone', 'blueprint'];
  var cells = [0, 1, 2, 3].map(function (i) { return { ch: LETTERS[i], craft: i, from: i, wipe: 1, mask: null, pts: null }; });
  var label = document.getElementById('crafts');
  function rnd(i) { var x = Math.sin(i * 73.13 + 9.1) * 43758.5453; return x - Math.floor(x); }
  function layout() {
    W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c);
    S = Math.min(W * .3, H * .34); X0 = W / 2 - S; Y0 = H * .46 - S;
    cells.forEach(function (cl) { cl.mask = letterMask(cl.ch); cl.pts = anchors(cl.mask); });
    dirty = true;
  }
  // The letter's shape on its own canvas, as wide as the cell allows.
  function letterMask(ch) {
    var n = Math.round(S * dpr), cv = document.createElement('canvas'); cv.width = cv.height = n; var a = cv.getContext('2d');
    var size = n * 1.04; a.font = '800 ' + size + 'px Syne'; while (a.measureText(ch).width > n * .96) { size *= .96; a.font = '800 ' + size + 'px Syne'; }
    a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'alphabetic';
    var m = a.measureText(ch), asc = m.actualBoundingBoxAscent || size * .7, desc = m.actualBoundingBoxDescent || 0;
    a.fillText(ch, n / 2, n / 2 + (asc - desc) / 2);
    cv.data = a.getImageData(0, 0, n, n).data; cv.n = n; cv.size = size; cv.base = n / 2 + (asc - desc) / 2; cv.ch = ch;
    return cv;
  }
  function on(m, x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= m.n || y >= m.n) return false; return m.data[(y * m.n + x) * 4 + 3] > 128; }
  // Corner points of the outline, for the "paths" craft: where a small square around a point is 1 or 3 parts full.
  function anchors(m) {
    var out = [], st = m.n / 34, k = st * .6;
    for (var y = st; y < m.n - st; y += st) for (var x = st; x < m.n - st; x += st) {
      var f = on(m, x - k, y - k) + on(m, x + k, y - k) + on(m, x - k, y + k) + on(m, x + k, y + k);
      if (f === 1 || f === 3) { var near = out.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < m.n / 7; }); if (!near) out.push([x, y]); }
    }
    return out.slice(0, 16);
  }
  var tmp = document.createElement('canvas'), tg = tmp.getContext('2d');
  function shaped(n, paint, m) { tmp.width = tmp.height = n; tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, n, n); paint(tg, n); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(m, 0, 0); return tmp; }
  // The letter's real outline, drawn with the same type settings as its mask.
  function outline(m, x, y, color, width, dash) {
    g.save(); g.translate(x, y); g.scale(1 / dpr, 1 / dpr); g.font = '800 ' + m.size + 'px Syne'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (dash) g.setLineDash(dash.map(function (d) { return d * dpr; })); g.strokeStyle = color; g.lineWidth = width * dpr; g.lineJoin = 'round'; g.strokeText(m.ch, m.n / 2, m.base); g.restore();
  }
  var P = DEMO.pointer;
  function craft(kind, cl, x, y, s, i) {
    var m = cl.mask, n = m.n;
    if (kind === 0) { // pixels: a soft gradient field in square cells, with a few loud pixels
      var st = n / 15;
      for (var gy = 0; gy < n; gy += st) for (var gx = 0; gx < n; gx += st) {
        if (!on(m, gx + st / 2, gy + st / 2)) continue;
        var u = gx / n, v = gy / n, h = 200 - u * 140 + v * 80, k = rnd(gx * 7 + gy * 13 + i * 99);
        g.fillStyle = k > .93 ? ['#ffe600', '#ff5a1f', '#1f5bff'][Math.floor(k * 300) % 3] : 'hsl(' + h + ',' + (55 + v * 25) + '%,' + (72 - v * 18 + u * 8) + '%)';
        g.fillRect(x + gx / dpr, y + gy / dpr, st / dpr + .5, st / dpr + .5);
      }
    } else if (kind === 1) { // vector paths: a white shape with a blue outline and anchor points
      g.drawImage(shaped(n, function (a) { a.fillStyle = '#fff'; a.fillRect(0, 0, n, n); }, m), x, y, s, s);
      outline(m, x, y, '#2f80ff', 2);
      g.save(); g.translate(x, y); g.scale(1 / dpr, 1 / dpr);
      g.strokeStyle = '#2f80ff'; g.lineWidth = 2 * dpr;
      cl.pts.forEach(function (p, j) { var q = cl.pts[(j + 1) % cl.pts.length]; if (j === 2) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + n * .12, p[1] + n * .03); g.stroke(); g.fillStyle = '#2f80ff'; g.beginPath(); g.arc(p[0] + n * .12, p[1] + n * .03, 5 * dpr, 0, 7); g.fill(); } });
      cl.pts.forEach(function (p, j) { g.fillStyle = j === 2 ? '#2f80ff' : '#fff'; g.beginPath(); g.arc(p[0], p[1], 6 * dpr, 0, 7); g.fill(); g.stroke(); });
      g.restore();
      g.strokeStyle = '#2f80ff'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, s - 1, s - 1);
    } else if (kind === 2) { // chrome: extruded, with highlights that follow the cursor
      var lx = (P.sx - (x + s / 2)) / W, ly = (P.sy - (y + s / 2)) / H;
      for (var d = 14; d > 0; d -= 2) g.drawImage(shaped(n, function (a) { a.fillStyle = 'rgb(' + (30 + d * 4) + ',' + (30 + d * 4) + ',' + (34 + d * 4) + ')'; a.fillRect(0, 0, n, n); }, m), x + d * .5, y + d * .9, s, s);
      g.drawImage(shaped(n, function (a) {
        var gr = a.createLinearGradient(0, 0, 0, n); [['#f5f6f8', 0], ['#7d8088', .28], ['#ffffff', .46], ['#2a2c31', .62], ['#c9ccd3', .8], ['#4b4e55', 1]].forEach(function (s2) { gr.addColorStop(s2[1], s2[0]); });
        a.fillStyle = gr; a.fillRect(0, 0, n, n);
        for (var b = 0; b < 4; b++) { var bx = n * (.2 + b * .22 - lx * .9), by = n * (.35 + (b % 2) * .3 - ly * .9); a.fillStyle = b % 2 ? 'rgba(10,10,14,.75)' : 'rgba(255,255,255,.95)'; a.beginPath(); a.ellipse(bx, by, n * .14, n * .045, -.15, 0, 7); a.fill(); }
      }, m), x, y, s, s);
    } else if (kind === 3) { // halftone: ink dots on paper, larger toward the bottom
      g.fillStyle = '#efe9dc'; g.fillRect(x, y, s, s);
      var st2 = n / 30; g.fillStyle = DEMO.col ? DEMO.col('acc', '#ff4d1c') : '#ff4d1c';
      for (var hy = 0; hy < n; hy += st2) for (var hx = (hy / st2) % 2 ? st2 / 2 : 0; hx < n; hx += st2) {
        if (!on(m, hx, hy)) continue; var r = st2 * (.18 + .34 * (hy / n)); g.beginPath(); g.arc(x + hx / dpr, y + hy / dpr, r / dpr, 0, 7); g.fill();
      }
    } else { // blueprint: grid, a dashed outline and measurements
      g.fillStyle = '#0d2a6b'; g.fillRect(x, y, s, s);
      g.strokeStyle = 'rgba(160,200,255,.18)'; g.lineWidth = 1; for (var q = 0; q <= 10; q++) { g.beginPath(); g.moveTo(x + s * q / 10, y); g.lineTo(x + s * q / 10, y + s); g.moveTo(x, y + s * q / 10); g.lineTo(x + s, y + s * q / 10); g.stroke(); }
      g.globalAlpha = .9; g.drawImage(shaped(n, function (a) { a.fillStyle = 'rgba(190,220,255,.16)'; a.fillRect(0, 0, n, n); }, m), x, y, s, s); g.globalAlpha = 1;
      outline(m, x, y, '#d7e8ff', 1.4, [5, 4]);
      g.strokeStyle = 'rgba(215,232,255,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 10, y + s - 26); g.lineTo(x + s - 10, y + s - 26); g.moveTo(x + 10, y + s - 30); g.lineTo(x + 10, y + s - 22); g.moveTo(x + s - 10, y + s - 30); g.lineTo(x + s - 10, y + s - 22); g.stroke();
      g.fillStyle = '#d7e8ff'; g.font = '500 10px "Space Grotesk",monospace'; g.fillText('W ' + (0.6 + rnd(i) * .3).toFixed(2), x + 8, y + s - 10); g.fillText('H 1.00', x + s - 48, y + 16);
    }
  }
  var dirty = true, hover = -1;
  function cellAt(px, py) { var cx = Math.floor((px - X0) / S), cy = Math.floor((py - Y0) / S); return cx >= 0 && cx < 2 && cy >= 0 && cy < 2 ? cy * 2 + cx : -1; }
  function next(i) { var cl = cells[i]; if (cl.tw) cl.tw.kill(); cl.from = cl.craft; cl.craft = (cl.craft + 1) % CRAFTS.length; cl.wipe = 0; cl.tw = gsap.to(cl, { wipe: 1, duration: .55, ease: 'power3.inOut', onUpdate: function () { dirty = true; } }); label.textContent = cells.map(function (q) { return CRAFTS[q.craft]; }).join(', '); }
  addEventListener('pointermove', function (e) { var i = cellAt(e.clientX, e.clientY); if (i !== hover) { hover = i; if (i >= 0) next(i); } dirty = true; }, { passive: true });
  c.addEventListener('pointerdown', function (e) { var i = cellAt(e.clientX, e.clientY); if (i >= 0) next(i); });
  function frame() {
    if (dirty) {
      dirty = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      cells.forEach(function (cl, i) {
        var x = X0 + (i % 2) * S, y = Y0 + Math.floor(i / 2) * S;
        if (cl.wipe < 1) { craft(cl.from, cl, x, y, S, i); g.save(); g.beginPath(); g.rect(x, y, S * cl.wipe, S); g.clip(); craft(cl.craft, cl, x, y, S, i); g.restore(); g.fillStyle = '#f2efe9'; g.fillRect(x + S * cl.wipe - 1, y, 2, S); }
        else craft(cl.craft, cl, x, y, S, i);
      });
      // a small cursor arrow on the "paths" letter, as if someone were editing it
      cells.forEach(function (cl, i) { if (cl.craft === 1 && cl.pts.length > 3) { var p = cl.pts[2], x = X0 + (i % 2) * S + p[0] / dpr + S * .12 + 6, y = Y0 + Math.floor(i / 2) * S + p[1] / dpr + S * .03 + 4; g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y + 22); g.lineTo(x + 9, y + 16); g.lineTo(x + 17, y + 17); g.closePath(); g.fill(); g.stroke(); } });
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', layout);
  DEMO.fonts().then(function () { layout(); requestAnimationFrame(frame); });
})();
