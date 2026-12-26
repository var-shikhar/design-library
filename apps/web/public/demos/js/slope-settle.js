// Slope settle: a made-up bike repair co-op signs off with one promise, "If it rolls, ___ fixes it." The letters
// start lying on a steep slope across a mustard band, half sunk below its edge. Scrolling lifts them off the slope
// one after another, left to right, each with a small overshoot, until both lines sit level. The gap in the second
// line stays empty (a dashed slot) until the very end, when the co-op's stencil name stamp drops in from above,
// lands with a thud and pushes the rest of the line apart to make room. A cut-paper wrench and two gears sit on the
// band's corner: the gears turn with the scroll and the wrench rocks each time a letter lands. Scroll back and it
// all slides down the slope again. Our own code, words and drawings; nothing moves until you scroll or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  var band = document.getElementById('band'), h1 = document.getElementById('sentence'), slot = document.getElementById('slot');
  var rail1 = document.getElementById('rail1'), rail2 = document.getElementById('rail2');
  var stamp = document.getElementById('stamp'), stampName = document.getElementById('stampName');
  var tools = document.getElementById('tools'), run = document.getElementById('run');
  var FONT = T ? T.font : 'Syne', WEIGHT = FONT === 'Instrument Serif' ? '400' : (FONT === 'Syne' ? '800' : '700');
  var L1 = 'If it rolls,', L2 = 'fixes it.';
  if (T) stampName.textContent = (T.words[1] || T.words[0]).toUpperCase();
  var S = DEMO.vscroll({ max: 1, wheel: .00036, touch: .0015, ease: .085 });
  var meas = document.createElement('canvas').getContext('2d');

  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function backOut(t) { var c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  // ---- the ticker on the band's top edge: it moves only with the scroll
  (function () {
    var items = ['Flat fixed while you wait', 'Free safety check', 'Tools to borrow', 'Evening classes', 'Pay what you can Tuesdays', 'Spare parts shelf'];
    var html = ''; for (var r = 0; r < 4; r++) items.forEach(function (t) { html += '<span>' + t + '</span><i>✺</i>'; });
    run.innerHTML = html;
  })();

  // ---- cut-paper art: a wheel and a bell in the notched frames, a wrench and two gears on the band's corner
  function stripes(id, col, gap, parent) {
    var defs = svg('defs', {}, parent), p = svg('pattern', { id: id, width: gap, height: gap, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' }, defs);
    svg('rect', { width: gap * .45, height: gap, fill: col }, p);
  }
  function gearPath(n, R, r, hole) {
    var d = '', step = Math.PI * 2 / n;
    for (var i = 0; i < n; i++) {
      var a = i * step, pts = [[a - step * .5, r], [a - step * .22, R], [a + step * .22, R], [a + step * .5, r]];
      pts.forEach(function (p, k) { d += (i === 0 && k === 0 ? 'M' : 'L') + (Math.cos(p[0]) * p[1]).toFixed(2) + ' ' + (Math.sin(p[0]) * p[1]).toFixed(2); });
    }
    return d + 'Z M' + hole + ' 0A' + hole + ' ' + hole + ' 0 1 0 ' + (-hole) + ' 0A' + hole + ' ' + hole + ' 0 1 0 ' + hole + ' 0Z';
  }
  var cs = getComputedStyle(document.body);
  function cv(n) { return cs.getPropertyValue(n).trim(); }
  var COL = { bg: cv('--bg'), fg: cv('--fg'), band: cv('--band'), stamp: cv('--stamp'), ink: cv('--stampInk'), teal: cv('--teal') };
  (function () {
    var w = document.getElementById('wheelArt');
    stripes('stw', COL.ink, 7, w);
    svg('circle', { cx: 74, cy: 58, r: 36, fill: 'none', stroke: COL.ink, 'stroke-width': 7 }, w);
    svg('circle', { cx: 74, cy: 58, r: 29, fill: 'url(#stw)', opacity: .35 }, w);
    for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; svg('line', { x1: 74, y1: 58, x2: 74 + Math.cos(a) * 32, y2: 58 + Math.sin(a) * 32, stroke: COL.bg, 'stroke-width': 1.2 }, w); }
    svg('circle', { cx: 74, cy: 58, r: 6, fill: COL.bg }, w);
    svg('path', { d: 'M14 86 L40 30 L58 30', fill: 'none', stroke: COL.bg, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, w);
    svg('rect', { x: 50, y: 24, width: 22, height: 9, rx: 4.5, fill: COL.ink }, w);
    var b = document.getElementById('bellArt');
    stripes('stb', COL.bg, 6, b);
    svg('path', { d: 'M20 70 Q20 30 45 28 Q70 30 70 70 Z', fill: COL.band }, b);
    svg('path', { d: 'M20 70 Q20 30 45 28 Q70 30 70 70 Z', fill: 'url(#stb)', opacity: .5 }, b);
    svg('rect', { x: 14, y: 68, width: 62, height: 8, rx: 4, fill: COL.bg }, b);
    svg('circle', { cx: 45, cy: 24, r: 5, fill: COL.bg }, b);
    svg('path', { d: 'M66 46 L84 36', stroke: COL.ink, 'stroke-width': 5, 'stroke-linecap': 'round' }, b);
  })();
  stripes('stg', COL.bg, 6, tools);
  var gearA = svg('g', {}, tools), gearB = svg('g', {}, tools), wrench = svg('g', {}, tools);
  var gA = svg('path', { d: gearPath(12, 46, 37, 12), fill: COL.stamp, 'fill-rule': 'evenodd' }, gearA);
  svg('path', { d: gearPath(12, 46, 37, 12), fill: 'url(#stg)', 'fill-rule': 'evenodd', opacity: .28 }, gearA);
  svg('circle', { r: 22, fill: 'none', stroke: COL.bg, 'stroke-width': 3 }, gearA);
  svg('path', { d: gearPath(9, 30, 23, 8), fill: COL.teal, 'fill-rule': 'evenodd' }, gearB);
  svg('path', { d: gearPath(9, 30, 23, 8), fill: 'url(#stg)', 'fill-rule': 'evenodd', opacity: .3 }, gearB);
  var WR = 'M7 -82.7A20 20 0 1 1 -7 -82.7L-7 -66L7 -66Z M-8 -48h16v98h-16Z M13 62A13 13 0 1 1 -13 62A13 13 0 1 1 13 62Z M6 62A6 6 0 1 0 -6 62A6 6 0 1 0 6 62Z';
  svg('path', { d: WR, fill: COL.fg, 'fill-rule': 'evenodd' }, wrench);
  svg('path', { d: 'M-8 -48h16v98h-16Z', fill: 'url(#stg)', opacity: .35 }, wrench);
  var spring = { a: 0, v: 0 };
  function kick(f) { if (!reduce) spring.v += f; }

  // ---- layout: every letter's level place, its place on the slope and its turn in the order
  var chars = [], BW = 0, BH = 0, fs = 0, tan = 0, theta = 0, slotX = 0, slotW0 = 0, slotW1 = 0, base1 = 0, base2 = 0, pad = 0, ind2 = 0, stampW = 0, stampH = 0, asc = 0;
  function font(s) { return WEIGHT + ' ' + s + 'px "' + FONT + '"'; }
  function width(t, s) { meas.font = font(s); return meas.measureText(t).width; }
  function layout() {
    var top = Math.round(innerHeight * .4); document.documentElement.style.setProperty('--top', top + 'px');
    BW = band.clientWidth; BH = band.clientHeight; pad = Math.max(18, BW * .045);
    // measure the stamp at a known size: it scales with the letters
    stamp.style.fontSize = '100px'; var sw100 = stamp.offsetWidth, sh100 = stamp.offsetHeight;
    var w1 = width(L1, 100), w2 = width(L2, 100);
    var lineW2 = 70 + sw100 * .46 + 34 + w2; // indent, stamp, space, words (at 100px)
    fs = Math.min((BW - pad * 2) / (Math.max(w1, lineW2) / 100), BH * .27, 180);
    var k = fs / 100;
    ind2 = 70 * k; stampW = sw100 * .46 * k; stampH = sh100 * .46 * k;
    stamp.style.fontSize = (46 * k) + 'px';
    slotW1 = stampW + 12 * k; slotW0 = stampW * .72;
    var block = fs * 2.05, topY = (BH - block) / 2 - BH * .03;
    base1 = topY + fs * .8; base2 = base1 + fs * 1.06;
    // one slope for both lines (parallel, so they never cross); the first letter starts near the band's top
    tan = .32; theta = Math.atan(tan) * 180 / Math.PI;
    var C = Math.max(22, BH * .07) + fs * .75 - base1;
    // the baseline inside a letter box
    var probe = document.createElement('span'); probe.className = 'ch'; probe.style.font = font(fs); probe.style.lineHeight = '1';
    probe.innerHTML = 'I<i style="display:inline-block;width:0;height:0;vertical-align:baseline"></i>';
    h1.appendChild(probe); asc = probe.lastChild.offsetTop; h1.removeChild(probe);
    chars.forEach(function (c) { c.el.remove(); }); chars = [];
    var order = 0, count = (L1 + L2).replace(/ /g, '').length;
    function place(text, x0, base, line, startX) {
      for (var i = 0; i < text.length; i++) {
        var ch = text[i], x = x0 + width(text.slice(0, i), fs);
        if (ch === ' ') continue;
        var el = document.createElement('span'); el.className = 'ch'; el.textContent = ch; el.setAttribute('aria-hidden', 'true');
        el.style.font = font(fs); el.style.lineHeight = '1';
        h1.appendChild(el);
        var d = order / count;
        chars.push({ el: el, x: x, y: base - asc, drop: (x - startX) * tan + C, d: d * .64, line: line, landed: false });
        order++;
      }
    }
    place(L1, pad, base1, 1, pad);
    slotX = pad + ind2;
    place(L2, slotX + slotW0 + 22 * k, base2, 2, pad);
    // dashed rails: the slope each line lies on
    [[rail1, base1, width(L1, fs) + fs * .5], [rail2, base2, slotW0 + width(L2, fs) + ind2 + fs * .7]].forEach(function (r) {
      r[0].style.left = pad - fs * .2 + 'px'; r[0].style.top = r[1] + C + fs * .07 + 'px'; r[0].style.width = r[2] / Math.cos(Math.atan(tan)) + 'px'; r[0].style.transform = 'rotate(' + theta + 'deg)';
    });
    slot.style.left = slotX + 'px'; slot.style.top = (base2 - fs * .74) + 'px'; slot.style.height = fs * .82 + 'px';
    // the wrench and gears straddle the band's top right corner
    var tw = Math.min(260, BW * .24), tx = innerWidth - tw - Math.max(10, BW * .02), ty = top - tw * .34;
    tools.setAttribute('viewBox', '0 0 260 260'); tools.style.left = tx + 'px'; tools.style.top = ty + 'px'; tools.style.width = tw + 'px'; tools.style.height = tw + 'px';
    sig = '';
  }

  // ---- each frame: place every letter from the eased scroll
  var sig = '', lastP = 0, stampDown = false;
  function frame() {
    var P = reduce ? 1 : clamp(S.cur);
    // the spring that rocks the wrench
    if (spring.a !== 0 || spring.v !== 0) {
      spring.v += -spring.a * .09 - spring.v * .14; spring.a += spring.v;
      if (Math.abs(spring.a) < .01 && Math.abs(spring.v) < .01) { spring.a = 0; spring.v = 0; }
    }
    var s = P.toFixed(5) + '|' + spring.a.toFixed(3);
    if (s !== sig) {
      sig = s;
      var fwd = P >= lastP, k = fs / 100;
      var sp = clamp((P - .8) / .1), nudge = clamp((P - .9) / .08), nE = nudge > 0 ? backOut(nudge) : 0, gap = (slotW1 - slotW0) * nE;
      chars.forEach(function (c) {
        var t = clamp((P - c.d) / .18), e = t > 0 ? backOut(t) : 0;
        var y = c.y + c.drop * (1 - e), r = theta * (1 - e), x = c.x + (c.line === 2 ? gap : 0);
        c.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg)';
        var landed = t >= .999;
        if (landed && !c.landed && fwd) kick(c.line === 1 ? 1.6 : -1.6);
        c.landed = landed;
      });
      var settled = clamp((P - .1) / .55);
      rail1.style.opacity = rail2.style.opacity = (.35 * (1 - settled)).toFixed(3);
      slot.style.width = (slotW0 + (slotW1 - slotW0) * nE) + 'px';
      slot.style.opacity = (.55 * clamp((P - .22) / .2) * (1 - sp)).toFixed(3);
      // the name stamp: falls from above the page, turning level as it drops
      var br = band.getBoundingClientRect();
      var fx = br.left + slotX + (slotW1 - stampW) / 2, fy = br.top + base2 - fs * .33 - stampH / 2;
      var y0 = -stampH - 40, yy = y0 + (fy - y0) * sp * sp, rot = -16 + 13 * sp;
      stamp.style.opacity = sp > 0 ? 1 : 0;
      stamp.style.transform = 'translate(' + fx.toFixed(1) + 'px,' + yy.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg)';
      if (sp >= 1 && !stampDown) {
        stampDown = true;
        if (fwd && !reduce) { stamp.classList.remove('thud'); band.classList.remove('shake'); void stamp.offsetWidth; stamp.classList.add('thud'); band.classList.add('shake'); kick(5); }
      }
      if (sp < 1) stampDown = false;
      // gears turn with the scroll, the wrench rocks on its pivot
      gearA.setAttribute('transform', 'translate(92 120) rotate(' + (P * 300).toFixed(2) + ')');
      gearB.setAttribute('transform', 'translate(160 176) rotate(' + (-P * 400 + 12).toFixed(2) + ')');
      wrench.setAttribute('transform', 'translate(196 122) rotate(' + (24 + spring.a * 3).toFixed(2) + ')');
      run.style.transform = 'translateX(' + (-P * 520).toFixed(1) + 'px)';
      lastP = P;
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['800 40px Syne', WEIGHT + ' 40px "' + FONT + '"']).then(function () {
    layout(); addEventListener('resize', layout); requestAnimationFrame(frame);
  });
})();
