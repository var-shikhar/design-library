// Six stages: a made-up hut-to-hut route told as six numbered colour tiles split by ink gutters; the whole first screen
// is the menu. Click a tile (or press 1-6, or Enter on it) and the grid tracks glide so that tile takes most of the
// screen while the other five squeeze into slim columns and short rows. Their giant stencil numerals keep their size
// and re-crop inside the smaller frames instead of shrinking. Inside the open tile three columns arrive one after
// another: the numbers, an elevation profile that draws itself to a hut whose window lights, and what you will see.
// Arrow keys flow from one open stage to the next; the close button or Esc returns to the even grid. Our own code,
// numerals, drawings and words.
(function () {
  var reduce = DEMO.reduce;
  var STAGES = [
    { n: 'Larch gate', km: '9.4 km', t: '3 h 40', up: 620, dn: 80, el: [920, 980, 1100, 1180, 1260, 1330, 1400, 1470, 1540], hut: 'Larch Hut · 1,540 m · 38 beds', see: ['Larch meadow in its first green', 'Old hay barns on stilts', 'The first marmot whistle'] },
    { n: 'Scree bowl', km: '7.8 km', t: '4 h 10', up: 690, dn: 120, el: [1540, 1620, 1700, 1850, 1980, 2060, 1990, 2050, 2110], hut: 'Grey Bowl Bivouac · 2,110 m · 12 beds', see: ['Scree fans that hiss underfoot', 'Chamois on the far wall', 'A green tarn at the top'] },
    { n: 'Wind saddle', km: '11.2 km', t: '5 h 00', up: 540, dn: 460, el: [2110, 2240, 2380, 2450, 2320, 2200, 2260, 2190], hut: 'Saddle Hut · 2,190 m · 44 beds', see: ['The pass where the wind turns', 'Two valleys at once', 'Snow lying into July'] },
    { n: 'Long traverse', km: '13.0 km', t: '5 h 30', up: 380, dn: 490, el: [2190, 2230, 2160, 2100, 2180, 2240, 2120, 2050, 2080], hut: 'Marten Hut · 2,080 m · 30 beds', see: ['Hours on one contour line', 'Edelweiss on the ledge path', 'The needle ahead all day'] },
    { n: 'The needle', km: '6.5 km', t: '4 h 40', up: 860, dn: 320, el: [2080, 2240, 2420, 2600, 2780, 2700, 2620], hut: 'Needle Refuge · 2,620 m · 18 beds', see: ['Fixed chains on the last pitch', 'Sunrise on three glaciers', 'The highest bed of the route'] },
    { n: 'Lake descent', km: '12.4 km', t: '4 h 20', up: 60, dn: 1440, el: [2620, 2500, 2310, 2100, 1880, 1640, 1420, 1240], hut: 'Lakeside Inn · 1,240 m · rooms', see: ['Larch forest again', 'A cold swim in the lake', 'The four o\'clock bus home'] },
  ];
  // our own palette: moss, slate blue, rust, ochre, glacier white, dusk violet with a dotted contour pattern
  var BASE = [['#5d7a3c', '#f4f0df'], ['#46679b', '#f2efe6'], ['#b5532b', '#f8ede1'], ['#e2a83d', '#1f1a12'], ['#e6edef', '#1c2a33'], ['#5c4580', '#f3ecfb']];
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, k) { a = hex(a); b = hex(b); return '#' + a.map(function (v, i) { return ('0' + Math.round(v + (b[i] - v) * k).toString(16)).slice(-2); }).join(''); }
  function lum(c) { c = hex(c).map(function (v) { v /= 255; return v < .04 ? v / 12.9 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  var PAL = BASE;
  if (DEMO.v) { // a look re-colours the six tiles from its own palette
    var t = DEMO.v, ink = t.mode === 'dark' ? t.bg : t.fg, paper = t.mode === 'dark' ? t.fg : t.bg;
    PAL = [t.acc, mix(ink, paper, .22), mix(t.acc, ink, .4), mix(t.acc, paper, .55), mix(paper, ink, .06), mix(ink, t.acc, .3)].map(function (c) { return [c, lum(c) > .36 ? ink : paper]; });
  }
  var DOTS = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><g fill="none" stroke="#fff" stroke-width="2.2" stroke-dasharray="0.1 7" stroke-linecap="round">' + [30, 54, 78, 102, 126].map(function (r, i) { return '<path d="M' + (120 + r) + ',120 C' + (120 + r) + ',' + (120 - r * 1.1) + ' ' + (120 - r * .9) + ',' + (120 - r) + ' ' + (120 - r) + ',' + (120 + i * 3) + ' S' + (120 + r * .7) + ',' + (120 + r * 1.2) + ' ' + (120 + r) + ',120"/>'; }).join('') + '</g></svg>') + '")';
  var HATCH = 'repeating-linear-gradient(135deg,transparent 0 9px,rgba(28,42,51,.08) 9px 10px)';

  // our stencil numerals: chunky square segments with cut gaps, in a 100 x 200 box
  var SEG = { a: [0, 0, 100, 30], b: [70, 36, 30, 43], c: [70, 121, 30, 43], d: [0, 170, 100, 30], e: [0, 121, 30, 43], f: [0, 36, 30, 43], g: [0, 85, 100, 30] };
  var DIG = { 1: [[8, 0, 26, 30], [40, 0, 30, 79], [40, 85, 30, 79], [8, 170, 92, 30]], 2: ['a', 'b', 'g', 'e', 'd'], 3: ['a', 'b', 'g', 'c', 'd'], 4: ['f', 'b', 'g', 'c', [0, 0, 30, 30], [70, 0, 30, 30], [70, 170, 30, 30]], 5: ['a', 'f', 'g', 'c', 'd'], 6: ['a', 'f', 'g', 'e', 'c', 'd'] };
  function numeral(n) {
    return DIG[n].map(function (s) { var r = typeof s === 'string' ? SEG[s] : s; return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/>'; }).join('');
  }
  var ARR = '<svg class="arr" viewBox="0 0 26 26" aria-hidden="true"><path d="M7 19 19 7M9 7h10v10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg>';
  // corners the giant numerals hang from: bottom-left, top-right, bottom-right, top-left...
  var ANCHOR = [['left', 'bottom'], ['right', 'top'], ['right', 'bottom'], ['left', 'top'], ['left', 'bottom'], ['right', 'bottom']];

  var grid = document.getElementById('grid'), tiles = [];
  STAGES.forEach(function (s, i) {
    var el = document.createElement('div'); el.className = 'tile'; el.tabIndex = 0; el.setAttribute('role', 'button');
    el.setAttribute('aria-expanded', 'false'); el.setAttribute('aria-label', 'Stage ' + (i + 1) + ': ' + s.n);
    el.style.setProperty('--c', PAL[i][0]); el.style.setProperty('--t', PAL[i][1]);
    el.style.setProperty('--tint', mix(PAL[i][0], PAL[i][1], .2));
    if (!DEMO.v && i === 5) el.style.setProperty('--pat', DOTS);
    if (!DEMO.v && i === 4) el.style.setProperty('--pat', HATCH);
    var min = Math.min.apply(0, s.el), max = Math.max.apply(0, s.el), rng = Math.max(1, max - min);
    var sp = s.el.map(function (v, k) { return (k / (s.el.length - 1) * 100).toFixed(1) + ',' + (24 - (v - min) / rng * 22).toFixed(1); }).join(' ');
    var pr = s.el.map(function (v, k) { return [k / (s.el.length - 1) * 100, 92 - (v - min) / rng * 74]; });
    var prd = 'M' + pr.map(function (q) { return q[0].toFixed(2) + ',' + q[1].toFixed(2); }).join('L'), end = pr[pr.length - 1];
    el.innerHTML = '<svg class="big" viewBox="0 0 100 200" aria-hidden="true">' + numeral(i + 1) + '</svg>' +
      '<span class="no">0' + (i + 1) + '</span>' + ARR + '<h2 class="nm">' + s.n + '</h2>' +
      '<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + sp + '" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>' +
      '<button class="x" type="button" aria-label="Back to all stages">×</button>' +
      '<div class="inner">' +
        '<div class="col"><h3>Stage ' + (i + 1) + ' of 6</h3><div class="kv"><div><span>Distance</span><b>' + s.km + '</b></div><div><span>Walking</span><b>' + s.t + '</b></div><div><span>Up / down</span><b>+' + s.up.toLocaleString('en') + ' / −' + s.dn.toLocaleString('en') + '</b></div></div></div>' +
        '<div class="col"><h3>Elevation · ' + s.el[0].toLocaleString('en') + ' m to ' + s.el[s.el.length - 1].toLocaleString('en') + ' m</h3><div class="prof">' +
          '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="cl' + i + '" class="clip"><rect x="-2" y="-10" height="130"/></clipPath></defs><g clip-path="url(#cl' + i + ')"><path class="ar" d="' + prd + 'L100,100L0,100Z"/><path class="ln" d="' + prd + '" vector-effect="non-scaling-stroke"/></g></svg>' +
          '<svg class="hutsv" viewBox="0 0 30 26" style="position:absolute;width:30px;height:26px;left:calc(' + end[0] + '% - 15px);top:calc(' + end[1] + '% - 25px);overflow:visible" aria-hidden="true"><g class="hut"><path d="M2 12 15 2l13 10v13H2z" fill="var(--t)"/><rect class="win" x="11" y="13" width="8" height="7"/></g></svg>' +
        '</div></div>' +
        '<div class="col"><h3>What you\'ll see</h3><ul class="see">' + s.see.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><p class="hutline">' + s.hut + '</p></div>' +
      '</div>';
    el.addEventListener('click', function (e) { if (e.target.closest('.x')) { e.stopPropagation(); open(-1); return; } if (openI !== i) open(i); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(openI === i ? -1 : i); } });
    el.addEventListener('pointerenter', function () { hover = i; aim(); });
    el.addEventListener('pointerleave', function () { if (hover === i) { hover = -1; aim(); } });
    grid.appendChild(el); tiles.push(el);
  });

  // the giant numerals keep one fixed size, worked out from the even grid, and hang from a corner
  function sizeNumerals() {
    var gw = grid.clientWidth - 8 - 8, gh = grid.clientHeight - 8 - 4, w0 = gw / 3, h0 = gh / 2;
    var h = Math.min(h0 * 1.06, w0 * 1.6), w = h * .5;
    tiles.forEach(function (el, i) {
      var b = el.querySelector('.big'), a = ANCHOR[i];
      b.style.width = w + 'px'; b.style.height = h + 'px';
      b.style.left = b.style.right = b.style.top = b.style.bottom = '';
      b.style[a[0]] = (w * (i % 2 ? -.1 : .14)) + 'px'; b.style[a[1]] = (-h * .09) + 'px';
    });
  }

  // grid tracks in fr, eased toward their target every frame while they move
  var openI = -1, hover = -1, cols = [1, 1, 1], rows = [1, 1], tc = [1, 1, 1], tr = [1, 1], running = false;
  function aim() {
    tc = [1, 1, 1]; tr = [1, 1];
    if (openI >= 0) { var c = openI % 3, r = Math.floor(openI / 3); tc[c] = 3.7; tr[r] = 3; if (hover >= 0 && hover % 3 !== c) tc[hover % 3] += .1; }
    else if (hover >= 0) tc[hover % 3] += .05;
    if (!running) { running = true; requestAnimationFrame(step); }
  }
  function step() {
    var k = reduce ? 1 : .11, moving = false;
    for (var i = 0; i < 3; i++) { cols[i] += (tc[i] - cols[i]) * k; if (Math.abs(tc[i] - cols[i]) > .001) moving = true; else cols[i] = tc[i]; }
    for (i = 0; i < 2; i++) { rows[i] += (tr[i] - rows[i]) * k; if (Math.abs(tr[i] - rows[i]) > .001) moving = true; else rows[i] = tr[i]; }
    grid.style.gridTemplateColumns = cols.map(function (v) { return v.toFixed(4) + 'fr'; }).join(' ');
    grid.style.gridTemplateRows = rows.map(function (v) { return v.toFixed(4) + 'fr'; }).join(' ');
    running = moving;
    if (running) requestAnimationFrame(step);
  }
  var inT = 0;
  function open(i) {
    if (i === openI) return;
    clearTimeout(inT);
    openI = i;
    tiles.forEach(function (el, k) {
      el.classList.toggle('open', k === i); el.classList.toggle('mini', i >= 0 && k !== i); el.classList.remove('in');
      el.setAttribute('aria-expanded', k === i ? 'true' : 'false');
    });
    if (i >= 0) {
      var el = tiles[i];
      el.querySelector('.clip rect').style.width = '0px';
      inT = setTimeout(function () { el.classList.add('in'); el.querySelector('.clip rect').style.width = '104px'; }, reduce ? 0 : 160);
      if (reduce) { el.classList.add('in'); el.querySelector('.clip rect').style.width = '104px'; }
    }
    aim();
  }
  addEventListener('keydown', function (e) {
    if (/^[1-6]$/.test(e.key)) open(+e.key - 1);
    else if (e.key === 'Escape') open(-1);
    else if (openI >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) { open((openI + 1) % 6); e.preventDefault(); }
    else if (openI >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) { open((openI + 5) % 6); e.preventDefault(); }
  });
  addEventListener('resize', sizeNumerals);
  sizeNumerals();
})();
