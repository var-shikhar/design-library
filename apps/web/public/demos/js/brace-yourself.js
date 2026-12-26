// Brace yourself: a made-up kite-flying club, "Gust", asks before it gets loud. The first screen is a sky-blue
// gate with one question, "This page gets windy. Ready?", two big pills and three comfort toggles (bigger text, more
// contrast, less motion). Press and hold Ready: its vowel stretches in real time ("Reaaaady", up to ten letters)
// while the pill fills with orange from left to right; let go early and it snaps back. When it is full, the gate
// blows away like a flag with streamers and opens the wind deck: twelve club kites, our own flat drawings, one per
// full-bleed card. The deck moves only when the visitor drags, scrolls or presses an arrow: each step is a hard cut
// to the next kite with a fast wipe, a whoosh of streamers and a turn of the wind dial. "Calm please" (or the Less
// motion toggle, which stays top right) shows the same twelve kites as a still, evenly spaced grid instead.
// Our own code, drawings and words; nothing moves until you hold, drag, scroll, point or press a key.
(function () {
  var reduce = DEMO.reduce;
  var body = document.body, gate = document.getElementById('gate'), gwind = document.getElementById('gwind');
  var ready = document.getElementById('ready'), rfill = document.getElementById('rfill'), rword = document.getElementById('rword'), rhold = document.getElementById('rhold');
  var calmBtn = document.getElementById('calm'), prefs = document.getElementById('prefs'), prefsHome = document.getElementById('prefsHome');
  var deck = document.getElementById('deck'), cardsEl = document.getElementById('cards'), wipe = document.getElementById('wipe'), streamers = document.getElementById('streamers');
  var countEl = document.getElementById('count'), ticksEl = document.getElementById('ticks'), needle = document.getElementById('needle');

  // ---- twelve kites, drawn in code
  function tail(x, y, n, a, b) {
    var d = 'M' + x + ' ' + y, s = '';
    for (var i = 1; i <= n; i++) {
      var px = x + Math.sin(i * .85) * 13 - i * 2.2, py = y + i * 17;
      d += ' L' + px.toFixed(1) + ' ' + py;
      if (i % 2 === 0) s += '<path class="s" d="M' + px + ' ' + py + 'l-10 -6v12Z M' + px + ' ' + py + 'l10 -6v12Z" fill="' + (i % 4 ? a : b) + '"/>';
    }
    return '<path d="' + d + '" fill="none" stroke="' + a + '" stroke-width="2.4" stroke-linejoin="round"/>' + s;
  }
  function line(x, y) { return '<path d="M' + x + ' ' + y + 'C' + (x - 40) + ' ' + (y + 60) + ' ' + (x - 110) + ' ' + (y + 90) + ' -200 420" fill="none" stroke="currentColor" stroke-width="1.4" opacity=".55"/>'; }
  function star(cx, cy, R, r, k) { var p = []; for (var i = 0; i < k * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / k, q = i % 2 ? r : R; p.push((cx + Math.cos(a) * q).toFixed(1) + ',' + (cy + Math.sin(a) * q).toFixed(1)); } return p.join(' '); }
  var DRAW = {
    diamond: function (a, b, c) {
      return line(100, 112) + tail(100, 206, 9, c, a) +
        '<path class="s" d="M100 18L38 96h62Z" fill="' + a + '"/><path class="s" d="M100 18l62 78h-62Z" fill="' + b + '"/>' +
        '<path class="s" d="M38 96l62 110V96Z" fill="' + b + '"/><path class="s" d="M162 96l-62 110V96Z" fill="' + a + '"/>' +
        '<path d="M100 18v188M38 96h124" stroke="' + c + '" stroke-width="2.6" opacity=".8"/>';
    },
    delta: function (a, b, c) {
      return line(100, 140) + tail(92, 140, 7, c, b) + tail(108, 140, 7, b, c) +
        '<path class="s" d="M100 26L10 150l90-18Z" fill="' + a + '"/><path class="s" d="M100 26l90 124-90-18Z" fill="' + b + '"/>' +
        '<path d="M100 26L55 88l45-9ZM100 26l45 62-45-9Z" fill="' + c + '" opacity=".85"/><path class="s" d="M100 132v42l16-30Z" fill="' + c + '"/>';
    },
    box: function (a, b, c) {
      return line(80, 120) +
        '<path class="s" d="M66 40h56v58H66Z" fill="' + a + '"/><path class="s" d="M122 40l26-16v58l-26 16Z" fill="' + b + '"/>' +
        '<path class="s" d="M66 148h56v58H66Z" fill="' + a + '"/><path class="s" d="M122 148l26-16v58l-26 16Z" fill="' + b + '"/>' +
        '<path d="M66 98v50M122 98v50M148 82v50" stroke="' + c + '" stroke-width="3"/><path d="M66 40l26-16h56" fill="none" stroke="' + c + '" stroke-width="3"/>' +
        '<path d="M66 69h56M66 177h56" stroke="' + c + '" stroke-width="5" opacity=".7"/>';
    },
    sled: function (a, b, c) {
      return line(100, 150) + tail(100, 205, 8, b, c) +
        '<path class="s" d="M58 28h84l26 160q-68 30-136 0Z" fill="' + a + '"/><path d="M86 28h28l6 175q-20 4-40 0Z" fill="' + b + '"/>' +
        '<ellipse cx="72" cy="150" rx="9" ry="16" fill="' + c + '"/><ellipse cx="128" cy="150" rx="9" ry="16" fill="' + c + '"/>' +
        '<path d="M58 28l-26 160M142 28l26 160" stroke="' + c + '" stroke-width="3"/>';
    },
    rokkaku: function (a, b, c) {
      return line(100, 110) + tail(100, 206, 9, b, c) +
        '<path class="s" d="M100 14l58 36v120l-58 36-58-36V50Z" fill="' + a + '"/><circle class="s" cx="100" cy="104" r="38" fill="' + b + '"/>' +
        '<path d="M42 132h116" stroke="' + c + '" stroke-width="10"/><path d="M100 14v192M42 50l116 120M158 50L42 170" stroke="' + c + '" stroke-width="2" opacity=".6"/>';
    },
    bird: function (a, b, c) {
      return line(100, 100) +
        '<path class="s" d="M100 66C72 22 24 30 6 76c34-6 66 8 94 40 28-32 60-46 94-40-18-46-66-54-94-10Z" fill="' + a + '"/>' +
        '<path d="M30 62c20-6 44 0 62 20M170 62c-20-6-44 0-62 20" fill="none" stroke="' + c + '" stroke-width="3"/>' +
        '<ellipse class="s" cx="100" cy="104" rx="14" ry="48" fill="' + b + '"/><path class="s" d="M100 148l-22 50 22-14 22 14Z" fill="' + c + '"/><circle cx="100" cy="70" r="4" fill="' + c + '"/>';
    },
    sock: function (a, b, c) {
      var s = '', i;
      for (i = 0; i < 6; i++) { var x = 30 + i * 26, h1 = 46 - i * 5, h2 = 46 - (i + 1) * 5; s += '<path class="s" d="M' + x + ' ' + (110 - h1) + 'L' + (x + 26) + ' ' + (114 - h2) + 'V' + (114 + h2) + 'L' + x + ' ' + (110 + h1) + 'Z" fill="' + (i % 2 ? b : a) + '"/>'; }
      return line(34, 110) + s + '<ellipse class="s" cx="30" cy="110" rx="12" ry="46" fill="' + c + '"/><circle cx="58" cy="96" r="7" fill="' + c + '"/><circle cx="58" cy="96" r="3" fill="#111"/>' +
        '<path d="M186 90c10 6 10 34 0 40" fill="none" stroke="' + a + '" stroke-width="4"/>';
    },
    star: function (a, b, c) {
      return line(100, 112) + tail(100, 200, 8, c, a) +
        '<polygon class="s" points="' + star(100, 110, 92, 44, 6) + '" fill="' + a + '"/><polygon points="' + star(100, 110, 50, 24, 6) + '" fill="' + b + '"/><circle cx="100" cy="110" r="10" fill="' + c + '"/>';
    },
    parafoil: function (a, b, c) {
      var s = '', i;
      for (i = 0; i < 7; i++) { var ang = (-54 + i * 18) * Math.PI / 180, x = 100 + Math.sin(ang) * 92, y = 120 - Math.cos(ang) * 82; s += '<rect class="s" x="-13" y="-22" width="26" height="44" rx="6" fill="' + (i % 2 ? b : a) + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (-54 + i * 18) + ')"/>'; s += '<path d="M' + x.toFixed(1) + ' ' + (y + 20).toFixed(1) + 'L100 214" stroke="' + c + '" stroke-width="1.2" opacity=".7"/>'; }
      return line(100, 214) + s;
    },
    octopus: function (a, b, c) {
      var s = '', i;
      for (i = 0; i < 6; i++) { var x = 62 + i * 15; s += '<path d="M' + x + ' 110c' + (i % 2 ? 14 : -14) + ' 30 ' + (i % 2 ? -18 : 18) + ' 60 ' + (i % 2 ? 4 : -4) + ' 100s' + (i % 2 ? -14 : 14) + ' 34 0 40" fill="none" stroke="' + (i % 2 ? b : c) + '" stroke-width="9" stroke-linecap="round"/>'; }
      return line(100, 90) + s + '<path class="s" d="M50 112c0-50 22-82 50-82s50 32 50 82Z" fill="' + a + '"/><circle cx="82" cy="84" r="9" fill="#fff"/><circle cx="118" cy="84" r="9" fill="#fff"/><circle cx="84" cy="86" r="4" fill="#111"/><circle cx="120" cy="86" r="4" fill="#111"/>';
    },
    moon: function (a, b, c) {
      return line(96, 120) + tail(70, 198, 6, b, c) +
        '<path class="s" d="M128 18A96 96 0 1 0 128 222 76 76 0 1 1 128 18Z" fill="' + a + '"/><path d="M52 42l60 156M30 120h70" stroke="' + b + '" stroke-width="3"/>' +
        '<polygon points="' + star(150, 70, 14, 6, 5) + '" fill="' + c + '"/><polygon points="' + star(166, 150, 10, 4, 5) + '" fill="' + c + '"/>';
    },
    chain: function (a, b, c) {
      var s = '', i;
      for (i = 8; i >= 0; i--) { var x = 40 + i * 17, y = 40 + i * 21 + Math.sin(i) * 8, r = 30 - i * 2.3; s += '<circle class="s" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + (i % 2 ? b : a) + '"/><path d="M' + (x - r - 8).toFixed(1) + ' ' + y.toFixed(1) + 'h' + (2 * r + 16).toFixed(1) + '" stroke="' + c + '" stroke-width="2"/>'; }
      return line(60, 60) + s + '<circle cx="31" cy="34" r="5" fill="#fff"/><circle cx="49" cy="34" r="5" fill="#fff"/><circle cx="32" cy="35" r="2.2" fill="#111"/><circle cx="50" cy="35" r="2.2" fill="#111"/>';
    },
  };
  var KITES = [
    ['diamond', 'Sunday Best', '0.9 m', '8–22 km/h', 'First flight', '#ffcf3d', '#1d1a3a', '#e63946', '#1d3fbb', '#fff8e6'],
    ['delta', 'Long Lunch', '1.6 m', '6–18 km/h', 'Easy', '#ff7aa8', '#2a0f2e', '#ffe14d', '#1b9e77', '#2a0f2e'],
    ['box', 'The Postbox', '1.1 m', '15–35 km/h', 'Steady hands', '#2f6bff', '#fff6e0', '#ffcf3d', '#ff5a36', '#fff6e0'],
    ['sled', 'Soft Landing', '1.0 m', '10–25 km/h', 'First flight', '#b8f06a', '#173018', '#ff6418', '#6a3df0', '#fff8e6'],
    ['rokkaku', 'Six Corners', '1.8 m', '12–30 km/h', 'Club fights', '#ff5a36', '#fff3e6', '#1a1a40', '#ffd23f', '#fff3e6'],
    ['bird', 'Gull Wing', '1.4 m', '8–20 km/h', 'Easy', '#9ad7ff', '#0f2148', '#ffffff', '#0f2148', '#ff6418'],
    ['sock', 'Windsock Wally', '2.2 m', '5–25 km/h', 'Line laundry', '#6a3df0', '#fff7e8', '#ff9ec7', '#ffe14d', '#fff7e8'],
    ['star', 'Night Star', '1.2 m', '10–24 km/h', 'Dusk flying', '#13224d', '#ffe9a8', '#ffd23f', '#ff7aa8', '#9ad7ff'],
    ['parafoil', 'Puffer', '2.0 m', '14–40 km/h', 'Strong arms', '#ffe8c9', '#3a1d0c', '#ff6418', '#2f6bff', '#3a1d0c'],
    ['octopus', 'Inky', '3.0 m', '10–28 km/h', 'Show kite', '#00a88f', '#062a24', '#ff7aa8', '#ffcf3d', '#062a24'],
    ['moon', 'Half Moon', '1.3 m', '8–20 km/h', 'Easy', '#f2f0e9', '#141414', '#141414', '#ff3b2f', '#ffcf3d'],
    ['chain', 'Caterpillar', '4.5 m', '12–30 km/h', 'Two people', '#ff9f1c', '#22113a', '#5a2ea6', '#b8f06a', '#22113a'],
  ];
  var cards = KITES.map(function (k, i) {
    var el = document.createElement('article'); el.className = 'kc';
    el.style.setProperty('--sky', k[5]); el.style.setProperty('--ink', k[6]);
    el.innerHTML = '<svg class="hill" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44C60 18 120 20 180 36s120 22 220-6V60H0Z"/></svg><div class="txt"><span class="no">' + (i < 9 ? '0' : '') + (i + 1) + '</span><div><h2 class="nm">' + k[1] + '</h2>' +
      '<dl><dt>Span</dt><dd>' + k[2] + '</dd><dt>Wind</dt><dd>' + k[3] + '</dd><dt>Best for</dt><dd>' + k[4] + '</dd></dl></div></div>' +
      '<div class="art"><i class="cloud" style="left:8%;top:18%;width:26%;height:7%"></i><i class="cloud" style="right:6%;top:62%;width:20%;height:6%"></i>' +
      '<svg viewBox="0 0 200 260" aria-hidden="true">' + DRAW[k[0]](k[7], k[8], k[9]) + '</svg></div>';
    cardsEl.appendChild(el); return el;
  });
  ticksEl.innerHTML = KITES.map(function () { return '<i></i>'; }).join('');
  var ticks = [].slice.call(ticksEl.children);

  // ---- gate wind lines: they shift with the pointer and the wheel only
  var WL = 14, wl = [];
  for (var i = 0; i < WL; i++) { var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); gwind.appendChild(p); wl.push(p); }
  var gust = 0, gustT = 0, pOrigin = null, pTarget = 0, pCur = 0;
  // the first pointer event only sets a reference point, so a browser's own move event on load moves nothing
  addEventListener('pointermove', function (e) { if (pOrigin == null) { pOrigin = e.clientX; return; } pTarget = (e.clientX - pOrigin) / innerWidth; }, { passive: true });
  function drawWind() {
    var W = innerWidth, H = innerHeight, px = pCur;
    wl.forEach(function (p, k) {
      var y = H * (.06 + k * .068), x0 = ((k * 173) % 100) / 100 * W * .7 - W * .1 + px * 60 * (1 + k % 3) + gust * (1 + k % 4) * 30;
      var len = W * (.12 + (k % 5) * .05), amp = 6 + (k % 3) * 4, ph = gust * .8 + k;
      var d = 'M' + x0.toFixed(1) + ' ' + y.toFixed(1);
      for (var s = 1; s <= 8; s++) { var x = x0 + len * s / 8; d += ' L' + x.toFixed(1) + ' ' + (y + Math.sin(s * .9 + ph) * amp).toFixed(1); }
      if (k % 4 === 1) d += ' q18 0 18 -14 t-14 -12';
      p.setAttribute('d', d);
    });
  }
  addEventListener('wheel', function (e) { if (!open) gustT += Math.sign(e.deltaY || e.deltaX) * .6; }, { passive: true });

  // ---- comfort toggles
  var state = { big: false, hc: false, calm: !!reduce };
  function applyPrefs() {
    body.classList.toggle('big', state.big); body.classList.toggle('hc', state.hc); body.classList.toggle('calm', state.calm && open);
    [].forEach.call(prefs.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', state[b.dataset.p]); });
  }
  prefs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state[b.dataset.p] = !state[b.dataset.p]; applyPrefs(); if (open && !state.calm) show(cur, 0, true); });

  // ---- hold Ready: the vowel stretches and the pill fills
  var charge = 0, charging = false, open = false, blowing = false;
  function setWord() {
    var n = 1 + Math.round(Math.min(1, charge) * 9);
    rword.textContent = 'Re' + new Array(n + 1).join('a') + 'dy' + (charge >= 1 ? '!' : '');
    rfill.style.width = (Math.min(1, charge) * 100) + '%';
    rhold.style.opacity = charge > .05 ? 0 : '';
  }
  function startHold(e) { if (open || blowing) return; charging = true; if (e && e.pointerId != null) ready.setPointerCapture(e.pointerId); }
  function endHold() { charging = false; }
  ready.addEventListener('pointerdown', startHold);
  ready.addEventListener('pointerup', endHold); ready.addEventListener('pointercancel', endHold); ready.addEventListener('lostpointercapture', endHold);
  ready.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startHold(); } });
  ready.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') endHold(); });
  ready.addEventListener('click', function (e) { e.preventDefault(); });
  calmBtn.addEventListener('click', function () { if (open || blowing) return; state.calm = true; openDeck(false); });

  function openDeck(windy) {
    blowing = true;
    prefsHome.appendChild(prefs);
    open = true; body.classList.add('open'); applyPrefs(); show(0, 0, true);
    if (!windy || reduce || state.calm) {
      gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 260 }).onfinish = function () { gate.classList.add('gone'); blowing = false; };
      return;
    }
    whoosh(KITES[0], 1, 9);
    var t0 = performance.now();
    (function blow(t) {
      var q = Math.min(1, (t - t0) / 1050), e = q * q * (3 - 2 * q), W = innerWidth, H = innerHeight;
      var amp = e * H * .09, left = e * W * .45, pts = [], n = 22, s;
      for (s = 0; s <= n; s++) { var x = left + (W - left) * s / n; pts.push(x.toFixed(1) + 'px ' + (amp * (1 + Math.sin(s / n * 9 + q * 14))).toFixed(1) + 'px'); }
      for (s = n; s >= 0; s--) { var x2 = left + (W - left) * s / n; pts.push(x2.toFixed(1) + 'px ' + (H - amp * (1 + Math.sin(s / n * 9 + q * 14 + 1.4))).toFixed(1) + 'px'); }
      gate.style.clipPath = 'polygon(' + pts.join(',') + ')';
      gate.style.transform = 'translate(' + (e * W * .7) + 'px,' + (-e * H * .32) + 'px) rotate(' + (e * 12) + 'deg) skewY(' + (Math.sin(q * 9) * 6 * e) + 'deg)';
      if (q < 1) requestAnimationFrame(blow); else { gate.classList.add('gone'); blowing = false; }
    })(t0);
  }

  // ---- the deck: hard cuts on drag, scroll or arrow keys
  var cur = 0, turn = 0, lastCut = 0, wacc = 0, dragX = null, dragOrigin = 0, off = 0;
  function show(i, dir, quiet) {
    var prev = cur; cur = ((i % 12) + 12) % 12;
    cards.forEach(function (c, k) { c.classList.toggle('on', k === cur); });
    countEl.textContent = (cur < 9 ? '0' : '') + (cur + 1) + ' / 12';
    ticks.forEach(function (t, k) { t.classList.toggle('on', k === cur); });
    needle.style.transform = 'rotate(' + (turn * 30) + 'deg)';
    if (quiet || state.calm) return;
    var c = cards[cur]; c.classList.remove('in'); c.offsetWidth; if (!reduce) c.classList.add('in');
    if (!reduce) {
      wipe.style.background = KITES[prev][5];
      wipe.animate(dir > 0 ? [{ opacity: 1, clipPath: 'inset(0 0 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 100%)' }] : [{ opacity: 1, clipPath: 'inset(0 0 0 0)' }, { opacity: 1, clipPath: 'inset(0 100% 0 0)' }], { duration: 190, easing: 'cubic-bezier(.6,0,.3,1)' });
      whoosh(KITES[cur], dir, 5);
    }
  }
  function cut(dir) { if (!open || state.calm) return; turn += dir; lastCut = performance.now(); show(cur + dir, dir); }
  function whoosh(k, dir, n) {
    if (reduce) return;
    streamers.innerHTML = '';
    for (var j = 0; j < n; j++) {
      var y = 60 + Math.random() * 480, a = 20 + Math.random() * 40, d = 'M-60 ' + y.toFixed(0);
      for (var s = 1; s <= 6; s++) d += ' Q' + (-60 + s * 190 - 95) + ' ' + (y + (s % 2 ? -a : a)).toFixed(0) + ' ' + (-60 + s * 190) + ' ' + y.toFixed(0);
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d); p.setAttribute('stroke', [k[7], k[8], k[9]][j % 3]); p.setAttribute('stroke-width', 5 + (j % 3) * 4);
      p.setAttribute('transform', dir < 0 ? 'translate(1000 0) scale(-1 1)' : '');
      streamers.appendChild(p);
      p.style.strokeDasharray = '360 1400';
      p.animate([{ strokeDashoffset: 380, opacity: 1 }, { strokeDashoffset: -1180, opacity: .9 }], { duration: 420 + j * 50, delay: j * 30, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' });
    }
  }
  addEventListener('wheel', function (e) { if (!open || state.calm) return; wacc += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); wacc = Math.max(-260, Math.min(260, wacc)); }, { passive: true });
  deck.addEventListener('pointerdown', function (e) { if (!open || state.calm) return; dragX = e.clientX; dragOrigin = e.clientX; deck.setPointerCapture(e.pointerId); });
  deck.addEventListener('pointermove', function (e) {
    if (dragX == null) return;
    dragX = e.clientX; var dx = dragX - dragOrigin;
    if (Math.abs(dx) > 90) { cut(dx < 0 ? 1 : -1); dragOrigin += dx < 0 ? -90 : 90; }
  });
  function endDrag() { dragX = null; }
  deck.addEventListener('pointerup', endDrag); deck.addEventListener('pointercancel', endDrag);
  addEventListener('keydown', function (e) {
    if (!open) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); cut(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); cut(-1); }
  });

  var lastT = performance.now();
  function tick(t) {
    var dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    if (!open || blowing) {
      if (charging) charge = Math.min(1, charge + dt / 1.35);
      else if (charge > 0 && charge < 1) charge = Math.max(0, charge - dt * (reduce ? 99 : 2.6));
      setWord();
      if (charge >= 1 && !open && !blowing) { charging = false; openDeck(true); }
      gust += (gustT - gust) * .08; pCur += (pTarget - pCur) * .1; drawWind();
    }
    if (open && !state.calm) {
      if (Math.abs(wacc) >= 110 && t - lastCut > 95) { var d = wacc > 0 ? 1 : -1; wacc -= d * 110; cut(d); }
      if (dragX == null && Math.abs(wacc) < 110) wacc *= .92;
      var target = dragX == null ? 0 : (dragX - dragOrigin);
      off += (target - off) * (reduce ? 1 : .2);
      var art = cards[cur].querySelector('.art svg');
      if (art && Math.abs(off) > .2) art.style.translate = (off * .5).toFixed(1) + 'px 0'; else if (art) art.style.translate = '';
      if (art) art.style.rotate = (off * .08).toFixed(2) + 'deg';
    }
    requestAnimationFrame(tick);
  }
  applyPrefs(); setWord(); show(0, 0, true); drawWind();
  DEMO.fonts(['800 40px Syne', '700 40px Syne']).then(setWord);
  requestAnimationFrame(tick);
})();
