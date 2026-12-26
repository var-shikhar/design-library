// Weight weather: a made-up community weather station whose front page is a wall of weather words in fifteen
// languages, with small drawn weather glyphs between them. Every word rests at its own weight, mostly thin like a
// drizzle. The pointer is a weight brush: words near it swell toward black with a soft falloff and settle back
// slowly behind it, so a heavy front follows the hand across the wall; a faster hand widens the brush like a gust,
// and the glyphs' strokes thicken with it. A click keeps the current pattern as a forecast card with a tiny map of
// the wall's weights. Touch: drag. Keys: arrows move the brush, Enter keeps a card.
// One variable font from this site (no new files). Our own code, words and drawings; nothing moves without input.
(function () {
  var reduce = DEMO.reduce;
  if (DEMO.v && DEMO.v.mode === 'dark') document.body.classList.add('is-dark');
  var FONT = DEMO.v && DEMO.v.font === 'Fraunces' ? 'Fraunces' : 'Inter Tight';
  document.documentElement.style.setProperty('--wf', '"' + FONT + '"');
  var box = document.getElementById('box'), wall = document.getElementById('wall'), kbEl = document.getElementById('kb');
  var lw = document.getElementById('lw'), lm = document.getElementById('lm'), strip = document.getElementById('strip'), empty = document.getElementById('empty');

  var LANG = { en: ['English', 'Bristol'], nl: ['Dutch', 'Utrecht'], de: ['German', 'Hamburg'], fr: ['French', 'Lyon'], es: ['Spanish', 'Seville'], pt: ['Portuguese', 'Lisbon'],
    it: ['Italian', 'Turin'], fi: ['Finnish', 'Tampere'], sw: ['Swahili', 'Mombasa'], ja: ['Japanese', 'Osaka'], sv: ['Swedish', 'Gothenburg'], pl: ['Polish', 'Kraków'],
    no: ['Norwegian', 'Bergen'], is: ['Icelandic', 'Akureyri'], tr: ['Turkish', 'Izmir'] };
  var FAM = {
    rain: { words: 'rain:en regen:nl pluie:fr lluvia:es chuva:pt pioggia:it sade:fi mvua:sw ame:ja regn:sv deszcz:pl', say: ['Heavy rain', 'Showers'] },
    sun: { words: 'sun:en sol:es soleil:fr sole:it Sonne:de zon:nl jua:sw aurinko:fi sól:is', say: ['Bright sun', 'Hazy sun'] },
    snow: { words: 'snow:en neige:fr nieve:es neve:it Schnee:de sneeuw:nl snø:no lumi:fi theluji:sw yuki:ja kar:tr snö:sv', say: ['Deep snow', 'Flurries'] },
    wind: { words: 'wind:en vent:fr viento:es vento:it vind:sv tuuli:fi wiatr:pl rüzgâr:tr kaze:ja upepo:sw', say: ['Strong wind', 'A breeze'] },
    cloud: { words: 'cloud:en nuage:fr nube:es nuvola:it Wolke:de wolk:nl moln:sv pilvi:fi chmura:pl bulut:tr kumo:ja wingu:sw', say: ['Thick cloud', 'Patchy cloud'] },
  };
  var GLYPH = {
    rain: '<path d="M12 3c3 4.5 6 7.8 6 11a6 6 0 0 1-12 0c0-3.2 3-6.5 6-11z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/>',
    wind: '<path d="M2 9h11.5a3 3 0 1 0-3-3M2 14h16a3 3 0 1 1-3 3M2 19h7"/>',
    cloud: '<path d="M7 18.5h10.5a4.2 4.2 0 0 0 .3-8.4A5.8 5.8 0 0 0 6.6 8.6 4.9 4.9 0 0 0 7 18.5z"/>',
    temp: '<path d="M10 14.2V4.6a2 2 0 0 1 4 0v9.6a4.2 4.2 0 1 1-4 0z"/><path d="M12 17.6V10"/>',
  };
  // a fixed shuffle, so the wall reads the same on every visit
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var list = [];
  Object.keys(FAM).forEach(function (f) { FAM[f].words.split(' ').forEach(function (p) { var a = p.split(':'); list.push({ w: a[0], lang: a[1], fam: f }); }); });
  for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
  var toks = [], fams = Object.keys(FAM);
  list.forEach(function (it, k) {
    toks.push(it);
    if (k % 3 === 2) { var gf = k % 13 === 8 ? 'temp' : fams[Math.floor(rnd() * fams.length)]; toks.push({ glyph: gf, fam: gf === 'temp' ? 'cloud' : gf }); }
  });
  toks.forEach(function (t) {
    var el = document.createElement('span');
    el.style.setProperty('--c', 'var(--' + t.fam + ')');
    if (t.glyph) { el.className = 'gl'; el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + GLYPH[t.glyph] + '</svg>'; t.svg = el.firstChild; }
    else { el.className = 'wd'; el.textContent = t.w; el.lang = t.lang; }
    t.el = el; t.rest = 100 + 300 * Math.pow(rnd(), 1.6); t.cur = t.rest; t.shown = -1;
    wall.appendChild(el); wall.appendChild(document.createTextNode(' '));
  });

  // ---- widths are fixed at the heaviest weight, so a word can swell without pushing its neighbours
  var fitted = false;
  function fit() {
    var words = toks.filter(function (t) { return !t.glyph; });
    wall.style.fontSize = '100px';
    words.forEach(function (t) { t.el.style.width = 'auto'; t.el.style.fontWeight = 900; });
    words.forEach(function (t) { t.em = t.el.getBoundingClientRect().width / 100 + .14; });
    words.forEach(function (t) { t.el.style.width = t.em + 'em'; });
    var lo = 14, hi = 160, H = wall.clientHeight;
    for (var k = 0; k < 16; k++) { var mid = (lo + hi) / 2; wall.style.fontSize = mid + 'px'; if (wall.scrollHeight <= H + 1) lo = mid; else hi = mid; }
    wall.style.fontSize = Math.floor(lo * 10) / 10 + 'px';
    toks.forEach(function (t) { t.shown = -1; });
    render(true); measure(); fitted = true;
  }
  // the centre of each token, relative to the wall, for the brush
  function measure() {
    var wr = wall.getBoundingClientRect();
    toks.forEach(function (t) { var r = t.el.getBoundingClientRect(); t.cx = r.left - wr.left + r.width / 2; t.cy = r.top - wr.top + r.height / 2; t.bw = r.width; t.bh = r.height; });
  }
  function render(force) {
    toks.forEach(function (t) {
      var w = Math.round(t.cur);
      if (!force && Math.abs(w - t.shown) < 1) return;
      t.shown = w;
      if (t.glyph) t.svg.style.strokeWidth = (1 + (w - 100) / 800 * 2.6).toFixed(2);
      else t.el.style.fontWeight = w;
    });
  }

  // ---- the brush
  var brush = { x: 0, y: 0, on: false, sig: 0, speed: 0 }, lastMove = { x: 0, y: 0, t: 0 }, kb = false;
  function target(t) {
    if (!brush.on) return t.rest;
    var dx = t.cx - brush.x, dy = (t.cy - brush.y) * 1.25, d2 = dx * dx + dy * dy, s = brush.sig, g = Math.exp(-d2 / (2 * s * s));
    // a thin "pressure ring" just outside the front, lighter than rest, so the heavy core stands out
    var rr = Math.sqrt(d2) - 2.3 * s, h = Math.exp(-rr * rr / (2 * .35 * s * .35 * s * 4));
    return Math.max(100, t.rest + (900 - t.rest) * g - (t.rest - 100) * h * .95);
  }
  var running = false;
  function wake() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function loop() {
    var W = wall.clientWidth || 1;
    brush.speed *= .9;
    var base = Math.max(70, W * .08), want = base + Math.min(brush.speed * 8, W * .1);
    brush.sig += (want - brush.sig) * .15;
    var busy = false;
    toks.forEach(function (t) {
      var tg = target(t), d = tg - t.cur;
      if (reduce) t.cur = tg; else t.cur += d * (d > 0 ? .22 : .045);
      if (Math.abs(tg - t.cur) > .6) busy = true;
    });
    render(false); if (isobars()) busy = true;
    if (busy || brush.speed > .3) requestAnimationFrame(loop); else running = false;
  }
  // faint isobars around the brush, like a pressure map, eased toward it
  var iso = document.getElementById('iso'), isoP = [].slice.call(iso.querySelectorAll('path')), ib = { x: 0, y: 0, s: 0, o: 0 };
  function ringPath(r, k) {
    var d = '';
    for (var a = 0; a <= 64; a++) { var th = a / 64 * Math.PI * 2, rr = r * (1 + .07 * Math.sin(th * 3 + k) + .04 * Math.sin(th * 5 - k * 2)); d += (a ? 'L' : 'M') + (Math.cos(th) * rr).toFixed(1) + ' ' + (Math.sin(th) * rr * .8).toFixed(1); }
    return d + 'Z';
  }
  function isobars() {
    var e = reduce ? 1 : .14;
    ib.x += (brush.x - ib.x) * e; ib.y += (brush.y - ib.y) * e; ib.s += (brush.sig - ib.s) * e; ib.o += ((brush.on ? 1 : 0) - ib.o) * (reduce ? 1 : .08);
    iso.style.opacity = ib.o.toFixed(3);
    iso.firstChild.setAttribute('transform', 'translate(' + (ib.x + wall.offsetLeft).toFixed(1) + ' ' + (ib.y + wall.offsetTop).toFixed(1) + ')');
    if (Math.abs(ib.s - (ib.drawn || 0)) > 1.5) { ib.drawn = ib.s; isoP.forEach(function (p, i) { p.setAttribute('d', ringPath(ib.s * (1.1 + i * .95), i * 1.7)); }); }
    if (Math.abs(brush.x - ib.x) > .5 || Math.abs(brush.y - ib.y) > .5 || Math.abs((brush.on ? 1 : 0) - ib.o) > .01) return true;
    return false;
  }
  function nearest() {
    var best = null, bd = 1e9;
    toks.forEach(function (t) { if (t.glyph) return; var d = Math.hypot(t.cx - brush.x, (t.cy - brush.y) * 1.4); if (d < bd) { bd = d; best = t; } });
    return best;
  }
  function readout() {
    if (!brush.on) { lw.textContent = '· · ·'; lm.textContent = 'Point at the wall'; lw.style.removeProperty('--lc'); return; }
    var t = nearest(); if (!t) return;
    lw.textContent = t.w; lw.style.setProperty('--lc', 'var(--' + t.fam + ')');
    lm.textContent = LANG[t.lang][0] + ' for ' + (t.fam === 'cloud' ? 'cloud' : t.fam) + ' · over ' + LANG[t.lang][1];
  }
  function setBrush(x, y, fromKeys) {
    var now = performance.now(), dt = Math.max(8, now - lastMove.t);
    if (brush.on) brush.speed = Math.max(brush.speed, Math.hypot(x - lastMove.x, y - lastMove.y) / dt * 16);
    lastMove = { x: x, y: y, t: now };
    brush.x = x; brush.y = y;
    if (!brush.on) { brush.on = true; brush.sig = Math.max(70, wall.clientWidth * .08); }
    kb = !!fromKeys; kbEl.classList.toggle('on', kb);
    if (kb) kbEl.style.transform = 'translate(' + (x + wall.offsetLeft) + 'px,' + (y + wall.offsetTop) + 'px)';
    readout(); wake();
  }
  function local(e) { var r = wall.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; }
  box.addEventListener('pointermove', function (e) {
    if (!fitted) return;
    var p = local(e);
    if (p[0] < -20 || p[1] < -20 || p[0] > p[2].width + 20 || p[1] > p[2].height + 20) { leave(); return; }
    setBrush(p[0], p[1], false);
  });
  function leave() { if (!brush.on || kb) return; brush.on = false; readout(); wake(); }
  box.addEventListener('pointerleave', leave);
  box.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { var p = local(e); setBrush(p[0], p[1], false); } });
  box.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') { save(); setTimeout(leave, 30); } });
  box.addEventListener('click', function (e) { if (e.pointerType && e.pointerType !== 'mouse') return; save(e); });

  // keys: arrows walk an invisible brush across the rows; Enter keeps a card
  addEventListener('keydown', function (e) {
    if (!fitted) return;
    var W = wall.clientWidth, H = wall.clientHeight, sx = W / 9, sy = H / 6;
    var x = brush.on ? brush.x : W / 2, y = brush.on ? brush.y : H / 2;
    if (e.key === 'ArrowRight') x += sx; else if (e.key === 'ArrowLeft') x -= sx;
    else if (e.key === 'ArrowDown') y += sy; else if (e.key === 'ArrowUp') y -= sy;
    else if (e.key === 'Enter' || e.key === ' ') { if (brush.on) { e.preventDefault(); save(); } return; }
    else if (e.key === 'Escape') { kb = false; kbEl.classList.remove('on'); brush.on = false; readout(); wake(); return; }
    else return;
    e.preventDefault();
    setBrush(Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y)), true);
  });

  // ---- a click keeps the pattern as a forecast card
  var saved = 0;
  function save(e) {
    if (!fitted || !brush.on) return;
    saved++;
    // the front: the heaviest family near the brush, the place from the heaviest word's language
    var sum = {}, heavy = null;
    toks.forEach(function (t) { var w = Math.max(t.cur, target(t)); if (t.glyph) return; sum[t.fam] = (sum[t.fam] || 0) + Math.max(0, w - 500); if (!heavy || w > Math.max(heavy.cur, target(heavy))) heavy = t; });
    var famTop = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; })[0] || heavy.fam;
    var second = Object.keys(sum).sort(function (a, b) { return sum[b] - sum[a]; })[1];
    var near = nearest() || heavy, place = LANG[near.lang][1];
    var strong = FAM[famTop].say[0], mild = second && sum[second] > 0 ? FAM[second].say[1].toLowerCase() + ' nearby' : 'light elsewhere';
    // a tiny map of the wall: one bar per token, as thick as its weight right now
    var W = wall.clientWidth, H = wall.clientHeight, mw = 64, mh = 48, sx = (mw - 8) / W, sy = (mh - 8) / H, bars = '';
    toks.forEach(function (t) {
      var w = Math.max(t.cur, target(t)), th = .5 + (w - 100) / 800 * 2.8, len = t.glyph ? 2 : Math.max(2.4, t.bw * sx * .86);
      bars += '<rect x="' + (4 + t.cx * sx - len / 2).toFixed(1) + '" y="' + (4 + t.cy * sy - th / 2).toFixed(1) + '" width="' + len.toFixed(1) + '" height="' + th.toFixed(1) + '" rx="' + (th / 2).toFixed(1) + '" fill="var(--' + t.fam + ')"/>';
    });
    var c = document.createElement('div'); c.className = 'fc'; c.style.setProperty('--lc', 'var(--' + famTop + ')');
    c.innerHTML = '<svg viewBox="0 0 ' + mw + ' ' + mh + '" aria-hidden="true">' + bars + '</svg><div class="t"><span class="n">Front ' + (saved < 10 ? '0' : '') + saved + '</span><strong><i>' + strong + '</i> over ' + place + '</strong><span class="l">' + mild.charAt(0).toUpperCase() + mild.slice(1) + '</span></div>';
    if (empty.parentNode) empty.remove();
    strip.insertBefore(c, strip.firstChild);
    while (strip.children.length > 4) strip.lastChild.remove();
    // a ring from the click point, and a quick flash as the pattern is kept
    if (!reduce) {
      var r = document.createElement('div'); r.className = 'ring';
      r.style.left = (brush.x + wall.offsetLeft) + 'px'; r.style.top = (brush.y + wall.offsetTop) + 'px';
      box.appendChild(r); setTimeout(function () { r.remove(); }, 800);
      var f = document.getElementById('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    }
  }

  DEMO.fonts(['100 60px "' + FONT + '"', '900 60px "' + FONT + '"', '500 12px "Space Grotesk"']).then(fit);
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 120); });
  render(true);
})();
