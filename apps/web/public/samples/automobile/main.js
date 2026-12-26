// Orrin Tessel GT (sample site). Bold on purpose: the car is the message, so four library pieces carry it, each
// rebuilt as a section of one normal scrolling page: Clip-path reveal (opening), Finish roll (paint configurator),
// Exploded view (engineering) and Focus ladder (gallery). Every motion answers the visitor's own scroll, pointer,
// drag, click or keys, and settles when they stop; reduced-motion visitors get the finished states. Our own code.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) document.documentElement.classList.add('reduce');
  var BAR = 64, P = TESSEL.PAINTS;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var serial = 0;
  function uid(p) { return p + (++serial) + '_'; }
  // a tiny loop helper: runs only while something is still moving toward its target
  function settle(step) { var on = false; function tick() { if (step()) requestAnimationFrame(tick); else on = false; } return function () { if (!on) { on = true; requestAnimationFrame(tick); } }; }

  // ---------- header ----------
  var nav = document.getElementById('nav'), menuBtn = document.querySelector('.menu-btn');
  menuBtn.addEventListener('click', function () { var o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); menuBtn.textContent = o ? 'Close' : 'Menu'; });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; } });
  var navLinks = [].slice.call(nav.querySelectorAll('a')), navTargets = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  // ---------- 1. Opening: Clip-path reveal ----------
  // Three big words frame a hairline window. The section's own scroll opens the window to full screen (its edge is
  // the line; no divider object), slides the words apart, drives the car in and lights the ribbons behind it.
  var hero = document.getElementById('hero'), stage = hero.querySelector('.hero-stage'), win = document.getElementById('win');
  var art = document.getElementById('art'), g = art.getContext('2d'), heroCar = document.getElementById('heroCar'), inner = document.getElementById('inner');
  var w1 = document.getElementById('w1'), w2 = document.getElementById('w2'), w3 = document.getElementById('w3');
  heroCar.innerHTML = TESSEL.svg(uid('h'), P[0]);
  var hW = 0, hH = 0, dpr = 1, hCur = reduce ? 1 : 0, hTarget = hCur;
  function heroSize() {
    hW = stage.clientWidth; hH = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    art.width = Math.round(hW * dpr); art.height = Math.round(hH * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function paintArt(p) {
    var bg = g.createLinearGradient(0, 0, 0, hH); bg.addColorStop(0, '#07080a'); bg.addColorStop(.62, '#121418'); bg.addColorStop(1, '#050506');
    g.globalCompositeOperation = 'source-over'; g.fillStyle = bg; g.fillRect(0, 0, hW, hH);
    var fl = g.createRadialGradient(hW / 2, hH * .7, 10, hW / 2, hH * .7, hW * .6); fl.addColorStop(0, 'rgba(255,91,31,.18)'); fl.addColorStop(1, 'rgba(255,91,31,0)');
    g.fillStyle = fl; g.fillRect(0, 0, hW, hH);
    // light ribbons: their phase follows scroll, so they only move while the visitor scrolls
    g.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 6; k++) {
      g.beginPath();
      for (var x = -40; x <= hW + 40; x += 16) {
        var y = hH * (.22 + k * .045) + Math.sin(x * .0032 + p * 5 + k * .9) * hH * .06 + Math.sin(x * .009 - p * 7 + k * 2) * hH * .02;
        x === -40 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      var gr = g.createLinearGradient(0, 0, hW, 0); gr.addColorStop(0, 'rgba(255,91,31,0)'); gr.addColorStop(.5, 'rgba(255,' + (90 + k * 18) + ',' + (30 + k * 10) + ',' + (.22 + k * .03) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = 3 + k * 5; g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    // the studio floor line
    g.fillStyle = 'rgba(236,235,230,.06)'; g.fillRect(0, hH * .56, hW, 1);
  }
  function drawHero() {
    var p = hCur, e = ease(p);
    var wpx = 1.5 + e * (hW - 1.5), ix = (hW - wpx) / 2, iy = 18 * (1 - e), rad = Math.min(18, wpx / 2) * (1 - e);
    win.style.clipPath = 'inset(' + iy.toFixed(2) + '% ' + ix.toFixed(2) + 'px ' + iy.toFixed(2) + '% ' + ix.toFixed(2) + 'px round ' + rad.toFixed(2) + 'px)';
    var spread = e * hW * .6;
    w1.style.transform = 'translate(' + (-spread).toFixed(1) + 'px,' + (-e * 40).toFixed(1) + 'px)';
    w2.style.transform = 'translate(' + spread.toFixed(1) + 'px,0)';
    w3.style.transform = 'translate(' + (-spread * .8).toFixed(1) + 'px,' + (e * 40).toFixed(1) + 'px)';
    [w1, w2, w3].forEach(function (w) { w.style.opacity = Math.max(0, 1 - e * 1.1).toFixed(3); });
    heroCar.style.transform = 'translate(calc(-50% + ' + ((1 - e) * -18).toFixed(2) + 'vw),-50%) scale(' + (1.25 - e * .25).toFixed(3) + ')';
    var ip = clamp((p - .72) / .28);
    inner.style.opacity = ip.toFixed(3); inner.style.transform = 'translateY(' + ((1 - ip) * 26).toFixed(1) + 'px)';
    inner.style.visibility = ip > 0 ? 'visible' : 'hidden';
    paintArt(p);
  }
  var heroKick = settle(function () {
    hCur += (hTarget - hCur) * .14; if (Math.abs(hTarget - hCur) < .0006) hCur = hTarget;
    drawHero(); return hCur !== hTarget;
  });
  function heroScroll() {
    if (reduce) return;
    var r = hero.getBoundingClientRect(), run = hero.offsetHeight - stage.clientHeight;
    hTarget = clamp((BAR - r.top) / run); heroKick();
  }

  // ---------- 2. Configure: Finish roll ----------
  // One car stands in a hairline spec box in front of a giant paint name. Pick a paint (swatch, or arrow keys while
  // the rail has focus): the giant name re-letters one letter after another while a bright line sweeps along the car
  // and wipes the new paint on. The pointer slides a soft light along the body. Wheel capture is gone.
  var cfgCar = document.getElementById('cfgCar'), wA = document.getElementById('wA'), wB = document.getElementById('wB');
  var matName = document.getElementById('matName'), specsEl = document.getElementById('cfgSpecs'), sw = document.getElementById('sw');
  var finName = document.getElementById('finName'), finNo = document.getElementById('finNo'), cfgLink = document.getElementById('cfgLink');
  var BODYCLIP = TESSEL.BODY + ' M157,268 a53,53 0 1 0 106,0 a53,53 0 1 0 -106,0 M737,268 a53,53 0 1 0 106,0 a53,53 0 1 0 -106,0';
  cfgCar.innerHTML = '<defs><clipPath id="cfgBody"><path d="' + BODYCLIP + '"/></clipPath><clipPath id="cfgWipe"><rect id="wipeR" x="0" y="0" width="0" height="340"/></clipPath>' +
    '<linearGradient id="cfgSheen" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    '<g id="lA"></g><g id="lB" clip-path="url(#cfgWipe)"></g>' +
    '<g clip-path="url(#cfgBody)"><rect id="sweepR" x="-200" y="0" width="60" height="340" fill="url(#cfgSheen)" opacity="0" transform="skewX(-18)"/></g>' +
    '<g clip-path="url(#cfgBody)" style="mix-blend-mode:screen"><rect id="sheenR" x="460" y="0" width="160" height="340" fill="url(#cfgSheen)" opacity=".22" transform="skewX(-24)"/></g>';
  var lA = document.getElementById('lA'), lB = document.getElementById('lB'), wipeR = document.getElementById('wipeR'), sweepR = document.getElementById('sweepR'), sheenR = document.getElementById('sheenR');
  P.forEach(function (f, i) {
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); b.setAttribute('aria-label', f.m);
    b.innerHTML = '<i></i><span></span>'; b.querySelector('i').style.background = f.sw; b.querySelector('span').textContent = f.n;
    b.addEventListener('click', function () { go(i); });
    li.appendChild(b); sw.appendChild(li);
  });
  sw.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); go(cur + d); sw.querySelectorAll('button')[cur].focus();
  });
  function letters(el, word, cls) {
    el.innerHTML = '';
    word.split('').forEach(function (ch) { var m = document.createElement('span'); m.className = 'm'; var it = document.createElement('i'); it.textContent = ch; if (cls) it.className = cls; m.appendChild(it); el.appendChild(m); });
    return [].slice.call(el.querySelectorAll('i'));
  }
  function setSpecs(f) { specsEl.innerHTML = f.specs.map(function (r) { return '<li><span>' + esc(r[0]) + '</span><b style="font-weight:500">' + esc(r[1]) + '</b></li>'; }).join(''); }
  var cur = 0, front = wA, back = wB, wipe = null;
  letters(front, P[0].n); lA.innerHTML = TESSEL.svg(uid('c'), P[0]); setSpecs(P[0]);
  function finishWipe() {
    if (!wipe) return;
    lA.innerHTML = ''; while (lB.firstChild) lA.appendChild(lB.firstChild);
    wipeR.setAttribute('width', 0); sweepR.setAttribute('opacity', 0); wipe = null;
  }
  function go(i) {
    i = (i + P.length) % P.length; if (i === cur) return;
    finishWipe();
    var f = P[i], dir = i > cur ? 1 : -1; cur = i;
    var old = [].slice.call(front.querySelectorAll('i'));
    old.forEach(function (it, k) { it.style.transitionDelay = (reduce ? 0 : k * 45) + 'ms'; it.className = 'above'; });
    var nu = letters(back, f.n, 'below'); void back.offsetWidth;
    nu.forEach(function (it, k) { it.style.transitionDelay = (reduce ? 0 : 120 + k * 55) + 'ms'; it.className = ''; });
    var t = front; front = back; back = t;
    var span = document.createElement('span'); span.textContent = f.m; span.className = 'below';
    matName.innerHTML = ''; matName.appendChild(span); void span.offsetWidth; span.className = '';
    setSpecs(f); finName.textContent = f.n; finNo.textContent = '0' + (i + 1);
    cfgLink.textContent = 'Test drive one in ' + f.m.split(',')[0].split(' ')[0];
    [].forEach.call(sw.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    var pick = document.querySelector('#paintPick input[value="' + f.k + '"]'); if (pick) pick.checked = true;
    lB.innerHTML = TESSEL.svg(uid('c'), f);
    if (reduce) { wipe = {}; finishWipe(); return; }
    var t0 = performance.now(), D = 950; wipe = { dir: dir };
    (function step(now) {
      if (!wipe) return;
      var p = Math.min(1, (now - t0) / D), e = ease(p);
      var edge = dir > 0 ? -60 + 1120 * e : 1060 - 1120 * e;
      if (dir > 0) { wipeR.setAttribute('x', -60); wipeR.setAttribute('width', Math.max(0, edge + 60)); }
      else { wipeR.setAttribute('x', edge); wipeR.setAttribute('width', Math.max(0, 1060 - edge)); }
      sweepR.setAttribute('x', edge + 10); sweepR.setAttribute('opacity', Math.sin(p * Math.PI).toFixed(3));
      if (p < 1) requestAnimationFrame(step); else { wipeR.setAttribute('x', 0); finishWipe(); }
    })(t0);
  }
  var sheenX = 460, sheenT = 460;
  var sheenKick = settle(function () { sheenX += (sheenT - sheenX) * (reduce ? 1 : .14); sheenR.setAttribute('x', sheenX.toFixed(1)); return Math.abs(sheenT - sheenX) > .3; });
  document.getElementById('configure').addEventListener('pointermove', function (e) {
    var r = cfgCar.getBoundingClientRect(); if (!r.width) return;
    sheenT = 120 + clamp((e.clientX - r.left) / r.width) * 820; sheenKick();
  }, { passive: true });

  // ---------- 3. Engineering: Exploded view ----------
  // The car drawn as flat-shaded parts. The section's scroll (or the Explode slider, or arrow keys on it) opens it
  // up: every part slides out along its own path, top parts first, with a dashed line back home, a leader line and a
  // numbered balloon. The parts list is linked both ways: point at a row and that part lights; point at a part and
  // its row lights.
  var eng = document.getElementById('engineering'), engStage = eng.querySelector('.eng-stage'), svgE = document.getElementById('eng');
  var bomRows = document.getElementById('bomRows'), bom = document.querySelector('.bom');
  var track = document.getElementById('track'), fillEl = document.getElementById('fill'), knob = document.getElementById('knob'), pct = document.getElementById('pct');
  var M1 = '#e3e6e9', M2 = '#c3c8cd', M3 = '#949ba2', M4 = '#5d646b';
  function seat(x) { return '<path class="ol" d="M' + (x + 4) + ',226 L' + (x + 12) + ',152 Q' + (x + 14) + ',140 ' + (x + 26) + ',142 L' + (x + 34) + ',146 Q' + (x + 40) + ',150 ' + (x + 38) + ',160 L' + (x + 30) + ',222 Z" fill="' + M2 + '"/><path class="ol" d="M' + (x + 4) + ',226 L' + (x + 64) + ',219 Q' + (x + 76) + ',220 ' + (x + 74) + ',232 L' + (x + 70) + ',240 L' + (x + 6) + ',240 Z" fill="' + M3 + '"/><path d="M' + (x + 16) + ',156 L' + (x + 30) + ',158" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'; }
  function motor(cx) { return '<rect class="ol" x="' + (cx - 44) + '" y="236" width="88" height="34" rx="8" fill="' + M3 + '"/><rect x="' + (cx - 44) + '" y="236" width="88" height="15" rx="7" fill="' + M2 + '"/><circle cx="' + cx + '" cy="253" r="9" fill="' + M4 + '"/><path d="M' + (cx - 30) + ',240 v26 M' + (cx - 20) + ',240 v26 M' + (cx + 20) + ',240 v26 M' + (cx + 30) + ',240 v26" stroke="' + M4 + '" stroke-width="1.5"/>'; }
  var cells = ''; for (var c = 0; c < 9; c++) cells += '<path d="M' + (318 + c * 44) + ',240 v16" stroke="' + M4 + '" stroke-width="1.5"/>';
  var PARTS = [
    { n: 'Glass canopy', m: 'Laminated glass', q: 1, a: [612, 112], v: [0, -150], lo: [70, -26], o: 0, d: '<path class="ol" d="' + TESSEL.GLASS + '" fill="#7d8a97"/><path d="M436,150 C496,116 552,104 618,103" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>' },
    { n: 'Body shell', m: 'Aluminium, carbon roof', q: 1, a: [250, 180], v: [0, -78], lo: [-70, -40], o: 1, d: '<path class="ol" d="' + TESSEL.BODY + '" fill="' + M1 + '"/><path d="M60,214 C300,196 600,188 962,196 L962,250 L60,250 Z" fill="' + M2 + '" opacity=".75"/><path d="M454,158 C452,200 454,230 462,258 M706,145 C716,182 718,222 714,258" fill="none" stroke="' + M4 + '" stroke-width="1.5"/>' },
    { n: 'Seats', m: 'Wool and leather', q: 4, a: [600, 190], v: [0, 30], lo: [120, -44], o: 2, d: seat(548) + seat(668) },
    { n: 'Battery pack', m: '104 kWh, 18 modules', q: 1, a: [500, 248], v: [0, 128], lo: [0, 44], o: 3, d: '<rect class="ol" x="300" y="236" width="410" height="24" rx="5" fill="' + M3 + '"/><rect x="300" y="236" width="410" height="9" rx="4" fill="' + M2 + '"/>' + cells },
    { n: 'Front motor', m: '210 kW, oil-cooled', q: 1, a: [210, 253], v: [-24, 150], lo: [-70, 30], o: 4, d: motor(210) },
    { n: 'Rear motor', m: '370 kW, oil-cooled', q: 1, a: [790, 253], v: [24, 150], lo: [70, 30], o: 4, d: motor(790) },
    { n: 'Front wheels', m: '21-inch Aero, 265 tyre', q: 2, a: [210, 268], v: [-140, 36], lo: [-40, -70], o: 5, d: '' },
    { n: 'Rear wheels', m: '21-inch Aero, 305 tyre', q: 2, a: [790, 268], v: [140, 36], lo: [40, -70], o: 5, d: '' },
    { n: 'Charge port', m: '350 kW DC', q: 1, a: [884, 180], v: [80, -120], lo: [50, -30], o: 1, d: '<rect class="ol" x="868" y="170" width="32" height="20" rx="4" fill="' + M2 + '"/><circle cx="878" cy="180" r="4" fill="' + M4 + '"/><circle cx="891" cy="180" r="4" fill="' + M4 + '"/>' },
  ];
  var eid = uid('e');
  PARTS[6].d = TESSEL.wheel(210, 268, P[0], eid); PARTS[7].d = TESSEL.wheel(790, 268, P[0], eid);
  var ORDER = [2, 3, 4, 5, 1, 0, 8, 6, 7]; // drawing order: inside first, wheels last
  var Y0 = 100;
  var html = '<defs><radialGradient id="' + eid + 'rim" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#d9dcdf"/><stop offset=".6" stop-color="#7d8389"/><stop offset="1" stop-color="#3b3f44"/></radialGradient></defs>' +
    '<g transform="translate(0,' + Y0 + ')"><g id="engLines"></g>';
  ORDER.forEach(function (k) { html += '<g class="part" data-k="' + k + '" tabindex="-1" aria-label="' + esc(PARTS[k].n) + '">' + PARTS[k].d + '</g>'; });
  html += '<g id="engBalloons"></g></g>';
  svgE.innerHTML = html;
  var partEls = []; [].forEach.call(svgE.querySelectorAll('.part'), function (el) { partEls[+el.dataset.k] = el; });
  svgE.querySelectorAll('.ol').forEach(function (el) { el.setAttribute('stroke', 'rgba(0,0,0,.55)'); el.setAttribute('stroke-width', '1'); });
  var linesEl = document.getElementById('engLines'), balEl = document.getElementById('engBalloons');
  var SVGNS = 'http://www.w3.org/2000/svg';
  var lineEls = PARTS.map(function (p, i) {
    var home = document.createElementNS(SVGNS, 'line'); home.setAttribute('stroke', '#ecebe6'); home.setAttribute('stroke-opacity', '.35'); home.setAttribute('stroke-dasharray', '4 5'); linesEl.appendChild(home);
    var lead = document.createElementNS(SVGNS, 'line'); lead.setAttribute('stroke', '#ecebe6'); lead.setAttribute('stroke-width', '1'); balEl.appendChild(lead);
    var b = document.createElementNS(SVGNS, 'g');
    b.innerHTML = '<circle r="13" fill="#0c0d0f" stroke="#ecebe6" stroke-width="1.2"/><text text-anchor="middle" dy="4" font-family="Space Grotesk, monospace" font-size="12" font-weight="600" fill="#ecebe6">' + (i + 1) + '</text>';
    balEl.appendChild(b);
    return { home: home, lead: lead, b: b };
  });
  bomRows.innerHTML = PARTS.map(function (p, i) { return '<tr class="r" data-k="' + i + '"><td class="n">' + (i < 9 ? '0' : '') + (i + 1) + '</td><td class="p">' + esc(p.n) + '</td><td class="m">' + esc(p.m) + '</td><td class="q">' + p.q + '</td></tr>'; }).join('');
  var rowEls = [].slice.call(bomRows.querySelectorAll('tr'));
  function setHot(k) {
    partEls.forEach(function (el, i) { el.classList.toggle('hot', i === k); });
    rowEls.forEach(function (el, i) { el.classList.toggle('hot', i === k); });
    svgE.classList.toggle('dim', k >= 0); bom.classList.toggle('dim', k >= 0);
  }
  partEls.forEach(function (el, k) { el.addEventListener('pointerenter', function () { setHot(k); }); el.addEventListener('pointerdown', function () { setHot(k); }); });
  svgE.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') setHot(-1); });
  rowEls.forEach(function (el, k) { el.addEventListener('pointerenter', function () { setHot(k); }); el.addEventListener('pointerleave', function () { setHot(-1); }); });
  var eCur = 0, eTarget = 0;
  function drawEng() {
    var e = eCur;
    PARTS.forEach(function (p, i) {
      var pe = ease(clamp((e - p.o * .06) / (1 - .3)));
      var dx = p.v[0] * pe, dy = p.v[1] * pe;
      partEls[i].setAttribute('transform', 'translate(' + dx.toFixed(1) + ',' + dy.toFixed(1) + ')');
      var ax = p.a[0] + dx, ay = p.a[1] + dy, bx = ax + p.lo[0], by = ay + p.lo[1], show = clamp((pe - .25) / .35);
      var L = lineEls[i];
      L.home.setAttribute('x1', p.a[0]); L.home.setAttribute('y1', p.a[1]); L.home.setAttribute('x2', ax.toFixed(1)); L.home.setAttribute('y2', ay.toFixed(1));
      L.home.setAttribute('opacity', show.toFixed(2));
      L.lead.setAttribute('x1', ax.toFixed(1)); L.lead.setAttribute('y1', ay.toFixed(1)); L.lead.setAttribute('x2', bx.toFixed(1)); L.lead.setAttribute('y2', by.toFixed(1));
      L.lead.setAttribute('opacity', show.toFixed(2));
      L.b.setAttribute('transform', 'translate(' + bx.toFixed(1) + ',' + by.toFixed(1) + ')'); L.b.setAttribute('opacity', show.toFixed(2));
    });
    var v = Math.round(e * 100);
    fillEl.style.width = (e * 100) + '%'; knob.style.left = (e * 100) + '%'; pct.textContent = v + '%'; track.setAttribute('aria-valuenow', v);
  }
  var engKick = settle(function () { eCur += (eTarget - eCur) * (reduce ? 1 : .12); if (Math.abs(eTarget - eCur) < .0008) eCur = eTarget; drawEng(); return eCur !== eTarget; });
  function setE(v) { eTarget = clamp(v); engKick(); }
  function engScroll() {
    var r = eng.getBoundingClientRect(), run = eng.offsetHeight - engStage.clientHeight;
    if (r.bottom < 0 || r.top > innerHeight) return;
    setE(clamp((BAR - r.top) / run) * 1.15);
  }
  var dragging = false;
  function fromX(x) { var r = track.getBoundingClientRect(); setE((x - r.left) / r.width); }
  track.addEventListener('pointerdown', function (e) { dragging = true; track.setPointerCapture(e.pointerId); fromX(e.clientX); });
  track.addEventListener('pointermove', function (e) { if (dragging) fromX(e.clientX); });
  track.addEventListener('pointerup', function () { dragging = false; });
  track.addEventListener('keydown', function (e) {
    var k = e.key, d = k === 'ArrowRight' || k === 'ArrowUp' ? .1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -.1 : 0;
    if (k === 'Home') { e.preventDefault(); setE(0); } if (k === 'End') { e.preventDefault(); setE(1); }
    if (d) { e.preventDefault(); setE(Math.round((eTarget + d) * 10) / 10); }
  });

  // ---------- 4. Gallery: Focus ladder ----------
  // One sentence, then a row of pictures that step down in size away from the middle; the middle one is the focus
  // and the only one with a caption. Drag, click a picture, use the arrow buttons or the arrow keys. Wheel capture
  // is gone so the page scrolls normally.
  var SC = [
    { t: 'Coast road, in Ember', s: 'Golden hour on a road that hugs the sea', bg: function (id) { return '<defs><linearGradient id="' + id + 'sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6a261"/><stop offset=".55" stop-color="#c2574a"/><stop offset="1" stop-color="#3b1d2c"/></linearGradient></defs><rect width="900" height="600" fill="url(#' + id + 'sk)"/><circle cx="660" cy="250" r="70" fill="#ffd7a0" opacity=".85"/><rect y="330" width="900" height="80" fill="#3d5a7a" opacity=".55"/><rect y="410" width="900" height="190" fill="#24161f"/><path d="M0,468 H900" stroke="#ffcf9a" stroke-opacity=".35" stroke-width="2" stroke-dasharray="26 22"/>'; }, p: 0, vb: '0 0 1000 340', x: 40, y: 228, w: 820 },
    { t: 'Aero wheel, 21 inches', s: 'Five blades, an ember caliper behind them', bg: function (id) { return '<defs><radialGradient id="' + id + 'l" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#3a3d43"/><stop offset="1" stop-color="#0b0c0e"/></radialGradient></defs><rect width="900" height="600" fill="url(#' + id + 'l)"/>'; }, p: 2, vb: '100 150 270 180', x: 0, y: 0, w: 900 },
    { t: 'Glacier, in the white room', s: 'The pearl paint under soft studio light', bg: function () { return '<rect width="900" height="600" fill="#e7e6e2"/><rect y="400" width="900" height="200" fill="#d5d3cd"/>'; }, p: 1, vb: '0 0 1000 340', x: 50, y: 200, w: 800 },
    { t: 'Light signature', s: 'One thin red line across the tail', bg: function (id) { return '<defs><radialGradient id="' + id + 'g" cx=".75" cy=".4" r=".5"><stop offset="0" stop-color="#ff2d2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff2d2a" stop-opacity="0"/></radialGradient></defs><rect width="900" height="600" fill="#060708"/><rect width="900" height="600" fill="url(#' + id + 'g)"/>'; }, p: 2, vb: '760 110 240 160', x: 0, y: 0, w: 900 },
    { t: 'Fjord, city at night', s: 'Blue metallic picking up the street lights', bg: function () { var h = '<rect width="900" height="600" fill="#0b1426"/>'; for (var i = 0; i < 70; i++) { var x = (i * 137) % 900, y = 60 + (i * 61) % 300, s = 3 + i % 3; h += '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#ffd27a" opacity="' + (.25 + (i % 5) * .12) + '"/>'; } return h + '<rect y="420" width="900" height="180" fill="#070b14"/>'; }, p: 3, vb: '0 0 1000 340', x: 40, y: 236, w: 820 },
    { t: 'The roofline', s: 'Glass that runs from the screen to the tail', bg: function () { return '<rect width="900" height="600" fill="#b9b4ab"/><rect y="460" width="900" height="140" fill="#a49e94"/>'; }, p: 2, vb: '380 60 480 320', x: 0, y: 0, w: 900 },
    { t: 'Moss, on the high pass', s: 'Solid green against wet granite', bg: function () { return '<rect width="900" height="600" fill="#cfd6d2"/><path d="M0,330 L120,210 L230,290 L380,150 L520,280 L640,190 L780,300 L900,230 V600 H0 Z" fill="#7f8c88"/><path d="M0,380 L160,300 L300,360 L470,280 L640,350 L820,290 L900,320 V600 H0 Z" fill="#59665f"/><rect y="440" width="900" height="160" fill="#2f3532"/>'; }, p: 4, vb: '0 0 1000 340', x: 40, y: 250, w: 820 },
  ];
  var galRow = document.getElementById('galRow'), galCap = document.getElementById('galCap'), galIdx = document.getElementById('galIdx');
  var gEls = SC.map(function (s, i) {
    var id = uid('g'), d = document.createElement('div'); d.className = 'gp';
        var inner = s.vb === '0 0 1000 340' ? '<svg x="' + s.x + '" y="' + s.y + '" width="' + s.w + '" height="' + (s.w * .34).toFixed(0) + '" viewBox="' + s.vb + '" overflow="visible">' + TESSEL.svg(id + 'c', P[s.p]) + '</svg>'
      : '<svg x="0" y="0" width="900" height="600" viewBox="' + s.vb + '" preserveAspectRatio="xMidYMid slice">' + TESSEL.svg(id + 'c', P[s.p], { shadow: false }) + '</svg>';
    d.innerHTML = '<svg viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(s.t + ': ' + s.s) + '">' + s.bg(id) + inner + '</svg>';
    d.addEventListener('click', function () { if (!moved) { gTarget = i; gKick(); } });
    galRow.appendChild(d); return d;
  });
  var gCur = 3, gTarget = 3, gShown = -1, GW = 0, big = 0, moved = false;
  function galLayout() {
    GW = galRow.clientWidth;
    big = innerWidth < 760 ? GW * .74 : Math.min(GW * .4, 620);
    galRow.style.setProperty('--rowh', (big / 1.5).toFixed(0) + 'px');
    galCap.style.setProperty('--capw', big.toFixed(0) + 'px');
    drawGal();
  }
  function sizeAt(d) { return d < 1 ? 1 - d * .33 : Math.max(.26, 1 - Math.min(d, 3) * .33); }
  function drawGal() {
    var cur = gCur, ws = gEls.map(function (_, i) { return big * sizeAt(Math.abs(i - cur)); });
    var fi = Math.max(0, Math.min(gEls.length - 1, Math.floor(cur))), fr = cur - fi, xs = [];
    xs[fi] = GW / 2 - ws[fi] / 2 - fr * ws[fi];
    for (var i = fi + 1; i < gEls.length; i++) xs[i] = xs[i - 1] + ws[i - 1] + 8;
    for (var j = fi - 1; j >= 0; j--) xs[j] = xs[j + 1] - ws[j] - 8;
    gEls.forEach(function (el, i) {
      var w = ws[i], h = w / 1.5;
      el.style.width = w.toFixed(1) + 'px'; el.style.height = h.toFixed(1) + 'px';
      el.style.transform = 'translate(' + xs[i].toFixed(1) + 'px,' + ((big / 1.5 - h) / 2).toFixed(1) + 'px)';
      el.style.zIndex = String(10 - Math.round(Math.abs(i - cur)));
    });
    var n = Math.round(cur);
    galCap.style.opacity = String(Math.max(0, 1 - Math.abs(cur - n) * 3));
    if (n !== gShown) { gShown = n; galCap.querySelector('b').textContent = SC[n].t; galCap.querySelector('span').textContent = SC[n].s; galIdx.textContent = '0' + (n + 1) + ' / 0' + SC.length; }
  }
  var gKick = settle(function () {
    gCur += (gTarget - gCur) * (reduce ? 1 : .14); if (Math.abs(gTarget - gCur) < .001) gCur = gTarget;
    drawGal(); return gCur !== gTarget;
  });
  function stepGal(d) { gTarget = Math.max(0, Math.min(SC.length - 1, Math.round(gTarget) + d)); gKick(); }
  document.getElementById('galPrev').addEventListener('click', function () { stepGal(-1); });
  document.getElementById('galNext').addEventListener('click', function () { stepGal(1); });
  galRow.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); stepGal(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); stepGal(-1); } });
  var dx = null, dist = 0;
  galRow.addEventListener('pointerdown', function (e) { dx = e.clientX; dist = 0; moved = false; });
  addEventListener('pointermove', function (e) {
    if (dx === null) return; var d = e.clientX - dx; dx = e.clientX; dist += Math.abs(d);
    if (dist > 6) { moved = true; galRow.classList.add('drag'); }
    gTarget = Math.max(0, Math.min(SC.length - 1, gTarget - d / (big * .55))); gKick();
  });
  addEventListener('pointerup', function () { if (dx === null) return; dx = null; galRow.classList.remove('drag'); gTarget = Math.round(gTarget); gKick(); setTimeout(function () { moved = false; }, 0); });

  // ---------- 5. Test drive form (a sample; nothing is sent) ----------
  var pickEl = document.getElementById('paintPick');
  pickEl.innerHTML = P.map(function (f, i) { return '<label><input type="radio" name="paint" value="' + f.k + '"' + (i === 0 ? ' checked' : '') + '><i style="background:' + f.sw + '"></i>' + esc(f.m.split(',')[0]) + '</label>'; }).join('');
  var form = document.getElementById('form'), status = document.getElementById('formStatus');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { status.textContent = 'Please add your name and a valid email.'; (name ? form.elements.email : form.elements.name).focus(); return; }
    status.textContent = 'Thanks, ' + name + '. This is a sample site, so no booking was made.';
  });

  // ---------- scroll and resize ----------
  function onScroll() {
    heroScroll(); engScroll();
    var y = scrollY + BAR + 40, c = -1;
    navTargets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top + scrollY <= y) c = i; });
    navLinks.forEach(function (a, i) { a.setAttribute('aria-current', i === c ? 'true' : 'false'); });
  }
  function onResize() { heroSize(); drawHero(); galLayout(); drawEng(); onScroll(); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize);
  onResize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
})();
