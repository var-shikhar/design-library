// "On the bar today" (home): our café version of the library's Fortune ring. A cup seen from above sits on a
// saucer inside a thin circle; the coffee's tasting notes are written round it and a ring of small marks sits
// outside. "Pour the next one" (or Enter on the ring) unwinds the words, swirls the latte art away and writes the
// next coffee on the bar, with its own cup, marks and price. Drag the ring, or use the arrow keys, to turn it and
// read the words. Nothing moves until the visitor does; with reduced motion the next coffee simply appears.
(function () {
  var svg = document.getElementById('ring'); if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btn = document.getElementById('pour'), nameEl = document.getElementById('bar-name'), metaEl = document.getElementById('bar-meta'),
    priceEl = document.getElementById('bar-price'), nEl = document.getElementById('bar-n');
  var INK = '#2a1f18';

  // The four coffees on the bar. Our own words; b = the word set in colour.
  var CUPS = [
    { name: 'Fennick Blend', meta: 'Brazil & Guatemala · as a flat white', price: '£3.40', s: 'chocolate and hazelnut, made to sit under a little milk', b: 'chocolate', mark: '#9a5a26', glyph: 'bean', art: 'rosetta', coffee: '#c58a52' },
    { name: 'Kiriga, Kenya', meta: 'Washed · this week\'s batch filter', price: '£2.80', s: 'blackcurrant and pink grapefruit, best drunk black', b: 'blackcurrant', mark: '#7a2f45', glyph: 'cherry', art: 'black', coffee: '#4b2216' },
    { name: 'Los Arcos, Guatemala', meta: 'Honey process · as a cortado', price: '£3.10', s: 'brown sugar and red apple in a short, sweet cup', b: 'sweet', mark: '#a8642c', glyph: 'leaf', art: 'heart', coffee: '#b8743c' },
    { name: 'Sugarcane Decaf', meta: 'Colombia · any drink, after four', price: 'Same price', s: 'caramel and red grape, all the taste and none of the buzz', b: 'caramel', mark: '#3b4a6b', glyph: 'moon', art: 'tulip', coffee: '#c08a5a' },
  ];
  var GLYPH = {
    bean: '<ellipse rx="10" ry="14"/><path d="M0,-12C-5,-4 5,4 0,12" fill="none" stroke="#efe6d6" stroke-width="2.2" stroke-linecap="round"/>',
    cherry: '<circle cx="-5" cy="5" r="7"/><circle cx="6" cy="3" r="7"/><path d="M-4,-1Q0,-14 8,-16M6,-3Q4,-12 8,-16" fill="none" stroke="currentColor" stroke-width="2"/>',
    leaf: '<path d="M0,-15C10,-8 10,8 0,15C-10,8 -10,-8 0,-15Z"/><path d="M0,-11V11" fill="none" stroke="#efe6d6" stroke-width="1.6"/>',
    moon: '<path d="M5,-13A13,13 0 1,0 5,13A10,10 0 1,1 5,-13Z"/>',
  };
  // latte art drawn about the cup's centre (the coffee disc has r = 150)
  var ART = {
    rosetta: (function () { var d = ''; for (var i = 0; i < 7; i++) { var y = -92 + i * 24, w = 70 - i * 7; d += '<path d="M' + (-w) + ',' + (y + 14) + 'Q0,' + (y - 20) + ' ' + w + ',' + (y + 14) + 'Q0,' + (y + 2) + ' ' + (-w) + ',' + (y + 14) + 'Z"/>'; } return d + '<path d="M0,-108V96" stroke="#f6ecdc" stroke-width="5" stroke-linecap="round" fill="none"/>'; })(),
    heart: '<path d="M0,74C-70,30 -86,-18 -64,-48C-44,-74 -12,-66 0,-38C12,-66 44,-74 64,-48C86,-18 70,30 0,74Z"/><path d="M0,-38V80" stroke="#f6ecdc" stroke-width="5" fill="none" stroke-linecap="round"/>',
    tulip: '<ellipse cx="0" cy="-58" rx="44" ry="30"/><path d="M-62,4Q0,-50 62,4Q0,-14 -62,4Z"/><path d="M-76,48Q0,-14 76,48Q0,28 -76,48Z"/><path d="M0,-80V86" stroke="#f6ecdc" stroke-width="5" fill="none" stroke-linecap="round"/>',
    black: '<circle r="132" fill="none" stroke="#7a3b22" stroke-width="10" opacity=".55"/><ellipse cx="-50" cy="-58" rx="48" ry="16" transform="rotate(-38 -50 -58)" fill="#fff" opacity=".18"/>',
  };

  var RT = 316, RG = 408, NG = 30;
  svg.innerHTML =
    '<defs><path id="tp" d="M0,-' + RT + 'A' + RT + ',' + RT + ' 0 1,1 0,' + RT + 'A' + RT + ',' + RT + ' 0 1,1 0,-' + RT + '"/>' +
    '<radialGradient id="cupG" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#ece2d2"/></radialGradient></defs>' +
    '<circle cx="14" cy="22" r="244" fill="#2a1f18" opacity=".09"/>' +
    '<circle r="240" fill="#f8f3ea"/><circle r="200" fill="none" stroke="#2a1f18" stroke-opacity=".08" stroke-width="2"/>' +
    '<g transform="rotate(212) translate(0,-214)"><ellipse rx="14" ry="22" fill="#d9d1c4"/><path d="M0,20V92" stroke="#d2c9bb" stroke-width="7" stroke-linecap="round"/></g>' +
    '<g transform="rotate(34)"><rect x="150" y="-24" width="84" height="48" rx="24" fill="url(#cupG)"/><rect x="176" y="-10" width="38" height="20" rx="10" fill="#f8f3ea"/></g>' +
    '<circle cx="8" cy="12" r="178" fill="#2a1f18" opacity=".1"/>' +
    '<circle r="176" fill="url(#cupG)"/><circle r="152" fill="#2a1f18" opacity=".12"/>' +
    '<circle id="coffee" r="150"/><g id="art" fill="#f6ecdc"></g>' +
    '<circle id="thin" r="290" fill="none" stroke="' + INK + '" stroke-width="1.6"/>' +
    '<circle r="456" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="2 10" opacity=".45"/>' +
    '<g id="spin"><text id="words" font-family="Space Grotesk, sans-serif" font-size="38" font-weight="500" fill="' + INK + '"><textPath href="#tp" id="tpath"></textPath></text><g id="orn"></g></g>';
  var coffee = svg.querySelector('#coffee'), art = svg.querySelector('#art'), spinG = svg.querySelector('#spin'),
    textEl = svg.querySelector('#words'), pathEl = svg.querySelector('#tpath'), orn = svg.querySelector('#orn');

  var idx = 0, letters = [], glyphs = [];
  function setCup(c) {
    coffee.setAttribute('fill', c.coffee);
    art.innerHTML = ART[c.art];
    pathEl.textContent = ''; letters = [];
    var words = c.s.toUpperCase().split(' ');
    words.forEach(function (w, wi) {
      var bold = w.replace(/[^A-Z]/g, '') === c.b.toUpperCase();
      (w + (wi < words.length - 1 ? ' ' : ' · ')).split('').forEach(function (ch) {
        var ts = document.createElementNS(NS, 'tspan'); ts.textContent = ch;
        if (bold && /[A-Z]/.test(ch)) { ts.setAttribute('font-weight', '700'); ts.setAttribute('fill', c.mark); }
        pathEl.appendChild(ts); letters.push(ts);
      });
    });
    textEl.style.letterSpacing = '0px';
    var len = textEl.getComputedTextLength(), C = 2 * Math.PI * RT * .992;
    textEl.style.letterSpacing = Math.max(-1, (C - len) / letters.length).toFixed(2) + 'px';
    orn.innerHTML = ''; glyphs = [];
    for (var i = 0; i < NG; i++) {
      var g = document.createElementNS(NS, 'g'); g.innerHTML = GLYPH[c.glyph];
      var acc = i % 3 === 0; g.setAttribute('fill', acc ? c.mark : INK); g.style.color = acc ? c.mark : INK;
      g.setAttribute('data-a', i / NG * 360); orn.appendChild(g); glyphs.push(g); place(g, 1);
    }
    nameEl.textContent = c.name; metaEl.textContent = c.meta; priceEl.textContent = c.price;
    nEl.textContent = (idx + 1) + ' of ' + CUPS.length;
  }
  function place(g, s) { g.setAttribute('transform', 'rotate(' + g.getAttribute('data-a') + ') translate(0,-' + RG + ') scale(' + s.toFixed(3) + ')'); }

  // ---- the press: out (unwind, art swirls away), swap, in (write, marks pop back)
  var tl = -1, t0 = 0, swapped = false, OUT = 520, IN = 980, rot = 0, vel = 0, artRot = 0, drag = null, running = false;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  var turns = 0;
  function pour() {
    if (tl >= 0) return;
    idx = (idx + 1) % CUPS.length; turns++;
    btn.querySelector('i').style.transform = 'rotate(' + (turns * 360) + 'deg)';
    if (reduce) { setCup(CUPS[idx]); return; }
    tl = 0; t0 = performance.now(); swapped = false; kick();
  }
  function step(now) {
    tl = now - t0; var n = letters.length;
    if (tl < OUT) {
      var u = tl / OUT;
      letters.forEach(function (l, i) { var st = (n - 1 - i) / n * .7; l.setAttribute('opacity', (1 - clamp((u - st) / .3)).toFixed(3)); });
      glyphs.forEach(function (g, i) { var st = (NG - 1 - i) / NG * .7; place(g, 1 - ease(clamp((u - st) / .3))); });
      artRot = 160 * ease(u); art.setAttribute('opacity', (1 - ease(u)).toFixed(3));
    } else {
      if (!swapped) { swapped = true; setCup(CUPS[idx]); letters.forEach(function (l) { l.setAttribute('opacity', 0); }); glyphs.forEach(function (g) { place(g, 0); }); }
      var w = (tl - OUT) / IN; n = letters.length;
      letters.forEach(function (l, i) { var st = i / n * .75; l.setAttribute('opacity', clamp((w - st) / .2).toFixed(3)); });
      glyphs.forEach(function (g, i) { var st = i / NG * .7, k = clamp((w - st) / .3); place(g, k <= 0 ? 0 : back(k)); });
      artRot = -90 * (1 - ease(clamp(w * 1.4))); art.setAttribute('opacity', ease(clamp(w * 1.6)).toFixed(3));
      if (w >= 1) { tl = -1; artRot = 0; art.removeAttribute('opacity'); letters.forEach(function (l) { l.removeAttribute('opacity'); }); }
    }
  }
  function frame(now) {
    if (tl >= 0) step(now);
    if (!drag && Math.abs(vel) > .02) { rot += vel; vel *= .93; } else if (!drag) vel = 0;
    spinG.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ')');
    art.setAttribute('transform', 'rotate(' + (artRot + rot * .25).toFixed(2) + ')');
    if (tl >= 0 || drag || Math.abs(vel) > .02) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  // ---- input: the button, a tap on the cup, dragging the ring, keys on the focused ring
  btn.addEventListener('click', pour);
  function pt(e) { var r = svg.getBoundingClientRect(), s = 1000 / r.width; return { x: (e.clientX - r.left - r.width / 2) * s, y: (e.clientY - r.top - r.height / 2) * s }; }
  svg.addEventListener('pointerdown', function (e) {
    var p = pt(e), d = Math.hypot(p.x, p.y);
    if (d < 180) { drag = { cup: true, x: e.clientX, y: e.clientY }; return; }
    if (d > 500) return;
    drag = { a: Math.atan2(p.y, p.x) }; vel = 0; svg.classList.add('grab');
    try { svg.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    kick();
  });
  svg.addEventListener('pointermove', function (e) {
    if (!drag || drag.cup) return;
    var p = pt(e), a = Math.atan2(p.y, p.x), da = a - drag.a;
    if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    var deg = da * 180 / Math.PI; rot += deg; vel = vel * .5 + deg * .5; drag.a = a;
  });
  function up(e) {
    if (drag && drag.cup && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) pour();
    if (drag && !drag.cup && reduce) vel = 0;
    drag = null; svg.classList.remove('grab'); kick();
  }
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var d = e.key === 'ArrowRight' ? 12 : -12; if (reduce) rot += d; else vel += d * .4; kick(); if (reduce) frame(performance.now()); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pour(); }
  });

  function start() { setCup(CUPS[0]); frame(performance.now()); }
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('500 38px "Space Grotesk"'), document.fonts.load('700 38px "Space Grotesk"')]).then(start, start);
  else start();
})();
