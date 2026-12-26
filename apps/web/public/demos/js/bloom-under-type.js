// Bloom under type: a made-up midwinter lake-swimming festival set as a poster: the name and dates in giant,
// condensed capitals in three staggered rows that run off the edges of a frost-white page. Press and hold anywhere
// and a bloom of deep lake-blue ink spreads from that point, quickly at first and then slower, with a lumpy edge,
// thin fingers that reach out as it grows and a pale wash bleeding ahead of it. It grows only while held; drag while
// holding to lead it, and blooms that meet merge. Letters over the ink turn white, so the type reads across both.
// Scrolling down drains the ink back to nothing. "Plain" takes the ink away for a calm black-on-white page, and
// "Hush / Hum" switches a low drone made in code. Our own code, words and drawing; nothing moves until you press,
// point, scroll or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fx'), g = cv.getContext('2d');
  var ring = document.getElementById('ring'), blurb = document.querySelector('.bu-blurb'), meter = document.getElementById('meter');
  var plainBtn = document.getElementById('plain'), humBtn = document.getElementById('hum');

  function hex(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mix(a, b, t) { return a.map(function (x, i) { return x + (b[i] - x) * t; }); }
  function css(c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; }
  var BG, FG, INK, LIGHT, DEEP, KNOCK;
  if (T) {
    BG = hex(T.bg); FG = hex(T.fg); KNOCK = hex(T.bg);
    if (T.mode === 'dark') { INK = hex(T.acc); LIGHT = mix(hex(T.acc), BG, .62); DEEP = mix(hex(T.acc), [0, 0, 0], .28); }
    else { INK = mix(hex(T.acc), FG, .38); LIGHT = mix(hex(T.acc), BG, .58); DEEP = mix(INK, [0, 0, 0], .35); }
  } else { BG = hex('#edf1f2'); FG = hex('#0b1216'); INK = hex('#12456a'); LIGHT = hex('#8ab9d1'); DEEP = hex('#071f33'); KNOCK = hex('#f4f7f8'); }
  var FONT = T ? T.font : 'Inter Tight', WEIGHT = FONT === 'Instrument Serif' ? '400' : '800';

  // ---- canvases: the ink field (one cell per few pixels), its mask, and the type in two colours
  var CELL = 4, gw = 0, gh = 0, field = null, noise = null;
  var inkC = document.createElement('canvas'), ig = inkC.getContext('2d'), img = null;
  var maskC = document.createElement('canvas'), mg = maskC.getContext('2d'), mimg = null;
  var typeA = document.createElement('canvas'), typeB = document.createElement('canvas'), tmp = document.createElement('canvas');
  var grain = document.createElement('canvas');
  var W = 0, H = 0, dpr = 1, rows = [];

  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function makeNoise() {
    // value noise, three octaves, on the cell grid: it roughens the bloom's edge so it reads as ink, not a circle
    var r = seeded(29), out = new Float32Array(gw * gh);
    [[24, .55], [9, .3], [4, .15]].forEach(function (o) {
      var s = o[0], cw = Math.ceil(gw / s) + 2, ch = Math.ceil(gh / s) + 2, v = new Float32Array(cw * ch);
      for (var i = 0; i < v.length; i++) v[i] = r();
      for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
        var fx = x / s, fy = y / s, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
        tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        var a = v[y0 * cw + x0], b = v[y0 * cw + x0 + 1], c = v[(y0 + 1) * cw + x0], d = v[(y0 + 1) * cw + x0 + 1];
        out[y * gw + x] += (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty) * o[1];
      }
    });
    return out;
  }
  function font(size) { return WEIGHT + ' ' + size + 'px "' + FONT + '"'; }
  function layoutType() {
    var SX = FONT === 'Instrument Serif' ? .86 : .74;   // a condensed cut, made by squeezing the letters sideways
    var lines = [{ t: 'COLD WATER CLUB' }, { t: '19\u201423' }, { t: 'JAN' }];
    var c = typeA.getContext('2d'); c.font = font(100);
    var w1 = c.measureText(lines[0].t).width * SX / 100;
    var w2 = c.measureText(lines[1].t).width * SX / 100;
    var s1 = Math.min(W * 1.0 / w1, H * .3), s2 = Math.min((H - 84 - s1 * .78) / 1.86, W * .56 / w2);
    var top = Math.max(66, H * .1);
    lines[0].s = s1; lines[0].x = W * .022; lines[0].y = top + s1 * .74;
    lines[2].s = s2; lines[2].right = W + s2 * .07; lines[2].y = Math.max(lines[0].y + s2 * 1.76, H - Math.max(34, H * .05));
    lines[1].s = s2; lines[1].x = -s2 * .05; lines[1].y = (lines[0].y + lines[2].y - s2 * .74) / 2 + s2 * .37;
    // the short note sits on the right, between the name and the month, when there is room for it
    var room = (lines[2].y - s2 * .74) - (lines[0].y + 26);
    blurb.style.top = (lines[0].y + 26 + Math.max(0, (room - blurb.offsetHeight) / 2)) + 'px';
    blurb.style.visibility = room > blurb.offsetHeight + 8 ? 'visible' : 'hidden';
    rows = lines;
    [[typeA, FG], [typeB, KNOCK]].forEach(function (p) {
      var cc = p[0], x = cc.getContext('2d');
      cc.width = W * dpr; cc.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = css(p[1]);
      lines.forEach(function (L) {
        x.save(); x.font = font(L.s);
        var w = x.measureText(L.t).width * SX, left = L.right != null ? L.right - w : L.x;
        x.translate(left, L.y); x.scale(SX, 1); x.fillText(L.t, 0, 0); x.restore();
      });
    });
  }
  function resize() {
    dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    CELL = W * H > 1.2e6 ? 5 : 4;
    gw = Math.ceil(W / CELL); gh = Math.ceil(H / CELL);
    inkC.width = maskC.width = gw; inkC.height = maskC.height = gh;
    img = ig.createImageData(gw, gh); mimg = mg.createImageData(gw, gh);
    field = new Float32Array(gw * gh); noise = makeNoise();
    tmp.width = cv.width; tmp.height = cv.height;
    // fine paper grain over everything, made once
    grain.width = Math.min(cv.width, 512); grain.height = Math.min(cv.height, 512);
    var gx = grain.getContext('2d'), gd = gx.createImageData(grain.width, grain.height), r = seeded(7);
    for (var k = 0; k < gd.data.length; k += 4) { var v = r() > .5 ? 255 : 0; gd.data[k] = gd.data[k + 1] = gd.data[k + 2] = v; gd.data[k + 3] = Math.round(r() * 16); }
    gx.putImageData(gd, 0, 0);
    layoutType(); dirty = true;
  }

  // ---- blooms: each grows only while its press is held, with fingers that lengthen as it spreads
  var blooms = [], seedN = 3, held = null, drainT = 0;
  function newBloom(x, y) {
    var r = seeded(seedN++ * 7919 + 13), sp = [];
    for (var k = 0; k < 7; k++) sp.push({ a: r() * Math.PI * 2, amp: .35 + r() * .75, p: 60 + r() * 120 });
    var b = { x: x, y: y, r: reduce ? 150 : 14, tr: reduce ? 150 : 14, ph: [r() * 6.3, r() * 6.3, r() * 6.3], sp: sp };
    blooms.push(b); if (blooms.length > 26) blooms.shift();
    return b;
  }
  function radiusAt(b, th) {
    var k = Math.min(1, b.r / 150), R = 1 + .2 * Math.sin(3 * th + b.ph[0]) + .12 * Math.sin(5 * th + b.ph[1]) + .07 * Math.sin(11 * th + b.ph[2]);
    for (var i = 0; i < b.sp.length; i++) { var c = Math.cos(th - b.sp[i].a); if (c > .9) R += b.sp[i].amp * k * Math.pow(c, b.sp[i].p); }
    return R;
  }
  function compute() {
    field.fill(0);
    for (var n = 0; n < blooms.length; n++) {
      var b = blooms[n]; if (b.r < 1) continue;
      var bx = b.x / CELL, by = b.y / CELL, rr = b.r / CELL / .56, reach = rr * 2.4;
      var x0 = Math.max(0, Math.floor(bx - reach)), x1 = Math.min(gw - 1, Math.ceil(bx + reach));
      var y0 = Math.max(0, Math.floor(by - reach)), y1 = Math.min(gh - 1, Math.ceil(by + reach));
      // the edge radius by angle, looked up from a small table rather than worked out per cell
      var TAB = 256, tab = new Float32Array(TAB + 1);
      for (var t = 0; t <= TAB; t++) tab[t] = radiusAt(b, t / TAB * Math.PI * 2 - Math.PI) * rr;
      for (var y = y0; y <= y1; y++) {
        var dy = y - by, row = y * gw;
        for (var x = x0; x <= x1; x++) {
          var dx = x - bx, d = Math.sqrt(dx * dx + dy * dy); if (d > reach) continue;
          var R = tab[Math.round((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * TAB)];
          var q = d / R * (1 + .42 * (noise[row + x] - .5));
          field[row + x] += Math.exp(-q * q * 2.2);
        }
      }
    }
    var D = img.data, M = mimg.data, total = 0;
    for (var i = 0, p = 0; i < field.length; i++, p += 4) {
      var F = field[i];
      var halo = F < .1 ? 0 : F > .46 ? 1 : (F - .1) / .36;
      var core = F < .43 ? 0 : F > .57 ? 1 : (F - .43) / .14;
      var rim = core * (1 - Math.min(1, Math.max(0, (F - .56) / .5)));
      var h = halo * halo * .55, r0 = BG[0] + (LIGHT[0] - BG[0]) * h, g0 = BG[1] + (LIGHT[1] - BG[1]) * h, b0 = BG[2] + (LIGHT[2] - BG[2]) * h;
      var ir = INK[0] + (DEEP[0] - INK[0]) * rim * .85, igc = INK[1] + (DEEP[1] - INK[1]) * rim * .85, ib = INK[2] + (DEEP[2] - INK[2]) * rim * .85;
      D[p] = r0 + (ir - r0) * core; D[p + 1] = g0 + (igc - g0) * core; D[p + 2] = b0 + (ib - b0) * core; D[p + 3] = 255;
      M[p] = M[p + 1] = M[p + 2] = 255; M[p + 3] = core * 255; total += core;
    }
    ig.putImageData(img, 0, 0); mg.putImageData(mimg, 0, 0);
    meter.style.width = Math.min(100, total / field.length * 160) + '%';
  }

  // ---- draw: ink (or plain paper), the type, then the type again in white wherever ink sits under it
  var plain = false, plainK = 0, dirty = true;
  function draw() {
    if (plainK < 1) compute();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = css(BG); g.fillRect(0, 0, cv.width, cv.height);
    var soft = 'blur(' + (CELL * dpr * .4).toFixed(1) + 'px)';
    if (plainK < 1) { g.globalAlpha = 1 - plainK; g.filter = soft; g.drawImage(inkC, 0, 0, cv.width, cv.height); g.filter = 'none'; g.globalAlpha = 1; }
    g.drawImage(typeA, 0, 0);
    if (plainK < 1) {
      var t = tmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, tmp.width, tmp.height); t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high';
      t.filter = soft; t.drawImage(maskC, 0, 0, tmp.width, tmp.height); t.filter = 'none';
      t.globalCompositeOperation = 'source-in'; t.drawImage(typeB, 0, 0); t.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1 - plainK; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
    }
    var pat = g.createPattern(grain, 'repeat'); g.fillStyle = pat; g.fillRect(0, 0, cv.width, cv.height);
  }

  // ---- input: press and hold to bloom, drag to lead it, scroll down to drain
  var px = 0, py = 0, holdSince = 0;
  function onUi(e) { return e.target.closest && e.target.closest('button'); }
  addEventListener('pointerdown', function (e) {
    if (onUi(e) || e.button > 0) return;
    px = e.clientX; py = e.clientY;
    if (plain) return;
    held = newBloom(px, py); holdSince = performance.now(); ring.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(.6)'; dirty = true; hum(true);
  });
  addEventListener('pointermove', function (e) {
    if (!e.clientX && !e.clientY && !held) return;   // the browser's own move at the corner after load
    px = e.clientX; py = e.clientY;
    ring.classList.add('on'); ring.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + (held ? .6 : 1) + ')';
    if (held && Math.hypot(px - held.x, py - held.y) > Math.max(36, held.r * .55)) { held = newBloom(px, py); held.r = held.tr = reduce ? 90 : 24; dirty = true; }
  });
  function release() { if (!held) return; held = null; hum(false); ring.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(1)'; }
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('pointerleave', function () { ring.classList.remove('on'); });
  addEventListener('wheel', function (e) { if (e.deltaY > 0 && blooms.length) drain(e.deltaY); }, { passive: true });
  function drain(amount) { blooms.forEach(function (b) { b.tr = Math.max(0, b.tr - amount * (.16 + b.tr * .0016)); }); dirty = true; }
  // keys: hold Space or Enter to bloom at the next spot on the poster, Arrow Down drains
  var SPOTS = [[.3, .36], [.72, .62], [.18, .74], [.56, .2], [.86, .3]], spot = 0, keyBloom = null;
  addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && !plain && !(e.target.closest && e.target.closest('button'))) {
      e.preventDefault(); if (!keyBloom) { var s = SPOTS[spot++ % SPOTS.length]; keyBloom = held = newBloom(W * s[0], H * s[1]); dirty = true; hum(true); }
    }
    if (e.key === 'ArrowDown' || e.key === 'PageDown') drain(120);
  });
  addEventListener('keyup', function (e) { if ((e.key === ' ' || e.key === 'Enter') && keyBloom) { if (held === keyBloom) { held = null; hum(false); } keyBloom = null; } });

  // ---- the two word toggles
  plainBtn.addEventListener('click', function () {
    plain = !plain; plainBtn.setAttribute('aria-pressed', plain); document.body.classList.toggle('plain', plain);
    if (plain) release(); dirty = true;
  });
  var actx = null, nodes = null, humOn = false;
  function hum(swell) {
    if (!nodes) return; var t = actx.currentTime;
    nodes.f.frequency.cancelScheduledValues(t); nodes.f.frequency.setTargetAtTime(swell ? 900 : 260, t, swell ? .35 : .8);
    nodes.g.gain.cancelScheduledValues(t); nodes.g.gain.setTargetAtTime(humOn ? (swell ? .09 : .045) : 0, t, .4);
  }
  humBtn.addEventListener('click', function () {
    humOn = !humOn; humBtn.setAttribute('aria-pressed', humOn); humBtn.querySelector('span').textContent = humOn ? 'Hum' : 'Hush';
    if (humOn && !actx) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = new AC(); var f = actx.createBiquadFilter(), gn = actx.createGain(); f.type = 'lowpass'; f.frequency.value = 260; gn.gain.value = 0;
      [[55, 'sawtooth'], [55.4, 'sawtooth'], [82.4, 'triangle']].forEach(function (o) { var os = actx.createOscillator(); os.type = o[1]; os.frequency.value = o[0]; os.connect(f); os.start(); });
      f.connect(gn); gn.connect(actx.destination); nodes = { f: f, g: gn };
    }
    if (actx && actx.state === 'suspended') actx.resume();
    hum(!!held);
  });

  // ---- the loop: it only redraws while something is changing
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (held && !reduce) { held.tr = Math.min(Math.max(W, H) * .75, held.tr + 190 * dt / (1 + held.tr / 120)); dirty = true; }
    var moving = false;
    blooms.forEach(function (b) { var d = b.tr - b.r; if (Math.abs(d) > .3) { b.r += reduce ? d : d * Math.min(1, dt * 9); moving = true; } else b.r = b.tr; });
    var before = blooms.length; blooms = blooms.filter(function (b) { return b.tr > 0 || b.r > .5; }); if (blooms.length !== before) moving = true;
    var pk = plain ? 1 : 0; if (plainK !== pk) { plainK += Math.sign(pk - plainK) * Math.min(Math.abs(pk - plainK), reduce ? 1 : dt * 3.2); moving = true; }
    if (dirty || moving) { draw(); dirty = false; }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', function () { resize(); blooms.forEach(function (b) { b.x = Math.min(b.x, W); b.y = Math.min(b.y, H); }); });
  resize();
  DEMO.fonts(['800 100px "Inter Tight"', WEIGHT + ' 100px "' + FONT + '"']).then(function () { layoutType(); dirty = true; });
  requestAnimationFrame(frame);
})();
