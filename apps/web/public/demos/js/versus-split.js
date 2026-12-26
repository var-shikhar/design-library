// Versus split: one picture card cut on a diagonal into two versions of the same Saturday: an evening of chores
// (a dripping tap, a toolbox, a clock running late) and a day off (sun, garden, a deck chair). Drag the round VS
// seal, or scroll, to slide the cut: the sun climbs, the clock winds back, the chores on the list tick off one by
// one and the hours-back number rolls up. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var card = document.getElementById('card'), cv = document.getElementById('scene'), g = cv.getContext('2d');
  var seal = document.getElementById('seal'), tagA = document.getElementById('tagA'), tagB = document.getElementById('tagB');
  var items = [].slice.call(document.querySelectorAll('#list li')), numEl = document.getElementById('num'), sticker = document.getElementById('sticker');
  var W = 0, H = 0, p = .2, target = .2, drag = false, dirty = true;
  var MIN = .06, MAX = .94;

  // ---- rolling two-digit number
  var reels = [];
  for (var r = 0; r < 2; r++) { var s = document.createElement('span'), h = ''; for (var d = 0; d <= 9; d++) h += '<i>' + d + '</i>'; s.innerHTML = h; numEl.appendChild(s); reels.push(s); }
  var shownHours = -1;
  function setHours(n) {
    if (n === shownHours) return; shownHours = n;
    var t = Math.floor(n / 10), o = n % 10;
    reels[0].style.transform = 'translateY(' + (-t) + 'em)'; reels[1].style.transform = 'translateY(' + (-o) + 'em)';
    if (reduce) reels.forEach(function (x) { x.style.transition = 'none'; });
  }

  // ---- scalloped sticker with words around the edge (our own words)
  (function () {
    var ns = 'http://www.w3.org/2000/svg', bumps = 22, pts = [];
    for (var i = 0; i <= bumps * 8; i++) { var a = i / (bumps * 8) * Math.PI * 2, rr = 92 + 6 * Math.cos(a * bumps); pts.push((100 + Math.cos(a) * rr).toFixed(1) + ',' + (100 + Math.sin(a) * rr).toFixed(1)); }
    var fill = T ? T.acc : '#f8d27a', ink = T ? (T.mode === 'dark' ? T.bg : T.fg) : '#1b1712';
    sticker.innerHTML = '<defs><path id="ring" d="M100,100 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0"/></defs>' +
      '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"/>' +
      '<text font-family="Space Grotesk, monospace" font-size="17" letter-spacing="3.2" fill="' + ink + '"><textPath href="#ring">SATURDAY · SORTED · LOREM HOME · </textPath></text>' +
      '<text x="100" y="112" text-anchor="middle" font-family="Fraunces, serif" font-style="italic" font-size="34" fill="' + ink + '">yours</text>';
    void ns;
  })();

  // ---- drawing helpers
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lin(y0, y1, stops) { var gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s, i) { gr.addColorStop(i / (stops.length - 1), s); }); return gr; }

  // The evening of chores: a cool kitchen corner.
  function fixing(w, h, k, t) {
    var floor = h * .78;
    g.fillStyle = lin(0, floor, ['#1d2a40', '#2d4060']); g.fillRect(0, 0, w, floor);
    g.strokeStyle = 'rgba(190,210,240,.08)'; g.lineWidth = 1; var ts = h * .07;
    for (var x = 0; x < w; x += ts) { g.beginPath(); g.moveTo(x, h * .3); g.lineTo(x, h * .56); g.stroke(); }
    for (var y = h * .3; y <= h * .56; y += ts) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = lin(floor, h, ['#16202f', '#0f1622']); g.fillRect(0, floor, w, h - floor);
    // hanging lamp and its cone
    var lx = w * .58; g.strokeStyle = '#0d1420'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, h * .12); g.stroke();
    g.fillStyle = '#e8b45a'; g.beginPath(); g.moveTo(lx - h * .05, h * .16); g.lineTo(lx + h * .05, h * .16); g.lineTo(lx + h * .025, h * .11); g.lineTo(lx - h * .025, h * .11); g.closePath(); g.fill();
    var cone = g.createLinearGradient(0, h * .16, 0, floor); cone.addColorStop(0, 'rgba(255,214,140,.32)'); cone.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(lx - h * .05, h * .16); g.lineTo(lx + h * .05, h * .16); g.lineTo(lx + h * .34, floor); g.lineTo(lx - h * .34, floor); g.closePath(); g.fill();
    // wall clock: the hands wind back as the cut moves
    var cx = w * .2, cy = h * .17, cr = h * .075;
    g.fillStyle = '#e9e4da'; g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill(); g.strokeStyle = '#0d1420'; g.lineWidth = 3; g.stroke();
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * cr * .78, cy + Math.sin(a) * cr * .78); g.lineTo(cx + Math.cos(a) * cr * .9, cy + Math.sin(a) * cr * .9); g.lineWidth = 1.5; g.stroke(); }
    var mins = 40 - k * 640, hr = (21 + mins / 60) / 12 * Math.PI * 2 - Math.PI / 2, mn = mins / 60 * Math.PI * 2 - Math.PI / 2;
    g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(hr) * cr * .48, cy + Math.sin(hr) * cr * .48); g.stroke();
    g.lineWidth = 2; g.strokeStyle = '#d6452a'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(mn) * cr * .72, cy + Math.sin(mn) * cr * .72); g.stroke();
    // sticky notes
    [['#f7d46b', -.08, 'tap!'], ['#f29a7a', .1, 'boiler?']].forEach(function (n, j) {
      g.save(); g.translate(w * (.3 + j * .085), h * .14 + j * h * .04); g.rotate(n[1]); g.fillStyle = n[0]; g.fillRect(-h * .04, -h * .04, h * .08, h * .08);
      g.fillStyle = 'rgba(20,20,30,.75)'; g.font = 'italic ' + Math.round(h * .022) + 'px Fraunces,serif'; g.textAlign = 'center'; g.fillText(n[2], 0, h * .008); g.restore();
    });
    // counter, sink and an open cabinet
    var top = h * .56, cl = w * .24, crt = w * .92;
    g.fillStyle = '#c9ced6'; g.fillRect(cl - 10, top - h * .02, crt - cl + 20, h * .03);
    g.fillStyle = '#3a4a63'; g.fillRect(cl, top + h * .01, crt - cl, floor - top - h * .01);
    g.fillStyle = '#121a28'; g.fillRect(cl + (crt - cl) * .3, top + h * .03, (crt - cl) * .4, floor - top - h * .05);
    g.fillStyle = '#4a5b76'; g.save(); g.translate(cl + (crt - cl) * .3, top + h * .03); g.transform(1, .12, 0, 1, 0, 0); g.fillRect(-(crt - cl) * .12, 0, (crt - cl) * .12, floor - top - h * .08); g.restore();
    g.save(); g.translate(cl + (crt - cl) * .7, top + h * .03); g.transform(1, -.12, 0, 1, 0, 0); g.fillStyle = '#4a5b76'; g.fillRect(0, (crt - cl) * .02, (crt - cl) * .12, floor - top - h * .08); g.restore();
    // the pipe under the sink, with a bucket
    var px = cl + (crt - cl) * .5; g.strokeStyle = '#8b97a8'; g.lineWidth = h * .018; g.beginPath(); g.moveTo(px, top + h * .03); g.lineTo(px, top + h * .09); g.arc(px + h * .03, top + h * .09, h * .03, Math.PI, 0, true); g.lineTo(px + h * .06, top + h * .05); g.stroke();
    g.fillStyle = '#6f8fb0'; g.beginPath(); g.moveTo(px - h * .05, floor - h * .1); g.lineTo(px + h * .05, floor - h * .1); g.lineTo(px + h * .04, floor - h * .025); g.lineTo(px - h * .04, floor - h * .025); g.closePath(); g.fill();
    // tap and the drip (falls only while you interact: the drip clock is input time)
    var tx = cl + (crt - cl) * .5; g.strokeStyle = '#c3cad4'; g.lineWidth = h * .014; g.beginPath(); g.moveTo(tx - h * .05, top - h * .02); g.lineTo(tx - h * .05, top - h * .09); g.quadraticCurveTo(tx - h * .05, top - h * .12, tx - h * .015, top - h * .12); g.lineTo(tx, top - h * .1); g.stroke();
    var ph = (t / 900) % 1, dy = top - h * .095 + ph * ph * h * .085;
    g.fillStyle = 'rgba(150,200,255,' + (1 - ph * .6).toFixed(2) + ')'; g.beginPath(); g.ellipse(tx, dy, h * .006, h * .01, 0, 0, 7); g.fill();
    // floor puddle, toolbox, wrench
    g.fillStyle = 'rgba(120,170,230,.28)'; g.beginPath(); g.ellipse(px, floor + h * .06, w * .12, h * .025, 0, 0, 7); g.fill();
    var bx = w * .1, by = floor + h * .02; g.fillStyle = '#b5432c'; rr(bx, by, h * .2, h * .1, 6); g.fill(); g.fillStyle = '#8e3222'; g.fillRect(bx, by + h * .03, h * .2, h * .012);
    g.strokeStyle = '#8e3222'; g.lineWidth = h * .012; g.beginPath(); g.moveTo(bx + h * .06, by); g.lineTo(bx + h * .06, by - h * .03); g.lineTo(bx + h * .14, by - h * .03); g.lineTo(bx + h * .14, by); g.stroke();
    g.save(); g.translate(w * .74, floor + h * .12); g.rotate(-.35); g.fillStyle = '#9aa4b2'; rr(-h * .1, -h * .008, h * .2, h * .016, 4); g.fill();
    g.beginPath(); g.arc(h * .11, 0, h * .024, .7, Math.PI * 2 - .7); g.lineTo(h * .1, 0); g.closePath(); g.fill(); g.restore();
  }

  // The day off: a sunny garden with a deck chair.
  function living(w, h, k) {
    var ground = h * .66;
    g.fillStyle = lin(0, ground, ['#ffc883', '#ffe2b4', '#fff1d8']); g.fillRect(0, 0, w, ground);
    var sx = w * .3, sy = h * (.5 - k * .36), sr = h * .09;
    g.save(); g.translate(sx, sy); g.rotate(k * 2.2); g.strokeStyle = 'rgba(255,170,60,.55)'; g.lineWidth = h * .008; g.lineCap = 'round';
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * sr * 1.3, Math.sin(a) * sr * 1.3); g.lineTo(Math.cos(a) * sr * 1.65, Math.sin(a) * sr * 1.65); g.stroke(); }
    g.restore(); g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    g.fillStyle = '#ffb867'; g.beginPath(); g.moveTo(0, ground); g.quadraticCurveTo(w * .25, h * .5, w * .55, ground - h * .03); g.quadraticCurveTo(w * .8, h * .52, w, ground - h * .05); g.lineTo(w, ground); g.closePath(); g.fill();
    // fence
    g.fillStyle = '#fff7ea'; var fw = h * .035;
    for (var x = -fw; x < w + fw; x += fw * 1.7) { g.beginPath(); g.moveTo(x, ground); g.lineTo(x, ground - h * .12); g.lineTo(x + fw / 2, ground - h * .145); g.lineTo(x + fw, ground - h * .12); g.lineTo(x + fw, ground); g.closePath(); g.fill(); }
    g.fillRect(0, ground - h * .1, w, h * .015); g.fillRect(0, ground - h * .045, w, h * .015);
    // lawn with mower stripes
    g.fillStyle = '#7fb35a'; g.fillRect(0, ground, w, h - ground);
    g.fillStyle = 'rgba(255,255,255,.08)'; for (var s = 0; s < 8; s++) if (s % 2) g.fillRect(0, ground + s * (h - ground) / 8, w, (h - ground) / 8);
    // flower bushes
    [[.08, .62], [.92, .63], [.62, .64]].forEach(function (b, j) {
      g.fillStyle = '#4f8f3e'; g.beginPath(); g.arc(w * b[0], h * b[1], h * .07, Math.PI, 0); g.fill();
      for (var f = 0; f < 7; f++) { g.fillStyle = ['#ff7a59', '#ffd25e', '#ffffff'][(f + j) % 3]; g.beginPath(); g.arc(w * b[0] + Math.cos(f * 2.1) * h * .045, h * b[1] - h * .02 - Math.abs(Math.sin(f * 1.7)) * h * .035, h * .009, 0, 7); g.fill(); }
    });
    // deck chair with striped seat
    var cx = w * .46, cy = h * .82, cs = h * .3;
    g.strokeStyle = '#9c6a3c'; g.lineWidth = h * .014; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - cs * .45, cy + cs * .1); g.lineTo(cx + cs * .2, cy - cs * .6); g.moveTo(cx + cs * .4, cy + cs * .1); g.lineTo(cx - cs * .1, cy - cs * .35); g.moveTo(cx - cs * .45, cy - cs * .05); g.lineTo(cx + cs * .45, cy - cs * .05); g.stroke();
    g.save(); g.beginPath(); g.moveTo(cx + cs * .18, cy - cs * .58); g.quadraticCurveTo(cx - cs * .05, cy - cs * .2, cx - cs * .42, cy - cs * .02); g.lineTo(cx - cs * .3, cy + cs * .03); g.quadraticCurveTo(cx + cs * .02, cy - cs * .18, cx + cs * .28, cy - cs * .52); g.closePath(); g.clip();
    for (var st = 0; st < 12; st++) { g.fillStyle = st % 2 ? '#ffffff' : '#f2632f'; g.fillRect(cx - cs * .5 + st * cs * .07, cy - cs * .7, cs * .07, cs * .8); }
    g.restore();
    // side table with a glass and a book
    var tx = w * .7, ty = h * .8; g.fillStyle = '#9c6a3c'; g.fillRect(tx - h * .06, ty - h * .07, h * .12, h * .012); g.fillRect(tx - h * .005, ty - h * .07, h * .01, h * .09);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(tx - h * .035, ty - h * .115, h * .024, h * .045); g.fillStyle = '#ffd25e'; g.fillRect(tx - h * .035, ty - h * .095, h * .024, h * .025);
    g.fillStyle = '#2f5e9e'; g.save(); g.translate(tx + h * .025, ty - h * .078); g.rotate(-.12); g.fillRect(-h * .025, -h * .008, h * .05, h * .014); g.restore();
  }

  function draw() {
    var w = W, h = H, x = p * w, tilt = h * .14, xt = x + tilt, xb = x - tilt, tt = reduce ? 0 : DEMO.time();
    var k = (p - MIN) / (MAX - MIN);
    g.clearRect(0, 0, w, h);
    g.save(); g.translate((p - .5) * w * .05, 0); fixing(w, h, k, tt); g.restore();
    g.save(); g.beginPath(); g.moveTo(-2, -2); g.lineTo(xt, -2); g.lineTo(xb, h + 2); g.lineTo(-2, h + 2); g.closePath(); g.clip();
    g.translate(-(p - .5) * w * .05, 0); living(w, h, k); g.restore();
    // the cut itself: a cream line with a soft shadow
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.strokeStyle = '#fff6e4'; g.lineWidth = 5; g.beginPath(); g.moveTo(xt, -4); g.lineTo(xb, h + 4); g.stroke(); g.restore();
    seal.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (h / 2).toFixed(1) + 'px) rotate(' + ((p - .2) * -40).toFixed(1) + 'deg)';
    seal.setAttribute('aria-valuenow', Math.round(k * 100));
    tagB.style.opacity = Math.min(1, Math.max(0, (k - .08) * 5)).toFixed(2); tagA.style.opacity = Math.min(1, Math.max(0, (.92 - k) * 5)).toFixed(2);
    var th = [.28, .44, .6, .76]; items.forEach(function (li, i) { li.classList.toggle('done', k >= th[i]); });
    setHours(Math.round(Math.max(0, Math.min(1, (k - .05) / .85)) * 12));
    sticker.style.transform = 'rotate(' + (k * 300 - 12).toFixed(1) + 'deg)';
  }

  function resize() { DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; dirty = true; }
  function setFrom(clientX) { var b = card.getBoundingClientRect(); target = Math.max(MIN, Math.min(MAX, (clientX - b.left) / b.width)); dirty = true; }
  card.addEventListener('pointerdown', function (e) { if (e.button !== 0) return; drag = true; document.body.classList.add('grab'); setFrom(e.clientX); try { card.setPointerCapture(e.pointerId); } catch (_) {} });
  addEventListener('pointermove', function (e) { if (drag) setFrom(e.clientX); });
  function up() { drag = false; document.body.classList.remove('grab'); }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('wheel', function (e) { var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (e.deltaMode === 1) d *= 30; target = Math.max(MIN, Math.min(MAX, target + d * .0007)); dirty = true; }, { passive: true });
  var ty = null;
  addEventListener('touchstart', function (e) { if (!card.contains(e.target)) ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', function (e) { if (ty == null || drag) return; var y = e.touches[0].clientY; target = Math.max(MIN, Math.min(MAX, target + (ty - y) * .002)); ty = y; dirty = true; }, { passive: true });
  addEventListener('touchend', function () { ty = null; });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { target = Math.min(MAX, target + .08); dirty = true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { target = Math.max(MIN, target - .08); dirty = true; }
  });

  var lastT = -1;
  function frame() {
    var d = target - p;
    if (Math.abs(d) > 1e-4) { p += reduce ? d : d * (drag ? .35 : .12); dirty = true; } else p = target;
    var tt = DEMO.time(); if (!reduce && tt !== lastT) { lastT = tt; dirty = true; }
    if (dirty) { draw(); dirty = false; }
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () { resize(); addEventListener('resize', resize); setHours(0); requestAnimationFrame(frame); });
})();
