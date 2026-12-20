// particle-morph: our own code for this Premium demo.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), P = DEMO.pointer;
  var N = innerWidth < 700 ? 1800 : 3600, W, H, parts = [], shapes = [], state = { from: 0, to: 0, m: 1 }, rot = 0;
  function sphere(n, r) {
    var out = [];
    for (var i = 0; i < n; i++) { var y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996; out.push([Math.cos(th) * rr * r, y * r, Math.sin(th) * rr * r]); }
    return out;
  }
  function fromText(t) {
    var bw = Math.round(W * 0.9), bh = Math.round(H * 0.45);
    var pts = DEMO.textPoints(t, bw, bh, 3, '800 {s} Syne, sans-serif');
    var out = [];
    for (var i = 0; i < N; i++) { var p = pts[(i * 7919) % pts.length]; out.push([p[0] - bw / 2 + (Math.random() - .5) * 2, p[1] - bh / 2 + (Math.random() - .5) * 2, (Math.random() - .5) * 40]); }
    return out;
  }
  function build() {
    DEMO.fitCanvas(c, g); W = c.clientWidth; H = c.clientHeight;
    shapes = [fromText(DEMO.word('LOREM')), sphere(N, Math.min(W, H) * 0.3), fromText(DEMO.word('IPSUM', 1))];
    if (!parts.length) for (var i = 0; i < N; i++) parts.push({ x: (Math.random() - .5) * W, y: (Math.random() - .5) * H, vx: 0, vy: 0, k: Math.random(), hue: Math.random() < 0.3 });
  }
  var labels = ['Lorem', 'Dolor', 'Ipsum'], cap = document.getElementById('cap');
  function next() {
    state.from = state.to; state.to = (state.to + 1) % shapes.length; state.m = 0;
    gsap.to(state, { m: 1, duration: 2.4, ease: 'expo.inOut' });
    gsap.fromTo(cap, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.8, delay: 1.2, onStart: function () { cap.textContent = labels[state.to] + ' — consectetur adipiscing'; } });
  }
  function frame(t) {
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(5,5,11,0.32)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // The sphere turns only while someone interacts or a morph is under way.
    rot += 0.004 * Math.max(DEMO.input.rate, state.m < 1 ? 1 : 0);
    var A = shapes[state.from], B = shapes[state.to], cx = W / 2, cy = H * 0.46, mx = P.sx, my = P.sy, cs = Math.cos(rot), sn = Math.sin(rot);
    for (var i = 0; i < N; i++) {
      var p = parts[i], a = A[i], b = B[i];
      // Each particle leaves a little later than the one before and arcs through the air on its way.
      var m = Math.min(1, Math.max(0, (state.m * 1.3 - p.k * 0.3)));
      var arc = Math.sin(m * Math.PI) * (60 + p.k * 120);
      var ax = a[0], az = a[2], bx = b[0], bz = b[2];
      if (state.from === 1) { ax = a[0] * cs - a[2] * sn; az = a[0] * sn + a[2] * cs; }
      if (state.to === 1) { bx = b[0] * cs - b[2] * sn; bz = b[0] * sn + b[2] * cs; }
      var tx = cx + ax + (bx - ax) * m + Math.cos(p.k * 40 + DEMO.time() / 900) * arc * 0.3;
      var ty = cy + a[1] + (b[1] - a[1]) * m - arc;
      var z = az + (bz - az) * m;
      var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy, R = 120 * 120;
      if (d2 < R && !DEMO.reduce && P.active) { var f = (1 - d2 / R) * 9; var d = Math.sqrt(d2) + .01; p.vx += dx / d * f; p.vy += dy / d * f; }
      p.vx += (tx - p.x) * 0.08; p.vy += (ty - p.y) * 0.08; p.vx *= 0.8; p.vy *= 0.8; p.x += p.vx; p.y += p.vy;
      var s = 1.1 + (z + 200) / 400;
      g.fillStyle = p.hue ? 'rgba(170,130,255,0.75)' : 'rgba(120,200,255,0.75)';
      g.fillRect(p.x, p.y, s, s);
    }
    requestAnimationFrame(frame);
  }
  document.fonts.load('800 100px Syne').then(function () {
    build(); requestAnimationFrame(frame);
    if (DEMO.reduce) { state.m = 1; return; }
    gsap.to(state, { m: 1, duration: 2, ease: 'expo.out' });
  });
  addEventListener('resize', build);
  addEventListener('click', next);
})();
