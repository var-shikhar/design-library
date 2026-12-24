// Focus ladder: one calm sentence, then a row of pictures that step up in size towards the middle. The middle one
// is the focus and is the only one with a caption; scroll, drag, press the arrow keys or click a picture to move
// the focus along the row. Pictures are painted here in code. Nothing moves until you do.
(function () {
  var ITEMS = [
    ['Lorem Hall', 'A public room on an old harbour, opened up to the water'],
    ['Ipsum Library', 'Quiet reading rooms around a planted courtyard'],
    ['Dolor Pavilion', 'A timber roof that lifts at the edges to let light in'],
    ['Sit Bridge', 'A slim walkway across a gorge, built to be felt'],
    ['Amet House', 'A family home that steps down a steep hillside'],
    ['Elit Market', 'A covered market with stalls that open onto the street'],
    ['Sed School', 'Classrooms that open straight onto a garden'],
    ['Tempor Tower', 'An office that makes more energy than it uses'],
    ['Magna Baths', 'Warm pools cut into rock beside a cold sea'],
  ];
  var PAL = [['#9cc3e6', '#e9e1d2', '#c27b3c', '#2f3b2a'], ['#f4c9a0', '#efe7da', '#6c7a5a', '#2d2a26'], ['#cfd9e3', '#e6e2da', '#8a6a48', '#3c4650'],
    ['#a7d0c4', '#f1ede4', '#5d7b6a', '#283530'], ['#f0b48a', '#e9dccb', '#9a5034', '#3b2a22'], ['#bcc8f0', '#ebe8f2', '#5a5f99', '#25263b'],
    ['#d8e6b8', '#f3f0e6', '#7f9a4c', '#2f3a22'], ['#7aa6d8', '#dfe5ec', '#36506e', '#1c2533'], ['#e8d1b8', '#efe9e1', '#7d6450', '#2c2520']];
  function rnd(i) { var x = Math.sin(i * 77.3 + 5.1) * 43758.5453; return x - Math.floor(x); }
  function paint(cv, i) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d'), p = PAL[i % PAL.length];
    var sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, p[0]); sky.addColorStop(1, p[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(w * (.2 + rnd(i) * .6), h * .22, h * .07, 0, 7); g.fill();
    var hz = h * (.58 + rnd(i + 1) * .12);
    g.fillStyle = p[3]; g.globalAlpha = .25; g.beginPath(); g.moveTo(0, hz); for (var x = 0; x <= w; x += w / 8) g.lineTo(x, hz - rnd(i * 9 + x) * h * .12); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.globalAlpha = 1;
    // a building: blocks with windows
    var bx = w * (.18 + rnd(i + 2) * .2), bw = w * (.4 + rnd(i + 3) * .25), bh = h * (.22 + rnd(i + 4) * .2);
    g.fillStyle = p[2]; g.fillRect(bx, hz - bh, bw, bh + h);
    if (i % 3 === 0) { g.beginPath(); g.moveTo(bx - w * .04, hz - bh); g.lineTo(bx + bw / 2, hz - bh - h * .12); g.lineTo(bx + bw + w * .04, hz - bh); g.fill(); }
    g.fillStyle = 'rgba(255,240,210,.85)';
    for (var r = 0; r < 3; r++) for (var c = 0; c < 6; c++) if (rnd(i * 31 + r * 7 + c) > .35) g.fillRect(bx + bw * (.06 + c * .155), hz - bh + bh * (.14 + r * .28), bw * .09, bh * .14);
    g.fillStyle = p[3]; g.fillRect(0, hz + h * .02, w, h);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(bx, hz, bw, h * .03);
  }
  var row = document.getElementById('row'), cap = document.getElementById('cap'), idx = document.getElementById('idx');
  var els = ITEMS.map(function (it, i) {
    var d = document.createElement('div'); d.className = 'p'; d.setAttribute('role', 'button'); d.setAttribute('tabindex', '-1'); d.setAttribute('aria-label', it[0]);
    var cv = document.createElement('canvas'); cv.width = 900; cv.height = 600; paint(cv, i); d.appendChild(cv); row.appendChild(d);
    d.addEventListener('click', function () { sc.target = i; sc.last = performance.now(); });
    return d;
  });
  var start = Math.floor(ITEMS.length / 2);
  var sc = DEMO.vscroll({ max: ITEMS.length - 1, wheel: .00035, touch: .0018, ease: .1 });
  sc.target = sc.cur = start;
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { sc.target = Math.min(sc.max, Math.round(sc.target) + 1); } if (e.key === 'ArrowLeft') { sc.target = Math.max(0, Math.round(sc.target) - 1); } });
  // drag sideways to move the focus
  var dx = null;
  addEventListener('pointerdown', function (e) { dx = e.clientX; });
  addEventListener('pointermove', function (e) { if (dx === null || !(e.buttons & 1)) return; var d = e.clientX - dx; dx = e.clientX; sc.target = Math.max(0, Math.min(sc.max, sc.target - d / (innerWidth * .18))); sc.last = performance.now(); });
  addEventListener('pointerup', function () { dx = null; });
  var W, H, rowTop, big, lastCur = null, shown = -1;
  function layout() { W = innerWidth; H = innerHeight; big = Math.min(W * .36, (H * .5) * 1.5); rowTop = Math.max(H * .38, Math.min(H * .44, H - big / 1.5 - 90)); row.style.top = rowTop + 'px'; lastCur = null; }
  layout(); addEventListener('resize', layout);
  // sizes step down by distance from the focus
  function sizeAt(d) { return Math.max(.26, 1 - Math.min(d, 3) * .33 + Math.max(0, d - 3) * 0) ; }
  function frame() {
    // after input settles, rest on the nearest picture
    if (performance.now() - sc.last > 260 && dx === null) sc.target += (Math.round(sc.target) - sc.target) * .2;
    var cur = sc.cur;
    if (lastCur === null || Math.abs(cur - lastCur) > .0003) {
      lastCur = cur;
      // place widths outward from the focus so neighbours touch
      var ws = els.map(function (_, i) { var d = Math.abs(i - cur); var s = d < 1 ? 1 - d * .33 : sizeAt(d); return big * s; });
      var fi = Math.floor(cur), fr = cur - fi;
      var cx = W / 2; // focus centre sits mid screen
      var xs = []; xs[fi] = cx - ws[fi] / 2 - fr * ws[fi];
      for (var i = fi + 1; i < els.length; i++) xs[i] = xs[i - 1] + ws[i - 1];
      for (var j = fi - 1; j >= 0; j--) xs[j] = xs[j + 1] - ws[j];
      els.forEach(function (el, i) {
        var w = ws[i], h = w / 1.5;
        el.style.width = w.toFixed(1) + 'px'; el.style.height = h.toFixed(1) + 'px';
        el.style.transform = 'translateX(' + xs[i].toFixed(1) + 'px)';
        el.style.zIndex = String(10 - Math.round(Math.abs(i - cur)));
      });
      var n = Math.round(cur);
      cap.style.left = (W / 2 - big / 2) + 'px'; cap.style.top = (rowTop + big / 1.5 + 14) + 'px';
      cap.style.opacity = String(Math.max(0, 1 - Math.abs(cur - n) * 3));
      if (n !== shown) { shown = n; cap.querySelector('b').textContent = ITEMS[n][0]; cap.querySelector('span').textContent = ITEMS[n][1]; idx.textContent = (n + 1 < 10 ? '0' : '') + (n + 1) + ' / ' + (ITEMS.length < 10 ? '0' : '') + ITEMS.length; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
