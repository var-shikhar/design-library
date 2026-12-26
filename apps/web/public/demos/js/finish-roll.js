// Finish roll: one chef's knife, drawn front-on in SVG, stands in a hairline spec box in front of a giant invented
// finish name. Pick a finish on the swatch rail (click, arrow keys or the scroll wheel) and the giant name re-letters
// one letter after another while a bright line sweeps along the knife and wipes the new material onto the blade,
// the bolster and the handle; the plain material name and the spec lines change under it. Moving the pointer slides
// the light along the blade. Our own code, drawing and words; nothing moves until you point, click, scroll or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  if (T) document.documentElement.style.setProperty('--giant', 'color-mix(in srgb, ' + T.fg + ' ' + (T.mode === 'dark' ? 13 : 9) + '%, ' + T.bg + ')');
  var SVGNS = 'http://www.w3.org/2000/svg';
  var knife = document.getElementById('knife'), wA = document.getElementById('wA'), wB = document.getElementById('wB');
  var matName = document.getElementById('matName'), specs = document.getElementById('specs'), sw = document.getElementById('sw');
  var finName = document.getElementById('finName'), finNo = document.getElementById('finNo');

  var STEEL_B = ['#f4f5f6', '#9ea3a8', '#d9dbdd'], DARK_B = ['#4b4e53', '#151619', '#33363a'], BRASS_B = ['#f6e2a2', '#a57f34', '#e2c472'];
  var FIN = [
    { n: 'VELLO', m: 'Mirror-polished steel', blade: [['#fbfcfc', 0], ['#d3d6d9', .28], ['#8a9096', .52], ['#eef0f1', .7], ['#b0b4b8', 1]], bevel: ['#ffffff', '#c6c9cd'], handle: ['#2c2826', '#121110'], grain: '#433b37', tex: 'grain', bol: STEEL_B,
      sw: 'linear-gradient(140deg,#fdfdfd 10%,#9aa0a6 45%,#eef0f1 62%,#8a9096 100%)', specs: [['Blade', '210 mm, polished to a mirror'], ['Edge', '15 degrees each side'], ['Handle', 'Ebony with three steel pins']] },
    { n: 'NOCTA', m: 'Black oxide steel', blade: [['#5a5e64', 0], ['#2f3236', .3], ['#141518', .55], ['#3d4147', .76], ['#1a1b1e', 1]], bevel: ['#e3e5e7', '#80858b'], handle: ['#38383b', '#19191b'], grain: '#4a4a4e', tex: 'linen', bol: DARK_B,
      sw: 'linear-gradient(140deg,#5c6066 0%,#141518 50%,#3d4147 70%,#101113 100%)', specs: [['Blade', 'Blackened, bright cutting edge'], ['Edge', '15 degrees each side'], ['Handle', 'Charcoal linen composite']] },
    { n: 'AURIN', m: 'Titanium gold coating', blade: [['#fcecb6', 0], ['#e1bd61', .3], ['#a17829', .55], ['#f3dc93', .74], ['#bb8f3b', 1]], bevel: ['#fff4cf', '#d4b064'], handle: ['#6e472b', '#382213'], grain: '#86593a', tex: 'grain', bol: BRASS_B,
      sw: 'linear-gradient(140deg,#fff0bf 5%,#c99a3f 45%,#f3dc93 62%,#9a7026 100%)', specs: [['Blade', 'Steel under a thin gold coat'], ['Edge', '15 degrees, bright steel'], ['Handle', 'Walnut with brass pins']] },
    { n: 'RIVULO', m: 'Layered Damascus steel', blade: [['#dadde0', 0], ['#b0b4b8', .35], ['#82878d', .6], ['#c4c7ca', 1]], bevel: ['#f3f4f5', '#b6babe'], handle: ['#b59767', '#77592f'], grain: '#5a4222', tex: 'grain', bol: STEEL_B, waves: true,
      sw: 'repeating-radial-gradient(circle at 30% 120%,#c9ccd0 0 3px,#6e7379 4px 5px,#dadde0 6px 8px)', specs: [['Blade', 'Folded steel, etched to show the layers'], ['Edge', '12 degrees each side'], ['Handle', 'Olive wood, sealed']] },
    { n: 'SILVA', m: 'Satin steel and ash wood', blade: [['#e7e9eb', 0], ['#cacdd0', .4], ['#adb1b5', .7], ['#d4d7d9', 1]], bevel: ['#f8f9f9', '#c7cacd'], handle: ['#ead9b8', '#c2a67a'], grain: '#a4865a', tex: 'grain', bol: STEEL_B, brush: true,
      sw: 'linear-gradient(140deg,#e7e9eb 0 48%,#ead9b8 52% 70%,#c2a67a 100%)', specs: [['Blade', 'Satin brushed, lengthwise'], ['Edge', '15 degrees each side'], ['Handle', 'Pale ash, oiled by hand']] },
  ];
  var BLADE = 'M330,64 L850,64 C915,66 960,78 992,96 C930,150 800,204 600,212 L345,214 C336,214 330,208 330,200 Z';
  var BEVEL = 'M334,182 C560,180 800,142 992,96 C930,150 800,204 600,212 L345,214 C338,214 334,208 334,200 Z';
  var BOLSTER = 'M300,58 C314,56 328,58 336,64 L336,206 C328,212 314,214 300,212 C294,176 294,92 300,58 Z';
  var HANDLE = 'M300,90 L88,94 C56,96 34,112 34,132 C34,152 56,168 88,170 L300,174 Z';

  function waves(n, y0, y1, amp, len, ph, x0, x1, pk) {
    pk = pk == null ? .9 : pk;
    var out = '';
    for (var k = 0; k < n; k++) {
      var y = y0 + (y1 - y0) * k / (n - 1), d = 'M' + x0 + ',' + y.toFixed(1);
      for (var x = x0 + 12; x <= x1; x += 12) d += ' L' + x + ',' + (y + Math.sin(x / len + k * pk + ph) * amp + Math.sin(x / (len * 2.7) + k * pk * .45) * amp * .8).toFixed(1);
      out += '<path d="' + d + '"/>';
    }
    return out;
  }
  var serial = 0;
  function knifeSVG(f) {
    var s = 'k' + (++serial), stops = function (arr) { return arr.map(function (p) { return '<stop offset="' + p[1] + '" stop-color="' + p[0] + '"/>'; }).join(''); };
    var bolStops = stops([[f.bol[0], 0], [f.bol[1], .55], [f.bol[2], 1]]);
    var h = '<defs>' +
      '<linearGradient id="' + s + 'b" x1="0" y1="62" x2="0" y2="196" gradientUnits="userSpaceOnUse">' + stops(f.blade) + '</linearGradient>' +
      '<linearGradient id="' + s + 'e" x1="0" y1="150" x2="0" y2="196" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + f.bevel[0] + '"/><stop offset="1" stop-color="' + f.bevel[1] + '"/></linearGradient>' +
      '<linearGradient id="' + s + 'h" x1="0" y1="78" x2="0" y2="180" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + f.handle[0] + '"/><stop offset=".55" stop-color="' + f.handle[1] + '"/><stop offset="1" stop-color="' + f.handle[0] + '"/></linearGradient>' +
      '<linearGradient id="' + s + 'o" x1="294" y1="0" x2="336" y2="0" gradientUnits="userSpaceOnUse">' + bolStops + '</linearGradient>' +
      '</defs>';
    h += '<path d="' + HANDLE + '" fill="url(#' + s + 'h)"/>';
    h += '<g clip-path="url(#handleClip)" fill="none" stroke="' + f.grain + '" stroke-width="' + (f.tex === 'linen' ? 1 : 1.6) + '" opacity="' + (f.tex === 'linen' ? .55 : .7) + '">' +
      (f.tex === 'linen' ? waves(24, 92, 172, .6, 30, 0, 26, 300) : waves(10, 96, 168, 4, 34, serial, 26, 300)) + '</g>';
    h += '<path d="M46,118 C66,106 200,106 300,108" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>';
    [112, 186, 258].forEach(function (x) { h += '<circle cx="' + x + '" cy="132" r="8" fill="url(#' + s + 'o)" stroke="rgba(0,0,0,.35)" stroke-width="1"/><circle cx="' + (x - 2) + '" cy="129.5" r="2.4" fill="#fff" opacity=".55"/>'; });
    h += '<path d="' + BLADE + '" fill="url(#' + s + 'b)"/>';
    if (f.waves) h += '<g clip-path="url(#bladeClip)" fill="none" stroke="#3a3f45" stroke-opacity=".34" stroke-width="2.2">' + waves(30, 40, 222, 6, 30, 1.3, 320, 1000, .16) + '</g>';
    if (f.brush) h += '<g clip-path="url(#bladeClip)" stroke="#fff" stroke-opacity=".35" stroke-width=".8">' + Array.from({ length: 40 }, function (_, k) { var y = 64 + k * 3.4; return '<line x1="' + (330 + (k * 37) % 60) + '" y1="' + y + '" x2="' + (940 - (k * 53) % 90) + '" y2="' + y + '"/>'; }).join('') + '</g>';
    h += '<path d="' + BEVEL + '" fill="url(#' + s + 'e)" opacity=".92"/>';
    h += '<path d="M334,182 C560,180 800,142 992,96" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>';
    h += '<path d="M334,67.5 L850,67.5 C912,69.5 955,81 986,97" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>';
    h += '<text x="380" y="130" font-family="Space Grotesk, monospace" font-size="15" font-weight="600" letter-spacing="3.5" fill="#000" opacity=".28">LOREM · ' + f.n + '</text>';
    h += '<path d="' + BOLSTER + '" fill="url(#' + s + 'o)" stroke="rgba(0,0,0,.25)" stroke-width="1"/>';
    return h;
  }

  // static parts of the drawing
  var ALL = HANDLE + ' ' + BOLSTER + ' ' + BLADE;
  knife.innerHTML = '<defs>' +
    '<clipPath id="bladeClip"><path d="' + BLADE + '"/></clipPath><clipPath id="handleClip"><path d="' + HANDLE + '"/></clipPath>' +
    '<clipPath id="knifeClip"><path d="' + ALL + '"/></clipPath>' +
    '<clipPath id="wipe"><rect id="wipeR" x="0" y="0" width="0" height="240"/></clipPath>' +
    '<linearGradient id="sheen" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<filter id="soft" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="10"/></filter>' +
    '</defs>' +
    '<path d="' + ALL + '" fill="#000" opacity=".2" filter="url(#soft)" transform="translate(6,20)"/>' +
    '<g id="lA"></g><g id="lB" clip-path="url(#wipe)"></g>' +
    '<g clip-path="url(#knifeClip)"><rect id="sweepR" x="-200" y="0" width="70" height="240" fill="url(#sheen)" opacity="0" transform="skewX(-18)"/></g>' +
    '<g clip-path="url(#bladeClip)" style="mix-blend-mode:screen"><rect id="sheenR" x="520" y="0" width="150" height="240" fill="url(#sheen)" opacity=".42" transform="skewX(-24)"/></g>';
  var lA = document.getElementById('lA'), lB = document.getElementById('lB'), wipeR = document.getElementById('wipeR'), sweepR = document.getElementById('sweepR'), sheenR = document.getElementById('sheenR');

  // the swatch rail
  FIN.forEach(function (f, i) {
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'); b.setAttribute('aria-label', f.n + ', ' + f.m);
    b.innerHTML = '<i></i><span></span>'; b.querySelector('i').style.background = f.sw; b.querySelector('span').textContent = f.n;
    b.addEventListener('click', function () { go(i); });
    li.appendChild(b); sw.appendChild(li);
  });

  function letters(el, word, cls) {
    el.innerHTML = '';
    word.split('').forEach(function (ch) { var m = document.createElement('span'); m.className = 'm'; var it = document.createElement('i'); it.textContent = ch; if (cls) it.className = cls; m.appendChild(it); el.appendChild(m); });
    return [].slice.call(el.querySelectorAll('i'));
  }
  function setSpecs(f) { specs.innerHTML = ''; f.specs.forEach(function (r) { var li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = r[0]; li.lastChild.textContent = r[1]; li.lastChild.style.fontWeight = 500; specs.appendChild(li); }); }

  var cur = 0, front = wA, back = wB, wipe = null;
  letters(front, FIN[0].n); lA.innerHTML = knifeSVG(FIN[0]); setSpecs(FIN[0]);

  function finishWipe() {
    if (!wipe) return;
    lA.innerHTML = ''; while (lB.firstChild) lA.appendChild(lB.firstChild);
    wipeR.setAttribute('width', 0); sweepR.setAttribute('opacity', 0); wipe = null;
  }
  function go(i) {
    i = (i + FIN.length) % FIN.length; if (i === cur) return;
    finishWipe();
    var f = FIN[i], dir = i > cur ? 1 : -1; cur = i;
    // giant name: the old letters roll up and out one after another, the new ones roll up into place
    var old = [].slice.call(front.querySelectorAll('i'));
    old.forEach(function (it, k) { it.style.transitionDelay = (reduce ? 0 : k * 45) + 'ms'; it.className = 'above'; });
    var nu = letters(back, f.n, 'below');
    void back.offsetWidth;
    nu.forEach(function (it, k) { it.style.transitionDelay = (reduce ? 0 : 120 + k * 55) + 'ms'; it.className = ''; });
    var t = front; front = back; back = t;
    // the plain material name and the facts
    var span = document.createElement('span'); span.textContent = f.m; span.className = 'below';
    matName.innerHTML = ''; matName.appendChild(span); void span.offsetWidth; span.className = '';
    setSpecs(f); finName.textContent = f.n; finNo.textContent = '0' + (i + 1);
    [].forEach.call(sw.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    // the new material wipes along the knife behind a bright line
    lB.innerHTML = knifeSVG(f);
    if (reduce) { wipe = {}; finishWipe(); return; }
    var t0 = performance.now(), D = 900, from = dir > 0 ? 0 : 1;
    wipe = { dir: dir };
    if (dir < 0) { wipeR.setAttribute('x', 1000); }
    (function step(now) {
      if (!wipe) return;
      var p = Math.min(1, (now - t0) / D), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      var edge = dir > 0 ? -60 + 1120 * e : 1060 - 1120 * e;
      if (dir > 0) { wipeR.setAttribute('x', -60); wipeR.setAttribute('width', Math.max(0, edge + 60)); }
      else { wipeR.setAttribute('x', edge); wipeR.setAttribute('width', Math.max(0, 1060 - edge)); }
      sweepR.setAttribute('x', edge - 35 + 40); sweepR.setAttribute('opacity', Math.sin(p * Math.PI).toFixed(3));
      if (p < 1) requestAnimationFrame(step); else { wipeR.setAttribute('x', 0); finishWipe(); }
    })(t0);
  }

  // input: swatches (above), keys, the wheel anywhere, and the pointer for the light on the blade
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(cur - 1); }
  });
  var acc = 0, lock = 0;
  addEventListener('wheel', function (e) {
    var now = performance.now(); if (now < lock) return;
    acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(acc) > 70) { go(cur + (acc > 0 ? 1 : -1)); acc = 0; lock = now + 750; }
  }, { passive: true });
  var sheenX = 520, sheenT = 520, running = false;
  function sheen() {
    sheenX += (sheenT - sheenX) * (reduce ? 1 : .14);
    sheenR.setAttribute('x', sheenX.toFixed(1));
    if (Math.abs(sheenT - sheenX) > .3) requestAnimationFrame(sheen); else running = false;
  }
  addEventListener('pointermove', function (e) {
    var r = knife.getBoundingClientRect(); if (!r.width) return;
    sheenT = 280 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 700;
    if (!running) { running = true; requestAnimationFrame(sheen); }
  }, { passive: true });
})();
