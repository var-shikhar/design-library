// Dial spiral: a spiral of measuring dials on lab paper, each a circle with ticks and a needle, shrinking into a
// vanishing point with faint rays running out from it. The spiral is self-similar, so scrolling dives along it
// for as long as you like: dials grow and slide outward, new ones come out of the centre, and a wave of readings
// runs down the needles. The dial passing the reading size is the current field, named beside it and in the list.
// Point anywhere and the needles near the pointer turn to face it, like compasses; click to line every needle
// up along the spiral, click again to free them. Our own code; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('dials'), g = cv.getContext('2d');
  var BG = T ? T.bg : '#eeebe3', INK = T ? T.fg : '#16181d', ACC = T ? T.acc : '#ff4a1c';
  if (T) { document.body.style.background = T.bg; document.body.style.color = T.fg; }
  var FIELDS = ['Soil', 'Tides', 'Orbits', 'Alloys', 'Weather', 'Batteries', 'Forests', 'Acoustics', 'Optics', 'Rivers', 'Cities', 'Glaciers'];
  var list = document.getElementById('fields');
  FIELDS.forEach(function (f, i) { var li = document.createElement('li'); li.innerHTML = '<span>' + f + '</span><b>' + (i < 9 ? '0' : '') + (i + 1) + '</b>'; list.appendChild(li); });
  var lis = [].slice.call(list.children), readK = document.getElementById('readk'), readN = document.getElementById('readn'), readM = document.getElementById('readm');

  var D = .5, G = 1.16, LG = Math.log(G);
  var Q = .92 * Math.sqrt(1 + G * G - 2 * G * Math.cos(D)) / (1 + G); // dial radius per unit of distance from the centre
  var kRead0 = 0;
  var vs = DEMO.vscroll({ max: 12, wheel: .00018, touch: .0009, ease: reduce ? 1 : .08 });
  var W, H, M, cx, cy, DIAG, paper = document.createElement('canvas'), pg = paper.getContext('2d');
  function hexA(h, a) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function resize() {
    var dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; M = Math.min(W, H); DIAG = Math.hypot(W, H);
    kRead0 = Math.round(Math.log(M * .085 / Q) / LG);
    cx = W > 760 ? W * .64 : W * .5; cy = W > 760 ? H * .5 : H * .38;
    paper.width = cv.width; paper.height = cv.height; pg.setTransform(dpr, 0, 0, dpr, 0, 0);
    pg.fillStyle = BG; pg.fillRect(0, 0, W, H);
    pg.strokeStyle = hexA(INK, .045); pg.lineWidth = 1;
    for (var x = (cx % 32); x < W; x += 32) { pg.beginPath(); pg.moveTo(x + .5, 0); pg.lineTo(x + .5, H); pg.stroke(); }
    for (var y = (cy % 32); y < H; y += 32) { pg.beginPath(); pg.moveTo(0, y + .5); pg.lineTo(W, y + .5); pg.stroke(); }
  }
  addEventListener('resize', resize); resize();

  var align = 0, alignT = 0, down = null;
  addEventListener('pointerdown', function (e) { if (e.button === 0) down = { x: e.clientX, y: e.clientY }; });
  addEventListener('pointerup', function (e) { if (down && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) < 8) toggle(); down = null; });
  addEventListener('keydown', function (e) { if (e.key === 'Enter') toggle(); });
  function toggle() { alignT = alignT ? 0 : 1; readM.textContent = alignT ? 'Needles lined up' : 'Needles free'; }
  var seen = false; addEventListener('pointermove', function () { seen = true; }, { passive: true });

  function frame() {
    var z = vs.cur, P = DEMO.pointer, px = P.sx, py = P.sy;
    align += (alignT - align) * (reduce ? 1 : .09); if (Math.abs(alignT - align) < .002) align = alignT;
    g.drawImage(paper, 0, 0, W, H);
    // rays from the vanishing point
    g.strokeStyle = hexA(INK, .08); g.lineWidth = 1;
    for (var i = 0; i < 18; i++) { var ra = i / 18 * Math.PI * 2 + z * D * .25; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ra) * DIAG, cy + Math.sin(ra) * DIAG); g.stroke(); }
    // the spiral's own path
    var uMin = Math.log(1.2 / Q) / LG, uMax = Math.log(DIAG * 1.1 / Q) / LG;
    g.strokeStyle = hexA(INK, .14); g.beginPath();
    for (var u = uMin; u <= uMax + 4; u += .2) { var rr = Math.pow(G, u), aa = u * D; var X = cx + Math.cos(aa) * rr, Y = cy + Math.sin(aa) * rr; if (u === uMin) g.moveTo(X, Y); else g.lineTo(X, Y); }
    g.stroke();
    // dials
    var rRead = M * .085, uRead = Math.log(rRead / Q) / LG, kRead = Math.round(uRead - z), readVal = 0, readPos = null;
    var k0 = Math.floor(uMin - z), k1 = Math.ceil(uMax - z);
    for (var k = k0; k <= k1; k++) {
      var uu = k + z, rho = Math.pow(G, uu), a = uu * D, r = rho * Q;
      if (r < 1.1) continue;
      var dx = cx + Math.cos(a) * rho, dy = cy + Math.sin(a) * rho;
      if (dx + r < 0 || dx - r > W || dy + r < 0 || dy - r > H) continue;
      var on = k === kRead, f = (((kRead0 - k) % 12) + 12) % 12;
      var ink = on ? ACC : INK, al = Math.min(1, .25 + r / 60);
      g.strokeStyle = hexA(ink, on ? 1 : al * .75); g.lineWidth = on ? 1.6 : (r > 80 ? 1.2 : 1);
      g.beginPath(); g.arc(dx, dy, r, 0, Math.PI * 2); g.stroke();
      if (r > 22) {
        var n = r > 90 ? 48 : r > 45 ? 24 : 12, tl = Math.max(3, r * .07);
        g.strokeStyle = hexA(ink, (on ? .8 : .45) * al); g.lineWidth = 1; g.beginPath();
        for (var t = 0; t < n; t++) { var ta = t / n * Math.PI * 2, big = t % (n / 4) === 0, l2 = big ? tl * 1.9 : tl; g.moveTo(dx + Math.cos(ta) * r, dy + Math.sin(ta) * r); g.lineTo(dx + Math.cos(ta) * (r - l2), dy + Math.sin(ta) * (r - l2)); }
        g.stroke();
      }
      // the needle: a wave down the spiral, turned towards the pointer near it, or lined up along the spiral
      var wv = a + Math.PI / 2 + Math.sin(k * .9 + z * 2.4) * 1.15;
      var vx = Math.cos(wv), vy = Math.sin(wv);
      if (seen) { var pdx = px - dx, pdy = py - dy, pd = Math.hypot(pdx, pdy) || 1, w = Math.exp(-pd / (r * 3 + 170)) * 2.2; vx += pdx / pd * w; vy += pdy / pd * w; }
      var vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
      var ox = Math.cos(a), oy = Math.sin(a); vx += (ox - vx) * align; vy += (oy - vy) * align; vl = Math.hypot(vx, vy) || 1; vx /= vl; vy /= vl;
      var nl = r * .86;
      g.strokeStyle = hexA(ink, on ? 1 : Math.min(1, al * 1.1)); g.lineWidth = on ? 1.8 : (r > 60 ? 1.3 : 1);
      g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx + vx * nl, dy + vy * nl); g.stroke();
      if (r > 5) { g.fillStyle = hexA(ink, on ? 1 : al); g.beginPath(); g.arc(dx + vx * nl, dy + vy * nl, Math.min(3.2, 1 + r * .03), 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(dx, dy, Math.min(2.6, .8 + r * .02), 0, Math.PI * 2); g.fill(); }
      if (r > 18 && !on) { g.fillStyle = hexA(INK, .42 * al); g.font = '500 10px "Space Grotesk",monospace'; g.textAlign = 'center'; g.fillText((f < 9 ? '0' : '') + (f + 1), dx + ox * (r + 13), dy + oy * (r + 13) + 3); }
      if (on) { readVal = ((Math.atan2(vy, vx) - a) / (Math.PI * 2) % 1 + 1) % 1; readPos = { x: dx, y: dy, r: r, f: f, ox: ox, oy: oy }; }
    }
    if (readPos) {
      var lx = readPos.x + readPos.ox * (readPos.r + 18), ly = readPos.y + readPos.oy * (readPos.r + 18), right = (readPos.ox >= -.2 && lx + 170 < W) || lx - 170 < 0;
      g.strokeStyle = hexA(ACC, .9); g.lineWidth = 1; g.beginPath(); g.moveTo(readPos.x + readPos.ox * readPos.r, readPos.y + readPos.oy * readPos.r); g.lineTo(lx, ly); g.lineTo(lx + (right ? 26 : -26), ly); g.stroke();
      g.fillStyle = ACC; g.font = '500 11px "Space Grotesk",monospace'; g.textAlign = right ? 'left' : 'right';
      var label = ((readPos.f < 9 ? '0' : '') + (readPos.f + 1)) + '  ' + FIELDS[readPos.f].toUpperCase();
      g.fillText(label, lx + (right ? 32 : -32), ly + 4);
      lis.forEach(function (li, i) { li.classList.toggle('on', i === readPos.f); });
      readK.textContent = 'Field ' + ((readPos.f < 9 ? '0' : '') + (readPos.f + 1)) + ' / 12 · ' + FIELDS[readPos.f];
      readN.textContent = readVal.toFixed(3);
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () { requestAnimationFrame(frame); });
})();
