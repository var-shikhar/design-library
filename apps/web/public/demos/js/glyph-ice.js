// Glyph ice: a block of ice drawn only with type characters, with one object frozen inside it. Each character is
// one ray into a small 3D scene: the ice faces take light, airy glyphs and crisp edges, the object inside takes
// dense ones in a warm colour. Drag or scroll to turn the block; move the pointer across it and it thaws where
// you pass, so the object shows through clearly; click to swap the object and freeze the block again. A bar of
// characters fills with how much of the block you have thawed. Our own code; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('ice'), g = cv.getContext('2d'), barEl = document.getElementById('bar'), whatEl = document.getElementById('what');
  var BG1 = T ? T.bg : '#a7adba', BG2 = T ? T.bg : '#8e96a6';
  var HOTD = T ? T.acc : '#c75a35', ICE = T ? T.fg : '#f6f8fc', EDGE = T ? T.fg : '#18202f', HOT = T ? T.acc : '#ff6a2b', DIM = T ? T.muted : '#5d6678';
  if (T) { document.body.style.background = T.bg; document.body.style.color = T.fg; }
  var OBJ = [{ n: 'TORUS · NO. 01' }, { n: 'GEM · NO. 02' }, { n: 'TRIO · NO. 03' }];
  var obj = 0;

  // ---- grid
  var W, H, cw, chh, cols, rows, melt, frost, scale, ox, oy, dpr;
  function resize() {
    dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    chh = Math.max(10, Math.min(15, Math.round(H / 58))); cw = Math.round(chh * .62);
    cols = Math.ceil(W / cw); rows = Math.ceil(H / chh);
    melt = new Float32Array(cols * rows); frost = new Float32Array(cols * rows);
    for (var i = 0; i < frost.length; i++) { var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; frost[i] = x - Math.floor(x); }
    scale = Math.min(W * .15, H * .215); ox = W > 760 ? W * .63 : W * .5; oy = H * .53; dirty = true;
  }

  // ---- maths
  function len(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }
  function sdf(x, y, z) {
    if (obj === 0) { // a torus, tipped
      var c = .82, s = .57, yy = y * c - z * s, zz = y * s + z * c, q = Math.sqrt(x * x + zz * zz) - .5; return Math.sqrt(q * q + yy * yy) - .19;
    }
    if (obj === 1) { // an octahedron gem
      return (Math.abs(x) + Math.abs(y * 1.15) + Math.abs(z) - .66) * .577;
    }
    var a = len(x - .26, y + .14, z) - .3, b = len(x + .24, y + .16, z + .08) - .27, d = len(x, y - .3, z - .05) - .25; // three spheres, smoothly joined
    function smin(p, q) { var h = Math.max(0, Math.min(1, .5 + .5 * (q - p) / .16)); return q + (p - q) * h - .16 * h * (1 - h); }
    return smin(smin(a, b), d);
  }
  var LX = .45, LY = .62, LZ = .64; // the way the light travels, view space: from top left, in front of the block
  (function () { var l = len(LX, LY, LZ); LX /= l; LY /= l; LZ /= l; })();

  var RAMP_OBJ = ' .:-=+*#%@', RAMP_ICE = " .'`:;-=+", SCR = '#%&*+=-:.<>/\\|';
  // ---- state: turning (yaw, pitch) eases to targets; melt grows where the pointer passes
  var yaw = .62, pitch = -.42, tyaw = .62, tpitch = -.42, spin = 0, tspin = 0, drag = null, dirty = true, lastTime = 0, swapFx = 0;
  addEventListener('wheel', function (e) { var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (e.deltaMode === 1) d *= 30; tyaw += d * .0026; tspin += d * .0018; dirty = true; }, { passive: true });
  addEventListener('pointerdown', function (e) { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, moved: 0 }; });
  addEventListener('pointermove', function (e) {
    if (drag) { var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); tyaw += dx * .008; tpitch = Math.max(-1.2, Math.min(1.2, tpitch - dy * .006)); drag.x = e.clientX; drag.y = e.clientY; }
    warm(e.clientX, e.clientY, Math.min(1, (Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0)) / 40 + .15)); dirty = true;
  }, { passive: true });
  addEventListener('pointerup', function (e) { if (drag && drag.moved < 6) swap(); drag = null; });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { tyaw += .3; dirty = true; } if (e.key === 'ArrowLeft') { tyaw -= .3; dirty = true; }
    if (e.key === 'ArrowUp') { tpitch = Math.max(-1.2, tpitch - .2); dirty = true; } if (e.key === 'ArrowDown') { tpitch = Math.min(1.2, tpitch + .2); dirty = true; }
    if (e.key === 'Enter' || e.key === ' ') swap();
  });
  var ty = null;
  addEventListener('touchstart', function (e) { ty = e.touches[0].clientX; }, { passive: true });
  addEventListener('touchend', function () { ty = null; });
  function swap() { obj = (obj + 1) % OBJ.length; whatEl.innerHTML = 'INSIDE  <b>' + OBJ[obj].n + '</b>'; swapFx = 1; dirty = true; }
  function warm(x, y, f) {
    if (!melt) return; var R = Math.max(4, Math.round(scale * .42 / cw)), cx = Math.floor(x / cw), cy = Math.floor(y / chh), Ry = Math.round(R * cw / chh);
    for (var j = -Ry; j <= Ry; j++) for (var i = -R; i <= R; i++) {
      var xx = cx + i, yy = cy + j; if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
      var d = Math.sqrt((i / R) * (i / R) + (j / Ry) * (j / Ry)); if (d > 1) continue;
      var k = yy * cols + xx; melt[k] = Math.min(1, melt[k] + (1 - d) * (1 - d) * .55 * f);
    }
  }

  // ---- render: one ray per character cell (orthographic), into the block's own space
  function render() {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    // object -> view: v = Rx(pitch) * Ry(yaw) * o ; rows of the matrix
    var m00 = cy, m01 = 0, m02 = sy, m10 = sp * sy, m11 = cp, m12 = -sp * cy, m20 = -cp * sy, m21 = sp, m22 = cp * cy;
    var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, BG1); bg.addColorStop(1, BG2); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var glow = g.createRadialGradient(ox, oy, scale * .2, ox, oy, scale * 2.6); glow.addColorStop(0, T ? 'rgba(255,255,255,0)' : 'rgba(236,241,250,.55)'); glow.addColorStop(1, 'rgba(236,241,250,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.font = '500 ' + chh + 'px "Space Grotesk",ui-monospace,monospace'; g.textBaseline = 'top';
    var B = 1, t = DEMO.time(), px = DEMO.pointer.x, ppy = DEMO.pointer.y, total = 0, thawed = 0;
    // ray direction in object space is the third row of the inverse = third column... view dir (0,0,1) -> object: transpose
    var dx = m20, dy = m21, dz = m22;
    var buckets = {}; function put(col, ch, x, y) { (buckets[col] || (buckets[col] = [])).push(ch, x, y); }
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var k = r * cols + c, sx = c * cw, syy = r * chh;
      var vx = (sx + cw / 2 - ox) / scale, vy = (syy + chh / 2 - oy) / scale, vz = -4;
      // view -> object (transpose)
      var ox0 = m00 * vx + m10 * vy + m20 * vz, oy0 = m01 * vx + m11 * vy + m21 * vz, oz0 = m02 * vx + m12 * vy + m22 * vz;
      // slab test against the block
      var tmin = -1e9, tmax = 1e9, nAx = 0, nSg = 0, ax, inv, t1, t2, o, d;
      for (ax = 0; ax < 3; ax++) {
        o = ax === 0 ? ox0 : ax === 1 ? oy0 : oz0; d = ax === 0 ? dx : ax === 1 ? dy : dz;
        if (Math.abs(d) < 1e-6) { if (o < -B || o > B) { tmin = 1e9; break; } continue; }
        inv = 1 / d; t1 = (-B - o) * inv; t2 = (B - o) * inv; var sg = -1; if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; sg = 1; }
        if (t1 > tmin) { tmin = t1; nAx = ax; nSg = sg; } if (t2 < tmax) tmax = t2;
      }
      var mk = melt[k];
      if (tmin > tmax || tmin > 1e8) {
        // frost in the air: faint, sparse glyphs that scramble near a moving pointer
        var f = frost[k], ddx = (sx - px) / scale, ddy = (syy - ppy) / scale, near = Math.max(0, 1 - Math.sqrt(ddx * ddx + ddy * ddy) * 2.6);
        if (near > .05 && !reduce) { var ci = Math.floor((f * 97 + t * .02) % SCR.length); if (f < near * .7) put(DIM, SCR[ci], sx, syy); }
        else if (f > .965) put(DIM, f > .99 ? '+' : '.', sx, syy);
        continue;
      }
      total++; thawed += mk;
      // hit point on the block surface and its normal
      var hx = ox0 + dx * tmin, hy = oy0 + dy * tmin, hz = oz0 + dz * tmin;
      var nx = nAx === 0 ? nSg : 0, ny = nAx === 1 ? nSg : 0, nz = nAx === 2 ? nSg : 0;
      var vnx = m00 * nx + m01 * ny + m02 * nz, vny = m10 * nx + m11 * ny + m12 * nz, vnz = m20 * nx + m21 * ny + m22 * nz;
      var lam = Math.max(0, -(vnx * LX + vny * LY + vnz * LZ));
      // how close to an edge of this face: the two other axes near +-1
      var u = nAx === 0 ? hy : hx, w = nAx === 2 ? hy : hz, edge = Math.min(B - Math.abs(u), B - Math.abs(w));
      // march the object inside, with a slow extra spin of its own
      var sc = Math.cos(spin), ss = Math.sin(spin), hit = -1, tt2 = tmin, steps = 0;
      while (tt2 < tmax && steps < 48) {
        var qx = ox0 + dx * tt2, qy = oy0 + dy * tt2, qz = oz0 + dz * tt2, rx = qx * sc - qz * ss, rz = qx * ss + qz * sc;
        var dd = sdf(rx, qy, rz); if (dd < .004) { hit = tt2; break; } tt2 += Math.max(dd, .01); steps++;
      }
      var vis = .62 + .38 * mk;
      if (hit > 0) {
        var qx2 = ox0 + dx * hit, qy2 = oy0 + dy * hit, qz2 = oz0 + dz * hit, rx2 = qx2 * sc - qz2 * ss, rz2 = qx2 * ss + qz2 * sc, e = .01;
        var gx = sdf(rx2 + e, qy2, rz2) - sdf(rx2 - e, qy2, rz2), gy = sdf(rx2, qy2 + e, rz2) - sdf(rx2, qy2 - e, rz2), gz = sdf(rx2, qy2, rz2 + e) - sdf(rx2, qy2, rz2 - e);
        // undo the spin on the normal, then to view space
        var bx = gx * sc + gz * ss, bz = -gx * ss + gz * sc, gl = len(bx, gy, bz) || 1; bx /= gl; gy /= gl; bz /= gl;
        var wnx = m00 * bx + m01 * gy + m02 * bz, wny = m10 * bx + m11 * gy + m12 * bz, wnz = m20 * bx + m21 * gy + m22 * bz;
        var l2 = Math.max(0, -(wnx * LX + wny * LY + wnz * LZ)), rim = Math.pow(1 - Math.abs(wnz), 3) * .35;
        var br = Math.min(1, .22 + l2 * .85 + rim); void vis;
        var ch = RAMP_OBJ[Math.max(1, Math.min(9, Math.round(br * 9)))];
        if (edge < .06 && mk < .5) put(EDGE, '#', sx, syy); else put(mk > .3 ? HOT : HOTD, ch, sx, syy);
        continue;
      }
      if (edge < .06) { put(EDGE, edge < .03 ? '#' : '+', sx, syy); continue; }
      var ib = (.18 + lam * .7) * (1 - mk * .9), ich = RAMP_ICE[Math.max(0, Math.min(RAMP_ICE.length - 1, Math.round(ib * (RAMP_ICE.length - 1))))];
      if (mk > .55 && frost[k] < .25) ich = '~';
      if (ich !== ' ') put(ICE, ich, sx, syy);
    }
    for (var col in buckets) { var a = buckets[col]; g.fillStyle = col; g.globalAlpha = col === DIM ? .55 : 1; for (var i = 0; i < a.length; i += 3) g.fillText(a[i], a[i + 1], a[i + 2]); }
    g.globalAlpha = 1;
    // the thaw bar, built from characters
    var pc = total ? thawed / total : 0, n = 26, s = '';
    for (var b = 0; b < n; b++) { var fill = Math.max(0, Math.min(1, pc * n * 1.6 - b * .6)); s += ' .:-=+*#'[Math.round(fill * 7)] === ' ' ? '·' : ' .:-=+*#'[Math.round(fill * 7)]; }
    barEl.textContent = 'THAW   ' + s + '  ' + String(Math.round(pc * 100)).padStart(3, ' ') + '%';
  }

  function frame() {
    var d1 = tyaw - yaw, d2 = tpitch - pitch, d3 = tspin - spin, k = reduce ? 1 : .1;
    if (Math.abs(d1) > 1e-4 || Math.abs(d2) > 1e-4 || Math.abs(d3) > 1e-4) { yaw += d1 * k; pitch += d2 * k; spin += d3 * k; dirty = true; }
    if (swapFx > 0) { // a fresh freeze when the object is swapped: the thaw fades back to ice
      swapFx = Math.max(0, swapFx - .05); for (var i = 0; i < melt.length; i++) melt[i] *= .86; dirty = true;
    }
    var t = DEMO.time(); if (t !== lastTime) { lastTime = t; dirty = true; }
    if (dirty) { render(); dirty = false; }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['500 14px "Space Grotesk"', '400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"']).then(function () { resize(); addEventListener('resize', resize); requestAnimationFrame(frame); });
})();
