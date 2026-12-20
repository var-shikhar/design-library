// Genie scroll: as each card scrolls off, it pours into a dock icon in the corner, like a window minimising.
// Our own code: every card is drawn in thin strips, and each strip narrows and slides toward the dock on its own curve.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr, cards = [];
  var DATA = [
    ['Lorem', 'Brand identity', ['#ff6b3d', '#ffd36e']], ['Ipsum', 'Product design', ['#4d5bff', '#a9c2ff']], ['Dolor', 'Motion system', ['#12a37b', '#c9ff7a']],
    ['Sit amet', 'Editorial', ['#e8417c', '#ffc1d4']], ['Consectetur', 'Packaging', ['#262626', '#9a9a9a']], ['Adipiscing', 'Spatial', ['#ff9f1c', '#ff4d1c']],
  ];
  var CW, CH, GAP, N = DATA.length, sc;
  function card(d, i) {
    var cv = document.createElement('canvas'); cv.width = CW * dpr; cv.height = CH * dpr; var x = cv.getContext('2d'); x.scale(dpr, dpr);
    var r = 22; x.beginPath(); x.moveTo(r, 0); x.arcTo(CW, 0, CW, CH, r); x.arcTo(CW, CH, 0, CH, r); x.arcTo(0, CH, 0, 0, r); x.arcTo(0, 0, CW, 0, r); x.clip();
    var gr = x.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, d[2][1]); gr.addColorStop(1, d[2][0]); x.fillStyle = gr; x.fillRect(0, 0, CW, CH);
    x.globalAlpha = .22; x.fillStyle = '#fff'; for (var k = 0; k < 5; k++) { x.beginPath(); x.arc(CW * (.2 + k * .17), CH * (.3 + (k % 2) * .25), CH * (.12 + k * .03), 0, 7); x.fill(); } x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(0, CH * .72, CW, CH * .28);
    x.fillStyle = '#121212'; x.font = '700 ' + (CH * .11) + 'px Syne, sans-serif'; x.fillText(d[0], CW * .06, CH * .87);
    x.font = '500 ' + Math.max(10, CH * .045) + 'px "Space Grotesk", monospace'; x.fillStyle = '#555'; x.fillText(('0' + (i + 1)).slice(-2) + ' · ' + d[1].toUpperCase(), CW * .06, CH * .94);
    return cv;
  }
  function layout() {
    CW = W > 900 ? Math.min(W * .46, 600) : Math.min(W * .78, 560); CH = CW * .62; GAP = CH * 1.18;
    cards = DATA.map(card);
    var max = GAP * (N - .4);
    if (!sc) sc = DEMO.vscroll({ max: max, speed: .06, wheel: .0005 }); else sc.max = max;
  }
  var DOCK = { x: 0, y: 0 };
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function frame() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    DOCK.x = W - 70; DOCK.y = 62;
    var x0 = W > 900 ? W * .62 - CW / 2 : W / 2 - CW / 2, top = H * .3, scroll = sc.cur, strips = 48, sh = CH / strips, gulp = 0;
    for (var i = 0; i < N; i++) {
      var y = top + i * GAP - scroll;
      var gp = (H * .26 - y) / (CH * 1.1); // 0 when the card is in place, 1 when it has poured into the dock
      if (gp >= 1.05) { gulp++; continue; }
      if (y > H + 20) continue;
      for (var s = 0; s < strips; s++) {
        var r = s / strips, a = ease(gp * 1.7 - (r) * .7), b = ease(gp * 1.35 - r * .35);
        var w = CW * (1 - .97 * a), cx = x0 + CW / 2 + (DOCK.x - (x0 + CW / 2)) * a, sy = y + s * sh + (DOCK.y - (y + s * sh)) * b;
        if (gp <= 0) { w = CW; cx = x0 + CW / 2; sy = y + s * sh; }
        g.globalAlpha = 1 - ease(gp * 1.2 - .1) * .85;
        g.drawImage(cards[i], 0, s * sh * dpr, CW * dpr, sh * dpr + 1, cx - w / 2, sy, w, sh + .8);
      }
      g.globalAlpha = 1;
    }
    // the dock icon pulses when it swallows a card
    var pulse = 1 + Math.min(.25, Math.abs(sc.v) * .02);
    g.save(); g.translate(DOCK.x, DOCK.y); g.scale(pulse, pulse);
    g.fillStyle = '#121212'; g.beginPath(); g.arc(0, 0, 24, 0, 7); g.fill();
    g.fillStyle = '#ffd36e'; g.font = '700 14px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(gulp), 0, 1);
    g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, g); layout(); }
  DEMO.fonts().then(function () { resize(); addEventListener('resize', resize); requestAnimationFrame(frame); });
})();
