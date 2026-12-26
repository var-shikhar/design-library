// Oversize claim: a juice bar's headline told by size. "the" sits small at the top; under it every letter of
// TALLEST is stretched taller than the screen, set in a staircase, so scrolling reads the word letter by letter as
// each one slides up and out under the header. A ruler on the left edge measures how far you have travelled
// ("182 cm of glass so far"). Then GLASS arrives and settles under the header, and a drawn glass of layered juice
// rises from the bottom edge, wobbling with the speed of your scroll, with fizz lines either side. Point at the
// glass and its bubbles drift toward the pointer. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fx'), g = cv.getContext('2d'), endEl = document.getElementById('end');
  var S = DEMO.vscroll({ max: 1, wheel: .00048, touch: .0016, ease: reduce ? 1 : .09 });

  var BG = T ? T.bg : '#0d3a29', INK = T ? T.acc : '#d8f45c', SOFT = T ? T.fg : '#f4f7de', HOT = T ? (T.mode === 'dark' ? T.acc : T.acc) : '#ff6f59';
  var WORD2 = T ? T.fg : '#ff6f59', RULE = T ? T.muted : 'rgba(244,247,222,.55)';
  if (T) document.documentElement.style.setProperty('--hot', T.acc);
  var FONT = T ? T.font : 'Syne', WEIGHT = T && T.font === 'Instrument Serif' ? '400' : '800';
  var SERIF = T && T.font === 'Instrument Serif' ? 'Fraunces' : 'Instrument Serif';

  var W = 0, H = 0, HDR = 64, M = 0, RUL = 0;
  var tall = [], word2 = [], F = 0, cap = 0, F2 = 0, cap2 = 0;
  var y0, st, Hl, g2top0, g2top1, g2h, TR, P1 = .72;

  function layoutWord(text, avail) {
    g.font = WEIGHT + ' 100px "' + FONT + '"';
    var ws = text.split('').map(function (c) { return g.measureText(c).width; });
    var gap = 100 * .035, total = ws.reduce(function (a, b) { return a + b; }, 0) + gap * (text.length - 1);
    var f = 100 * avail / total;
    g.font = WEIGHT + ' ' + f + 'px "' + FONT + '"';
    var m = g.measureText('T'), c = m.actualBoundingBoxAscent || f * .7;
    var x = 0, out = [];
    text.split('').forEach(function (ch, i) { var w = ws[i] * f / 100; out.push({ ch: ch, x: x, w: w }); x += w + gap * f / 100; });
    return { list: out, f: f, cap: c };
  }
  function resize() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    RUL = Math.max(52, Math.min(80, W * .06)); M = RUL + Math.max(14, W * .02);
    var a = layoutWord('TALLEST', W - M - Math.max(14, W * .025)); tall = a.list; F = a.f; cap = a.cap;
    var b = layoutWord('GLASS', W - M - Math.max(14, W * .025)); word2 = b.list; F2 = b.f; cap2 = b.cap;
    y0 = H * .37; st = H * .2; Hl = H * 1.28; g2h = H * .27;
    g2top0 = y0 + 6 * st + Hl + H * .12; g2top1 = HDR + H * .045;
    TR = g2top0 - g2top1;
    dirty = true;
  }

  // ---- the glass, drawn in local units (origin at its bottom centre)
  var bubbles = [];
  for (var i = 0; i < 46; i++) bubbles.push({ u: (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1, v: (Math.sin(i * 78.233) * 12543.123 % 1 + 1) % 1, r: 1.6 + (i % 5) * .9, ox: 0, oy: 0 });
  var wob = { a: 0, va: 0, slosh: 0 }, ptr = { x: -1e4, y: -1e4, inside: false };

  function band(y, amp, ph, gw) { var pts = []; for (var k = 0; k <= 24; k++) { var x = -gw / 2 + gw * k / 24; pts.push([x, y + Math.sin(k * .7 + ph) * amp + Math.sin(k * 1.9 + ph * 1.6) * amp * .4]); } return pts; }
  function drawGlass(cx, by, gh, r) {
    var gw = gh * .52, gb = gw * .8, tilt = wob.a, amp = Math.min(gh * .03, wob.slosh * gh * .04 + gh * .004);
    g.save(); g.translate(cx, by);
    // coaster and shadow
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(gw * .08, 6, gw * .78, gh * .045, 0, 0, 7); g.fill();
    g.fillStyle = HOT; g.beginPath(); g.ellipse(0, 2, gw * .7, gh * .04, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(0, 0, gw * .52, gh * .026, 0, 0, 7); g.fill();
    g.rotate(tilt);
    // the glass body as a path
    function body() { g.beginPath(); g.moveTo(-gb / 2, 0); g.lineTo(-gw / 2, -gh); g.lineTo(gw / 2, -gh); g.lineTo(gb / 2, 0); g.closePath(); }
    // straw behind the liquid line
    g.save(); g.translate(gw * .12, -gh * .55); g.rotate(.32);
    var sw = gw * .075, sl = gh * .8;
    g.beginPath(); g.rect(-sw / 2, -sl, sw, sl); g.clip();
    g.fillStyle = '#fff4e2'; g.fillRect(-sw / 2, -sl, sw, sl);
    g.fillStyle = HOT; for (var s = 0; s < sl; s += sw * 1.6) { g.beginPath(); g.moveTo(-sw / 2, -s); g.lineTo(sw / 2, -s - sw * .9); g.lineTo(sw / 2, -s - sw * 1.6); g.lineTo(-sw / 2, -s - sw * .7); g.closePath(); g.fill(); }
    g.restore();
    g.save(); body(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(-gw, -gh, gw * 2, gh);
    // liquid bands, the surface tilting against the wobble
    g.rotate(-tilt * .85);
    var lv = [[0, '#6fbf3f'], [.29, '#ffb21e'], [.54, '#ff5b5e'], [.79, '#fff0d4'], [.88, null]];
    var ph = S.cur * 22;
    for (var b = 0; b < 4; b++) {
      var lo = band(-gh * lv[b][0] + (b ? 0 : gh * .2), b ? amp : 0, ph + b * 1.3, gw * 1.4), hi = band(-gh * lv[b + 1][0], amp * (b === 3 ? 1.4 : 1), ph + (b + 1) * 1.3, gw * 1.4);
      g.fillStyle = lv[b][1]; g.beginPath(); g.moveTo(lo[0][0], lo[0][1]);
      lo.forEach(function (p) { g.lineTo(p[0], p[1]); }); for (var k = hi.length - 1; k >= 0; k--) g.lineTo(hi[k][0], hi[k][1]); g.closePath(); g.fill();
      // a soft shine at the top of each band
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = gh * .006; g.beginPath(); hi.forEach(function (p, k) { k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
    }
    // kiwi seeds, mango cubes, strawberry specks
    g.fillStyle = '#1d2410';
    for (var q = 0; q < 26; q++) { var ang = q * 2.39996, rr = (q % 7) / 7; g.beginPath(); g.ellipse(Math.cos(ang) * gw * .36 * rr + (q % 2 ? 4 : -4), -gh * (.06 + (q * .037) % .19), 2.2, 3.6, ang, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,236,170,.75)';
    for (q = 0; q < 9; q++) { var mx = -gw * .34 + (q * .37 % 1) * gw * .68, my = -gh * (.33 + (q * .53 % 1) * .17); g.save(); g.translate(mx, my); g.rotate(q); g.fillRect(-gh * .016, -gh * .016, gh * .032, gh * .032); g.restore(); }
    g.fillStyle = 'rgba(255,240,200,.85)';
    for (q = 0; q < 30; q++) { g.beginPath(); g.arc(-gw * .4 + (q * .618 % 1) * gw * .8, -gh * (.57 + (q * .377 % 1) * .19), 1.6, 0, 7); g.fill(); }
    // ice
    [[-.16, .8, .3], [.13, .84, -.4], [-.02, .73, .9]].forEach(function (c) {
      g.save(); g.translate(gw * c[0], -gh * c[1]); g.rotate(c[2] + tilt * .5); var s2 = gw * .2;
      g.fillStyle = 'rgba(235,250,255,.38)'; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5;
      g.beginPath(); if (g.roundRect) g.roundRect(-s2 / 2, -s2 / 2, s2, s2, s2 * .2); else g.rect(-s2 / 2, -s2 / 2, s2, s2); g.fill(); g.stroke(); g.restore();
    });
    // bubbles (they drift toward the pointer)
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.3;
    bubbles.forEach(function (bb) {
      var vy = -gh * (.05 + bb.v * .7), half = (gb + (gw - gb) * (.05 + bb.v * .7)) / 2;
      var x = (bb.u - .5) * 1.7 * half + bb.ox, y = vy + bb.oy;
      g.beginPath(); g.arc(x, y, bb.r * gh / 420, 0, 7); g.stroke();
    });
    g.restore();
    // glass walls, rim, highlight
    body(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = gh * .012; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(-gb * .38, -gh * .04); g.lineTo(-gw * .42, -gh * .95); g.lineTo(-gw * .34, -gh * .95); g.lineTo(-gb * .3, -gh * .04); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = gh * .008; g.beginPath(); g.ellipse(0, -gh, gw / 2, gh * .03, 0, 0, 7); g.stroke();
    // lime wheel on the rim
    g.save(); g.translate(-gw * .38, -gh * 1.0); g.rotate(-.5); var lr = gw * .2;
    g.fillStyle = '#4e8f22'; g.beginPath(); g.arc(0, 0, lr, 0, 7); g.fill();
    g.fillStyle = '#f4ffd4'; g.beginPath(); g.arc(0, 0, lr * .88, 0, 7); g.fill();
    g.fillStyle = '#b6e254'; for (var sgm = 0; sgm < 8; sgm++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, lr * .78, sgm / 8 * 6.283 + .07, (sgm + 1) / 8 * 6.283 - .07); g.closePath(); g.fill(); }
    g.fillStyle = BG; g.fillRect(-lr * 1.1, -lr * .05, lr * .3, lr * .1);
    g.restore();
    g.restore();
    return { gw: gw, gb: gb };
  }
  function zig(x, y, len, ang, k, col, lw) {
    if (k <= 0) return;
    var n = 7, seg = len / n, amp = len * .07, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, drawn = len * k;
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y);
    for (var i = 1; i <= n; i++) { var d = Math.min(i * seg, drawn), o = (i % 2 ? 1 : -1) * amp * (d === i * seg ? 1 : .5); g.lineTo(x + dx * d + nx * o, y + dy * d + ny * o); if (d >= drawn) break; }
    g.stroke();
  }

  // each letter starts to move a little after the one before it, so the word is read left to right
  function soft(x) { var R = H * .16; return x <= 0 ? 0 : x < R ? x * x / (2 * R) : x - R / 2; }

  // ---- one frame of the whole page
  var dirty = true, lastCur = -1, lastPx = -1, lastPy = -1;
  function frame() {
    var p = Math.max(0, Math.min(1, S.cur)), kt = Math.min(1, p / P1), travel = kt * TR;
    var rise = p <= P1 ? 0 : (p - P1) / (1 - P1);
    var vpx = S.v / P1 * TR;
    // wobble spring: kicked by scroll speed once the glass is up
    var settle = Math.abs(wob.a) + Math.abs(wob.va) + wob.slosh;
    if (rise > 0 && !reduce) wob.va += -vpx * .00007;
    if (settle > .0004 || Math.abs(vpx) > .05) { wob.va += -wob.a * .08; wob.va *= .88; wob.a += wob.va; wob.slosh = wob.slosh * .93 + Math.abs(wob.va) * 2.2; dirty = true; }
    else { wob.a = 0; wob.va = 0; wob.slosh = 0; }
    // bubbles toward the pointer
    var moved = false;
    bubbles.forEach(function (bb) {
      var tx = 0, ty = 0;
      if (ptr.inside) { var bx = ptr.lx - (bb.u - .5) * ptr.half * 1.7, byy = ptr.ly + ptr.gh * (.05 + bb.v * .7), d = Math.hypot(bx, byy) || 1, pull = Math.min(1, 140 / d) * ptr.gh * .07; tx = bx / d * pull; ty = byy / d * pull; }
      var nx = bb.ox + (tx - bb.ox) * (reduce ? 1 : .08), ny = bb.oy + (ty - bb.oy) * (reduce ? 1 : .08);
      if (Math.abs(nx - bb.ox) + Math.abs(ny - bb.oy) > .02) moved = true;
      bb.ox = nx; bb.oy = ny;
    });
    if (moved) dirty = true;
    if (Math.abs(S.cur - lastCur) > 1e-5) dirty = true;
    if (!dirty || !W) { requestAnimationFrame(frame); return; }
    dirty = false; lastCur = S.cur;

    g.fillStyle = BG; g.fillRect(0, 0, W, H);
    var skew = reduce ? 0 : Math.max(-.14, Math.min(.14, vpx * .0016));
    // "the"
    var theSize = H * .12; g.fillStyle = SOFT; g.font = 'italic 400 ' + theSize + 'px "' + SERIF + '"'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillText('the', M, y0 - H * .035 - soft(travel));
    // TALLEST: each letter stretched taller than the screen, in a staircase
    var sy = Hl / cap;
    var grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, INK); grad.addColorStop(1, INK);
    g.font = WEIGHT + ' ' + F + 'px "' + FONT + '"'; g.fillStyle = INK;
    tall.forEach(function (L, i) {
      var top = y0 - soft(travel - i * st);
      if (top > H || top + Hl < 0) return;
      g.save(); g.translate(M + L.x, top); g.transform(1, 0, -skew, 1, 0, 0); g.scale(1, sy); g.fillText(L.ch, 0, cap); g.restore();
    });
    // GLASS: comes up behind and settles under the header
    var g2top = Math.max(g2top1, g2top0 - travel), sy2 = g2h / cap2;
    g.font = WEIGHT + ' ' + F2 + 'px "' + FONT + '"'; g.fillStyle = WORD2;
    if (g2top < H) word2.forEach(function (L) { g.save(); g.translate(M + L.x, g2top); g.transform(1, 0, -skew * .6, 1, 0, 0); g.scale(1, sy2); g.fillText(L.ch, 0, cap2); g.restore(); });

    // the glass rising from the bottom edge, with fizz either side
    var gh = Math.min(H * .5, (W - M) * .85), cx = M + (W - M) * .5;
    var e = rise <= 0 ? 0 : 1 - Math.pow(1 - rise, 3);
    var by = H + gh * 1.15 - e * (gh * 1.15 + H * .045);
    if (rise > 0) {
      var dims = drawGlass(cx, by, gh, rise);
      ptr.half = (dims.gb + dims.gw) / 4; ptr.gh = gh; ptr.cx = cx; ptr.by = by;
      var fk = Math.max(0, (rise - .45) / .55), cols = [INK, HOT, SOFT];
      for (var z = 0; z < 3; z++) {
        var ang = -Math.PI / 2 - .55 - z * .32, len = gh * (.3 - z * .04), off = dims.gw * .62;
        zig(cx - off, by - gh * (.52 + z * .1), len, ang - .0, Math.min(1, fk * 1.4 - z * .2), cols[z], Math.max(3, gh * .014));
        zig(cx + off, by - gh * (.52 + z * .1), len, -Math.PI - ang, Math.min(1, fk * 1.4 - z * .2), cols[(z + 1) % 3], Math.max(3, gh * .014));
      }
    } else ptr.gh = 0;
    endEl.style.opacity = Math.max(0, (rise - .6) / .4).toFixed(3);

    // the ruler on the left edge: ticks travel with the word, a marker reads the distance
    var pxcm = H / 72, mk = H * .5, cm = travel / pxcm;
    g.fillStyle = BG; g.fillRect(0, HDR, RUL, H - HDR);
    g.strokeStyle = RULE; g.lineWidth = 1; g.beginPath(); g.moveTo(RUL + .5, HDR); g.lineTo(RUL + .5, H); g.stroke();
    g.font = '500 10px "Space Grotesk", monospace'; g.textAlign = 'right'; g.fillStyle = RULE;
    var c0 = Math.floor(cm - (mk - HDR) / pxcm) - 1, c1 = Math.ceil(cm + (H - mk) / pxcm) + 1;
    for (var c = Math.max(0, c0); c <= c1; c++) {
      var y = mk + (c - cm) * pxcm; if (y < HDR) continue;
      var lt = c % 10 === 0 ? RUL * .5 : c % 5 === 0 ? RUL * .32 : RUL * .18;
      g.beginPath(); g.moveTo(RUL - lt, y + .5); g.lineTo(RUL, y + .5); g.stroke();
      if (c % 10 === 0) g.fillText(String(c), RUL - lt - 4, y + 3.5);
    }
    // the reading line across the page and the marker
    g.strokeStyle = HOT; g.setLineDash([3, 6]); g.globalAlpha = rise > 0 ? .25 * (1 - rise) : .7; g.beginPath(); g.moveTo(RUL, mk + .5); g.lineTo(W, mk + .5); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
    g.fillStyle = HOT; g.beginPath(); g.moveTo(RUL - 1, mk); g.lineTo(RUL + 11, mk - 7); g.lineTo(RUL + 11, mk + 7); g.closePath(); g.fill();
    var label = rise > .3 ? Math.round(cm) + ' cm. Worth the climb.' : Math.round(cm) + ' cm of glass so far';
    g.font = '600 12px "Space Grotesk", monospace'; g.textAlign = 'left';
    var lw2 = g.measureText(label.toUpperCase()).width + 20;
    g.fillStyle = HOT; if (g.roundRect) { g.beginPath(); g.roundRect(RUL + 14, mk - 13, lw2, 26, 13); g.fill(); } else g.fillRect(RUL + 14, mk - 13, lw2, 26);
    g.fillStyle = BG; g.fillText(label.toUpperCase(), RUL + 24, mk + 4.5);
    requestAnimationFrame(frame);
  }

  addEventListener('pointermove', function (e) {
    if (!ptr.gh) { ptr.inside = false; return; }
    var lx = e.clientX - ptr.cx, ly = e.clientY - ptr.by;
    ptr.inside = Math.abs(lx) < ptr.half * 1.25 && ly < 0 && ly > -ptr.gh * 1.05;
    ptr.lx = lx; ptr.ly = ly;
  });
  addEventListener('pointerleave', function () { ptr.inside = false; });
  addEventListener('resize', resize);
  DEMO.fonts([WEIGHT + ' 40px "' + FONT + '"', 'italic 400 40px "' + SERIF + '"', '500 10px "Space Grotesk"', '600 12px "Space Grotesk"']).then(function () {
    resize(); requestAnimationFrame(frame);
  });
})();
