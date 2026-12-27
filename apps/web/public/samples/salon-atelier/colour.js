// Oriel (sample): the colour book, altered from the library's Colour memory. The idea kept: each picture is shown
// first as a stack of soft horizontal colour bands sampled from it in code; press and hold and the bands draw apart
// like blinds, top first, to show the picture; let go and they close; a click, the arrows or the small strips go to
// another one and the bands re-colour from the top down. What changed: the pictures are our own drawn hair
// portraits seen from behind, and the bands are sampled from the hair only, so they read as the colour from roots
// to ends; each band carries its hex code, three carry Roots, Mid-lengths and Ends; the caption beside it gives the
// formula, the stylist, the time, the price and a Book this colour link. It sits in a normal page section, the
// swell under the pointer is smaller, and there is no wheel capture, no auto-play and no hidden keys.
(function () {
  var D = window.ORIEL, A = window.ORIEL_ART; if (!D || !A) return;
  var stage = document.getElementById('stage'), canvas = document.getElementById('portrait'), bandsEl = document.getElementById('bands');
  var strips = document.getElementById('strips'), holdBtn = document.getElementById('hold');
  var lNo = document.getElementById('lNo'), lName = document.getElementById('lName'), lBy = document.getElementById('lBy'), lFormula = document.getElementById('lFormula');
  var lTime = document.getElementById('lTime'), lFrom = document.getElementById('lFrom'), lKeep = document.getElementById('lKeep'), lBook = document.getElementById('lBook');
  var N = D.LOOKS.length, COUNT = 7, cur = 0, isOpen = false;
  var bands = D.LOOKS.map(function (L) { return A.hairBands(L.look, COUNT); });
  var hex = function (c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); };
  var lum = function (c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; };
  var avg = function (list) { var s = [0, 0, 0]; list.forEach(function (c) { s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; }); return s.map(function (v) { return Math.round(v / list.length); }); };
  var NAMES = { 0: 'Roots', 3: 'Mid-lengths', 6: 'Ends' };

  // the bands (built once, re-coloured per look)
  var els = [];
  for (var i = 0; i < COUNT; i++) {
    var b = document.createElement('div'); b.className = 'bnd';
    b.innerHTML = '<span class="bt">' + (NAMES[i] ? '<b>' + NAMES[i] + '</b>' : '') + '<span class="bh"></span></span>';
    b.style.transitionDelay = '0s,' + (i * 0.035).toFixed(3) + 's,' + (i * 0.05).toFixed(3) + 's';
    bandsEl.appendChild(b); els.push(b);
  }
  var place = document.createElement('p'); place.className = 'place'; place.setAttribute('aria-hidden', 'true'); stage.appendChild(place);

  // the small strips: one per look, three colours each
  D.LOOKS.forEach(function (L, k) {
    var s = document.createElement('button'); s.type = 'button'; s.className = 'strip'; s.setAttribute('aria-label', 'Look ' + (k + 1) + ': ' + L.name);
    s.innerHTML = [0, 3, 6].map(function (j) { return '<span style="background:' + hex(bands[k][j]) + '"></span>'; }).join('');
    s.addEventListener('click', function () { go(k); });
    strips.appendChild(s);
  });
  var stripEls = [].slice.call(strips.children);

  function paint() {
    var c = bands[cur], L = D.LOOKS[cur];
    els.forEach(function (b, j) {
      b.style.backgroundColor = 'rgb(' + c[j].join(',') + ')';
      var ink = lum(c[j]) > .55 ? 'rgba(42,28,27,.78)' : 'rgba(255,248,240,.86)';
      b.firstChild.style.color = ink;
      b.querySelector('.bh').textContent = hex(c[j]);
    });
    A.draw(canvas, L.look);
    place.textContent = L.name;
    stripEls.forEach(function (s, k) { s.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
    var svc = D.service(L.service), who = D.stylist(L.by), first = who.name.split(' ')[0];
    lNo.textContent = 'Look 0' + (cur + 1) + ' of 0' + N;
    lName.textContent = L.name;
    lBy.textContent = 'By ' + who.name + ', ' + who.title.toLowerCase().replace('director', 'director') + ' \u00b7 ' + svc.n;
    var groups = [avg(c.slice(0, 2)), avg(c.slice(2, 5)), avg(c.slice(5))];
    lFormula.innerHTML = L.formula.map(function (f, j) { return '<li><i style="background:' + hex(groups[j]) + '"></i><b>' + f[0] + '</b><span>' + f[1] + '</span></li>'; }).join('');
    lTime.textContent = D.fmtMin(svc.min);
    var v = D.priceAt(svc, who.level);
    lFrom.textContent = v ? '\u00a3' + v + ' with ' + first : D.fmtPrice(v);
    lKeep.textContent = L.weeks;
    lBook.href = 'book.html?s=' + svc.id + '&with=' + who.id;
    lBook.textContent = 'Book this with ' + first;
    stage.setAttribute('aria-label', L.name + ': colour bands from roots to ends. Hold to see the hair.');
  }
  function go(k) { cur = (k + N) % N; paint(); if (history.replaceState) history.replaceState(null, '', '#' + D.LOOKS[cur].id); }
  function setOpen(o) { isOpen = o; stage.classList.toggle('open', o); holdBtn.setAttribute('aria-pressed', o ? 'true' : 'false'); }

  // press and hold the picture to open the blinds; a short click goes to the next look
  var downAt = 0, timer = 0, moved = false;
  stage.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    downAt = performance.now(); moved = false;
    stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
    timer = setTimeout(function () { setOpen(true); }, 170);
  });
  function up() {
    clearTimeout(timer);
    if (!downAt) return;
    var quick = performance.now() - downAt < 170; downAt = 0;
    if (isOpen) setOpen(false); else if (quick && !moved) go(cur + 1);
  }
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', function () { clearTimeout(timer); downAt = 0; setOpen(false); });
  stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // the band under the pointer swells a little
  stage.addEventListener('pointermove', function (e) {
    if (downAt && Math.abs(e.movementY) > 6) moved = true;
    if (e.pointerType !== 'mouse') return;
    var r = stage.getBoundingClientRect(), j = Math.max(0, Math.min(COUNT - 1, Math.floor((e.clientY - r.top) / r.height * COUNT)));
    els.forEach(function (b, k) { b.classList.toggle('swell', k === j); });
  });
  stage.addEventListener('pointerleave', function () { els.forEach(function (b) { b.classList.remove('swell'); }); });

  // the Hold button: hold with the pointer, or hold Space or Enter
  holdBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); holdBtn.setPointerCapture && holdBtn.setPointerCapture(e.pointerId); setOpen(true); });
  holdBtn.addEventListener('pointerup', function () { setOpen(false); });
  holdBtn.addEventListener('pointercancel', function () { setOpen(false); });
  holdBtn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setOpen(true); } });
  holdBtn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOpen(false); } });
  holdBtn.addEventListener('blur', function () { setOpen(false); });
  holdBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.getElementById('prev').addEventListener('click', function () { go(cur - 1); });
  document.getElementById('next').addEventListener('click', function () { go(cur + 1); });
  document.querySelector('.stage-wrap').addEventListener('keydown', function (e) {
    if (e.target.tagName === 'BUTTON' && e.target.id === 'hold' && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });

  var want = location.hash.slice(1) || new URLSearchParams(location.search).get('look') || '';
  var start = 0; D.LOOKS.forEach(function (L, k) { if (L.id === want) start = k; });
  cur = start; paint();
  var lastW = innerWidth; addEventListener('resize', function () { if (innerWidth !== lastW) { lastW = innerWidth; A.draw(canvas, D.LOOKS[cur].look); } });
})();
