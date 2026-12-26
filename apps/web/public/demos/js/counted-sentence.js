// Counted sentence: a made-up tool library writes its whole menu as one sentence, "Borrow a drill, a saw, a ladder,
// a sander — or come to a class", with a small count after each thing. Picking a filter chip (free today, this
// weekend, first timers) re-counts everything and the numbers roll like an odometer; a thing with none left fades.
// Clicking a word in the sentence filters the big plate below to that kind of tool. Scroll, swipe, the arrow keys or a
// click on the plate step through the tools: the drawing slides through, the colour field changes and the four corner
// captions roll over one after another. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce, K = '#1d1b17', L = '#f7f2e7', S = 'rgba(0,0,0,.16)';
  var COL = { drill: '#e8b33a', saw: '#7fb0d2', ladder: '#e27a52', sander: '#97ba82', class: '#bea3dc' };
  // stock: total, free today, free this weekend; first: good for first timers
  var TOOLS = [
    { c: 'drill', n: 'Cordless drill', no: 12, shelf: 'A', lent: 64, s: [7, 4, 2], first: 1, art: 'cordless' },
    { c: 'drill', n: 'Hammer drill', no: 19, shelf: 'A', lent: 31, s: [3, 1, 1], first: 0, art: 'hammer' },
    { c: 'drill', n: 'Impact driver', no: 23, shelf: 'A', lent: 22, s: [2, 0, 1], first: 0, art: 'impact' },
    { c: 'saw', n: 'Hand saw', no: 31, shelf: 'B', lent: 48, s: [4, 3, 2], first: 1, art: 'hand' },
    { c: 'saw', n: 'Jigsaw', no: 36, shelf: 'B', lent: 40, s: [3, 1, 0], first: 1, art: 'jig' },
    { c: 'saw', n: 'Circular saw', no: 38, shelf: 'B', lent: 17, s: [2, 1, 1], first: 0, art: 'circ' },
    { c: 'ladder', n: 'Step ladder', no: 44, shelf: 'Yard', lent: 57, s: [3, 2, 1], first: 1, art: 'step' },
    { c: 'ladder', n: 'Extension ladder', no: 47, shelf: 'Yard', lent: 12, s: [1, 0, 1], first: 0, art: 'ext' },
    { c: 'sander', n: 'Orbital sander', no: 52, shelf: 'C', lent: 39, s: [4, 2, 2], first: 1, art: 'orbital' },
    { c: 'sander', n: 'Belt sander', no: 55, shelf: 'C', lent: 15, s: [2, 1, 0], first: 0, art: 'belt' },
    { c: 'class', n: 'Fix a puncture', no: 61, shelf: 'Bench', lent: 9, s: [1, 1, 0], first: 1, art: 'wheel', when: 'Thu 18:30' },
    { c: 'class', n: 'Sharpen a chisel', no: 63, shelf: 'Bench', lent: 6, s: [1, 0, 1], first: 1, art: 'chisel', when: 'Sat 10:00' },
    { c: 'class', n: 'Wire a plug', no: 64, shelf: 'Bench', lent: 11, s: [1, 0, 0], first: 1, art: 'plug', when: 'Tue 19:00' },
  ];

  // ----- the drawings: flat poster tools in one ink and one light tone, in a 400 x 260 box -----
  function vents(x, y) { return '<path d="M' + x + ',' + y + ' v18 M' + (x + 9) + ',' + y + ' v18 M' + (x + 18) + ',' + y + ' v18" stroke="' + L + '" stroke-width="4" stroke-linecap="round"/>'; }
  function teeth(x1, x2, y, h, step) { var d = 'M' + x1 + ',' + y; for (var x = x1; x < x2; x += step) d += ' L' + (x + step / 2) + ',' + (y + h) + ' L' + (x + step) + ',' + y; return d; }
  var ART = {
    cordless: '<ellipse cx="205" cy="242" rx="120" ry="9" fill="' + S + '"/><rect x="128" y="64" width="160" height="62" rx="26" fill="' + K + '"/><rect x="286" y="80" width="38" height="30" rx="6" fill="' + K + '"/><rect x="322" y="90" width="62" height="10" rx="4" fill="' + L + '"/>' + vents(150, 86) + '<path d="M178,120 L226,120 L214,198 L166,198 Z" fill="' + K + '"/><rect x="228" y="124" width="13" height="30" rx="6" fill="' + L + '"/><rect x="148" y="194" width="92" height="40" rx="9" fill="' + L + '" stroke="' + K + '" stroke-width="7"/><rect x="164" y="206" width="30" height="7" rx="3" fill="' + K + '"/>',
    hammer: '<ellipse cx="205" cy="242" rx="120" ry="9" fill="' + S + '"/><rect x="112" y="62" width="186" height="64" rx="24" fill="' + K + '"/><rect x="296" y="80" width="40" height="30" rx="6" fill="' + K + '"/><rect x="334" y="90" width="58" height="10" rx="4" fill="' + L + '"/><rect x="268" y="20" width="18" height="70" rx="9" fill="' + L + '" stroke="' + K + '" stroke-width="7" transform="rotate(-18 277 55)"/>' + vents(132, 86) + '<path d="M168,120 L218,120 L206,206 L156,206 Z" fill="' + K + '"/><rect x="220" y="124" width="13" height="30" rx="6" fill="' + L + '"/><path d="M180,206 C178,232 120,226 70,240" stroke="' + K + '" stroke-width="8" fill="none" stroke-linecap="round"/>',
    impact: '<ellipse cx="205" cy="242" rx="105" ry="9" fill="' + S + '"/><rect x="150" y="70" width="116" height="60" rx="28" fill="' + K + '"/><rect x="264" y="86" width="30" height="28" rx="6" fill="' + K + '"/><path d="M294,95 h46 l8,5 l-8,5 h-46z" fill="' + L + '"/><circle cx="182" cy="100" r="14" fill="' + L + '"/><circle cx="182" cy="100" r="5" fill="' + K + '"/><path d="M188,124 L232,124 L222,196 L178,196 Z" fill="' + K + '"/><rect x="234" y="128" width="12" height="28" rx="6" fill="' + L + '"/><rect x="160" y="192" width="88" height="40" rx="9" fill="' + L + '" stroke="' + K + '" stroke-width="7"/>',
    hand: '<ellipse cx="200" cy="232" rx="150" ry="8" fill="' + S + '"/><path d="M118,96 L362,124 L362,170 L118,186 Z" fill="' + L + '" stroke="' + K + '" stroke-width="6" stroke-linejoin="round"/><path d="' + teeth(124, 360, 184, 10, 10) + '" stroke="' + K + '" stroke-width="4" fill="none" stroke-linejoin="round" transform="rotate(-4.2 240 180)"/><circle cx="330" cy="140" r="5" fill="' + K + '"/><path d="M40,92 C40,70 60,62 96,64 L132,70 L132,200 L96,206 C60,208 40,196 40,174 Z" fill="' + K + '"/><path d="M64,104 C64,94 74,90 96,92 L108,94 L108,170 L96,172 C74,174 64,168 64,158 Z" fill="' + COL.saw + '"/>',
    jig: '<ellipse cx="200" cy="236" rx="140" ry="9" fill="' + S + '"/><rect x="92" y="196" width="220" height="16" rx="5" fill="' + L + '" stroke="' + K + '" stroke-width="6"/><path d="M110,196 L110,120 C110,80 150,60 200,60 L290,60 C312,60 320,78 312,96 L290,150 L290,196 Z" fill="' + K + '"/><path d="M146,110 C146,94 160,88 186,88 L250,88 C262,88 264,98 258,108 L246,128 L146,128 Z" fill="' + COL.saw + '"/><rect x="240" y="196" width="16" height="42" fill="' + L + '" stroke="' + K + '" stroke-width="4"/><path d="' + teeth(240, 256, 238, 6, 4) + '" stroke="' + K + '" stroke-width="3" fill="none" transform="rotate(90 248 238)"/>' + vents(124, 146),
    circ: '<ellipse cx="200" cy="236" rx="150" ry="9" fill="' + S + '"/><g transform="translate(220 140)">' + (function () { var d = ''; for (var i = 0; i < 36; i++) { var a = i / 36 * Math.PI * 2, b = (i + .5) / 36 * Math.PI * 2; d += (i ? 'L' : 'M') + (Math.cos(a) * 92).toFixed(1) + ',' + (Math.sin(a) * 92).toFixed(1) + 'L' + (Math.cos(b) * 80).toFixed(1) + ',' + (Math.sin(b) * 80).toFixed(1); } return '<path d="' + d + 'Z" fill="' + L + '" stroke="' + K + '" stroke-width="5"/>'; })() + '<circle r="14" fill="' + K + '"/></g><path d="M118,150 A104,104 0 0 1 322,150 L300,150 A82,82 0 0 0 140,150 Z" fill="' + K + '"/><rect x="70" y="190" width="290" height="14" rx="5" fill="' + K + '"/><path d="M168,40 C168,22 186,14 214,14 L262,14 C286,14 296,26 290,44 L280,70 L176,70 Z" fill="' + K + '"/><path d="M190,34 h70" stroke="' + COL.saw + '" stroke-width="12" stroke-linecap="round"/>',
    step: '<ellipse cx="200" cy="246" rx="130" ry="8" fill="' + S + '"/><path d="M168,22 L104,242 M232,22 L296,242" stroke="' + K + '" stroke-width="14" stroke-linecap="round"/><path d="M232,22 L190,242" stroke="' + K + '" stroke-width="10" stroke-linecap="round" opacity=".55"/>' + [70, 116, 162, 208].map(function (y) { var t = (y - 22) / 220, x1 = 168 - 64 * t, x2 = 232 + 64 * t; return '<rect x="' + (x1 + 4) + '" y="' + y + '" width="' + (x2 - x1 - 8) + '" height="13" rx="3" fill="' + L + '" stroke="' + K + '" stroke-width="5"/>'; }).join('') + '<rect x="152" y="12" width="96" height="20" rx="5" fill="' + K + '"/>',
    ext: '<ellipse cx="230" cy="248" rx="120" ry="8" fill="' + S + '"/><g transform="rotate(16 200 130)"><path d="M160,-10 L160,250 M240,-10 L240,250" stroke="' + K + '" stroke-width="13" stroke-linecap="round"/><path d="M176,40 L176,262 M224,40 L224,262" stroke="' + K + '" stroke-width="7" opacity=".5"/>' + [10, 44, 78, 112, 146, 180, 214].map(function (y) { return '<rect x="164" y="' + y + '" width="72" height="11" rx="3" fill="' + L + '" stroke="' + K + '" stroke-width="5"/>'; }).join('') + '</g>',
    orbital: '<ellipse cx="200" cy="236" rx="120" ry="9" fill="' + S + '"/><rect x="104" y="180" width="192" height="40" rx="8" fill="' + L + '" stroke="' + K + '" stroke-width="7"/><path d="M114,214 h172" stroke="' + K + '" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M128,182 C128,120 160,92 200,92 C240,92 272,120 272,182 Z" fill="' + K + '"/><circle cx="200" cy="74" r="30" fill="' + K + '"/><circle cx="200" cy="74" r="14" fill="' + COL.sander + '"/>' + vents(160, 132) + '<rect x="248" y="138" width="40" height="14" rx="7" fill="' + L + '"/>',
    belt: '<ellipse cx="200" cy="238" rx="150" ry="9" fill="' + S + '"/><rect x="70" y="172" width="270" height="52" rx="26" fill="' + L + '" stroke="' + K + '" stroke-width="7"/><circle cx="98" cy="198" r="16" fill="' + K + '"/><circle cx="312" cy="198" r="16" fill="' + K + '"/><path d="M92,172 L110,110 C116,92 132,86 152,86 L262,86 C282,86 296,98 300,118 L310,172 Z" fill="' + K + '"/><path d="M150,86 C150,40 170,28 206,28 L240,28 C262,28 270,44 262,62 L254,86" stroke="' + K + '" stroke-width="16" fill="none" stroke-linecap="round"/>' + vents(220, 118),
    wheel: '<ellipse cx="200" cy="248" rx="110" ry="8" fill="' + S + '"/><circle cx="200" cy="132" r="104" fill="none" stroke="' + K + '" stroke-width="16"/><circle cx="200" cy="132" r="90" fill="none" stroke="' + L + '" stroke-width="5"/>' + (function () { var d = ''; for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; d += 'M200,132 L' + (200 + Math.cos(a) * 88).toFixed(1) + ',' + (132 + Math.sin(a) * 88).toFixed(1); } return '<path d="' + d + '" stroke="' + K + '" stroke-width="2.5"/>'; })() + '<circle cx="200" cy="132" r="12" fill="' + K + '"/><path d="M286,70 L346,30 C356,24 366,34 358,42 L300,88 Z" fill="' + L + '" stroke="' + K + '" stroke-width="6" stroke-linejoin="round"/>',
    chisel: '<ellipse cx="200" cy="236" rx="160" ry="9" fill="' + S + '"/><rect x="70" y="184" width="260" height="40" rx="6" fill="' + K + '"/><rect x="82" y="190" width="236" height="14" rx="3" fill="' + L + '" opacity=".35"/><g transform="rotate(-22 220 120)"><rect x="96" y="104" width="120" height="34" rx="14" fill="' + K + '"/><rect x="210" y="110" width="24" height="22" rx="3" fill="' + K + '"/><path d="M232,112 L330,114 L344,121 L330,128 L232,130 Z" fill="' + L + '" stroke="' + K + '" stroke-width="5" stroke-linejoin="round"/><path d="M116,113 h70" stroke="' + COL.class + '" stroke-width="7" stroke-linecap="round"/></g>',
    plug: '<ellipse cx="200" cy="240" rx="130" ry="9" fill="' + S + '"/><rect x="118" y="82" width="150" height="130" rx="22" fill="' + K + '"/><rect x="146" y="44" width="16" height="44" rx="3" fill="' + L + '" stroke="' + K + '" stroke-width="5"/><rect x="186" y="34" width="16" height="54" rx="3" fill="' + L + '" stroke="' + K + '" stroke-width="5"/><rect x="226" y="44" width="16" height="44" rx="3" fill="' + L + '" stroke="' + K + '" stroke-width="5"/><circle cx="193" cy="146" r="12" fill="' + COL.class + '"/><path d="M193,212 C193,240 250,236 290,226 L360,212" stroke="' + K + '" stroke-width="12" fill="none" stroke-linecap="round"/><g transform="rotate(30 300 120)"><rect x="276" y="60" width="24" height="70" rx="10" fill="' + L + '" stroke="' + K + '" stroke-width="6"/><path d="M288,130 v62" stroke="' + K + '" stroke-width="6" stroke-linecap="round"/></g>',
  };

  // ----- state -----
  var when = 'any', who = 'any', cat = null, list = [], idx = 0, cur = null, front = 0;
  function avail(t) { if (who === 'new' && !t.first) return 0; return when === 'today' ? t.s[1] : when === 'weekend' ? t.s[2] : t.s[0]; }
  var plate = document.getElementById('plate'), arts = [document.getElementById('artA'), document.getElementById('artB')];
  var corners = [].slice.call(plate.querySelectorAll('.cn')), ticks = document.getElementById('ticks');
  var words = [].slice.call(document.querySelectorAll('#sent .w')), cts = {};

  // odometer counts after each word
  [].forEach.call(document.querySelectorAll('sup.ct'), function (sup) {
    var digits = '';
    for (var d = 0; d < 2; d++) { digits += '<span class="dg"><i>'; for (var n = 0; n < 10; n++) digits += '<b>' + n + '</b>'; digits += '</i></span>'; }
    sup.innerHTML = digits; cts[sup.getAttribute('data-c')] = sup;
  });
  function setCount(c, v, delay) {
    var sup = cts[c], dg = sup.querySelectorAll('.dg'), tens = Math.floor(v / 10), ones = v % 10;
    dg[0].classList.toggle('z', tens === 0);
    [tens, ones].forEach(function (n, k) { var i = dg[k].firstChild; i.style.transitionDelay = (delay + k * .06) + 's'; i.style.transform = 'translateY(' + (-n) + 'em)'; });
  }
  function recount() {
    var k = 0;
    ['drill', 'saw', 'ladder', 'sander', 'class'].forEach(function (c) {
      var v = TOOLS.filter(function (t) { return t.c === c; }).reduce(function (s, t) { return s + avail(t); }, 0);
      setCount(c, v, reduce ? 0 : k++ * .07);
      words.forEach(function (w) { if (w.getAttribute('data-c') === c) w.classList.toggle('none', v === 0); });
    });
  }

  // ----- the plate -----
  function caption(el, html, delay, dir) {
    var old = el.firstChild, nw = document.createElement('div'); nw.innerHTML = html;
    if (!old || reduce) { el.innerHTML = ''; el.appendChild(nw); return; }
    nw.style.transition = 'none'; nw.style.transform = 'translateY(' + (dir * 105) + '%)'; nw.style.opacity = 0; el.appendChild(nw);
    nw.getBoundingClientRect();
    [old, nw].forEach(function (x) { x.style.transition = ''; x.style.transitionDelay = delay + 's'; });
    old.style.transform = 'translateY(' + (-dir * 105) + '%)'; old.style.opacity = 0;
    nw.style.transform = ''; nw.style.opacity = 1;
    setTimeout(function () { if (old.parentNode) old.remove(); }, 700 + delay * 1000);
  }
  function show(t, dir) {
    if (t === cur) return;
    var first = !cur; cur = t; dir = dir || 1;
    plate.style.backgroundColor = COL[t.c];
    var inA = arts[1 - front], outA = arts[front]; front = 1 - front;
    inA.innerHTML = '<svg viewBox="0 0 400 260" aria-hidden="true">' + ART[t.art] + '</svg>';
    if (first || reduce) { inA.style.transition = 'none'; inA.style.transform = ''; inA.style.opacity = 1; outA.style.opacity = 0; }
    else {
      inA.style.transition = 'none'; inA.style.transform = 'translateX(' + (dir * 70) + '%) rotate(' + (dir * 10) + 'deg) scale(.9)'; inA.style.opacity = 0;
      inA.getBoundingClientRect();
      inA.style.transition = 'transform .8s cubic-bezier(.6,0,.15,1), opacity .5s ease'; inA.style.transform = ''; inA.style.opacity = 1;
      outA.style.transition = 'transform .7s cubic-bezier(.6,0,.2,1), opacity .45s ease'; outA.style.transform = 'translateX(' + (-dir * 70) + '%) rotate(' + (-dir * 12) + 'deg) scale(.9)'; outA.style.opacity = 0;
    }
    var a = avail(t), isClass = t.c === 'class';
    var status = isClass ? (a ? a + ' place' + (a > 1 ? 's' : '') + ' left' : 'Full') + '<em>' + t.when + '</em>' : (a ? a + ' on the shelf' : 'All out') + '<em>' + (when === 'today' ? 'Free today' : when === 'weekend' ? 'This weekend' : 'Any day') + '</em>';
    var html = [
      'No. 0' + t.no + '<em>' + (isClass ? 'Class' : t.c[0].toUpperCase() + t.c.slice(1)) + '</em>',
      (t.first ? 'Good first borrow' : 'Ask for a demo') + '<em>' + t.n + '</em>',
      status,
      'Shelf ' + t.shelf + '<em>' + (isClass ? 'Run ' + t.lent + ' times' : 'Lent ' + t.lent + ' times') + '</em>',
    ];
    corners.forEach(function (el, i) { caption(el, html[i], first ? 0 : i * .07, dir); });
    renderTicks();
  }
  function renderTicks() {
    ticks.innerHTML = list.map(function (t) { return '<i' + (t === cur ? ' class="on"' : '') + '></i>'; }).join('');
  }
  function rebuild(keep) {
    list = TOOLS.filter(function (t) { return (!cat || t.c === cat) && avail(t) > 0; });
    if (!list.length) list = TOOLS.filter(function (t) { return !cat || t.c === cat; });
    var i = keep && cur ? list.indexOf(cur) : -1;
    idx = i > -1 ? i : 0;
    var t = list[idx];
    if (t === cur) { cur = null; front = 1 - front; show(t, 1); } else show(t, 1);
  }
  function step(d) { if (list.length < 2) return; idx = (idx + d + list.length) % list.length; show(list[idx], d); }

  // ----- input -----
  words.forEach(function (w) {
    w.addEventListener('click', function () {
      var c = w.getAttribute('data-c'); cat = cat === c ? null : c;
      words.forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-c') === cat); });
      rebuild(false);
    });
  });
  [].forEach.call(document.querySelectorAll('.grp'), function (g) {
    var chips = [].slice.call(g.querySelectorAll('.chip'));
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        chips.forEach(function (x) { x.classList.toggle('on', x === ch); });
        if (g.getAttribute('data-g') === 'when') when = ch.getAttribute('data-f'); else who = ch.getAttribute('data-f');
        recount(); rebuild(true);
      });
    });
  });
  var lock = 0, acc = 0;
  function nudge(d) { var now = performance.now(); if (now < lock) return; lock = now + 520; step(d); }
  addEventListener('wheel', function (e) { acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (Math.abs(acc) > 40) { nudge(acc > 0 ? 1 : -1); acc = 0; } }, { passive: true });
  var tx = null;
  plate.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  plate.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) nudge(dx < 0 ? 1 : -1); tx = null; }, { passive: true });
  plate.addEventListener('click', function (e) { var r = plate.getBoundingClientRect(); nudge(e.clientX < r.left + r.width * .3 ? -1 : 1); });
  addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].indexOf(e.key) > -1) { e.preventDefault(); nudge(1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].indexOf(e.key) > -1) { e.preventDefault(); nudge(-1); }
  });
  // the drawing leans a little toward the pointer while it is over the plate
  var lean = { x: 0, y: 0, tx: 0, ty: 0 };
  plate.addEventListener('pointermove', function (e) { var r = plate.getBoundingClientRect(); lean.tx = (e.clientX - r.left) / r.width - .5; lean.ty = (e.clientY - r.top) / r.height - .5; });
  plate.addEventListener('pointerleave', function () { lean.tx = 0; lean.ty = 0; });
  var svgWrap = null;
  function frame() {
    if (!reduce) {
      lean.x += (lean.tx - lean.x) * .08; lean.y += (lean.ty - lean.y) * .08;
      var s = arts[front].firstChild; if (s && Math.abs(lean.x - lean.tx) + Math.abs(lean.y - lean.ty) > .0005 || s !== svgWrap) { svgWrap = s; if (s) s.style.transform = 'translate(' + (lean.x * 18).toFixed(2) + 'px,' + (lean.y * 12).toFixed(2) + 'px) rotate(' + (lean.x * 3).toFixed(2) + 'deg)'; }
    }
    requestAnimationFrame(frame);
  }
  recount(); rebuild(false); requestAnimationFrame(frame);
})();
