// Leader menu: a dumpling bar's menu set like a printed card inside a double rule. Pick a section (tab, wheel or
// arrow keys): the old rows lift away, then each new row comes in one after another, its dotted leader runs from
// the dish to the price, and the price is stamped down with a small ring. Point at a row and the plate in the right
// column lifts while a line sketch of that dish draws itself. Our own code, drawings and words; nothing moves
// until you do.
(function () {
  var reduce = DEMO.reduce;
  var tabsEl = document.getElementById('tabs'), bar = document.getElementById('bar'), rowsEl = document.getElementById('rows');
  var secEl = document.getElementById('sec'), svg = document.getElementById('sketch'), plate = document.getElementById('plate');
  var capName = document.getElementById('capName'), capMeta = document.getElementById('capMeta');

  // ---- sketch helpers (viewBox 0 0 400 400). s = ink line, t = fine line, f = soft fill
  function P(d, c) { return '<path class="' + (c || 's') + '" d="' + d + '"/>'; }
  function C(x, y, r, c) { return '<circle class="' + (c || 's') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '"/>'; }
  function rot(x, y, a) { return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; }
  function at(cx, cy, a, pts) { return pts.map(function (p) { var q = rot(p[0], p[1], a); return [cx + q[0], cy + q[1]]; }); }
  function f1(v) { return v.toFixed(1); }
  function chopsticks() { return P('M262 392L396 236') + P('M282 398L400 258') + P('M330 340l10 9M346 322l9 9', 't'); }
  function steamer() {
    var h = C(200, 200, 168, 'f') + C(200, 200, 168) + C(200, 200, 152);
    for (var i = 0; i < 48; i++) { var a = i / 48 * 6.283, a2 = a + .05; h += P('M' + f1(200 + Math.cos(a) * 154) + ' ' + f1(200 + Math.sin(a) * 154) + 'L' + f1(200 + Math.cos(a2) * 166) + ' ' + f1(200 + Math.sin(a2) * 166), 't'); }
    for (var j = 0; j < 14; j++) { var aa = j * 2.4, rr = 40 + (j * 53) % 100; h += C(200 + Math.cos(aa) * rr, 200 + Math.sin(aa) * rr, 2.2, 't'); }
    return h;
  }
  function crescent(cx, cy, s, a) {
    // a plump half-moon: a smooth belly below, a pleated, scalloped seam on top
    var top = [], n = 7, d, pl = '';
    for (var i = 0; i <= n; i++) { var t = i / n, x = -s + 2 * s * t, y = -s * .62 * Math.sin(t * Math.PI) - s * .08; top.push([x, y]); }
    var b = at(cx, cy, a, top), belly = at(cx, cy, a, [[s * .7, s * .62], [-s * .7, s * .62]]);
    d = 'M' + f1(b[0][0]) + ' ' + f1(b[0][1]);
    for (i = 1; i <= n; i++) { var mid = at(cx, cy, a, [[(top[i - 1][0] + top[i][0]) / 2, (top[i - 1][1] + top[i][1]) / 2 - s * .16]])[0]; d += 'Q' + f1(mid[0]) + ' ' + f1(mid[1]) + ' ' + f1(b[i][0]) + ' ' + f1(b[i][1]); }
    d += 'C' + f1(belly[0][0]) + ' ' + f1(belly[0][1]) + ' ' + f1(belly[1][0]) + ' ' + f1(belly[1][1]) + ' ' + f1(b[0][0]) + ' ' + f1(b[0][1]) + 'Z';
    for (i = 1; i < n; i++) { var q = at(cx, cy, a, [[top[i][0], top[i][1]], [top[i][0] * .8, top[i][1] + s * .34]]); pl += 'M' + f1(q[0][0]) + ' ' + f1(q[0][1]) + 'L' + f1(q[1][0]) + ' ' + f1(q[1][1]); }
    return P(d) + P(pl, 't');
  }
  function bun(cx, cy, r) {
    var h = C(cx, cy, r) + C(cx, cy, r * .16), d = '';
    for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283, a2 = a + .7; d += 'M' + f1(cx + Math.cos(a) * r * .2) + ' ' + f1(cy + Math.sin(a) * r * .2) + 'Q' + f1(cx + Math.cos(a + .45) * r * .7) + ' ' + f1(cy + Math.sin(a + .45) * r * .7) + ' ' + f1(cx + Math.cos(a2) * r * .92) + ' ' + f1(cy + Math.sin(a2) * r * .92); }
    return h + P(d, 't');
  }
  function sticker(cx, cy, w, a) {
    var b = at(cx, cy, a, [[-w, -w * .3], [w, -w * .3], [w, w * .3], [-w, w * .3]]);
    var d = 'M' + f1(b[0][0]) + ' ' + f1(b[0][1]) + 'C' + f1(b[0][0] + (b[1][0] - b[0][0]) * .2) + ' ' + f1(b[0][1] - w * .5) + ' ' + f1(b[1][0] - (b[1][0] - b[0][0]) * .2) + ' ' + f1(b[1][1] - w * .5) + ' ' + f1(b[1][0]) + ' ' + f1(b[1][1]) + 'L' + f1(b[2][0]) + ' ' + f1(b[2][1]) + 'L' + f1(b[3][0]) + ' ' + f1(b[3][1]) + 'Z';
    var crisp = at(cx, cy, a, [[-w * .8, w * .18], [w * .8, w * .18]]);
    var pl = ''; for (var k = -2; k <= 2; k++) { var q = at(cx, cy, a, [[k * w * .32, -w * .62 + Math.abs(k) * w * .06], [k * w * .3, -w * .32]]); pl += 'M' + f1(q[0][0]) + ' ' + f1(q[0][1]) + 'L' + f1(q[1][0]) + ' ' + f1(q[1][1]); }
    return P(d) + P(pl + 'M' + f1(crisp[0][0]) + ' ' + f1(crisp[0][1]) + 'L' + f1(crisp[1][0]) + ' ' + f1(crisp[1][1]), 't');
  }
  function pan() {
    var h = P('M352 120l40 -48a10 10 0 0 0 -14 -12l-44 44') + C(200, 210, 165, 'f') + C(200, 210, 165) + C(200, 210, 150, 't');
    var d = ''; for (var i = -5; i <= 5; i++) { d += 'M' + (200 + i * 24 - 60) + ' 150L' + (200 + i * 24 + 60) + ' 270'; d += 'M' + (200 + i * 24 + 60) + ' 150L' + (200 + i * 24 - 60) + ' 270'; }
    return h + '<g clip-path="url(#clipPan)">' + P(d, 't') + '</g><defs><clipPath id="clipPan"><circle cx="200" cy="210" r="120"/></clipPath></defs>';
  }
  function bowl() { return C(200, 205, 160, 'f') + C(200, 205, 160) + C(200, 205, 138) + C(200, 205, 128, 't'); }
  function wonton(cx, cy, s, a) {
    var b = at(cx, cy, a, [[0, -s], [s * 1.2, s * .2], [s * 2.2, -s * .6], [s * .2, s * .9], [-s * 1.6, s * 1.4], [-s, -s * .2]]);
    return P('M' + f1(cx) + ' ' + f1(cy) + 'Q' + f1(b[0][0]) + ' ' + f1(b[0][1]) + ' ' + f1(b[1][0]) + ' ' + f1(b[1][1]) + 'Q' + f1(b[2][0]) + ' ' + f1(b[2][1]) + ' ' + f1(b[3][0]) + ' ' + f1(b[3][1]) + 'Q' + f1(b[4][0]) + ' ' + f1(b[4][1]) + ' ' + f1(b[5][0]) + ' ' + f1(b[5][1]) + 'Z') + C(cx + s * .1, cy + s * .1, s * .35, 't');
  }
  function scallions(n, r0, r1, seed) { var h = ''; for (var i = 0; i < n; i++) { var a = i * 2.39 + seed, r = r0 + ((i * 37 + seed * 11) % 100) / 100 * (r1 - r0); var x = 200 + Math.cos(a) * r, y = 205 + Math.sin(a) * r; h += C(x, y, 5, 't') + C(x, y, 2.4, 't'); } return h; }
  function oilDots(n, seed) { var h = ''; for (var i = 0; i < n; i++) { var a = i * 1.7 + seed, r = 20 + (i * 29 % 100); h += C(200 + Math.cos(a) * r, 205 + Math.sin(a) * r, 2 + i % 3 * 1.5, 'f'); } return h; }
  function platter() { return '<ellipse class="f" cx="200" cy="205" rx="175" ry="140"/><ellipse class="s" cx="200" cy="205" rx="175" ry="140"/><ellipse class="t" cx="200" cy="205" rx="152" ry="118"/>'; }
  function leaf(cx, cy, s, a) {
    var b = at(cx, cy, a, [[0, -s * 1.3], [s * .6, -s * .4], [s * .18, s * .9], [-s * .18, s * .9], [-s * .6, -s * .4]]);
    var d = 'M' + f1(b[2][0]) + ' ' + f1(b[2][1]) + 'Q' + f1(b[1][0]) + ' ' + f1(b[1][1]) + ' ' + f1(b[0][0]) + ' ' + f1(b[0][1]) + 'Q' + f1(b[4][0]) + ' ' + f1(b[4][1]) + ' ' + f1(b[3][0]) + ' ' + f1(b[3][1]) + 'Z';
    var v = at(cx, cy, a, [[0, s * .9], [0, -s * 1.1], [0, -s * .2], [s * .35, -s * .6], [0, s * .2], [-s * .35, -s * .2]]);
    return P(d) + P('M' + v.slice(0, 2).map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'M' + f1(v[2][0]) + ' ' + f1(v[2][1]) + 'L' + f1(v[3][0]) + ' ' + f1(v[3][1]) + 'M' + f1(v[4][0]) + ' ' + f1(v[4][1]) + 'L' + f1(v[5][0]) + ' ' + f1(v[5][1]), 't');
  }
  function wedge(cx, cy, s, a) { var b = at(cx, cy, a, [[-s, s * .5], [s, s * .6], [s * .2, -s * .8]]); return P('M' + b.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'Z') + C(cx, cy + s * .1, s * .25, 't'); }
  function sesameBall(cx, cy, r) { var h = C(cx, cy, r), d = ''; for (var i = 0; i < 16; i++) { var a = i * 2.39, rr = r * (.2 + (i * 7 % 10) / 14); var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; d += 'M' + f1(x) + ' ' + f1(y) + 'l' + f1(Math.cos(a + 1) * 4) + ' ' + f1(Math.sin(a + 1) * 4); } return h + P(d, 't'); }
  function tart(cx, cy, r) { var d = ''; for (var i = 0; i <= 20; i++) { var a = i / 20 * 6.283, rr = r * (i % 2 ? .92 : 1); d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr); } return P(d + 'Z') + C(cx, cy, r * .7) + C(cx - r * .2, cy - r * .2, r * .14, 'f'); }
  function cubes(n, cx, cy, s) { var h = ''; for (var i = 0; i < n; i++) { var a = i * 2.2, r = s * (.3 + i % 3 * .3); var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .5 - s * .2; h += '<rect class="s" x="' + f1(x - 7) + '" y="' + f1(y - 7) + '" width="14" height="14" rx="2" transform="rotate(' + (i * 23) + ' ' + f1(x) + ' ' + f1(y) + ')"/>'; } return h; }

  // ---- the menu: every name, note and price here is our own
  var SECTIONS = [
    { name: 'Steamed', dishes: [
      { n: 'Pork & chive', d: 'six pleats, black vinegar, chilli oil', p: 9, m: '6 pieces', h: 1, pick: true, k: function () { var h = steamer(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; h += crescent(200 + Math.cos(a) * 92, 200 + Math.sin(a) * 92, 36, a + 1.57); } return h + scallions(5, 10, 40, 1); } },
      { n: 'Prawn crystal', d: 'see-through skin, whole prawn, bamboo shoot', p: 11, m: '4 pieces', h: 0, k: function () { var h = steamer(); for (var i = 0; i < 4; i++) { var a = i / 4 * 6.283 + .4; h += crescent(200 + Math.cos(a) * 78, 200 + Math.sin(a) * 78, 44, a + 1.57); } return h; } },
      { n: 'Soup buns', d: 'hot broth inside, sip first, then bite', p: 10, m: '5 pieces', h: 0, k: function () { var h = steamer(); h += bun(200, 200, 42); for (var i = 0; i < 4; i++) { var a = i / 4 * 6.283 + .8; h += bun(200 + Math.cos(a) * 98, 200 + Math.sin(a) * 98, 40); } return h; } },
      { n: 'Mushroom & tofu', d: 'shiitake, five-spice tofu, sesame', p: 8, m: '6 pieces', h: 0, k: function () { var h = steamer(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283 + .5; h += bun(200 + Math.cos(a) * 96, 200 + Math.sin(a) * 96, 32); } return h + bun(200, 200, 30); } },
    ] },
    { name: 'Pan-fried', dishes: [
      { n: 'Crispy-skirt pork', d: 'one lacy, golden lid over the whole pan', p: 10, m: '8 pieces', h: 1, pick: true, k: function () { var h = pan(); for (var i = 0; i < 4; i++) h += sticker(150 + (i % 2) * 100, 165 + Math.floor(i / 2) * 90, 40, .1); return h; } },
      { n: 'Chicken & ginger', d: 'young ginger, spring onion, soy dip', p: 9, m: '6 pieces', h: 0, k: function () { var h = pan(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; h += sticker(200 + Math.cos(a) * 80, 210 + Math.sin(a) * 80, 34, a + 1.57); } return h; } },
      { n: 'Kimchi & leek', d: 'sour, smoky, a little loud', p: 9, m: '6 pieces', h: 2, k: function () { var h = pan(); for (var i = 0; i < 3; i++) h += sticker(200, 140 + i * 66, 52, 0); return h + oilDots(8, 2); } },
      { n: 'Lamb & cumin', d: 'cumin, chilli flakes, coriander', p: 12, m: '6 pieces', h: 3, k: function () { var h = pan(); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 + .3; h += sticker(200 + Math.cos(a) * 74, 210 + Math.sin(a) * 74, 36, a); } return h + oilDots(10, 5); } },
    ] },
    { name: 'Soups', dishes: [
      { n: 'Wonton in clear broth', d: 'pork and prawn, slow chicken stock', p: 11, m: '8 wontons', h: 0, pick: true, k: function () { var h = bowl(); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283; h += wonton(200 + Math.cos(a) * 66, 205 + Math.sin(a) * 66, 20, a * 1.3); } return h + scallions(7, 20, 110, 3); } },
      { n: 'Hot & sour', d: 'wood ear, tofu ribbons, white pepper', p: 9, m: 'one bowl', h: 2, k: function () { var h = bowl(), d = ''; for (var i = 0; i < 9; i++) { var a = i * .7; d += 'M' + f1(200 + Math.cos(a) * 30) + ' ' + f1(205 + Math.sin(a) * 30) + 'q30 -20 ' + f1(Math.cos(a) * 70) + ' ' + f1(Math.sin(a) * 70); } return h + P(d, 't') + oilDots(12, 1); } },
      { n: 'Chilli oil wontons', d: 'red oil, black vinegar, crushed peanut', p: 10, m: '10 wontons', h: 3, k: function () { var h = bowl(); for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283; h += wonton(200 + Math.cos(a) * 70, 205 + Math.sin(a) * 70, 17, a * 2); } return h + oilDots(16, 4); } },
      { n: 'Silken tofu & greens', d: 'soft tofu, pea shoots, ginger broth', p: 8, m: 'one bowl', h: 0, k: function () { var h = bowl(); h += '<rect class="s" x="160" y="168" width="80" height="74" rx="6"/>'; for (var i = 0; i < 4; i++) { var a = i / 4 * 6.283 + .3; h += leaf(200 + Math.cos(a) * 92, 205 + Math.sin(a) * 92, 20, a + 1.57); } return h; } },
    ] },
    { name: 'Greens', dishes: [
      { n: 'Smacked cucumber', d: 'garlic, rice vinegar, sesame oil', p: 6, m: 'to share', h: 1, k: function () { var h = platter(); for (var i = 0; i < 9; i++) { var a = i * 2.39, r = 18 + (i * 31 % 90); h += wedge(200 + Math.cos(a) * r * 1.2, 205 + Math.sin(a) * r * .8, 22, a); } return h; } },
      { n: 'Garlic bok choy', d: 'flash-fried, a spoon of garlic on top', p: 7, m: 'to share', h: 0, pick: true, k: function () { var h = platter(); for (var i = 0; i < 4; i++) h += leaf(130 + i * 46, 205 + (i % 2 ? 14 : -14), 52, -1.57 + (i - 1.5) * .12); return h + scallions(6, 30, 120, 6); } },
      { n: 'Sesame spinach', d: 'blanched, pressed, cold sesame dressing', p: 6, m: 'to share', h: 0, k: function () { var h = platter(); for (var i = 0; i < 5; i++) h += '<rect class="s" x="' + (106 + i * 38) + '" y="176" width="30" height="58" rx="10"/>'; return h + oilDots(6, 3); } },
      { n: 'Charred green beans', d: 'blistered, minced pork, preserved greens', p: 7, m: 'to share', h: 1, k: function () { var h = platter(), d = ''; for (var i = 0; i < 12; i++) { var x = 90 + (i * 37 % 200), y = 140 + (i * 53 % 130), a = i * .6; d += 'M' + x + ' ' + y + 'q' + f1(Math.cos(a) * 40) + ' ' + f1(Math.sin(a) * 18 - 10) + ' ' + f1(Math.cos(a) * 80) + ' ' + f1(Math.sin(a) * 30); } return h + P(d); } },
    ] },
    { name: 'Sweet', dishes: [
      { n: 'Sesame balls', d: 'crisp shell, red bean inside', p: 6, m: '3 pieces', h: 0, pick: true, k: function () { return platter() + sesameBall(150, 190, 44) + sesameBall(250, 190, 44) + sesameBall(200, 250, 44); } },
      { n: 'Custard tarts', d: 'flaky shell, wobbling egg custard', p: 5, m: '2 pieces', h: 0, k: function () { return platter() + tart(148, 205, 58) + tart(258, 205, 58); } },
      { n: 'Black sesame soup', d: 'warm, toasted, a little honey', p: 6, m: 'one bowl', h: 0, k: function () { var h = bowl(), d = ''; for (var i = 0; i < 3; i++) { d += 'M' + (200 - 60 + i * 10) + ' ' + (205 + i * 12) + 'q30 -30 60 0t60 0'; } return h + P(d, 't') + C(200, 205, 20, 'f'); } },
      { n: 'Mango pudding', d: 'set mango cream, fresh mango, coconut', p: 6, m: 'one cup', h: 0, k: function () { return platter() + P('M120 250Q120 120 200 120Q280 120 280 250Z') + P('M120 250L280 250', 't') + cubes(6, 200, 160, 56); } },
    ] },
  ];

  // ---- tabs
  SECTIONS.forEach(function (s, i) {
    var b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab');
    b.innerHTML = '<small>0' + (i + 1) + '</small>' + s.name; b.addEventListener('click', function () { open(i); });
    tabsEl.appendChild(b);
  });
  var tabs = [].slice.call(tabsEl.querySelectorAll('.tab'));
  function placeBar(i) { var t = tabs[i]; bar.style.left = t.offsetLeft + 'px'; bar.style.width = t.offsetWidth + 'px'; }

  // ---- rows
  var sec = 0, busy = false, current = null;
  function heat(n) { var h = '<span class="heat">'; for (var i = 0; i < 3; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return h + '</span>'; }
  function rowHTML(d) {
    return '<div class="line"><span class="dish">' + d.n.replace('&', '&amp;') + (d.pick ? '<span class="seal" title="House pick">★</span>' : '') + '</span><span class="lead"></span><span class="price">' + d.p + '</span></div><p class="desc">' + d.d + '</p>';
  }
  function build(i, anim) {
    rowsEl.innerHTML = '';
    SECTIONS[i].dishes.forEach(function (d, k) {
      var li = document.createElement('li'); li.className = 'row' + (anim ? ' wait' : ''); li.innerHTML = rowHTML(d);
      li.addEventListener('pointerenter', function () { hot(li, d); });
      rowsEl.appendChild(li);
    });
    secEl.textContent = '0' + (i + 1) + ' / 05 · ' + SECTIONS[i].name;
    tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    placeBar(i);
  }
  function hot(li, d) {
    [].forEach.call(rowsEl.children, function (r) { r.classList.toggle('hot', r === li); });
    plate.classList.add('lift');
    sketch(d, true);
  }
  rowsEl.addEventListener('pointerleave', function () { plate.classList.remove('lift'); [].forEach.call(rowsEl.children, function (r) { r.classList.remove('hot'); }); });

  function open(i) {
    i = (i + SECTIONS.length) % SECTIONS.length;
    if (i === sec || busy) return;
    sec = i;
    if (reduce) { build(i, false); sketch(SECTIONS[i].dishes[0], false); return; }
    busy = true; rowsEl.classList.add('out'); placeBar(i);
    tabs.forEach(function (t, k) { t.classList.toggle('on', k === i); });
    setTimeout(function () {
      build(i, true); rowsEl.classList.remove('out');
      void rowsEl.offsetWidth;
      [].forEach.call(rowsEl.children, function (li, k) { setTimeout(function () { li.classList.remove('wait'); li.classList.add('go'); }, 40 + k * 200); });
      sketch(SECTIONS[i].dishes[0], true);
      setTimeout(function () { busy = false; }, 500);
    }, 240);
  }

  // ---- the sketch draws itself
  function sketch(d, anim) {
    if (current === d) return; current = d;
    svg.innerHTML = d.k() + chopsticks();
    capName.textContent = d.n;
    capMeta.innerHTML = d.m + ' · ' + heat(d.h) + (d.h ? '' : ' <span>no heat</span>');
    if (!anim || reduce) return;
    var els = svg.querySelectorAll('.s,.t'), fills = svg.querySelectorAll('.f'), n = els.length;
    [].forEach.call(els, function (el, k) {
      el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = '1';
      el.style.transition = 'stroke-dashoffset ' + (el.classList.contains('t') ? .45 : .8) + 's cubic-bezier(.45,0,.2,1) ' + (k / n * .7).toFixed(3) + 's';
    });
    [].forEach.call(fills, function (el) { el.style.transition = 'opacity .6s .3s'; el.style.opacity = '0'; });
    void svg.getBoundingClientRect();
    [].forEach.call(els, function (el) { el.style.strokeDashoffset = '0'; });
    [].forEach.call(fills, function (el) { el.style.opacity = ''; });
  }

  // ---- wheel and keys step through the sections
  var acc = 0, lock = 0;
  addEventListener('wheel', function (e) {
    var now = performance.now(); acc += e.deltaY;
    if (now < lock) return;
    if (Math.abs(acc) > 60) { open(sec + (acc > 0 ? 1 : -1)); acc = 0; lock = now + 700; }
  }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') open(sec + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') open(sec - 1);
  });
  addEventListener('resize', function () { placeBar(sec); });

  function start() { build(0, false); sketch(SECTIONS[0].dishes[0], false); }
  DEMO.fonts(['400 20px Fraunces', 'italic 400 40px "Instrument Serif"', '500 14px "Inter Tight"']).then(start);
})();
