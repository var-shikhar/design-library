// Distance card: a small clock museum's "Visit us" section. Feeling first on the left (a big serif line, a short
// paragraph and three drawn vignettes), facts last on the right: one tall drawn plan of the streets, with a card of
// distances hung under it in place of a map embed. The card's rows are the control: choose where you start and the
// row opens with the way to walk while a dotted route draws itself on the plan to the museum door. Point at a
// vignette and its spot is ringed on the plan. Our own code, drawings and words; nothing moves until you do.
(function () {
  var map = document.getElementById('map'), routesEl = document.getElementById('routes');
  if (DEMO.v) { // a look re-inks the drawing: a light plan on a dark page, a lightly tinted plan on a light page
    var t = DEMO.v, r = document.documentElement.style;
    if (t.mode === 'dark') { r.setProperty('--mapbg', t.fg); r.setProperty('--mapink', t.bg); }
    else { r.setProperty('--mapbg', 'color-mix(in srgb,' + t.fg + ' 8%,' + t.bg + ')'); r.setProperty('--mapink', t.fg); }
  }

  var ROUTES = [
    { id: 'station', lb: 'From the station', sm: 'Trains to Old Wharf', v: '650 m', t: '9 min', d: 'Down Weir Steps to the river path, along the water, then up Clock Alley. A ramp runs beside the steps.',
      path: 'M130 98C140 140 150 190 190 226C220 246 280 252 318 240C330 224 330 198 338 182C348 174 368 171 385 170', start: [130, 98] },
    { id: 'bus', lb: 'From the bus stop', sm: 'Line 4, Spindle Lane', v: '120 m', t: '2 min', d: 'Cross at the zebra. The door is two buildings along, on your left.',
      path: 'M300 190C320 186 345 176 370 172C377 171 382 170 385 170', start: [300, 190] },
    { id: 'car', lb: 'From the car park', sm: 'Mill Yard, pay at the gate', v: '300 m', t: '4 min', d: 'West along Spindle Lane, past the café. Two blue-badge bays sit by the garden gate.',
      path: 'M528 214C528 190 520 178 500 175C460 172 420 171 385 170', start: [528, 214] },
  ];

  // ---- the plan (viewBox 600 x 380)
  function rr(x, y, w, h, c) { return '<rect class="' + c + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3"/>'; }
  function tree(x, y, s) { return '<g class="m-tree"><circle cx="' + x + '" cy="' + y + '" r="' + s + '"/><circle cx="' + (x + s * .9) + '" cy="' + (y + s * .5) + '" r="' + s * .8 + '"/><circle cx="' + (x - s * .7) + '" cy="' + (y + s * .6) + '" r="' + s * .7 + '"/></g>'; }
  var g = '';
  // streets and blocks
  g += rr(18, 96, 92, 62, 'm-soft') + rr(186, 92, 128, 64, 'm-soft') + rr(456, 90, 126, 62, 'm-soft') + rr(36, 196, 74, 30, 'm-soft') + rr(212, 192, 88, 30, 'm-soft') + rr(352, 192, 98, 38, 'm-soft');
  g += '<path class="m-road" stroke-width="16" d="M0 178C200 176 400 172 600 166"/>';
  g += '<path class="m-road" stroke-width="9" d="M130 96C140 140 150 190 190 226"/><path class="m-road" stroke-width="7" d="M148 214C200 238 260 252 318 240S420 238 470 252"/>';
  g += '<path class="m-road" stroke-width="7" d="M332 176C332 200 326 220 320 238"/><path class="m-road" stroke-width="9" d="M528 170L528 214"/>';
  // the river
  g += '<path class="m-water" d="M0 248C110 234 190 272 300 264C400 257 470 270 600 302L600 380L0 380Z"/>';
  g += '<path class="m-paper" d="M0 300C110 286 190 322 300 314C400 307 470 322 600 352L600 380L0 380Z" opacity=".55"/>';
  for (var w = 0; w < 9; w++) { var wx = 30 + w * 64, wy = 268 + Math.sin(w * 1.7) * 6 + (w > 4 ? 12 : 0); g += '<path class="m-wave" d="M' + wx + ' ' + wy + 'q6 -4 12 0t12 0"/>'; }
  g += '<text class="m-it" x="70" y="286">the Leet</text>';
  // footbridge
  g += '<path class="m-paper" d="M243 254L259 252L268 320L252 322Z"/><path class="m-ink" d="M243 254L252 322M259 252L268 320"/>';
  for (var b = 1; b < 8; b++) g += '<path class="m-ink" stroke-width=".7" d="M' + (243 + b * 1.15) + ' ' + (254 + b * 8.5) + 'l16 -2"/>';
  // railway and station
  g += '<path class="m-ink" d="M0 54L600 42M0 60L600 48"/>';
  for (var k = 0; k < 44; k++) { var rx = 6 + k * 14; g += '<path class="m-ink" stroke-width=".8" d="M' + rx + ' ' + (52.6 - rx * .02) + 'l0 9"/>'; }
  g += '<rect class="m-paper" x="100" y="70" width="60" height="24"/><rect class="m-ink" x="100" y="70" width="60" height="24"/><path class="m-paper" d="M94 71L130 58L166 71Z"/><path class="m-ink" d="M94 71L130 58L166 71"/>';
  g += '<path class="m-ink" d="M110 94v-14h8v14M142 94v-14h8v14M126 94v-10a4 4 0 0 1 8 0v10"/><circle class="m-paper" cx="130" cy="66" r="3.4"/><circle class="m-ink" cx="130" cy="66" r="3.4"/>';
  g += '<text class="m-txt" x="130" y="110" text-anchor="middle">Station</text>';
  // the museum: a gable with a clock, on Spindle Lane
  g += '<rect class="m-paper" x="340" y="108" width="90" height="57"/><rect class="m-ink" x="340" y="108" width="90" height="57"/><path class="m-paper" d="M334 109L385 76L436 109Z"/><path class="m-ink" d="M334 109L385 76L436 109Z"/>';
  g += '<circle class="m-paper" cx="385" cy="97" r="9.5"/><circle class="m-ink" cx="385" cy="97" r="9.5"/><path class="m-ink" stroke-width="1.6" d="M385 97l-4.5 -3.5M385 97l5.5 -2.5"/>';
  g += '<path class="m-ink" d="M350 140v-16a5 5 0 0 1 10 0v16zM410 140v-16a5 5 0 0 1 10 0v16z"/><path class="m-ink" d="M340 146h90" stroke-width=".8"/>';
  g += '<path class="m-fill" d="M378 165v-13a7 7 0 0 1 14 0v13z" opacity=".85"/>';
  g += '<text class="m-txt" x="385" y="71" text-anchor="middle">Museum</text>';
  // the café, with a striped awning
  g += '<rect class="m-paper" x="448" y="128" width="54" height="37"/><rect class="m-ink" x="448" y="128" width="54" height="37"/>';
  for (var a = 0; a < 6; a++) g += '<path class="' + (a % 2 ? 'm-paper' : 'm-fill') + '" d="M' + (446 + a * 9.67) + ' 132h9.67l-1.5 9h-6.67z" opacity="' + (a % 2 ? 1 : .8) + '"/>';
  g += '<path class="m-ink" d="M446 132h58M460 165v-16h10v16"/><text class="m-txt" x="475" y="122" text-anchor="middle">Café</text>';
  // bus stop and car park
  g += '<path class="m-ink" d="M300 186v16"/><circle class="m-paper" cx="300" cy="186" r="6.5"/><circle class="m-ink" cx="300" cy="186" r="6.5"/><text class="m-txt" x="300" y="189" text-anchor="middle" style="letter-spacing:0;font-size:8px">4</text><text class="m-txt" x="312" y="213">Bus</text>';
  g += '<rect class="m-paper" x="476" y="214" width="104" height="46" rx="2"/><rect class="m-ink" x="476" y="214" width="104" height="46" rx="2"/>';
  for (var p = 1; p < 8; p++) g += '<path class="m-ink" stroke-width=".8" d="M' + (476 + p * 13) + ' 214v16M' + (476 + p * 13) + ' 260v-16"/>';
  g += '<text class="m-txt" x="528" y="241" text-anchor="middle" style="font-size:11px;letter-spacing:0">P</text><text class="m-txt" x="482" y="206">Mill Yard</text>';
  g += '<text class="m-txt" x="200" y="181" style="opacity:.6">Spindle Lane</text>';
  // trees by the water
  [[228, 236, 6], [238, 230, 5], [402, 252, 6], [412, 247, 5], [140, 240, 5], [580, 284, 6], [22, 226, 5]].forEach(function (q) { g += tree(q[0], q[1], q[2]); });
  // north arrow and scale
  g += '<path class="m-ink" d="M470 78h60M470 75v6M500 76v4M530 75v6"/><text class="m-txt" x="470" y="92" style="font-size:7.5px">0</text><text class="m-txt" x="530" y="92" text-anchor="end" style="font-size:7.5px">100 m</text>';
  g += '<path class="m-fill" d="M572 86l6 -18l6 18l-6 -5z"/><text class="m-txt" x="578" y="98" text-anchor="middle" style="font-size:7.5px;letter-spacing:0">N</text>';

  var spots = { station: [130, 78, 40, 'Station'], river: [262, 246, 40, 'River path'], cafe: [475, 146, 33, 'Café'] }, sp = '';
  Object.keys(spots).forEach(function (k) { var s = spots[k]; sp += '<g class="spot" data-spot="' + k + '"><circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '"/></g>'; });

  map.innerHTML = '<svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><mask id="mk" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="380"><path id="mpath" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/></mask></defs>' +
    '<g id="base">' + g + '</g><path class="ghost" id="ghost"/><path class="route" id="route" mask="url(#mk)"/>' +
    '<g class="start" id="start"><circle r="5.5"/></g><circle class="m-acc" cx="385" cy="170" r="4.5"/>' + sp + '</svg>';
  var route = document.getElementById('route'), mpath = document.getElementById('mpath'), ghost = document.getElementById('ghost'), start = document.getElementById('start');

  // ---- the card rows: the facts are the control
  var rows = ROUTES.map(function (R, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rt'; b.setAttribute('role', 'radio'); b.dataset.i = i;
    b.innerHTML = '<i></i><span class="lb">' + R.lb + '<small>' + R.sm + '</small></span><span class="v">' + R.v + '</span><span class="t">' + R.t + '</span><span class="d"><span><span>' + R.d + '</span></span></span>';
    routesEl.appendChild(b);
    b.addEventListener('click', function () { pick(i, true); });
    b.addEventListener('mouseenter', function () { if (i !== cur) { ghost.setAttribute('d', R.path); ghost.classList.add('on'); } });
    b.addEventListener('mouseleave', function () { ghost.classList.remove('on'); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; e.preventDefault(); var n = (i + d + ROUTES.length) % ROUTES.length; pick(n, true); rows[n].focus();
    });
    return b;
  });
  var cur = -1;
  function pick(i, animate) {
    if (i === cur) return; cur = i;
    var R = ROUTES[i];
    rows.forEach(function (b, k) { b.setAttribute('aria-checked', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    ghost.classList.remove('on');
    route.setAttribute('d', R.path); mpath.setAttribute('d', R.path);
    start.setAttribute('transform', 'translate(' + R.start[0] + ' ' + R.start[1] + ')');
    var L = mpath.getTotalLength();
    mpath.style.transition = 'none'; mpath.style.strokeDasharray = L; mpath.style.strokeDashoffset = animate && !DEMO.reduce ? L : 0;
    if (animate && !DEMO.reduce) { mpath.getBoundingClientRect(); mpath.style.transition = 'stroke-dashoffset .65s cubic-bezier(.45,.05,.3,1)'; mpath.style.strokeDashoffset = 0; }
  }
  pick(0, false);

  // ---- vignettes ring their spot on the plan (hover or focus; a tap keeps it)
  var vigs = [].slice.call(document.querySelectorAll('.vig')), held = null;
  function show(k) {
    map.classList.toggle('focus', !!k);
    [].forEach.call(map.querySelectorAll('.spot'), function (s) { s.classList.toggle('on', s.dataset.spot === k); });
  }
  vigs.forEach(function (v) {
    var k = v.dataset.spot;
    v.addEventListener('mouseenter', function () { show(k); });
    v.addEventListener('mouseleave', function () { show(held); });
    v.addEventListener('focus', function () { show(k); });
    v.addEventListener('blur', function () { show(held); });
    v.addEventListener('click', function () { held = held === k ? null : k; vigs.forEach(function (x) { x.classList.toggle('on', x.dataset.spot === held); }); v.setAttribute('aria-pressed', held === k ? 'true' : 'false'); show(held || k); });
    v.setAttribute('aria-pressed', 'false');
  });

  // ---- vignette drawings (viewBox 120 x 90), in the plan's ink
  var PICS = {
    station: '<path class="m-ink" d="M0 78L120 70M0 84L120 76"/><path class="m-paper" d="M14 30L60 14L106 30Z"/><path class="m-ink" d="M14 30L60 14L106 30ZM20 30v42M100 30v40M40 30v41M80 30v40"/><circle class="m-paper" cx="60" cy="38" r="9"/><circle class="m-ink" cx="60" cy="38" r="9"/><path class="m-ink" d="M60 38v-6M60 38l4 2"/><path class="m-acc" d="M57 52h6v6h-6z"/>',
    river: '<path class="m-water" d="M0 52C30 46 60 60 120 50V90H0Z"/><path class="m-wave" d="M12 66q6 -4 12 0t12 0M64 74q6 -4 12 0t12 0"/><path class="m-ink" d="M30 60C44 34 76 34 90 58M30 60v6M90 58v6M38 50v8M60 40v12M82 50v8"/><path class="m-ink" d="M8 46v-14M12 46v-18M16 46v-12M102 42v-14M106 42v-10"/>',
    cafe: '<rect class="m-paper" x="20" y="30" width="80" height="52"/><rect class="m-ink" x="20" y="30" width="80" height="52"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<path class="' + (i % 2 ? 'm-paper' : 'm-fill') + '" d="M' + (16 + i * 11) + ' 22h11l-2 12h-7z" opacity=".85"/>'; }).join('') + '<path class="m-ink" d="M16 22h88"/><path class="m-ink" d="M50 62h18v8a6 6 0 0 1 -6 6h-6a6 6 0 0 1 -6 -6zM68 64h3a3 3 0 0 1 0 6h-3"/><path class="m-ink" d="M54 58c-2 -3 2 -5 0 -8M60 58c-2 -3 2 -5 0 -8" stroke-width="1"/><path class="m-acc" d="M28 46h14v3H28z"/>',
  };
  [].forEach.call(document.querySelectorAll('.pic'), function (el) { el.innerHTML = '<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + PICS[el.dataset.pic] + '</svg>'; });

  // ---- copy the address
  var copy = document.getElementById('copy'), label = copy.querySelector('span'), addr = document.getElementById('addr').textContent, timer = 0;
  function said(text) { label.textContent = text; copy.classList.add('ok'); clearTimeout(timer); timer = setTimeout(function () { label.textContent = 'Copy address'; copy.classList.remove('ok'); }, 1800); }
  copy.addEventListener('click', function () {
    var done = function () { said('Copied'); };
    var fallback = function () { var s = getSelection(), rg = document.createRange(); rg.selectNodeContents(document.getElementById('addr')); s.removeAllRanges(); s.addRange(rg); said('Selected: press Ctrl+C'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, fallback); else fallback();
  });
})();
