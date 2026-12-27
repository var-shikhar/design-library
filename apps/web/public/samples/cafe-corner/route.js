// "Getting here" (visit): our café version of the library's Distance card. A drawn plan of the corner with a card of
// distances hung under it instead of a map embed. The card's rows are the control: choose where you start and the
// row opens with the way to walk while a dotted route draws itself to the café's step-free door. Point at, or tap,
// a picture on the left and its spot is ringed on the plan. Our own drawing and words; nothing moves until you do.
(function () {
  var plan = document.getElementById('plan'), routesEl = document.getElementById('routes'); if (!plan || !routesEl) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DOOR = [330, 268];
  var ROUTES = [
    { lb: 'From the tram', sm: 'Brindle Hill stop, lines 2 and 5', v: '350 m', t: '5 min', d: 'Down Kiln Lane, turn left onto Fennick Street; we are on the far corner, door round the side on Low Row.',
      path: 'M180 80L180 206Q180 222 196 222L316 222Q330 222 330 236L330 262', start: [180, 80] },
    { lb: 'From the station', sm: 'Brindle Hill Overground', v: '850 m', t: '11 min', d: 'Out of the main exit, along Fennick Street past the library and the bakery smell. Flat all the way.',
      path: 'M70 132L70 206Q70 222 86 222L316 222Q330 222 330 236L330 262', start: [70, 132] },
    { lb: 'From the car park', sm: 'Market Street, free after 18:00', v: '250 m', t: '3 min', d: 'Out onto Fennick Street, cross at the zebra by the gardens. One blue-badge bay sits on Low Row.',
      path: 'M536 284L520 284L520 238Q520 222 504 222L346 222Q330 222 330 236L330 262', start: [536, 284] },
  ];

  // ---- the plan (viewBox 600 x 400), flat shapes in the site's colours
  var g = '';
  function blk(x, y, w, h) { return '<rect class="p-block" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/>'; }
  function tree(x, y, r) { return '<circle class="p-tree" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
  g += '<rect width="600" height="400" fill="#efe6d6"/>';
  // the tram line on Brindle Road
  g += '<path class="p-road" stroke-width="22" d="M0 70H600"/><path d="M0 66H600M0 74H600" stroke="#6b5a4c" stroke-width="1.4" opacity=".55"/>';
  // streets: Fennick Street, Kiln Lane, Low Row, Market Street, the station approach
  g += '<path class="p-road" stroke-width="26" d="M0 222H600"/><path class="p-road" stroke-width="14" d="M180 70V222"/><path class="p-road" stroke-width="16" d="M330 222V400"/>';
  g += '<path class="p-road" stroke-width="14" d="M520 222V400"/><path class="p-road" stroke-width="12" d="M70 120V222"/>';
  // blocks
  g += blk(16, 92, 36, 112) + blk(92, 92, 72, 112) + blk(196, 92, 118, 112) + blk(346, 92, 160, 112) + blk(536, 92, 50, 112);
  g += blk(16, 240, 140, 70) + blk(16, 326, 140, 60) + blk(172, 240, 70, 146) + blk(536, 336, 50, 50);
  // the station
  g += '<rect x="30" y="100" width="80" height="34" rx="5" fill="#6b5a4c"/><text class="p-txt" x="70" y="121" text-anchor="middle" fill="#f8f3ea" style="fill:#f8f3ea">Station</text>';
  // the tram stop
  g += '<rect x="160" y="56" width="40" height="8" rx="2" fill="#2a1f18"/><circle cx="180" cy="46" r="9" fill="#1e5a48"/><text x="180" y="50" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="11" font-weight="600" fill="#f8f3ea">T</text>';
  // Low Row Gardens
  g += '<rect class="p-green" x="346" y="240" width="156" height="146" rx="10"/>';
  g += '<path d="M352 380C390 330 430 300 496 248" fill="none" stroke="#efe6d6" stroke-width="7" stroke-linecap="round"/>';
  g += tree(372, 266, 13) + tree(392, 284, 10) + tree(470, 300, 14) + tree(452, 352, 12) + tree(488, 368, 9) + tree(380, 352, 11);
  g += '<text class="p-st" x="426" y="330" text-anchor="middle">Low Row</text><text class="p-st" x="426" y="343" text-anchor="middle">Gardens</text>';
  // the car park
  g += '<rect x="536" y="244" width="52" height="80" rx="5" fill="#f8f3ea" stroke="#6b5a4c" stroke-width="1.4"/><text x="562" y="290" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="16" font-weight="700" fill="#2a1f18">P</text>';
  // the café on the corner, with its green awning on Fennick Street and the door on Low Row
  g += '<rect x="252" y="240" width="70" height="72" rx="4" fill="#2a1f18"/>';
  for (var a = 0; a < 7; a++) g += '<rect x="' + (250 + a * 10.6) + '" y="234" width="10.6" height="10" fill="' + (a % 2 ? '#f8f3ea' : '#1e5a48') + '"/>';
  g += '<rect x="318" y="258" width="6" height="20" fill="#e3a64e"/>';
  g += '<text class="p-txt" x="287" y="282" text-anchor="middle" style="fill:#f8f3ea">Fennick</text><text class="p-txt" x="287" y="294" text-anchor="middle" style="fill:#f8f3ea">Corner</text>';
  // street names
  g += '<text class="p-st" x="400" y="234">Fennick Street</text><text class="p-st" x="196" y="118" transform="rotate(90 196 118)">Kiln Lane</text>';
  g += '<text class="p-st" x="338" y="376" transform="rotate(-90 338 376)">Low Row</text><text class="p-st" x="250" y="64">Brindle Road · tram</text>';
  // north and scale
  g += '<path d="M566 42l7-20l7 20l-7-5z" fill="#2a1f18"/><text x="573" y="55" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="9" fill="#2a1f18">N</text>';
  g += '<path d="M24 40h80M24 36v8M104 36v8" stroke="#2a1f18" stroke-width="1.4"/><text x="64" y="32" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-size="9" fill="#2a1f18">100 m</text>';

  var spots = { bench: [262, 228, 20], bikes: [304, 228, 16], park: [426, 312, 70] }, sp = '';
  // the bench and the hoops, drawn small on the pavement
  g += '<rect x="252" y="224" width="22" height="5" rx="2" fill="#6b5a4c"/>';
  g += '<path d="M296 230a5 5 0 0 1 10 0M308 230a5 5 0 0 1 10 0" fill="none" stroke="#2a1f18" stroke-width="2"/>';
  Object.keys(spots).forEach(function (k) { var s = spots[k]; sp += '<g class="spot" data-spot="' + k + '"><circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '"/></g>'; });

  plan.innerHTML = '<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><mask id="mk" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="400"><path id="mpath" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/></mask></defs>' +
    '<g id="pbase">' + g + '</g><path class="ghost" id="ghost"/><path class="route" id="route" mask="url(#mk)"/>' +
    '<g class="pstart" id="pstart"><circle r="7"/></g><circle cx="' + DOOR[0] + '" cy="' + DOOR[1] + '" r="6" fill="#1e5a48"/>' + sp + '</svg>';
  var route = document.getElementById('route'), mpath = document.getElementById('mpath'), ghost = document.getElementById('ghost'), start = document.getElementById('pstart');

  // ---- the card rows are the control
  var cur = -1;
  var rows = ROUTES.map(function (R, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'rt'; b.setAttribute('role', 'radio');
    b.innerHTML = '<i aria-hidden="true"></i><span class="lb">' + R.lb + '<small>' + R.sm + '</small></span><span class="v">' + R.v + '</span><span class="t">' + R.t + '</span><span class="d"><span><span>' + R.d + '</span></span></span>';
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
  function pick(i, animate) {
    if (i === cur) return; cur = i;
    var R = ROUTES[i];
    rows.forEach(function (b, k) { b.setAttribute('aria-checked', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    ghost.classList.remove('on');
    route.setAttribute('d', R.path); mpath.setAttribute('d', R.path);
    start.setAttribute('transform', 'translate(' + R.start[0] + ' ' + R.start[1] + ')');
    var L = mpath.getTotalLength();
    mpath.style.transition = 'none'; mpath.style.strokeDasharray = L; mpath.style.strokeDashoffset = animate && !reduce ? L : 0;
    if (animate && !reduce) { mpath.getBoundingClientRect(); mpath.style.transition = 'stroke-dashoffset .7s cubic-bezier(.45,.05,.3,1)'; mpath.style.strokeDashoffset = 0; }
  }
  pick(0, false);

  // ---- pictures ring their spot on the plan (hover or focus; a tap keeps it)
  var vigs = [].slice.call(document.querySelectorAll('.vig')), held = null;
  function show(k) { plan.classList.toggle('focus', !!k); [].forEach.call(plan.querySelectorAll('.spot'), function (s) { s.classList.toggle('on', s.getAttribute('data-spot') === k); }); }
  vigs.forEach(function (v) {
    var k = v.getAttribute('data-spot');
    v.addEventListener('mouseenter', function () { show(k); });
    v.addEventListener('mouseleave', function () { show(held); });
    v.addEventListener('focus', function () { show(k); });
    v.addEventListener('blur', function () { show(held); });
    v.addEventListener('click', function () { held = held === k ? null : k; vigs.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-spot') === held ? 'true' : 'false'); }); show(held); });
  });
  var PICS = {
    bench: '<rect width="120" height="90" fill="#efe6d6"/><rect x="0" y="0" width="120" height="58" fill="#2a1f18"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<path d="M' + (i * 15) + ' 18h15l-2 12h-11z" fill="' + (i % 2 ? '#f8f3ea' : '#1e5a48') + '"/>'; }).join('') + '<rect x="0" y="16" width="120" height="3" fill="#154334"/><rect x="70" y="34" width="30" height="24" fill="#e3a64e" opacity=".8"/><rect x="14" y="58" width="92" height="32" fill="#e2d4bd"/><rect x="20" y="60" width="56" height="6" rx="2" fill="#9a5a26"/><rect x="24" y="66" width="4" height="12" fill="#6b5a4c"/><rect x="68" y="66" width="4" height="12" fill="#6b5a4c"/><path d="M84 66h10v8a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z" fill="#f8f3ea"/>',
    bikes: '<rect width="120" height="90" fill="#efe6d6"/><rect x="0" y="66" width="120" height="24" fill="#e2d4bd"/><path d="M22 70V46a12 12 0 0 1 24 0v24M58 70V46a12 12 0 0 1 24 0v24M94 70V46a12 12 0 0 1 24 0v24" fill="none" stroke="#2a1f18" stroke-width="4"/><circle cx="34" cy="62" r="13" fill="none" stroke="#1e5a48" stroke-width="3.5"/><circle cx="72" cy="62" r="13" fill="none" stroke="#1e5a48" stroke-width="3.5"/><path d="M34 62l14-18h16l8 18M48 44l-4-8M60 44h8" fill="none" stroke="#1e5a48" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>',
    park: '<rect width="120" height="90" fill="#c9cf9f"/><path d="M0 90C30 70 60 60 120 40V90z" fill="#efe6d6"/><circle cx="26" cy="30" r="18" fill="#9fae73"/><circle cx="44" cy="22" r="14" fill="#8a9b60"/><rect x="32" y="40" width="5" height="20" fill="#6b5a4c"/><circle cx="96" cy="20" r="14" fill="#9fae73"/><rect x="94" y="30" width="4" height="16" fill="#6b5a4c"/><path d="M60 62h14v12a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="#f8f3ea"/><rect x="59" y="59" width="16" height="4" rx="1.5" fill="#1e5a48"/>',
  };
  [].forEach.call(document.querySelectorAll('.vig .pic'), function (el) { el.innerHTML = '<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + PICS[el.getAttribute('data-pic')] + '</svg>'; });

  // ---- copy the address
  var copy = document.getElementById('copy');
  if (copy) {
    var label = copy.querySelector('span'), addrEl = document.getElementById('addr'), timer = 0;
    var said = function (t) { label.textContent = t; copy.classList.add('ok'); clearTimeout(timer); timer = setTimeout(function () { label.textContent = 'Copy address'; copy.classList.remove('ok'); }, 1800); };
    copy.addEventListener('click', function () {
      var fallback = function () { var s = getSelection(), rg = document.createRange(); rg.selectNodeContents(addrEl); s.removeAllRanges(); s.addRange(rg); said('Selected: press Ctrl+C'); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addrEl.textContent).then(function () { said('Copied'); }, fallback); else fallback(); } catch (e) { fallback(); }
    });
  }
})();
