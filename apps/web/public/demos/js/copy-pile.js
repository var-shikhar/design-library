// Copy-shop pile: a band of black-and-white photocopied collage (big halftone words, stars, arrows, scribbles,
// torn scraps) under a bold italic statement, with full-colour instant prints pinned on top. Each scroll step
// pins the next print: it flies in, turns, lands with a little bounce and a strip of masking tape slaps on.
// Scrolling back lifts the newest print off again. Drag any print to move it; it lifts while you hold it.
// The colour of the prints against the grey copy is the point: the eye goes straight to the people and moments.
// Everything is drawn by our own code; nothing moves until you do.
(function () {
  var reduce = DEMO.reduce;
  var band = document.getElementById('band'), wall = document.getElementById('wall'), wg = wall.getContext('2d'), pileEl = document.getElementById('pile'), countEl = document.getElementById('countn');
  pileEl.setAttribute('data-v-keep', '');
  var N = 8;
  var CAPS = ['kick-off, monday', 'the desk, 9 am', 'first plant', 'launch night', 'year one', 'ride to work', 'off-site', 'the big map'];
  var SPOTS = [[.2, .42, -7], [.47, .58, 5], [.75, .4, -4], [.33, .7, 9], [.62, .3, -10], [.88, .66, 6], [.1, .72, 11], [.55, .76, -3]];

  // ---- a tiny seeded random so the collage is the same every time
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---- the photocopied collage
  function collage(W, H) {
    var dpr = DEMO.fitCanvas(wall, wg), g = wg; seed = 7;
    g.fillStyle = '#efede7'; g.fillRect(0, 0, W, H);
    // torn grey scraps
    for (var i = 0; i < 9; i++) {
      g.save(); g.translate(rnd() * W, rnd() * H); g.rotate((rnd() - .5) * .6);
      var w = 120 + rnd() * 260, h = 80 + rnd() * 160; g.fillStyle = 'rgba(0,0,0,' + (.08 + rnd() * .16) + ')';
      g.beginPath(); g.moveTo(-w / 2, -h / 2); for (var e = 0; e <= 10; e++) g.lineTo(-w / 2 + w * e / 10, -h / 2 + (rnd() - .5) * 8); g.lineTo(w / 2, h / 2); for (e = 10; e >= 0; e--) g.lineTo(-w / 2 + w * e / 10, h / 2 + (rnd() - .5) * 8); g.closePath(); g.fill();
      g.restore();
    }
    // halftone discs
    for (i = 0; i < 3; i++) {
      var hx = rnd() * W, hy = rnd() * H, hr = 90 + rnd() * 140;
      g.fillStyle = '#111';
      for (var y = -hr; y < hr; y += 9) for (var x = -hr; x < hr; x += 9) { var d = Math.hypot(x, y) / hr; if (d > 1) continue; var s = (1 - d) * 4.4 + .3; g.beginPath(); g.arc(hx + x, hy + y, s, 0, Math.PI * 2); g.fill(); }
    }
    // big copied words, some cut off by the edges
    var WORDS = ['MAKE', 'LOREM', 'THINK', 'IPSUM', 'NOW!', 'DRAFT', 'YES', 'PIN IT'];
    for (i = 0; i < WORDS.length; i++) {
      g.save(); g.translate(rnd() * W, rnd() * H); g.rotate((rnd() - .5) * .5);
      var size = 70 + rnd() * 120; g.font = 'italic 800 ' + size + 'px "Inter Tight",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (rnd() > .45) { g.fillStyle = '#111'; g.fillText(WORDS[i], 0, 0); } else { g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeText(WORDS[i], 0, 0); }
      g.restore();
    }
    // stars and arrows
    for (i = 0; i < 6; i++) {
      g.save(); g.translate(rnd() * W, rnd() * H); g.rotate(rnd() * 6); var R = 30 + rnd() * 50, pts = 8 + (rnd() * 6 | 0);
      g.beginPath(); for (var k = 0; k < pts * 2; k++) { var rr = k % 2 ? R * .45 : R, a = k / (pts * 2) * Math.PI * 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath();
      if (i % 2) { g.fillStyle = '#111'; g.fill(); } else { g.strokeStyle = '#111'; g.lineWidth = 2.5; g.stroke(); }
      g.restore();
    }
    for (i = 0; i < 4; i++) {
      g.save(); g.translate(rnd() * W, rnd() * H); g.rotate(rnd() * 6); var L = 80 + rnd() * 90;
      g.strokeStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -L * .25, L / 2, 0); g.stroke();
      g.beginPath(); g.moveTo(L / 2 - 22, -16); g.lineTo(L / 2, 0); g.lineTo(L / 2 - 26, 12); g.stroke();
      g.restore();
    }
    // marker scribbles
    g.strokeStyle = '#111'; g.lineWidth = 2; g.lineCap = 'round';
    for (i = 0; i < 7; i++) { var sx = rnd() * W, sy = rnd() * H; g.beginPath(); g.moveTo(sx, sy); for (k = 0; k < 6; k++) { sx += (rnd() - .5) * 120; sy += (rnd() - .5) * 70; g.quadraticCurveTo(sx + (rnd() - .5) * 60, sy + (rnd() - .5) * 60, sx, sy); } g.stroke(); }
    // copier grain and streaks: speckles and pale bands
    var img = g.getImageData(0, 0, wall.width, wall.height), px = img.data;
    for (var p = 0; p < px.length; p += 4) {
      var v = px[p], n = (rnd() - .5) * 46; v = v < 128 ? Math.max(0, v - 30 + n) : Math.min(255, v + n * .6); if (rnd() < .004) v = 20;
      px[p] = px[p + 1] = px[p + 2] = v;
    }
    g.putImageData(img, 0, 0);
    for (i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,' + (.08 + rnd() * .12) + ')'; g.fillRect(0, rnd() * H, W, 6 + rnd() * 26); }
  }

  // ---- the prints: our own little colour scenes
  function scene(i, c) {
    var g = c.getContext('2d'), S = c.width; g.save(); g.scale(S / 100, S / 100);
    function rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    function circ(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    function lin(c0, c1) { var gr = g.createLinearGradient(0, 0, 0, 100); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; }
    if (i === 0) { // sea at sunset with a sail
      rect(0, 0, 100, 62, lin('#ff7a59', '#ffd27a')); circ(64, 52, 14, '#fff1c9'); rect(0, 58, 100, 42, '#2b5d8a');
      for (var k = 0; k < 6; k++) rect(20 + k * 9, 62 + k * 5, 40 - k * 4, 1.6, 'rgba(255,230,180,.6)');
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(26, 30); g.lineTo(26, 56); g.lineTo(42, 56); g.closePath(); g.fill(); rect(20, 56, 26, 4, '#1b2733');
    } else if (i === 1) { // a desk with a lamp, laptop and mug
      rect(0, 0, 100, 100, '#2f8f86'); rect(0, 68, 100, 32, '#a8683b'); rect(0, 68, 100, 3, '#7c4a27');
      rect(30, 44, 36, 22, '#d9dde3'); rect(33, 47, 30, 16, '#1d2a3a'); rect(24, 66, 48, 3, '#b9bec6');
      g.strokeStyle = '#ffd24d'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 68); g.lineTo(84, 40); g.lineTo(72, 30); g.stroke(); circ(70, 31, 6, '#ffd24d'); circ(70, 36, 9, 'rgba(255,240,170,.25)');
      rect(12, 58, 9, 10, '#f2efe8'); g.strokeStyle = '#f2efe8'; g.lineWidth = 2; g.beginPath(); g.arc(22, 63, 3, -1.4, 1.4); g.stroke();
    } else if (i === 2) { // a plant on a sunny window sill
      rect(0, 0, 100, 100, '#f4e3c3'); rect(16, 10, 68, 60, '#8fd0f0'); rect(16, 38, 68, 3, '#f4e3c3'); rect(48, 10, 3, 60, '#f4e3c3'); rect(10, 70, 80, 6, '#e3c99a');
      g.fillStyle = '#c4653c'; g.beginPath(); g.moveTo(38, 70); g.lineTo(62, 70); g.lineTo(58, 90); g.lineTo(42, 90); g.closePath(); g.fill();
      g.fillStyle = '#3f9a52'; for (k = 0; k < 7; k++) { g.save(); g.translate(50, 68); g.rotate(-1.3 + k * .43); g.beginPath(); g.ellipse(0, -16, 5, 15, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    } else if (i === 3) { // a city at night
      rect(0, 0, 100, 100, lin('#141a3d', '#3b2f6b')); circ(78, 18, 8, '#fff4cf');
      var bx = [[4, 40, 16], [22, 30, 14], [38, 50, 12], [52, 22, 16], [70, 44, 12], [84, 34, 14]];
      bx.forEach(function (b, j) { rect(b[0], b[1], b[2], 100 - b[1], j % 2 ? '#0d1128' : '#1a1f45'); for (var yy = b[1] + 4; yy < 96; yy += 6) for (var xx = b[0] + 2; xx < b[0] + b[2] - 2; xx += 4) if (((xx * 7 + yy * 13 + j) % 5) < 2) rect(xx, yy, 2, 3, '#ffd45c'); });
    } else if (i === 4) { // a birthday cake
      rect(0, 0, 100, 100, '#ffb3c7'); rect(0, 78, 100, 22, '#ffe2ea'); rect(24, 50, 52, 28, '#fff6ef'); rect(24, 50, 52, 7, '#ff6f91'); rect(30, 36, 40, 14, '#fff6ef'); rect(30, 36, 40, 5, '#ff6f91');
      for (k = 0; k < 4; k++) { rect(36 + k * 9, 24, 2.5, 12, '#5bc0eb'); circ(37.2 + k * 9, 21, 2.4, '#ffcf3d'); }
    } else if (i === 5) { // a bike against a yellow wall
      rect(0, 0, 100, 100, '#ffd23f'); rect(0, 80, 100, 20, '#c9a227');
      g.strokeStyle = '#151515'; g.lineWidth = 2.5; circ(28, 66, 15, 'rgba(0,0,0,0)'); g.beginPath(); g.arc(28, 66, 15, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(74, 66, 15, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#e63946'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(28, 66); g.lineTo(46, 46); g.lineTo(66, 46); g.lineTo(74, 66); g.moveTo(46, 46); g.lineTo(52, 66); g.lineTo(28, 66); g.moveTo(52, 66); g.lineTo(66, 46); g.stroke();
      g.strokeStyle = '#151515'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(42, 42); g.lineTo(50, 42); g.moveTo(66, 46); g.lineTo(68, 36); g.lineTo(74, 36); g.stroke();
    } else if (i === 6) { // mountains over a lake
      rect(0, 0, 100, 60, lin('#9ad1ff', '#e6f4ff'));
      g.fillStyle = '#4a6fa5'; g.beginPath(); g.moveTo(0, 60); g.lineTo(26, 22); g.lineTo(48, 60); g.fill(); g.fillStyle = '#2f4d7a'; g.beginPath(); g.moveTo(30, 60); g.lineTo(62, 14); g.lineTo(100, 60); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(56, 23); g.lineTo(62, 14); g.lineTo(68, 23); g.fill();
      rect(0, 60, 100, 40, '#3b7ea1'); g.globalAlpha = .35; g.fillStyle = '#2f4d7a'; g.beginPath(); g.moveTo(30, 60); g.lineTo(62, 98); g.lineTo(100, 60); g.fill(); g.globalAlpha = 1;
    } else { // a wall of sticky notes
      rect(0, 0, 100, 100, '#eef1f4'); var cols = ['#ffd23f', '#ff8fab', '#7bdff2', '#b2f7a6', '#ffb86b'];
      for (k = 0; k < 12; k++) { var x0 = 8 + (k % 4) * 22, y0 = 10 + (k / 4 | 0) * 28; g.save(); g.translate(x0 + 8, y0 + 8); g.rotate(((k * 37) % 9 - 4) * .03); rect(-8, -8, 17, 17, cols[k % 5]); rect(-6, -3, 11, 1.4, 'rgba(0,0,0,.25)'); rect(-6, 1, 8, 1.4, 'rgba(0,0,0,.25)'); g.restore(); }
      g.strokeStyle = '#e63946'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(20, 30); g.quadraticCurveTo(50, 50, 72, 62); g.stroke();
    }
    // a soft vignette and film grain, so it reads as a print
    var vg = g.createRadialGradient(50, 50, 30, 50, 50, 75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,20,0,.32)'); g.fillStyle = vg; g.fillRect(0, 0, 100, 100);
    g.restore();
    var im = g.getImageData(0, 0, S, S), d = im.data; seed = 101 + i * 13;
    for (var p = 0; p < d.length; p += 4) { var n = (rnd() - .5) * 22; d[p] += n; d[p + 1] += n; d[p + 2] += n; }
    g.putImageData(im, 0, 0);
  }

  var prints = [];
  for (var i = 0; i < N; i++) {
    var el = document.createElement('div'); el.className = 'print';
    var c = document.createElement('canvas'); c.width = c.height = 240; scene(i, c);
    var cap = document.createElement('p'); cap.textContent = CAPS[i];
    var tp = document.createElement('i'); tp.className = 'tape';
    el.appendChild(c); el.appendChild(cap); el.appendChild(tp); pileEl.appendChild(el);
    prints.push({ el: el, tape: tp, d: 0, fx: SPOTS[i][0], fy: SPOTS[i][1], rot: SPOTS[i][2], z: i, from: (i % 2 ? 1 : -1) });
  }

  var W, H, BW, BH, PW, top0;
  function resize() {
    W = innerWidth; H = innerHeight; top0 = Math.round(H * (W < 700 ? .38 : .33));
    band.style.top = top0 + 'px'; band.style.bottom = '52px';
    BW = band.clientWidth; BH = band.clientHeight; collage(BW, BH);
    PW = Math.round(Math.min(BW * .17, BH * .46, 240));
    pileEl.style.setProperty('--pw', PW + 'px'); prints.forEach(function (p) { p.el.style.width = PW + 'px'; });
  }
  addEventListener('resize', resize); resize();

  var vs = DEMO.vscroll({ max: N, wheel: .00028, touch: .0012, ease: reduce ? 1 : .14 });
  vs.target = vs.cur = 2;
  prints[0].d = prints[1].d = 1;
  var zTop = N, drag = null;
  pileEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.print'); if (!el) return; var p = prints.find(function (q) { return q.el === el; }); if (!p || p.d < .99) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    drag = { p: p, x: e.clientX, y: e.clientY, fx: p.fx, fy: p.fy }; p.z = ++zTop; el.classList.add('lift');
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return; var p = drag.p;
    p.fx = Math.max(.04, Math.min(.96, drag.fx + (e.clientX - drag.x) / BW)); p.fy = Math.max(PW * .5 / BH, Math.min(1 - PW * .4 / BH, drag.fy + (e.clientY - drag.y) / BH));
    p.tilt = Math.max(-8, Math.min(8, (e.movementX || 0) * .6));
  });
  addEventListener('pointerup', function () { if (drag) { drag.p.el.classList.remove('lift'); drag.p.tilt = 0; drag = null; } });

  function backOut(t) { var s = 1.5; t -= 1; return t * t * ((s + 1) * t + s) + 1; }
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var count = Math.max(0, Math.min(N, Math.round(vs.cur)));
    countEl.textContent = '0' + count + ' / 0' + N;
    prints.forEach(function (p, i) {
      var want = i < count ? 1 : 0;
      if (p.d !== want) { var step = dt / (reduce ? .001 : (want ? .75 : .45)); p.d = want ? Math.min(1, p.d + step) : Math.max(0, p.d - step); }
      if (want && p.d === 1 && p.z < i) p.z = i;
      var e = want ? backOut(p.d) : p.d * p.d, tx = p.fx * BW - PW / 2, ty = p.fy * BH - PW * .6;
      var sx = tx + p.from * BW * .35, sy = BH + PW * .4, sr = p.rot + p.from * 38;
      var x = sx + (tx - sx) * e, y = sy + (ty - sy) * e, r = sr + (p.rot - sr) * e + (p.tilt || 0), sc = 1.18 - .18 * Math.min(1, e);
      if (drag && drag.p === p) sc = 1.06;
      p.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      p.el.style.zIndex = p.z; p.el.style.visibility = p.d > 0 ? 'visible' : 'hidden';
      var tk = Math.max(0, Math.min(1, (p.d - .82) / .18)); // the tape slaps on at the end of the landing
      p.tape.style.opacity = tk; p.tape.style.transform = 'rotate(' + (-p.rot * .6 + (i % 3 - 1) * 4) + 'deg) scale(' + (1.5 - .5 * tk).toFixed(3) + ')';
    });
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['italic 800 40px "Inter Tight"', 'italic 400 20px "Instrument Serif"']).then(function () { resize(); requestAnimationFrame(frame); });
})();
