// Format fan-out: one spring campaign for a made-up bakery, laid out at once in five formats on a design canvas.
// A Variables panel holds the headline, an accent hue, the motif's scale, the headline's weight and a palette.
// Change any of them and a dashed link runs out from that control to every artboard, and the artboards draw it
// again one after another, nearest first; each one fits the change to its own shape (the headline wraps
// differently, the motif keeps to its free corner). Click an artboard to bring it forward at full size; click it
// again or press Esc to see the spread. Our own code, art and words; nothing moves until you do.
(function () {
  var reduce = DEMO.reduce, T = DEMO.v;
  var stage = document.getElementById('stage'), links = document.getElementById('links'), fmtList = document.getElementById('fmtList');
  var headIn = document.getElementById('head'), chipsEl = document.getElementById('chips');
  var out = { head: document.getElementById('v-head'), hue: document.getElementById('v-hue'), scale: document.getElementById('v-scale'), weight: document.getElementById('v-weight'), pal: document.getElementById('v-pal') };
  var BRAND = T ? T.brand : 'Lorem Bakehouse';
  if (T && T.mode === 'dark') document.body.classList.add('is-dark');

  var PALS = [
    { n: 'Butter', bg: '#f7e6c4', ink: '#3b2314', paper: '#fff6e6', hue: 18 },
    { n: 'Rye', bg: '#2c211a', ink: '#f6e8cf', paper: '#3d2f25', hue: 38 },
    { n: 'Mint', bg: '#d7eddf', ink: '#143a2b', paper: '#f1faf3', hue: 342 },
    { n: 'Sky', bg: '#dbe5f7', ink: '#18214a', paper: '#f2f6ff', hue: 46 },
  ];
  if (T) PALS[0] = { n: T.name, bg: T.bg, ink: T.fg, paper: T.mode === 'dark' ? '#222' : '#fff', hue: Math.round((T.hue % 360 + 360) % 360) || 12, acc: T.acc };
  var S = { head: headIn.value, hue: PALS[0].hue, scale: 1, weight: 560, pal: 0 };

  // ---- the five formats: native size, and a place on the canvas (in a 1000 x 620 space)
  var F = [
    { id: 'hero', n: 'Hero', r: '16:9', w: 1600, h: 900, x: 0, y: 26, bw: 460 },
    { id: 'link', n: 'Link card', r: '1.91:1', w: 1200, h: 628, x: 0, y: 352, bw: 460 },
    { id: 'story', n: 'Story', r: '9:16', w: 1080, h: 1920, x: 492, y: 26, bw: 178 },
    { id: 'square', n: 'Square', r: '1:1', w: 1080, h: 1080, x: 492, y: 388, bw: 178 },
    { id: 'post', n: 'Post', r: '4:5', w: 1080, h: 1350, x: 702, y: 26, bw: 268 },
  ];
  var SPACE_W = 970, SPACE_H = 600;
  var claim = document.createElement('div'); claim.className = 'claim'; claim.innerHTML = 'One brief,<br><em>five shapes.</em><small>Drag a variable. Every artboard follows.</small>'; stage.appendChild(claim);
  F.forEach(function (f, i) {
    f.bh = f.bw * f.h / f.w;
    var el = document.createElement('div'); el.className = 'board';
    el.innerHTML = '<span class="lab"><b>' + f.n + '</b>' + f.w + '×' + f.h + '</span><canvas data-v-keep></canvas><span class="sel"><i></i><i></i><i></i><i></i></span>';
    stage.appendChild(el);
    f.el = el; f.cv = el.querySelector('canvas'); f.g = f.cv.getContext('2d');
    var long = 900; f.cv.width = f.w >= f.h ? long : Math.round(long * f.w / f.h); f.cv.height = f.w >= f.h ? Math.round(long * f.h / f.w) : long;
    el.addEventListener('click', function (e) { e.stopPropagation(); focus(focused === i ? -1 : i); });
    var row = document.createElement('div'); row.className = 'fmt';
    var gw = f.w >= f.h ? 22 : Math.round(22 * f.w / f.h), gh = f.w >= f.h ? Math.round(22 * f.h / f.w) : 22;
    row.innerHTML = '<span class="gl"><i style="width:' + gw + 'px;height:' + gh + 'px"></i></span><span><b>' + f.n + '</b><small>' + f.r + ' · ' + f.w + '×' + f.h + '</small></span><svg class="ln" viewBox="0 0 14 14"><path d="M6 8l2-2M5 6.5L3.5 8a2 2 0 0 0 2.8 2.8L7.8 9.3M9 7.5l1.5-1.5a2 2 0 0 0-2.8-2.8L6.2 4.7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
    row.addEventListener('click', function () { focus(focused === i ? -1 : i); });
    row.addEventListener('pointerenter', function () { el.classList.add('hot'); });
    row.addEventListener('pointerleave', function () { el.classList.remove('hot'); });
    fmtList.appendChild(row); f.row = row;
  });

  // ---- drawing: one campaign, laid out for each shape
  function acc(s, l) { if (S.pal === 0 && PALS[0].acc && S.hue === PALS[0].hue) return PALS[0].acc; return 'hsl(' + S.hue + ' ' + (s || 76) + '% ' + (l || 56) + '%)'; }
  function second() { return 'hsl(' + ((S.hue + 48) % 360) + ' 62% 72%)'; }
  function paperCut(g, fill, R, draw) {
    g.save(); g.translate(R * .035, R * .05); g.fillStyle = 'rgba(0,0,0,.18)'; draw(); g.fill(); g.restore();
    g.fillStyle = fill; draw(); g.fill();
  }
  function motif(g, cx, cy, R, pal) {
    var n = 16, i;
    // the sun: a scalloped disc with a lighter middle
    paperCut(g, acc(), R, function () {
      g.beginPath();
      for (i = 0; i <= n * 6; i++) { var a = i / (n * 6) * Math.PI * 2, rr = R * (.92 + .08 * Math.cos(a * n)); g.lineTo(cx + Math.cos(a) * rr, cy - R * .18 + Math.sin(a) * rr); }
      g.closePath();
    });
    paperCut(g, acc(80, 70), R * .5, function () { g.beginPath(); g.arc(cx, cy - R * .18, R * .62, 0, Math.PI * 2); });
    // the loaf: a dome with three scored cuts
    var lw = R * 1.08, lh = R * .62, ly = cy + R * .42;
    paperCut(g, '#c98443', R, function () {
      g.beginPath(); g.moveTo(cx - lw, ly + lh * .35);
      g.bezierCurveTo(cx - lw * 1.02, ly - lh * 1.1, cx + lw * 1.02, ly - lh * 1.1, cx + lw, ly + lh * .35);
      g.quadraticCurveTo(cx, ly + lh * .62, cx - lw, ly + lh * .35); g.closePath();
    });
    g.fillStyle = '#e8b06b';
    g.beginPath(); g.moveTo(cx - lw * .8, ly + lh * .1); g.bezierCurveTo(cx - lw * .7, ly - lh * .75, cx + lw * .7, ly - lh * .75, cx + lw * .8, ly + lh * .1); g.quadraticCurveTo(cx, ly - lh * .1, cx - lw * .8, ly + lh * .1); g.fill();
    g.strokeStyle = pal.paper; g.lineWidth = R * .06; g.lineCap = 'round';
    for (i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx + i * lw * .42 - lw * .14, ly - lh * .05); g.quadraticCurveTo(cx + i * lw * .42, ly - lh * .5, cx + i * lw * .42 + lw * .16, ly - lh * .52); g.stroke(); }
    // three paper flowers
    var fl = [[-1.05, .78, .3], [1.12, .62, .24], [.9, -.95, .2]];
    fl.forEach(function (p, k) {
      var fx = cx + p[0] * R, fy = cy + p[1] * R, fr = R * p[2];
      paperCut(g, k === 1 ? pal.paper : second(), fr, function () {
        g.beginPath();
        for (var j = 0; j < 5; j++) { var a = j / 5 * Math.PI * 2 - Math.PI / 2; g.moveTo(fx, fy); g.arc(fx + Math.cos(a) * fr * .55, fy + Math.sin(a) * fr * .55, fr * .48, 0, Math.PI * 2); }
      });
      g.fillStyle = acc(70, 42); g.beginPath(); g.arc(fx, fy, fr * .26, 0, Math.PI * 2); g.fill();
    });
  }
  // the headline: wrap to a box, last word in italic and the accent, as big as it fits
  function headline(g, box, align, maxSize, pal) {
    var words = (S.head.trim() || ' ').split(/\s+/), size = maxSize, lines, lh;
    function font(sz, it) { return (it ? 'italic ' : '') + S.weight + ' ' + sz + 'px Fraunces, serif'; }
    for (; size > 8; size *= .94) {
      lines = []; var line = [], lw = 0, space;
      g.font = font(size); space = g.measureText(' ').width;
      for (var i = 0; i < words.length; i++) {
        var last = i === words.length - 1; g.font = font(size, last); var ww = g.measureText(words[i]).width;
        if (line.length && lw + space + ww > box.w) { lines.push({ w: line, width: lw }); line = []; lw = 0; }
        lw += (line.length ? space : 0) + ww; line.push({ t: words[i], w: ww, last: last });
        if (ww > box.w) lw = Infinity;
      }
      lines.push({ w: line, width: lw });
      lh = size * .98;
      if (lines.length * lh <= box.h && lines.every(function (l) { return l.width <= box.w; })) break;
    }
    var y = box.y + (box.va === 'bottom' ? box.h - lines.length * lh : box.va === 'middle' ? (box.h - lines.length * lh) / 2 : 0) + size * .8;
    g.textBaseline = 'alphabetic';
    lines.forEach(function (l) {
      var x = align === 'center' ? box.x + (box.w - l.width) / 2 : box.x;
      l.w.forEach(function (wd, k) {
        g.font = font(size, wd.last); g.fillStyle = wd.last ? acc(80, 46) : pal.ink;
        g.fillText(wd.t, x, y); x += wd.w + g.measureText(' ').width;
      });
      y += lh;
    });
    return { lines: lines.length, size: size };
  }
  function small(g, t, x, y, sz, pal, align, op) { g.font = '600 ' + sz + 'px "Space Grotesk", sans-serif'; g.textAlign = align || 'left'; g.globalAlpha = op || .8; g.fillStyle = pal.ink; g.fillText(t.toUpperCase(), x, y); g.globalAlpha = 1; g.textAlign = 'left'; }
  function pill(g, t, x, y, sz, pal, align) {
    g.font = '600 ' + sz + 'px "Inter Tight", sans-serif'; var w = g.measureText(t).width + sz * 2.2, h = sz * 2.3;
    if (align === 'center') x -= w / 2;
    g.fillStyle = pal.ink; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill();
    g.fillStyle = pal.bg; g.fillText(t, x + sz * 1.1, y + h * .66);
  }
  function draw(f) {
    var g = f.g, W = f.cv.width, H = f.cv.height, pal = PALS[S.pal], m = Math.min(W, H), sc = S.scale, R;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = pal.bg; g.fillRect(0, 0, W, H);
    var u = m / 100;
    if (f.id === 'hero') {
      R = H * .3 * sc; var hx = W - R * 1.2 - W * .03; motif(g, hx, H * .5 + R * .05, R, pal);
      small(g, BRAND, W * .06, H * .12, u * 3.2, pal); small(g, 'Sat 12 April · from 7 am', W * .94, H * .93, u * 3.2, pal, 'right', .6);
      headline(g, { x: W * .06, y: H * .2, w: Math.min(W * .56, hx - R * 1.16 - W * .09), h: H * .5, va: 'middle' }, 'left', H * .24, pal);
      pill(g, 'Pre-order a loaf', W * .06, H * .78, u * 3.4, pal);
    } else if (f.id === 'link') {
      R = H * .3 * sc; var lx = W - R * 1.3; motif(g, lx, H * .55, R, pal);
      small(g, BRAND, W * .06, H * .14, u * 3.6, pal);
      headline(g, { x: W * .06, y: H * .22, w: Math.min(W * .6, lx - R * 1.16 - W * .09), h: H * .56, va: 'middle' }, 'left', H * .26, pal);
      small(g, 'Spring menu · lorem bakehouse', W * .06, H * .9, u * 3.2, pal, 'left', .55);
    } else if (f.id === 'story') {
      R = W * .3 * sc; motif(g, W * .5, H * .31, R, pal);
      small(g, BRAND, W * .5, H * .06, u * 4, pal, 'center');
      headline(g, { x: W * .08, y: H * .55, w: W * .84, h: H * .24, va: 'top' }, 'center', W * .2, pal);
      pill(g, 'Pre-order', W * .5, H * .86, u * 4.4, pal, 'center');
    } else if (f.id === 'square') {
      R = W * Math.min(.27, .24 * sc); motif(g, W * .5, H * .42, R, pal);
      g.fillStyle = pal.paper; g.fillRect(0, H * .7, W, H * .3);
      headline(g, { x: W * .08, y: H * .73, w: W * .84, h: H * .2, va: 'middle' }, 'center', H * .12, pal);
      small(g, '12.04', W * .06, H * .08, u * 3.6, pal); small(g, BRAND, W * .94, H * .08, u * 3.6, pal, 'right');
    } else {
      R = W * .3 * sc; var py = H - R * .72; motif(g, W - R * .82, py, R, pal);
      small(g, BRAND, W * .08, H * .07, u * 3.4, pal);
      var room2 = Math.max(H * .16, Math.min(H * .36, py - R * 1.2 - H * .11 - u * 13));
      var hb = headline(g, { x: W * .08, y: H * .11, w: W * .84, h: room2, va: 'top' }, 'left', W * .17, pal);
      g.fillStyle = pal.ink; g.globalAlpha = .7; g.font = '500 ' + (u * 3.6) + 'px "Inter Tight", sans-serif';
      var ty = H * .11 + hb.lines * hb.size * .98 + u * 6;
      g.fillText('Sourdough, rye and a', W * .08, ty); g.fillText('honey bun for spring.', W * .08, ty + u * 4.8); g.globalAlpha = 1;
      pill(g, 'Order now', W * .08, H * .88, u * 3.6, pal);
    }
  }
  function drawAll() { F.forEach(draw); }

  // ---- place the artboards on the canvas
  var scale = 1, ox = 0, oy = 0, focused = -1;
  function areaBox() {
    var fp = document.getElementById('formats'), vp = document.getElementById('vars');
    var l = fp.offsetWidth && getComputedStyle(fp).display !== 'none' ? fp.getBoundingClientRect().right + 28 : 20;
    var vr = vp.getBoundingClientRect(), side = innerWidth > 860;
    var r = side ? vr.left - 28 : innerWidth - 20, t = 92, b = side ? innerHeight - 36 : vr.top - 24;
    return { l: l, r: r, t: t, b: b, w: r - l, h: b - t };
  }
  function place() {
    var A = areaBox();
    scale = Math.min(A.w / SPACE_W, A.h / SPACE_H); ox = A.l + (A.w - SPACE_W * scale) / 2; oy = A.t + (A.h - SPACE_H * scale) / 2;
    F.forEach(function (f) {
      f.el.style.left = (ox + f.x * scale) + 'px'; f.el.style.top = (oy + f.y * scale) + 'px';
      f.el.style.width = (f.bw * scale) + 'px'; f.el.style.height = (f.bh * scale) + 'px';
    });
    claim.style.left = (ox + 702 * scale) + 'px'; claim.style.top = (oy + 468 * scale) + 'px'; claim.style.fontSize = (34 * scale) + 'px'; claim.style.width = (268 * scale) + 'px';
    if (focused >= 0) focus(focused, true);
  }
  function focus(i, again) {
    if (i === focused && !again) return;
    focused = i; document.body.classList.toggle('focus', i >= 0);
    F.forEach(function (f, k) {
      f.el.classList.toggle('focus', k === i); f.row.classList.toggle('on', k === i);
      if (k !== i) { f.el.style.transform = ''; f.el.style.removeProperty('--inv'); return; }
      var A = areaBox(), w = f.bw * scale, h = f.bh * scale, s = Math.min(A.w * .9 / w, (A.h - 20) * .92 / h);
      var tx = A.l + (A.w - w * s) / 2 - parseFloat(f.el.style.left), ty = A.t + 10 + (A.h - 20 - h * s) / 2 - parseFloat(f.el.style.top);
      f.el.style.setProperty('--inv', (1 / s).toFixed(4));
      f.el.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    });
  }
  addEventListener('keydown', function (e) { if (e.key === 'Escape') focus(-1); });
  document.addEventListener('click', function (e) { if (focused >= 0 && !e.target.closest('.panel')) focus(-1); });

  // ---- the link: dashed lines from the control to every artboard, then each draws again, nearest first
  var pend = [], hideT = 0;
  function changed(src) {
    var r = src.getBoundingClientRect(), sx = r.left - 6, sy = r.top + r.height / 2, h = '';
    var order = F.map(function (f, k) { var b = f.el.getBoundingClientRect(); return { k: k, b: b, d: Math.hypot(b.right - sx, b.top + b.height / 2 - sy) }; }).sort(function (a, b) { return a.d - b.d; });
    order.forEach(function (o, rank) {
      var b = o.b, ex = Math.min(b.right, sx - 30), ey = Math.max(b.top + 10, Math.min(b.bottom - 10, sy));
      if (focused >= 0 && o.k !== focused) return;
      h += '<path d="M' + sx + ' ' + sy + 'C' + (sx - 60) + ' ' + sy + ' ' + (ex + 60) + ' ' + ey + ' ' + ex + ' ' + ey + '"/><circle cx="' + ex + '" cy="' + ey + '" r="3"/>';
      if (pend[o.k]) return;
      pend[o.k] = true;
      setTimeout(function () { pend[o.k] = false; draw(F[o.k]); var el = F[o.k].el; el.classList.remove('ping'); void el.offsetWidth; el.classList.add('ping'); }, reduce ? 0 : 40 + rank * 55);
    });
    links.innerHTML = h + '<circle cx="' + sx + '" cy="' + sy + '" r="4"/>';
    links.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(function () { links.classList.remove('on'); }, 650);
  }
  function showVals() {
    out.head.textContent = S.head.length + ' / 40'; out.hue.textContent = S.hue + '°'; out.scale.textContent = S.scale.toFixed(2) + '×';
    out.weight.textContent = S.weight; out.pal.textContent = PALS[S.pal].n;
  }

  // ---- the controls
  var KN = {
    hue: { el: document.getElementById('t-hue'), min: 0, max: 360, step: 1, get: function () { return S.hue; }, set: function (v) { S.hue = Math.round(v); } },
    scale: { el: document.getElementById('t-scale'), min: .6, max: 1.4, step: .01, get: function () { return S.scale; }, set: function (v) { S.scale = Math.round(v * 100) / 100; } },
    weight: { el: document.getElementById('t-weight'), min: 300, max: 900, step: 10, get: function () { return S.weight; }, set: function (v) { S.weight = Math.round(v / 10) * 10; } },
  };
  function paintKnob(k) { var o = KN[k], t = (o.get() - o.min) / (o.max - o.min); o.el.querySelector('.thumb').style.left = (t * 100) + '%'; var fl = o.el.querySelector('.fill'); if (fl) fl.style.width = (t * 100) + '%'; o.el.setAttribute('aria-valuenow', o.get()); }
  Object.keys(KN).forEach(function (k) {
    var o = KN[k], el = o.el, drag = false;
    function at(e) { var r = el.getBoundingClientRect(), t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); var before = o.get(); o.set(o.min + t * (o.max - o.min)); if (o.get() !== before) { paintKnob(k); showVals(); changed(el); } }
    el.addEventListener('pointerdown', function (e) { drag = true; el.setPointerCapture(e.pointerId); at(e); });
    el.addEventListener('pointermove', function (e) { if (drag) at(e); });
    el.addEventListener('pointerup', function () { drag = false; });
    el.addEventListener('pointercancel', function () { drag = false; });
    el.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return; e.preventDefault(); o.set(Math.max(o.min, Math.min(o.max, o.get() + d * o.step * (e.shiftKey ? 10 : 4)))); paintKnob(k); showVals(); changed(el);
    });
    paintKnob(k);
  });
  PALS.forEach(function (p, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (i === 0 ? ' on' : ''); b.setAttribute('aria-label', p.n + ' palette');
    b.innerHTML = '<span><i style="background:' + p.bg + '"></i><i style="background:' + p.ink + '"></i><i style="background:' + (p.acc || 'hsl(' + p.hue + ' 76% 56%)') + '"></i></span>';
    b.addEventListener('click', function () {
      S.pal = i; S.hue = p.hue; paintKnob('hue');
      [].forEach.call(chipsEl.children, function (c, k) { c.classList.toggle('on', k === i); });
      showVals(); changed(b);
    });
    chipsEl.appendChild(b);
  });
  headIn.addEventListener('input', function () { S.head = headIn.value; showVals(); changed(headIn); });
  headIn.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') headIn.blur(); });

  showVals();
  DEMO.fonts(['300 40px Fraunces', '560 40px Fraunces', '900 40px Fraunces', 'italic 560 40px Fraunces', '600 12px "Space Grotesk"', '600 12px "Inter Tight"']).then(function () {
    place(); drawAll();
    addEventListener('resize', place);
  });
})();
