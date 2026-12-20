// dot-matrix-reveal: our own code for this Premium demo.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), P = DEMO.pointer;
  var dots = [], W = 0, H = 0, step = 8, state = { p: DEMO.reduce ? 1 : 0 };
  function build() {
    DEMO.fitCanvas(c, g); W = c.clientWidth; H = c.clientHeight;
    step = W < 700 ? 6 : 8;
    var box = { w: Math.round(W * 0.96), h: Math.round(H * 0.6) };
    var pts = DEMO.textPoints(DEMO.word('LOREM'), box.w, box.h, step, '800 {s} Syne, sans-serif');
    var ox = (W - box.w) / 2, oy = H * 0.06;
    dots = pts.map(function (p) {
      var hx = p[0] + ox, hy = p[1] + oy;
      return { hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0, d: (p[0] / box.w) * 0.7 + Math.random() * 0.25, glow: 0 };
    });
  }
  function replay() {
    if (DEMO.reduce) return;
    gsap.fromTo(state, { p: 0 }, { p: 1, duration: 2.6, ease: 'power2.inOut' });
  }
  function backOut(t) { var s = 2.2; t -= 1; return t * t * ((s + 1) * t + s) + 1; }
  function frame() {
    g.clearRect(0, 0, W, H);
    var mx = P.sx, my = P.sy, R = Math.min(W, H) * 0.16, r0 = step * 0.42;
    var lime = [], bone = [];
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var t = Math.min(1, Math.max(0, (state.p * 1.35 - d.d) / 0.35));
      if (t <= 0) continue;
      var dx = d.x - mx, dy = d.y - my, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < R && !DEMO.reduce) {
        var f = (1 - dist / R); f = f * f * 6;
        d.vx += (dx / (dist + 0.01)) * f; d.vy += (dy / (dist + 0.01)) * f;
        d.glow = Math.min(1, d.glow + 0.2);
      }
      d.vx += (d.hx - d.x) * 0.06; d.vy += (d.hy - d.y) * 0.06;
      d.vx *= 0.78; d.vy *= 0.78; d.x += d.vx; d.y += d.vy;
      d.glow *= 0.94;
      var r = r0 * backOut(t) * (1 + d.glow * 0.5);
      (d.glow > 0.25 ? lime : bone).push(d.x, d.y, r);
    }
    g.fillStyle = '#efece6'; g.beginPath();
    for (var j = 0; j < bone.length; j += 3) { g.moveTo(bone[j] + bone[j + 2], bone[j + 1]); g.arc(bone[j], bone[j + 1], bone[j + 2], 0, 6.2832); }
    g.fill();
    g.fillStyle = '#d4ff3a'; g.shadowColor = '#d4ff3a'; g.shadowBlur = 12; g.beginPath();
    for (var k = 0; k < lime.length; k += 3) { g.moveTo(lime[k] + lime[k + 2], lime[k + 1]); g.arc(lime[k], lime[k + 1], lime[k + 2], 0, 6.2832); }
    g.fill(); g.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  document.fonts.load('800 100px Syne').then(function () { build(); replay(); requestAnimationFrame(frame); });
  addEventListener('resize', build);
  addEventListener('click', replay);
  if (!DEMO.reduce) setInterval(replay, 9000);
})();
