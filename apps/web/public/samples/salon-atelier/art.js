// Oriel (sample): the one drawing style of the site. Every picture is a flat, cut-paper portrait drawn in code on a
// 400x500 sheet: seen from behind when the hair is the point (the colour book, the home page), seen from the front
// with no face drawn when it is a stylist. Hair is filled root to ends with the look's own three colours and combed
// with thin strands. Our own drawings; nothing here moves.
(function () {
  function rnd(seed) { var v = seed || 1; return function () { v = (v * 16807) % 2147483647; return (v - 1) / 2147483646; }; }
  function mix(a, b, t) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    var r = Math.round(((A >> 16) & 255) * (1 - t) + ((B >> 16) & 255) * t), g = Math.round(((A >> 8) & 255) * (1 - t) + ((B >> 8) & 255) * t), bl = Math.round((A & 255) * (1 - t) + (B & 255) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function hairAt(c, t) { return t < .5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], (t - .5) * 2); }

  // The outline of a hair mass: a cap over the head, two sides that run down to `yb`, and a bottom edge.
  var SHAPES = {
    waves: { yb: 468, w0: 90, w1: 122, amp: 9, freq: 3.2, end: 'scallop' },
    straight: { yb: 470, w0: 88, w1: 104, amp: 0, freq: 0, end: 'taper' },
    lob: { yb: 404, w0: 92, w1: 114, amp: 5, freq: 2.4, end: 'soft' },
    bob: { yb: 334, w0: 94, w1: 100, amp: 0, freq: 0, end: 'blunt' },
    crop: { yb: 262, w0: 86, w1: 80, amp: 0, freq: 0, end: 'nape' }
  };

  function massPath(g, sh, cx) {
    var top = 108, capR = 92, y0 = 214, n = 24, i, t, x, left = [], right = [];
    for (i = 0; i <= n; i++) {
      t = i / n; var y = y0 + (sh.yb - y0) * t, w = sh.w0 + (sh.w1 - sh.w0) * (t * t * (3 - 2 * t));
      if (sh.end === 'nape') w = sh.w0 - (sh.w0 - sh.w1) * t;
      var wav = sh.amp * Math.sin(t * sh.freq * Math.PI + .6) * Math.min(1, t * 3);
      left.push([cx - w + wav, y]); right.push([cx + w + wav * .8, y]);
    }
    g.beginPath();
    g.moveTo(left[0][0], left[0][1]);
    g.bezierCurveTo(cx - capR, y0 - 70, cx - 62, top, cx, top);
    g.bezierCurveTo(cx + 62, top, cx + capR, y0 - 70, right[0][0], right[0][1]);
    for (i = 1; i <= n; i++) g.lineTo(right[i][0], right[i][1]);
    var bl = left[n], br = right[n];
    if (sh.end === 'scallop') {
      var k = 5, step = (br[0] - bl[0]) / k;
      for (i = 0; i < k; i++) { var xa = br[0] - step * i, xb = xa - step; g.quadraticCurveTo((xa + xb) / 2, br[1] + 14 + (i % 2) * 8, xb, br[1] - (i % 2 ? 0 : 6)); }
    } else if (sh.end === 'taper') {
      g.quadraticCurveTo(cx + 20, br[1] + 22, cx, br[1] + 26); g.quadraticCurveTo(cx - 20, bl[1] + 22, bl[0], bl[1]);
    } else if (sh.end === 'soft') {
      g.bezierCurveTo(br[0] - 30, br[1] + 16, bl[0] + 30, bl[1] + 16, bl[0], bl[1]);
    } else if (sh.end === 'blunt') {
      g.lineTo(br[0] - 6, br[1] + 4); g.lineTo(bl[0] + 6, bl[1] + 4);
    } else if (sh.end === 'nape') {
      g.quadraticCurveTo(cx + 30, br[1] + 34, cx, br[1] + 38); g.quadraticCurveTo(cx - 30, bl[1] + 34, bl[0], bl[1]);
    }
    for (i = n; i >= 0; i--) g.lineTo(left[i][0], left[i][1]);
    g.closePath();
    return { left: left, right: right, top: top };
  }

  // strands follow the shape: each one keeps its place across the mass (u) from the crown down to the ends
  function strands(g, info, sh, c, seed, cx) {
    var r = rnd(seed), n = 90, L = info.left, R = info.right, i, k;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (i = 0; i < n; i++) {
      var u = (i + r()) / n, len = .55 + r() * .45, light = r() > .5, ph = r() * 6;
      g.strokeStyle = light ? 'rgba(255,240,215,' + (.08 + r() * .14) + ')' : 'rgba(30,14,10,' + (.06 + r() * .12) + ')';
      g.lineWidth = .7 + r() * 1.3;
      g.beginPath();
      // from the crown, fanning out over the cap to where the side begins
      var a = Math.PI * (1 + u), sx = cx + Math.cos(a) * 30, sy = info.top + 14 - Math.sin(a) * 6;
      var x0 = L[0][0] + (R[0][0] - L[0][0]) * u, y0 = L[0][1];
      g.moveTo(sx, sy);
      g.quadraticCurveTo(cx + (x0 - cx) * 1.05, info.top + 40 + Math.abs(u - .5) * 60, x0, y0);
      var last = Math.max(2, Math.floor((L.length - 1) * len));
      for (k = 1; k <= last; k++) {
        var x = L[k][0] + (R[k][0] - L[k][0]) * u + Math.sin(k * .6 + ph) * sh.amp * .35, y = L[k][1];
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }

  function gradient(g, c, y0, y1) { var gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c[0]); gr.addColorStop(.45, c[1]); gr.addColorStop(1, c[2]); return gr; }

  function body(g, L, cx, dy) {
    // neck, then shoulders in the garment colour, with one fold line
    dy = dy || 0; g.save(); g.translate(0, dy);
    g.fillStyle = L.skin; g.fillRect(cx - 27, 290 - dy, 54, 110 + dy);
    g.fillStyle = mix(L.skin, '#000000', .12); g.fillRect(cx - 27, 290, 54, 18);
    g.beginPath(); g.moveTo(cx - 170, 500); g.bezierCurveTo(cx - 158, 430, cx - 92, 396, cx - 34, 388); g.quadraticCurveTo(cx, 400, cx + 34, 388); g.bezierCurveTo(cx + 92, 396, cx + 158, 430, cx + 170, 500); g.closePath();
    g.fillStyle = L.garment; g.fill();
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx - 34, 388); g.quadraticCurveTo(cx, 404, cx + 34, 388); g.stroke();
    g.restore();
  }

  function coilsMass(g, L, cx, front, seed) {
    var r = rnd(seed), pts = [], i, rx = 138, ry = 140, cy = 226, bottom = front ? 362 : 380;
    for (i = 0; i < 160; i++) {
      var a = r() * Math.PI * 2, d = Math.sqrt(r());
      var x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      if (y > bottom) continue;
      pts.push([x, y, 20 + r() * 16]);
    }
    pts.sort(function (p, q) { return p[1] - q[1]; });
    pts.forEach(function (p) {
      var t = Math.max(0, Math.min(1, (p[1] - 90) / (bottom - 90)));
      g.fillStyle = hairAt(L.hair, t); g.beginPath(); g.arc(p[0], p[1], p[2], 0, Math.PI * 2); g.fill();
    });
    g.lineCap = 'round';
    pts.forEach(function (p, k) {
      g.strokeStyle = k % 4 ? 'rgba(25,10,6,.16)' : 'rgba(255,235,210,.12)'; g.lineWidth = 1.1;
      g.beginPath(); g.arc(p[0], p[1] + p[2] * .2, p[2] * .5, k * 1.3 + .4, k * 1.3 + 2.2); g.stroke();
    });
  }

  function chignon(g, L, cx, seed) {
    g.save();
    g.beginPath(); g.ellipse(cx, 214, 88, 104, 0, 0, Math.PI * 2);
    g.fillStyle = gradient(g, L.hair, 110, 320); g.fill(); g.clip();
    var r = rnd(seed); g.lineCap = 'round';
    for (var i = 0; i < 46; i++) {
      var a = Math.PI + (i / 45) * Math.PI, sx = cx + Math.cos(a) * 90, sy = 214 + Math.sin(a) * 104;
      g.strokeStyle = r() > .5 ? 'rgba(255,240,215,.22)' : 'rgba(30,14,10,.16)'; g.lineWidth = 1 + r() * 1.4;
      g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(cx + (sx - cx) * .6, 250, cx + (sx - cx) * .12, 300); g.stroke();
    }
    g.restore();
    // the bun, low at the nape, wound in a spiral
    g.beginPath(); g.ellipse(cx, 304, 50, 40, 0, 0, Math.PI * 2); g.fillStyle = gradient(g, [L.hair[1], L.hair[1], L.hair[2]], 264, 344); g.fill();
    g.lineCap = 'round';
    for (var k = 0; k < 7; k++) { g.strokeStyle = k % 2 ? 'rgba(255,240,215,.3)' : 'rgba(30,14,10,.2)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, 304, 44 - k * 6, 34 - k * 5, 0, k * .7, k * .7 + 4.4); g.stroke(); }
    // a small sprig pinned beside it
    if (L.sprig === false) return;
    g.fillStyle = L.accent || '#c18a4e'; g.strokeStyle = mix(L.accent || '#c18a4e', '#000000', .3); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(cx + 40, 300); g.quadraticCurveTo(cx + 66, 280, cx + 86, 238); g.stroke();
    for (var j = 0; j < 6; j++) {
      var t = (j + 1) / 7, lx = cx + 40 + 46 * t, ly = 300 - 62 * t * (1 + (1 - t) * .3), side = j % 2 ? 1 : -1;
      g.beginPath(); g.ellipse(lx + side * 8, ly - 3, 9, 3.6, side > 0 ? -.3 : -1.9, 0, Math.PI * 2); g.fill();
    }
  }

  function backView(g, L, seed, noBody) {
    var cx = 200;
    if (!noBody) body(g, L, cx);
    if (L.style === 'coils') { coilsMass(g, L, cx, false, seed); return; }
    if (L.style === 'chignon') { chignon(g, L, cx, seed); return; }
    var sh = SHAPES[L.style] || SHAPES.waves;
    g.save();
    var info = massPath(g, sh, cx);
    g.fillStyle = gradient(g, L.hair, 110, sh.yb); g.fill();
    g.clip();
    strands(g, info, sh, L.hair, seed, cx);
    var sheen = g.createRadialGradient(cx - 34, 168, 4, cx - 34, 168, 90); sheen.addColorStop(0, 'rgba(255,245,230,.26)'); sheen.addColorStop(1, 'rgba(255,245,230,0)');
    g.fillStyle = sheen; g.fillRect(0, 0, 400, 500);
    g.restore();
  }

  function frontView(g, L, seed) {
    var cx = 200;
    // a closer crop than the back views: the head fills more of the arch
    g.translate(200, 230); g.scale(1.16, 1.16); g.translate(-200, -230);
    // hair that falls behind the shoulders comes first
    var sh = SHAPES[L.style] || SHAPES.waves;
    if (L.style === 'coils') coilsMass(g, L, cx, true, seed);
    else if (L.style !== 'crop' && L.style !== 'chignon') {
      g.save(); var info = massPath(g, sh, cx); g.fillStyle = gradient(g, L.hair, 110, sh.yb); g.fill(); g.clip(); strands(g, info, sh, L.hair, seed, cx); g.restore();
    }
    body(g, L, cx, -34);
    // ears for short styles, then the face: a plain oval, no features drawn
    if (L.style === 'crop' || L.style === 'chignon') { g.fillStyle = mix(L.skin, '#000000', .06); g.beginPath(); g.ellipse(cx - 70, 236, 11, 18, 0, 0, 7); g.ellipse(cx + 70, 236, 11, 18, 0, 0, 7); g.fill(); }
    g.fillStyle = L.skin; g.beginPath(); g.ellipse(cx, 228, 68, 86, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.07)'; g.beginPath(); g.ellipse(cx, 312, 40, 10, 0, 0, Math.PI * 2); g.fill();
    // the front of the hair: a cap with a side parting, a fringe or close crop
    var gr = gradient(g, L.hair, 120, 300);
    g.fillStyle = gr; g.beginPath();
    if (L.style === 'coils') {
      var r = rnd(seed + 3);
      for (var i = 0; i < 14; i++) { var a = Math.PI * (1.02 + i / 13 * .96); g.moveTo(cx + Math.cos(a) * 74 + 24, 200 + Math.sin(a) * 74); g.arc(cx + Math.cos(a) * 74, 200 + Math.sin(a) * 74, 22 + r() * 8, 0, Math.PI * 2); }
      g.fill(); return;
    }
    if (L.fringe) {
      g.moveTo(cx - 74, 236); g.bezierCurveTo(cx - 86, 120, cx + 86, 120, cx + 74, 236); g.lineTo(cx + 66, 186); g.quadraticCurveTo(cx, 194, cx - 66, 186); g.closePath();
    } else if (L.style === 'crop') {
      g.moveTo(cx - 72, 218); g.bezierCurveTo(cx - 84, 92, cx + 84, 92, cx + 72, 218); g.quadraticCurveTo(cx + 64, 166, cx + 24, 158); g.quadraticCurveTo(cx - 44, 146, cx - 72, 218); g.closePath();
    } else if (L.style === 'chignon') {
      g.moveTo(cx - 70, 222); g.bezierCurveTo(cx - 82, 104, cx + 82, 104, cx + 70, 222); g.quadraticCurveTo(cx + 50, 160, cx - 10, 156); g.quadraticCurveTo(cx - 56, 166, cx - 70, 222); g.closePath();
      g.fill(); g.beginPath(); g.ellipse(cx, 124, 34, 25, 0, 0, Math.PI * 2); g.fillStyle = gradient(g, [L.hair[1], L.hair[1], L.hair[2]], 99, 149);
    } else {
      // side part with a panel falling past the face on each side
      var drop = Math.min(sh.yb, 420);
      g.moveTo(cx - 20, 134); g.bezierCurveTo(cx - 92, 126, cx - 100, 230, cx - 92, drop - 40); g.lineTo(cx - 70, drop - 30); g.bezierCurveTo(cx - 70, 290, cx - 74, 190, cx - 20, 134);
      g.moveTo(cx - 20, 134); g.bezierCurveTo(cx + 64, 118, cx + 100, 200, cx + 92, drop - 40); g.lineTo(cx + 70, drop - 30); g.bezierCurveTo(cx + 72, 280, cx + 70, 160, cx - 20, 134);
    }
    g.fill();
    g.strokeStyle = 'rgba(255,240,215,.22)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 26, 136); g.quadraticCurveTo(cx + 30, 140, cx + 60, 190); g.stroke();
  }

  /** Draws one portrait into a canvas that is styled 4:5. look: {view, style, hair:[root,mid,ends], skin, garment, bg, accent, fringe} */
  function draw(canvas, L, opts) {
    opts = opts || {};
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth || 400, h = canvas.clientHeight || 500;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    var g = canvas.getContext('2d'), s = Math.max(w / 400, h / 500);
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w - 400 * s) / 2, dpr * (h - 500 * s));
    g.fillStyle = L.bg; g.fillRect(-200, -200, 800, 900);
    var glow = g.createRadialGradient(130, 90, 10, 130, 90, 320); glow.addColorStop(0, 'rgba(255,250,240,.5)'); glow.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = glow; g.fillRect(-200, -200, 800, 900);
    if ((L.view || 'back') === 'back') backView(g, L, L.seed || 7); else frontView(g, L, L.seed || 7);
    return g;
  }

  /** Average colour of the hair in horizontal slices (top to bottom), read from a hair-only drawing. */
  function hairBands(L, count) {
    var c = document.createElement('canvas'); c.width = 200; c.height = 250;
    var g = c.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0);
    backView(g, Object.assign({}, L, { sprig: false }), L.seed || 7, true);
    var d = g.getImageData(0, 0, 200, 250).data, y, x, top = 250, bot = 0;
    for (y = 0; y < 250; y++) for (x = 0; x < 200; x += 2) { if (d[(y * 200 + x) * 4 + 3] > 200) { if (y < top) top = y; if (y > bot) bot = y; } }
    var out = [], step = (bot - top + 1) / count;
    for (var i = 0; i < count; i++) {
      var r = 0, gg = 0, b = 0, n = 0, y0 = Math.floor(top + i * step), y1 = Math.floor(top + (i + 1) * step);
      for (y = y0; y < y1; y++) for (x = 0; x < 200; x++) { var k = (y * 200 + x) * 4; if (d[k + 3] > 200) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; } }
      out.push(n ? [Math.round(r / n), Math.round(gg / n), Math.round(b / n)] : [128, 100, 80]);
    }
    return out;
  }

  window.ORIEL_ART = { draw: draw, hairBands: hairBands, mix: mix };
})();
