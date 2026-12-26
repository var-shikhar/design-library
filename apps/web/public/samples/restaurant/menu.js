// The menu, from the library's "Leader menu": a printed card inside a double rule with corner knots. Pick a section
// (tabs, or the arrow keys on the tabs): the old rows lift away, each new row comes in one after another, its dotted
// leader runs from the dish to the price and the price is stamped down with a small ring. Point at (or focus) a row
// and the plate in the right column lifts while a line sketch of that dish draws itself. The first section plays in
// when the menu scrolls into view. Our own code, drawings, dishes and prices.
(function () {
  var tabsEl = document.getElementById('tabs'), bar = document.getElementById('tabbar'), rowsEl = document.getElementById('rows');
  var svg = document.getElementById('sketch'), plateEl = document.getElementById('plate');
  var capName = document.getElementById('capName'), capMeta = document.getElementById('capMeta');
  var reduce = S.reduce;

  // ---- sketch helpers (viewBox 0 0 400 400): s = ink line, t = fine line, f = soft fill, w = warm fill
  function f1(v) { return v.toFixed(1); }
  function P(d, c) { return '<path class="' + (c || 's') + '" d="' + d + '"/>'; }
  function C(x, y, r, c) { return '<circle class="' + (c || 's') + '" cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '"/>'; }
  function E(x, y, rx, ry, a, c) { return '<ellipse class="' + (c || 's') + '" cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" transform="rotate(' + f1(a) + ' ' + f1(x) + ' ' + f1(y) + ')"/>'; }
  function plate() { return C(200, 205, 168, 'f') + C(200, 205, 168) + C(200, 205, 128, 't'); }
  function board() { return '<rect class="f" x="40" y="70" width="320" height="270" rx="26"/><rect class="s" x="40" y="70" width="320" height="270" rx="26"/>' + P('M360 180h28a10 10 0 0 1 0 50h-28', 's') + P('M70 110q60 -8 120 0M70 300q90 8 200 0', 't'); }
  function bowl() { return C(200, 205, 160, 'f') + C(200, 205, 160) + C(200, 205, 134) + C(200, 205, 124, 't'); }
  function blob(cx, cy, r, n, c) { var d = ''; for (var i = 0; i <= n; i++) { var a = i / n * 6.283, rr = r * (1 + (i % 2 ? .12 : -.06)); d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr); } return P(d + 'Z', c); }
  function slice(cx, cy, w, h, a) { return '<rect class="s" x="' + f1(cx - w / 2) + '" y="' + f1(cy - h / 2) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + f1(h * .3) + '" transform="rotate(' + a + ' ' + f1(cx) + ' ' + f1(cy) + ')"/>'; }
  function crumbs(n, cx, cy, R, seed) { var h = ''; for (var i = 0; i < n; i++) { var a = i * 2.39 + seed, r = R * ((i * 37 + seed * 13) % 100) / 100; h += C(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + i % 3, 't'); } return h; }
  function leaf(cx, cy, s, a) {
    var r = a * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
    function q(x, y) { return f1(cx + x * c - y * sn) + ' ' + f1(cy + x * sn + y * c); }
    return P('M' + q(0, s) + 'Q' + q(s * .7, 0) + ' ' + q(0, -s * 1.2) + 'Q' + q(-s * .7, 0) + ' ' + q(0, s) + 'Z') + P('M' + q(0, s) + 'L' + q(0, -s) + 'M' + q(0, 0) + 'L' + q(s * .3, -s * .4) + 'M' + q(0, s * .3) + 'L' + q(-s * .3, -s * .1), 't');
  }
  function grill(x0, y0, x1, y1, n) { var d = ''; for (var i = 0; i < n; i++) { var t = (i + .5) / n; d += 'M' + f1(x0 + (x1 - x0) * t - 30) + ' ' + f1(y0) + 'l60 ' + f1(y1 - y0); } return P(d, 't'); }
  function wedgeTart(cx, cy, r) { return P('M' + cx + ' ' + cy + 'L' + f1(cx + r) + ' ' + f1(cy - r * .35) + 'A' + r + ' ' + r + ' 0 0 1 ' + f1(cx + r * .55) + ' ' + f1(cy + r * .85) + 'Z') + P('M' + f1(cx + r * .9) + ' ' + f1(cy - r * .2) + 'A' + r * .9 + ' ' + r * .9 + ' 0 0 1 ' + f1(cx + r * .5) + ' ' + f1(cy + r * .74), 't'); }
  function pear(cx, cy, s) { return P('M' + cx + ' ' + f1(cy - s) + 'C' + f1(cx + s * .4) + ' ' + f1(cy - s) + ' ' + f1(cx + s * .3) + ' ' + f1(cy - s * .3) + ' ' + f1(cx + s * .6) + ' ' + f1(cy + s * .2) + 'C' + f1(cx + s * .9) + ' ' + f1(cy + s * .8) + ' ' + f1(cx - s * .9) + ' ' + f1(cy + s * .8) + ' ' + f1(cx - s * .6) + ' ' + f1(cy + s * .2) + 'C' + f1(cx - s * .3) + ' ' + f1(cy - s * .3) + ' ' + f1(cx - s * .4) + ' ' + f1(cy - s) + ' ' + cx + ' ' + f1(cy - s) + 'Z') + P('M' + cx + ' ' + f1(cy - s) + 'q4 -18 14 -24', 's'); }
  function carrot(x, y, len, a) { var r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); function q(u, v) { return f1(x + u * c - v * s) + ' ' + f1(y + u * s + v * c); } return P('M' + q(0, -12) + 'L' + q(len, 0) + 'L' + q(0, 12) + 'Q' + q(-8, 0) + ' ' + q(0, -12) + 'Z') + P('M' + q(len * .3, -8) + 'l' + f1(4 * s) + ' ' + f1(4 * c) + 'M' + q(len * .55, -5) + 'l' + f1(4 * s) + ' ' + f1(3 * c), 't') + P('M' + q(-6, 0) + 'L' + q(-28, -10) + 'M' + q(-6, 0) + 'L' + q(-30, 6), 't'); }

  var SECTIONS = [
    { name: 'Small plates', dishes: [
      { n: "Whipped cod's roe", d: 'toasted rye, lemon, a lot of dill', p: 7, k: function () { return plate() + blob(170, 205, 62, 18, 's') + blob(170, 205, 62, 18, 'w') + slice(270, 170, 120, 36, -24) + slice(276, 240, 120, 36, -14) + crumbs(9, 165, 200, 50, 2); } },
      { n: 'Charred leeks', d: 'hazelnut, brown butter, pickled shallot', p: 8, k: function () { var h = plate(); for (var i = 0; i < 3; i++) h += slice(200, 150 + i * 52, 230, 34, -8) + P('M' + (110 + i * 10) + ' ' + (150 + i * 52) + 'h20M' + (250 + i * 6) + ' ' + (142 + i * 52) + 'h30', 't'); return h + crumbs(10, 200, 205, 120, 4); } },
      { n: 'Beef tartare', d: 'pickled walnut, egg yolk, potato crisps', p: 11, pick: true, k: function () { var h = plate() + C(200, 205, 70) + C(200, 205, 70, 'f') + C(200, 196, 22) + C(200, 196, 22, 'w'); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 + .3; h += E(200 + Math.cos(a) * 112, 205 + Math.sin(a) * 112, 26, 18, a * 57, 's'); } return h + crumbs(12, 200, 205, 60, 1); } },
      { n: 'Flatbread from the fire', d: 'wild garlic butter, flaky salt', p: 5, k: function () { return board() + blob(200, 205, 110, 26, 's') + crumbs(14, 200, 205, 95, 7) + leaf(150, 190, 22, 30) + leaf(250, 225, 20, -40); } },
    ] },
    { name: 'From the fire', dishes: [
      { n: 'Hake, mussels & cider', d: 'leeks, cider cream, sea herbs', p: 18, k: function () { var h = bowl() + P('M120 210q80 -60 170 -10q-30 60 -170 10Z') + P('M150 205q60 -20 120 -4', 't'); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 + .8; h += E(200 + Math.cos(a) * 96, 215 + Math.sin(a) * 86, 26, 14, a * 57) + P('M' + f1(200 + Math.cos(a) * 96 - 20) + ' ' + f1(215 + Math.sin(a) * 86) + 'h40', 't'); } return h; } },
      { n: 'Lamb neck, white beans', d: 'salsa verde, burnt onion', p: 19, pick: true, k: function () { var h = plate() + slice(200, 175, 180, 80, -6) + grill(130, 140, 270, 210, 5); for (var i = 0; i < 9; i++) { var a = i * 2.2; h += E(200 + Math.cos(a) * (60 + i * 6), 262 + Math.sin(a) * 20, 12, 8, a * 40); } return h + crumbs(8, 200, 260, 70, 3); } },
      { n: 'Celeriac steak', d: 'black garlic, crispy sage, hazelnut', p: 15, k: function () { return plate() + C(200, 205, 96) + C(200, 205, 82, 't') + grill(120, 130, 280, 280, 6) + leaf(150, 140, 18, -30) + leaf(262, 150, 18, 40) + leaf(250, 280, 18, 160); } },
      { n: 'Half chicken', d: 'burnt lemon, aioli, chicken-fat potatoes', p: 17, k: function () { return board() + P('M110 230q10 -100 110 -96q90 6 80 86q-6 50 -90 54q-90 4 -100 -44Z') + P('M150 190q50 -30 110 10', 't') + C(300, 270, 30) + C(300, 270, 20, 't') + C(110, 290, 22) + C(110, 290, 22, 'w'); } },
    ] },
    { name: 'Garden', dishes: [
      { n: 'Bitter leaves', d: 'blood orange, ricotta, toasted seeds', p: 8, k: function () { var h = plate(); for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; h += leaf(200 + Math.cos(a) * 70, 205 + Math.sin(a) * 70, 34, a * 57 + 90); } return h + C(200, 205, 30, 'w') + C(200, 205, 30) + crumbs(10, 200, 205, 120, 5); } },
      { n: 'Roast carrots', d: 'labneh, dukkah, honey and chilli', p: 8, pick: true, k: function () { var h = plate() + blob(200, 215, 90, 22, 'f'); for (var i = 0; i < 5; i++) h += carrot(120 + i * 8, 140 + i * 34, 150, 8 - i * 4); return h + crumbs(14, 200, 215, 100, 9); } },
      { n: 'New potatoes', d: 'seaweed butter, chives', p: 6, k: function () { var h = bowl(); for (var i = 0; i < 8; i++) { var a = i * 2.39, r = 30 + (i * 23 % 70); h += E(200 + Math.cos(a) * r, 205 + Math.sin(a) * r, 30, 22, a * 40); } return h + crumbs(12, 200, 205, 110, 6); } },
      { n: 'Fennel & apple slaw', d: 'buttermilk, dill, black pepper', p: 6, k: function () { var h = bowl(), d = ''; for (var i = 0; i < 26; i++) { var a = i * 2.39, r = (i * 31 % 100); var x = 200 + Math.cos(a) * r, y = 205 + Math.sin(a) * r; d += 'M' + f1(x) + ' ' + f1(y) + 'q' + f1(14 * Math.cos(a + 1)) + ' ' + f1(-8) + ' ' + f1(30 * Math.cos(a + 1)) + ' ' + f1(6 * Math.sin(a)); } return h + P(d) + crumbs(10, 200, 205, 100, 2); } },
    ] },
    { name: 'Sweet', dishes: [
      { n: 'Burnt honey tart', d: 'crème fraîche, bee pollen', p: 8, pick: true, k: function () { return plate() + wedgeTart(150, 215, 140) + blob(130, 160, 26, 14, 's') + crumbs(8, 260, 290, 30, 3); } },
      { n: 'Poached pear', d: 'ginger, oat crumble, cream', p: 7, k: function () { return bowl() + pear(200, 190, 80) + crumbs(16, 200, 280, 70, 8); } },
      { n: 'Dark chocolate pot', d: 'sea salt, olive oil, a shortbread', p: 7, k: function () { return plate() + C(180, 205, 74) + C(180, 205, 62, 'f') + C(180, 205, 62, 't') + slice(300, 200, 40, 110, 8) + crumbs(6, 180, 205, 30, 1); } },
      { n: 'A slice of cheese', d: 'oatcakes, quince, celery', p: 9, k: function () { var h = board() + P('M90 260L230 150L250 270Z') + P('M120 250l40 -30M190 200l20 40', 't'); for (var i = 0; i < 3; i++) h += C(290, 130 + i * 70, 30) + crumbs(4, 290, 130 + i * 70, 18, i); return h + '<rect class="w" x="130" y="285" width="70" height="34" rx="6"/><rect class="s" x="130" y="285" width="70" height="34" rx="6"/>'; } },
    ] },
  ];

  // ---- tabs
  SECTIONS.forEach(function (s, i) {
    var b = document.createElement('button'); b.className = 'tab'; b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'tab' + i;
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); b.tabIndex = i === 0 ? 0 : -1;
    b.innerHTML = '<small>0' + (i + 1) + '</small>' + s.name;
    b.addEventListener('click', function () { open(i, true); });
    tabsEl.appendChild(b);
  });
  var tabs = [].slice.call(tabsEl.querySelectorAll('.tab'));
  tabsEl.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); var n = (sec + d + SECTIONS.length) % SECTIONS.length; tabs[n].focus(); open(n, true);
  });
  function placeBar(i) { var t = tabs[i]; bar.style.left = t.offsetLeft + 'px'; bar.style.width = t.offsetWidth + 'px'; }

  // ---- rows
  var sec = 0, busy = false, played = false;
  function esc(t) { return t.replace(/&/g, '&amp;'); }
  function rowHTML(d) {
    return '<div class="line"><span class="dish">' + esc(d.n) + (d.pick ? '<span class="seal" role="img" aria-label="Chef\'s pick"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z"/></svg></span>' : '') + '</span><span class="lead"></span><span class="price"><span class="sr">£</span>' + d.p + '</span></div><p class="desc">' + esc(d.d) + '</p>';
  }
  function render(i, animate) {
    rowsEl.innerHTML = '';
    rowsEl.setAttribute('aria-labelledby', 'tab' + i);
    SECTIONS[i].dishes.forEach(function (d, j) {
      var li = document.createElement('li'); li.className = 'row' + (animate ? ' wait' : ''); li.tabIndex = 0; li.innerHTML = rowHTML(d);
      li.addEventListener('pointerenter', function () { hot(j); });
      li.addEventListener('focus', function () { hot(j); });
      rowsEl.appendChild(li);
      if (animate) setTimeout(function () { li.classList.remove('wait'); li.classList.add('go'); }, 60 + j * 120);
    });
  }
  function open(i, user) {
    if (busy || (i === sec && played)) return;
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    placeBar(i);
    var first = sec !== i;
    sec = i;
    if (reduce) { render(i, false); hot(SECTIONS[i].dishes.findIndex(function (d) { return d.pick; })); played = true; return; }
    if (first && played) {
      busy = true; rowsEl.classList.add('out');
      setTimeout(function () { rowsEl.classList.remove('out'); render(i, true); busy = false; hot(SECTIONS[i].dishes.findIndex(function (d) { return d.pick; })); }, 240);
    } else { render(i, true); hot(SECTIONS[i].dishes.findIndex(function (d) { return d.pick; })); }
    played = true;
  }

  // ---- the sketch column
  var shown = null;
  function hot(j) {
    if (j < 0) j = 0;
    [].forEach.call(rowsEl.children, function (r, k) { r.classList.toggle('hot', k === j); });
    var d = SECTIONS[sec].dishes[j]; if (!d || shown === d) return; shown = d;
    capName.textContent = d.n; capMeta.textContent = SECTIONS[sec].name + ' · £' + d.p;
    svg.innerHTML = d.k();
    if (getComputedStyle(plateEl.parentNode).display === 'none') return;
    plateEl.classList.add('lift'); clearTimeout(hot.t); hot.t = setTimeout(function () { plateEl.classList.remove('lift'); }, 700);
    if (reduce) return;
    [].forEach.call(svg.querySelectorAll('.s,.t'), function (el, k) {
      var L = el.getTotalLength ? el.getTotalLength() : 0; if (!L) return;
      el.style.strokeDasharray = L; el.style.strokeDashoffset = L;
      el.getBoundingClientRect();
      el.style.transition = 'stroke-dashoffset ' + (0.5 + Math.min(L, 900) / 900 * .6).toFixed(2) + 's cubic-bezier(.5,0,.3,1) ' + Math.min(k * .03, .5).toFixed(2) + 's';
      el.style.strokeDashoffset = 0;
    });
    [].forEach.call(svg.querySelectorAll('.f,.w'), function (el) { el.style.opacity = 0; el.getBoundingClientRect(); el.style.transition = 'opacity .6s .3s'; el.style.opacity = ''; });
  }

  // first paint: rows wait until the menu scrolls into view, then play in
  render(0, false);
  capName.textContent = SECTIONS[0].dishes[2].n; svg.innerHTML = SECTIONS[0].dishes[2].k();
  placeBar(0);
  if (!reduce) [].forEach.call(rowsEl.children, function (r) { r.classList.add('wait'); });
  S.onceInView(rowsEl, function () { played = false; shown = null; open(0); });
  addEventListener('resize', function () { placeBar(sec); });
  S.fonts(['400 20px Fraunces', '500 12px "Space Grotesk"']).then(function () { placeBar(sec); });
})();
