// Pulse story: one chapter per screen, each with a big number, one line of story, a trace and three plain facts.
// Scrolling draws the chapter's trace from left to right; at the end of a trace the next chapter takes its place.
// The trace is drawn in code from a simple formula per chapter. Words are placeholders. Nothing moves until you scroll.
(function () {
  var CH = [
    { t: 'Lorem ipsum, <em>steady</em> as a heartbeat.', f: [['Lorem', '72 per minute'], ['Ipsum', '6 sensors'], ['Dolor', '1 small box']], wave: 'beat' },
    { t: 'Dolor sit amet, <em>calm</em> through the night.', f: [['Sit', '8 hours'], ['Amet', 'No wires'], ['Elit', 'Silent mode']], wave: 'calm' },
    { t: 'Consectetur, <em>sharp</em> when it matters.', f: [['Sed', '3 alerts'], ['Do', 'Under a second'], ['Tempor', 'One tap']], wave: 'spike' },
    { t: 'Adipiscing elit, <em>yours</em> to keep.', f: [['Magna', '12 months'], ['Aliqua', 'Open format'], ['Enim', 'Made to last']], wave: 'rise' },
  ];
  if (DEMO.v) CH[0].t = DEMO.v.h1.replace('<br>', ' ');
  var c = document.getElementById('c'), g = c.getContext('2d'), num = document.getElementById('num'), title = document.getElementById('title'), of = document.getElementById('of'), facts = document.getElementById('facts'), steps = document.getElementById('steps');
  CH.forEach(function () { steps.appendChild(document.createElement('i')); });
  var sc = DEMO.vscroll({ max: CH.length, wheel: .0003, touch: .0012, ease: .1 });
  var W, H, dpr, cur = -1, lastP = -1;
  function fit() { dpr = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; lastP = -1; }
  fit(); addEventListener('resize', fit);
  function wave(kind, x) { // x 0..1 -> y -1..1
    var p;
    switch (kind) {
      case 'beat': p = (x * 6) % 1; return p > .42 && p < .46 ? -1 : p >= .46 && p < .5 ? .55 : p >= .5 && p < .53 ? -.18 : Math.sin(p * 40) * .02 + (p > .7 && p < .8 ? -Math.sin((p - .7) * 31.4) * .14 : 0);
      case 'calm': return Math.sin(x * Math.PI * 7) * .28 * (0.7 + .3 * Math.sin(x * 3));
      case 'spike': p = (x * 3) % 1; return (p > .48 && p < .52 ? -1.05 + Math.abs(p - .5) * 30 : Math.sin(x * 90) * .04);
      case 'rise': return .55 - x * 1.1 + Math.sin(x * 26) * .06;
    }
  }
  function setChapter(i) {
    var ch = CH[i]; cur = i;
    num.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
    title.innerHTML = ch.t; of.textContent = 'Chapter ' + (i + 1) + ' of ' + CH.length;
    facts.innerHTML = '';
    ch.f.forEach(function (p) { var d = document.createElement('div'); d.textContent = p[0]; var b = document.createElement('b'); b.textContent = p[1]; d.appendChild(b); facts.appendChild(d); });
    [].forEach.call(steps.children, function (s, j) { s.classList.toggle('on', j === i); });
  }
  function draw(i, p) {
    var fg = getComputedStyle(document.body).color, acc = DEMO.col('acc', '#d43c2a');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var mid = H * .5, amp = H * .38;
    // a fine grid, like chart paper
    g.globalAlpha = .12; g.strokeStyle = fg; g.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 40) { g.beginPath(); g.moveTo(gx + .5, 0); g.lineTo(gx + .5, H); g.stroke(); }
    for (var gy = mid % 40; gy <= H; gy += 40) { g.beginPath(); g.moveTo(0, gy + .5); g.lineTo(W, gy + .5); g.stroke(); }
    g.globalAlpha = 1;
    // the faint full trace, then the drawn part on top
    var kind = CH[i].wave, n = Math.max(200, Math.round(W)), end = Math.round(n * p);
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.globalAlpha = .14; g.lineWidth = 1.5; g.strokeStyle = fg; g.beginPath();
    for (var k = 0; k <= n; k++) { var x = k / n; var y = mid + wave(kind, x) * amp; k ? g.lineTo(x * W, y) : g.moveTo(x * W, y); }
    g.stroke(); g.globalAlpha = 1;
    if (end > 0) {
      g.lineWidth = 2.5; g.strokeStyle = acc; g.beginPath();
      for (var j = 0; j <= end; j++) { var xx = j / n, yy = mid + wave(kind, xx) * amp; j ? g.lineTo(xx * W, yy) : g.moveTo(xx * W, yy); }
      g.stroke();
      var hx = end / n, hy = mid + wave(kind, hx) * amp;
      g.fillStyle = acc; g.beginPath(); g.arc(hx * W, hy, 5, 0, 7); g.fill();
      g.globalAlpha = .25; g.beginPath(); g.arc(hx * W, hy, 12, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = fg; g.font = '500 11px "Space Grotesk", monospace';
      g.fillText(Math.round(p * 100) + '%', Math.min(W - 40, hx * W + 14), Math.max(14, hy - 14));
    }
  }
  function frame() {
    var v = Math.min(CH.length - 1e-4, Math.max(0, sc.cur));
    var i = Math.floor(v), p = v - i;
    if (i !== cur) { setChapter(i); lastP = -1; }
    if (Math.abs(p - lastP) > .0005) { lastP = p; draw(i, p); }
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () { lastP = -1; });
  requestAnimationFrame(frame);
})();
