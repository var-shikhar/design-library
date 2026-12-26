// Proximity bind: two glowing ribbon shapes, each a coil of thin strands, sit far apart on a dark field. Scrolling
// (or dragging either one toward the other) brings them together; the two halves of the headline slide in with
// them, a row of beads lights up, the gap readout counts down and two dictionary cards explain the two words.
// When they meet, their docking nodes tie together with bright bridges and one ring of light goes out. A click
// brings the next pair. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('scene'), g = cv.getContext('2d');
  var wL = document.getElementById('wL'), wR = document.getElementById('wR');
  var beadsEl = document.getElementById('beads'), gapEl = document.getElementById('gap'), stateEl = document.getElementById('state');
  var defL = document.getElementById('defL'), defR = document.getElementById('defR');
  var light = T ? T.mode === 'light' : false;

  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')'; }

  // Three pairs. Each has its own coil shapes (seeds), colours, words and definitions (our own words).
  var PAIRS = [
    { seed: [0.4, 1.9, 2.6, 5.1], a: ['#5fe1ff', '#3b5bff'], b: ['#ff8a5c', '#ff2f8e'], l: 'Close', r: 'enough.',
      dl: ['kin', '[kin] · noun', 'Those who belong together.', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.'],
      dr: ['bond', '[bond] · noun', 'What keeps two things close.', 'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip.'] },
    { seed: [2.2, 0.7, 4.1, 1.3], a: ['#b7ff6a', '#1fb57a'], b: ['#c48bff', '#6a3cff'], l: 'Lock', r: 'and key.',
      dl: ['lock', '[lok] · noun', 'A shape that waits for one fit.', 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.'],
      dr: ['key', '[kee] · noun', 'The one shape that fits it.', 'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.'] },
    { seed: [3.7, 2.8, 0.9, 3.3], a: ['#ffd36a', '#ff7b1c'], b: ['#6af0d2', '#2a8cff'], l: 'Signal,', r: 'received.',
      dl: ['signal', '[sig-nuhl] · noun', 'A message sent out, hoping to land.', 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium.'],
      dr: ['receiver', '[ri-see-ver] · noun', 'The part that knows what it means.', 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.'] },
  ];
  var pairI = 0;
  function cols(pr, side) {
    if (!T) return side < 0 ? [hex(pr.a[0]), hex(pr.a[1])] : [hex(pr.b[0]), hex(pr.b[1])];
    var acc = hex(T.acc), fg = hex(T.fg), bg = hex(T.bg);
    return side < 0 ? [mix(acc, light ? fg : [255, 255, 255], .25), mix(acc, bg, .35)] : [mix(fg, acc, .2), mix(fg, bg, .45)];
  }

  // ---- beads
  var BEADS = 12, beadEls = [];
  for (var i = 0; i < BEADS; i++) { var b = document.createElement('i'); beadsEl.appendChild(b); beadEls.push(b); }

  var W = 0, H = 0, S = 0, wLw = 0, wRw = 0;
  function measure() { wLw = wL.offsetWidth; wRw = wR.offsetWidth; }
  function resize() { DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; S = Math.min(W * .34, H * .5); measure(); }

  // ---- the coil: a helix wound around a wandering spine, in 3D, turned and projected
  var N = 260;
  function coil(side, seed, yaw, pitch, cx, cy, scale) {
    var pts = [], cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), s0 = S * scale;
    for (var i = 0; i < N; i++) {
      var s = i / (N - 1);
      var sx = (s - .5) * 1.05 + .16 * Math.sin(s * 6.3 + seed[0]);
      var sy = .32 * Math.sin(s * 4.1 + seed[1]) + .08 * Math.sin(s * 11 + seed[2]);
      var sz = .3 * Math.cos(s * 3.4 + seed[2]);
      var helix = .5 + .5 * Math.tanh(4 * Math.sin(s * Math.PI * 4.6 + seed[3]));
      var a = s * 34 * Math.PI, r = .03 + .085 * helix;
      var x = sx, y = sy + r * Math.cos(a), z = sz + r * Math.sin(a);
      x *= side; // the right coil is a mirror of the left, so the two docking ends face each other
      var x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
      var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      var f = 2.6 / (2.6 + z2);
      pts.push({ x: cx + x1 * s0 * f, y: cy + y1 * s0 * f, z: z2, tw: Math.abs(Math.cos(a * .5)), s: s });
    }
    return pts;
  }
  function drawCoil(pts, c, alpha) {
    var STR = 5, CH = 12, wBase = S * .012;
    // soft glow under the strands
    g.save(); g.globalAlpha = alpha * (light ? .25 : .55);
    if (!light) g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = S * .05; g.strokeStyle = rgba(mix(c[0], c[1], .5), .18);
    g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke(); g.restore();
    // strands, drawn in short chunks, far chunks first, shaded by depth and twist
    var chunks = [];
    for (var i = 0; i < pts.length - 1; i += CH) chunks.push(i);
    chunks.sort(function (a, b) { return pts[b].z - pts[a].z; });
    g.save(); g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
    chunks.forEach(function (i0) {
      var i1 = Math.min(pts.length - 1, i0 + CH), mid = pts[(i0 + i1) >> 1];
      var depth = Math.max(0, Math.min(1, .5 - mid.z * 1.3));
      var col = mix(c[1], c[0], mid.s * .6 + depth * .4);
      var lit = light ? mix(col, [20, 20, 30], (1 - depth) * .35) : mix(col, [255, 255, 255], depth * .35);
      for (var k = 0; k < STR; k++) {
        var off = (k - (STR - 1) / 2) * wBase * (.35 + .65 * mid.tw);
        g.beginPath();
        for (var j = i0; j <= i1; j++) {
          var p = pts[j], q = pts[Math.min(pts.length - 1, j + 1)], o = pts[Math.max(0, j - 1)];
          var tx = q.x - o.x, ty = q.y - o.y, l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
          var x = p.x + nx * off, y = p.y + ny * off;
          if (j === i0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.lineWidth = Math.max(.8, wBase * (.55 + depth * .5));
        g.strokeStyle = rgba(mix(lit, light ? [0, 0, 0] : [255, 255, 255], k === 1 ? .25 : 0), .55 + depth * .45);
        g.stroke();
      }
    });
    g.restore();
  }
  // Docking nodes: three glowing points on a short stem from the facing tip of each coil, kept level so that
  // they meet face to face in the middle.
  function nodes(pts, side, gap, cy, scale) {
    var out = [], s0 = S * scale, x = W / 2 + side * gap;
    for (var i = 0; i < 3; i++) out.push({ x: x, y: cy + (i - 1) * s0 * .085 });
    out.tip = pts[0];
    return out;
  }
  function drawStem(ns, c, alpha) {
    var t = ns.tip, m = ns[1];
    g.save(); g.globalAlpha = alpha; g.strokeStyle = rgba(c, light ? .7 : .55); g.lineWidth = Math.max(1, S * .006); g.lineCap = 'round';
    g.beginPath(); g.moveTo(t.x, t.y); g.quadraticCurveTo((t.x + m.x) / 2, t.y, m.x, m.y); g.stroke();
    g.beginPath(); g.moveTo(ns[0].x, ns[0].y); g.lineTo(ns[2].x, ns[2].y); g.stroke(); g.restore();
  }
  function drawNode(n, c, k) {
    var r = S * .02 * (1 + k * .3), core = light ? mix(c, [0, 0, 0], .25) : mix(c, [255, 255, 255], .55 + .4 * k);
    if (!light) { var gr = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * (3 + 3 * k)); gr.addColorStop(0, rgba(c, .55)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(n.x, n.y, r * (3 + 3 * k), 0, 7); g.fill(); }
    g.fillStyle = rgba(core, .96); g.beginPath(); g.arc(n.x, n.y, r, 0, 7); g.fill();
  }

  // ---- state
  var sc = DEMO.vscroll({ max: 1, wheel: .0011, ease: .09 });
  var pulse = 0, wasBound = false, swap = 0, lastState = '', lastSig = '';
  function setPair(i) {
    var pr = PAIRS[i];
    wL.textContent = pr.l; wR.innerHTML = '<em>' + pr.r + '</em>';
    [['dLw', 'dLp', 'dLa', 'dLb', pr.dl], ['dRw', 'dRp', 'dRa', 'dRb', pr.dr]].forEach(function (d) {
      var el = document.getElementById(d[0]); el.firstChild.nodeValue = d[4][0] + ' ';
      document.getElementById(d[1]).textContent = d[4][1]; document.getElementById(d[2]).textContent = d[4][2]; document.getElementById(d[3]).textContent = d[4][3];
    });
    measure();
  }

  // drag either coil toward the other; a press without movement is a click: next pair
  var drag = null;
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, side: e.clientX < W / 2 ? -1 : 1, t0: sc.target, moved: 0 }; cv.setPointerCapture(e.pointerId); document.body.classList.add('grab'); });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    sc.target = Math.max(0, Math.min(1, drag.t0 + (-drag.side * dx) / (W * .28)));
  });
  function up() {
    if (!drag) return; document.body.classList.remove('grab');
    if (drag.moved < 5) { pairI = (pairI + 1) % PAIRS.length; swap = reduce ? 0 : 1; setPair(pairI); wasBound = false; }
    drag = null;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function frame() {
    var p = Math.max(0, Math.min(1, sc.cur)), e = p * p * (3 - 2 * p), pr = PAIRS[pairI];
    var P = DEMO.pointer, px = (P.sx / (W || 1) - .5), py = (P.sy / (H || 1) - .5);
    var sig = [p.toFixed(4), px.toFixed(4), py.toFixed(4), pulse.toFixed(3), swap.toFixed(3), pairI, W, H, wLw, wRw].join();
    if (sig === lastSig) { requestAnimationFrame(frame); return; }
    lastSig = sig;
    g.clearRect(0, 0, W, H);
    var cy = H * .37, d0 = Math.max(W * .27, S * .62), dist = d0 + (S * .5 - d0) * e, scale = 1 - swap * .35, alpha = 1 - swap * .9;
    var cA = cols(pr, -1), cB = cols(pr, 1);
    // ring of light when they meet
    if (pulse > 0.001) {
      var rr = S * (.3 + (1 - pulse) * 1.6);
      g.save(); if (!light) g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba(cA[0], pulse * .6); g.lineWidth = 2 + pulse * 6; g.beginPath(); g.arc(W / 2, cy, rr, 0, 7); g.stroke(); g.restore();
      pulse *= .94; if (pulse < .002) pulse = 0;
    }
    var yaw = .5 + px * .9 - e * .45, pitch = .25 + py * .6;
    var lp = coil(-1, pr.seed, yaw, pitch, W / 2 - dist, cy, scale), rp = coil(1, [pr.seed[2], pr.seed[0], pr.seed[3], pr.seed[1]], -yaw, pitch, W / 2 + dist, cy, scale);
    drawCoil(lp, cA, alpha); drawCoil(rp, cB, alpha);
    // docking nodes and the bridges that tie them once they are close
    var ng = Math.max(S * .05, (d0 - S * .45) + (S * .05 - (d0 - S * .45)) * e), nl = nodes(lp, -1, ng, cy, scale), nr = nodes(rp, 1, ng, cy, scale), tie = Math.max(0, (e - .78) / .22);
    if (tie > 0) {
      g.save(); if (!light) g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) {
        var a = nl[i], b = nr[i], gr = g.createLinearGradient(a.x, a.y, b.x, b.y);
        gr.addColorStop(0, rgba(cA[0], tie * alpha)); gr.addColorStop(1, rgba(cB[0], tie * alpha));
        g.strokeStyle = gr; g.lineWidth = 2 + tie * 2; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      g.restore();
    }
    drawStem(nl, cA[0], alpha); drawStem(nr, cB[0], alpha);
    nl.forEach(function (n) { drawNode(n, cA[0], tie); }); nr.forEach(function (n) { drawNode(n, cB[0], tie); });
    if (swap > 0) { swap *= .9; if (swap < .003) swap = 0; }

    // words slide in with the coils and glow once bound
    var startL = Math.max(wLw / 2 + 24, W / 2 - W * .3), startR = Math.min(W - wRw / 2 - 24, W / 2 + W * .3);
    var tot = wLw + wRw + Math.max(14, W * .014), endL = W / 2 - tot / 2 + wLw / 2, endR = W / 2 + tot / 2 - wRw / 2;
    var glowC = light ? 'transparent' : rgba(mix(cA[0], cB[0], .5), .55 * tie);
    wL.style.transform = 'translate(-50%,-50%) translateX(' + ((startL + (endL - startL) * e) - 0).toFixed(1) + 'px)';
    wR.style.transform = 'translate(-50%,-50%) translateX(' + ((startR + (endR - startR) * e) - 0).toFixed(1) + 'px)';
    wL.style.left = wR.style.left = '0px';
    wL.style.textShadow = wR.style.textShadow = tie > 0 ? '0 0 ' + (18 + 30 * tie).toFixed(0) + 'px ' + glowC : 'none';

    // readouts
    var lit = Math.round(e * BEADS);
    beadEls.forEach(function (el, i) { el.classList.toggle('on', i < lit); });
    gapEl.textContent = ((1 - e) * 48).toFixed(1);
    var st = e > .93 ? 'bound' : e > .35 ? 'nearing' : 'apart';
    if (st !== lastState) { stateEl.textContent = st; lastState = st; }
    defL.classList.toggle('on', e > .55); defR.classList.toggle('on', e > .7);
    var bound = e > .93;
    if (bound && !wasBound && !reduce) pulse = 1;
    wasBound = bound;
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['800 40px Syne', '700 40px Syne', 'italic 400 40px "Instrument Serif"']).then(function () {
    resize(); addEventListener('resize', resize); setPair(0); requestAnimationFrame(frame);
  });
})();
