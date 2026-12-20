// Object click momentum: a cloud of soft 3D "jacks" floats in the frame. Click and they burst away with spin,
// bump into each other and drift back. Our own code: a small 2D physics loop with shaded shapes.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr;
  var COLS = [['#f4f2ee', '#b9b4ab', '#6f6a62'], ['#202022', '#3d3d42', '#0a0a0b'], ['#7c4dff', '#a98bff', '#3b1fa3']];
  var bodies = [], N = 0, clicks = [];
  function make() {
    bodies = []; var S = Math.min(W, H);
    N = Math.round(Math.min(34, Math.max(16, W * H / 26000)));
    for (var i = 0; i < N; i++) {
      var r = S * (.045 + Math.random() * .03);
      bodies.push({ x: W * (.15 + Math.random() * .7), y: H * (.2 + Math.random() * .6), vx: 0, vy: 0, a: Math.random() * 6.28, va: 0, r: r, tilt: Math.random() * 6.28, vt: 0, col: COLS[i % 3], hx: 0, hy: 0 });
    }
    // Spread overlapping shapes apart before they get a home, so at rest nothing pushes on anything and all holds still.
    for (var it = 0; it < 120; it++) for (var p = 0; p < N; p++) for (var q = p + 1; q < N; q++) {
      var A = bodies[p], B = bodies[q], ex = B.x - A.x, ey = B.y - A.y, dd = Math.hypot(ex, ey) || 1, mn = (A.r + B.r) * .9;
      if (dd < mn) { var push = (mn - dd) / 2; A.x -= ex / dd * push; A.y -= ey / dd * push; B.x += ex / dd * push; B.y += ey / dd * push; }
    }
    bodies.forEach(function (b) { b.x = Math.max(b.r, Math.min(W - b.r, b.x)); b.y = Math.max(b.r, Math.min(H - b.r, b.y)); b.hx = b.x; b.hy = b.y; });
  }
  // one tube of the jack: a capsule with a lit side and an open end
  function arm(len, rad, col, light) {
    var gr = g.createLinearGradient(0, -rad, 0, rad);
    gr.addColorStop(0, col[1]); gr.addColorStop(.35 + light * .2, col[0]); gr.addColorStop(1, col[2]);
    g.fillStyle = gr; g.beginPath(); g.moveTo(-len, -rad); g.lineTo(len, -rad); g.arc(len, 0, rad, -Math.PI / 2, Math.PI / 2); g.lineTo(-len, rad); g.arc(-len, 0, rad, Math.PI / 2, Math.PI * 1.5); g.fill();
    g.fillStyle = col[2]; g.globalAlpha = .55; g.beginPath(); g.ellipse(len + rad * .15, 0, rad * .38, rad * .62, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  }
  function drawBody(b) {
    g.save(); g.translate(b.x, b.y); g.rotate(b.a);
    var squash = .55 + .45 * Math.abs(Math.cos(b.tilt)); // fake turning in depth
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = b.r * .5 * dpr; g.shadowOffsetY = b.r * .25 * dpr;
    g.save(); g.scale(1, squash); arm(b.r * .95, b.r * .34, b.col, .5); g.restore();
    g.shadowColor = 'transparent';
    g.save(); g.rotate(Math.PI / 2); g.scale(1, .55 + .45 * Math.abs(Math.sin(b.tilt))); arm(b.r * .95, b.r * .34, b.col, .2); g.restore();
    g.fillStyle = b.col[0]; g.beginPath(); g.arc(0, 0, b.r * .36, 0, Math.PI * 2); g.fill();
    var hl = g.createRadialGradient(-b.r * .12, -b.r * .14, 0, 0, 0, b.r * .4); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fill();
    g.restore();
  }
  function burst(x, y, power) {
    clicks.push({ x: x, y: y, t: 0 });
    bodies.forEach(function (b) {
      var dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) + 1, f = power * Math.max(0, 1 - d / (Math.min(W, H) * .7));
      b.vx += dx / d * f * 18; b.vy += dy / d * f * 18; b.va += (Math.random() - .5) * f * .5; b.vt += (Math.random() - .5) * f * .4;
    });
  }
  var lastClick = 0;
  c.addEventListener('pointerdown', function (e) { lastClick = performance.now(); burst(e.clientX, e.clientY, 1); });
  function step() {
    var p = DEMO.pointer;
    for (var i = 0; i < N; i++) {
      var b = bodies[i];
      // a soft spring home, a push away from the cursor, and damping
      b.vx += (b.hx - b.x) * .0016; b.vy += (b.hy - b.y) * .0016;
      var dx = b.x - p.sx, dy = b.y - p.sy, d = Math.hypot(dx, dy) + 1, R = b.r * 2.4;
      if (d < R && p.active) { b.vx += dx / d * (R - d) * .02; b.vy += dy / d * (R - d) * .02; b.va += .002; }
      b.vx *= .965; b.vy *= .965; b.va *= .985; b.vt *= .985; 
      if (Math.abs(b.vx) + Math.abs(b.vy) < .01 && Math.hypot(b.hx - b.x, b.hy - b.y) < .3) { b.vx = b.vy = 0; }
      if (Math.abs(b.va) < .0002) b.va = 0; if (Math.abs(b.vt) < .0002) b.vt = 0;
      b.x += b.vx; b.y += b.vy; b.a += b.va; b.tilt += b.vt;
      if (b.x < b.r) { b.x = b.r; b.vx *= -.6; } if (b.x > W - b.r) { b.x = W - b.r; b.vx *= -.6; }
      if (b.y < b.r) { b.y = b.r; b.vy *= -.6; } if (b.y > H - b.r) { b.y = H - b.r; b.vy *= -.6; }
    }
    for (i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
      var a = bodies[i], o = bodies[j], ex = o.x - a.x, ey = o.y - a.y, dd = Math.hypot(ex, ey), min = (a.r + o.r) * .85;
      if (dd < min && dd > 0) {
        var nx = ex / dd, ny = ey / dd, push = (min - dd) / 2; a.x -= nx * push; a.y -= ny * push; o.x += nx * push; o.y += ny * push;
        var rv = (o.vx - a.vx) * nx + (o.vy - a.vy) * ny; if (rv < 0) { a.vx += nx * rv * .9; a.vy += ny * rv * .9; o.vx -= nx * rv * .9; o.vy -= ny * rv * .9; a.va += rv * .002; o.va -= rv * .002; }
      }
    }
  }
  function frame(t) {
    if (!DEMO.reduce) step();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var order = bodies.slice().sort(function (a, b) { return a.r - b.r; });
    order.forEach(drawBody);
    for (var i = clicks.length - 1; i >= 0; i--) { var k = clicks[i]; k.t += .025; if (k.t > 1) { clicks.splice(i, 1); continue; } g.strokeStyle = 'rgba(255,255,255,' + (1 - k.t) * .5 + ')'; g.lineWidth = 1.5; g.beginPath(); g.arc(k.x, k.y, 10 + k.t * 160, 0, Math.PI * 2); g.stroke(); }
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, g); make(); }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
