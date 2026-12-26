// Fortune ring: a tea house page split in two. On the left, a painted still life (a tea tin and a cup on a warm
// colour block); on the right, a cup of tea seen from above inside a thin circle, with one sentence written round
// it and a ring of small ornaments outside that. Press "Steep again" (or tap the cup): the sentence unwinds
// anticlockwise letter by letter, the tea swirls once, and a new sentence writes itself clockwise with a new
// ornament family, a new blend name and a new colour on both halves. Drag the ring (or scroll) to spin it with
// momentum. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('ring'), cv = document.getElementById('still'), g = cv.getContext('2d');
  var btn = document.getElementById('again'), numEl = document.getElementById('num'), blendEl = document.getElementById('blend'), tinEl = document.getElementById('tin');
  var dark = !!(T && T.mode === 'dark');

  // ---- colour helpers
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  var WHITE = [255, 250, 242], BLACK = [16, 12, 10];

  // ---- the blends: every name and sentence is our own. b = the bold word.
  var CUPS = [
    { name: 'Ember oolong', brew: '3 min · 90°', block: '#b8532d', tea: '#c07a35', s: 'you are allowed to slow down; the kettle can wait', b: 'slow', glyph: 'leaf' },
    { name: 'Yuzu sencha', brew: '2 min · 75°', block: '#6c8a2c', tea: '#b9b04c', s: 'today tastes like a fresh start, so take a sip of it', b: 'fresh', glyph: 'steam' },
    { name: 'Night jasmine', brew: '4 min · 85°', block: '#2f3f73', tea: '#d3ae58', s: 'the quiet part of the day belongs to you alone', b: 'quiet', glyph: 'moon' },
    { name: 'Rooibos hearth', brew: '6 min · 100°', block: '#9e2f2a', tea: '#a3442b', s: 'small rituals hold up big days, one cup at a time', b: 'rituals', glyph: 'dots' },
    { name: 'Mint cloud', brew: '5 min · 95°', block: '#2f7d68', tea: '#a9b66a', s: 'breathe in the steam and let the rest go cold', b: 'steam', glyph: 'spark' },
    { name: 'Honey chai', brew: '5 min · 100°', block: '#b0752a', tea: '#b17742', s: 'you are warmer than the weather says you are', b: 'warmer', glyph: 'bloom' },
    { name: 'Rose black', brew: '3 min · 95°', block: '#a3405f', tea: '#7e3a28', s: 'good things steep slowly, and so do good people', b: 'steep', glyph: 'wave' },
    { name: 'Smoke & pine', brew: '4 min · 95°', block: '#3e5a46', tea: '#8a6232', s: 'pour another one; tomorrow is a whole new leaf', b: 'leaf', glyph: 'drop' },
  ];
  var TACC = T ? hex(T.acc) : null;
  CUPS.forEach(function (c) {
    var bl = hex(c.block), te = hex(c.tea);
    if (T) { bl = mix(bl, TACC, .4); if (dark) bl = mix(bl, BLACK, .25); te = mix(te, TACC, .2); }
    c.B = bl; c.TE = te; c.A = T ? TACC : bl;
  });
  var INK = hex(T ? T.fg : '#211a15'), PAPER = hex(T ? T.bg : '#fbf7ef');

  // ---- ornament families, drawn about (0,0), roughly 28 units across
  var GLYPH = {
    leaf: '<path d="M0,-15C10,-8 10,8 0,15C-10,8 -10,-8 0,-15Z"/><path d="M0,-12V12" fill="none" stroke="var(--paper)" stroke-width="1.6"/>',
    steam: '<path d="M-3,14C-13,5 7,-1 -2,-8C-6,-11 -3,-16 4,-15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    moon: '<path d="M5,-13A13,13 0 1,0 5,13A10,10 0 1,1 5,-13Z"/>',
    dots: '<circle cx="0" cy="-8" r="3.6"/><circle cx="-7" cy="5" r="3.6"/><circle cx="7" cy="5" r="3.6"/>',
    spark: '<path d="M0,-14Q2,-2 14,0Q2,2 0,14Q-2,2 -14,0Q-2,-2 0,-14Z"/>',
    bloom: '<circle cx="0" cy="-8" r="5.2"/><circle cx="7.6" cy="-2.5" r="5.2"/><circle cx="4.7" cy="6.5" r="5.2"/><circle cx="-4.7" cy="6.5" r="5.2"/><circle cx="-7.6" cy="-2.5" r="5.2"/><circle r="3.4" fill="var(--paper)"/>',
    wave: '<path d="M-15,3q3.75,-9 7.5,0t7.5,0t7.5,0t7.5,0" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    drop: '<path d="M0,-15C6,-5 10,1 10,5A10,10 0 0,1 -10,5C-10,1 -6,-5 0,-15Z"/>',
  };

  // ---- build the SVG: saucer, cup, tea, thin circle, the sentence ring and the ornament ring
  var RT = 322, RG = 412, NG = 34;
  svg.style.setProperty('--paper', rgb(PAPER));
  svg.innerHTML =
    '<defs>' +
    '<radialGradient id="teaG" cx="42%" cy="38%" r="70%"><stop id="t0" offset="0"/><stop id="t1" offset=".62"/><stop id="t2" offset="1"/></radialGradient>' +
    '<radialGradient id="cupG" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#e9dfd0"/></radialGradient>' +
    '<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>' +
    '<path id="tp" d="M0,-' + RT + 'A' + RT + ',' + RT + ' 0 1,1 0,' + RT + 'A' + RT + ',' + RT + ' 0 1,1 0,-' + RT + '"/>' +
    '</defs>' +
    '<circle cx="22" cy="30" r="236" fill="rgba(40,22,10,.22)" filter="url(#soft)"/>' +
    '<circle r="240" fill="' + rgb(mix(PAPER, dark ? WHITE : [226, 214, 196], dark ? .12 : .55)) + '"/>' +
    '<circle r="196" fill="none" stroke="rgba(60,40,20,.16)" stroke-width="2"/>' +
    '<g id="spoon" transform="rotate(208) translate(0,-212)"><ellipse cx="0" cy="0" rx="15" ry="23" fill="#d8d2c8" stroke="rgba(60,40,20,.28)" stroke-width="1.5"/><path d="M0,22 L0,96" stroke="#cfc8bd" stroke-width="7" stroke-linecap="round"/></g>' +
    '<g transform="rotate(32)"><rect x="150" y="-24" width="86" height="48" rx="24" fill="url(#cupG)" stroke="rgba(60,40,20,.25)" stroke-width="1.5"/><rect x="178" y="-10" width="38" height="20" rx="10" fill="' + rgb(mix(PAPER, dark ? WHITE : [226, 214, 196], dark ? .12 : .55)) + '"/></g>' +
    '<circle cx="10" cy="14" r="176" fill="rgba(40,22,10,.18)" filter="url(#soft)"/>' +
    '<circle r="174" fill="url(#cupG)" stroke="rgba(60,40,20,.25)" stroke-width="1.5"/>' +
    '<circle r="153" fill="url(#teaG)"/>' +
    '<g id="swirl" style="mix-blend-mode:soft-light"></g>' +
    '<ellipse cx="-62" cy="-74" rx="58" ry="20" transform="rotate(-38 -62 -74)" fill="#fff" opacity=".22"/>' +
    '<circle r="153" fill="none" stroke="rgba(40,20,5,.28)" stroke-width="5"/>' +
    '<circle id="thin" r="296" fill="none" stroke-width="1.4"/>' +
    '<circle id="outer" r="458" fill="none" stroke-width="1" stroke-dasharray="2 9" opacity=".5"/>' +
    '<g id="spin"><text id="words"><textPath href="#tp" id="path"></textPath></text><g id="orn"></g></g>';
  var stops = [document.getElementById('t0'), document.getElementById('t1'), document.getElementById('t2')];
  var spinG = document.getElementById('spin'), textEl = document.getElementById('words'), pathEl = document.getElementById('path');
  var ornG = document.getElementById('orn'), swirlG = document.getElementById('swirl');
  document.getElementById('thin').setAttribute('stroke', rgb(INK));
  document.getElementById('outer').setAttribute('stroke', rgb(INK));
  svg.style.color = rgb(INK);
  textEl.setAttribute('font-family', T ? '"' + T.font + '", serif' : 'Fraunces, serif');
  textEl.setAttribute('font-size', T && T.font === 'Syne' ? '42' : '52');
  textEl.setAttribute('fill', rgb(INK));
  if (!T || T.font === 'Fraunces' || T.font === 'Instrument Serif') textEl.setAttribute('font-style', 'italic');

  // swirl: spiral strokes, foam specks and three leaves that ride the tea
  (function () {
    var h = '';
    for (var k = 0; k < 3; k++) {
      var d = '', a0 = k * 2.09;
      for (var i = 0; i <= 40; i++) { var t = i / 40, a = a0 + t * 4.2, r = 18 + t * 122; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); }
      h += '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + (5 - k) + '" stroke-linecap="round" opacity="' + (.55 - k * .1) + '"/>';
    }
    for (var j = 0; j < 22; j++) { var aa = j * 2.4, rr = 30 + (j * 37) % 110; h += '<circle cx="' + (Math.cos(aa) * rr).toFixed(1) + '" cy="' + (Math.sin(aa) * rr).toFixed(1) + '" r="' + (1.5 + (j % 3)) + '" fill="#fff" opacity=".5"/>'; }
    [[60, 40, 30], [-70, 30, 140], [10, -84, 250]].forEach(function (l) { h += '<path transform="translate(' + l[0] + ',' + l[1] + ') rotate(' + l[2] + ')" d="M0,-13C8,-6 8,6 0,13C-8,6 -8,-6 0,-13Z" fill="#2c2a12" opacity=".75"/>'; });
    swirlG.innerHTML = h;
  })();

  // ---- state
  var idx = 0, from = 0, tl = -1, rot = 0, vel = 0, animRot = 0, swirlRot = 0, swirlBase = 0;
  var cur = { B: CUPS[0].B, TE: CUPS[0].TE, A: CUPS[0].A };
  var letters = [], glyphs = [], drag = null, dirty = true, stillDirty = true;
  var light = { x: .3, y: .3, tx: .3, ty: .3 };

  function setSentence(c) {
    pathEl.textContent = ''; letters = [];
    var words = c.s.split(' ');
    words.forEach(function (w, wi) {
      var bold = w.replace(/[^a-z]/gi, '') === c.b;
      (w + (wi < words.length - 1 ? ' ' : '   ')).split('').forEach(function (ch) {
        var ts = document.createElementNS(NS, 'tspan'); ts.textContent = ch;
        if (bold && /[a-z]/i.test(ch)) { ts.setAttribute('font-weight', '700'); ts.setAttribute('font-style', 'normal'); ts.setAttribute('data-b', '1'); }
        pathEl.appendChild(ts); letters.push(ts);
      });
    });
    // spread the letters so the sentence goes once round the circle
    textEl.style.letterSpacing = '0px';
    var len = textEl.getComputedTextLength(), C = 2 * Math.PI * RT * .992;
    textEl.style.letterSpacing = Math.max(-2, (C - len) / letters.length).toFixed(2) + 'px';
  }
  function setGlyphs(c) {
    ornG.innerHTML = ''; glyphs = [];
    for (var i = 0; i < NG; i++) {
      var gg = document.createElementNS(NS, 'g'), a = i / NG * 360;
      gg.innerHTML = GLYPH[c.glyph]; gg.setAttribute('data-a', a);
      if (i % 3 === 0) gg.setAttribute('data-acc', '1');
      ornG.appendChild(gg); glyphs.push(gg);
    }
  }
  function placeGlyph(gg, s) {
    gg.setAttribute('transform', 'rotate(' + gg.getAttribute('data-a') + ') translate(0,-' + RG + ') scale(' + s.toFixed(3) + ')');
  }

  // ---- the painted still life on the left
  var W = 0, H = 0, grain = null;
  function makeGrain() {
    grain = document.createElement('canvas'); grain.width = grain.height = 160;
    var gc = grain.getContext('2d'), im = gc.createImageData(160, 160);
    for (var i = 0; i < im.data.length; i += 4) { var v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 15; }
    gc.putImageData(im, 0, 0);
  }
  function resize() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; stillDirty = true;
  }
  function drawStill() {
    var B = cur.B, TE = cur.TE, m = Math.min(W, H * 1.05);
    var lx = light.x, ly = light.y;
    g.clearRect(0, 0, W, H);
    g.fillStyle = rgb(B); g.fillRect(0, 0, W, H);
    // a big soft disc behind, like a low sun on the wall
    var dx = W * (.58 + (lx - .5) * .04), dy = H * (.36 + (ly - .5) * .03), dr = m * .42;
    var dg = g.createRadialGradient(dx - dr * .3, dy - dr * .3, dr * .1, dx, dy, dr);
    dg.addColorStop(0, rgb(mix(B, WHITE, .34))); dg.addColorStop(1, rgb(mix(B, WHITE, .16)));
    g.fillStyle = dg; g.beginPath(); g.arc(dx, dy, dr, 0, 7); g.fill();
    // table
    var ty = H * .7;
    g.fillStyle = rgb(mix(B, BLACK, .26)); g.fillRect(0, ty, W, H - ty);
    g.fillStyle = rgb(mix(B, WHITE, .1)); g.fillRect(0, ty, W, 2);
    var cx = W * .36, base = H * .8, tw = m * .27, th = tw * 1.38;
    // shadows
    g.fillStyle = 'rgba(20,10,5,.28)';
    g.beginPath(); g.ellipse(cx + tw * .32 - (lx - .5) * tw * .5, base + 4, tw * .74, tw * .11, 0, 0, 7); g.fill();
    // tin body: a cylinder shaded across
    var x0 = cx - tw / 2, y0 = base - th;
    var bg = g.createLinearGradient(x0, 0, x0 + tw, 0), hl = Math.max(.12, Math.min(.88, .22 + lx * .5));
    bg.addColorStop(0, '#b9ad9c'); bg.addColorStop(Math.max(0, hl - .18), '#efe6d6'); bg.addColorStop(hl, '#fffaf1'); bg.addColorStop(Math.min(1, hl + .2), '#e6dccb'); bg.addColorStop(1, '#9d9180');
    g.fillStyle = bg; g.fillRect(x0, y0, tw, th);
    g.beginPath(); g.ellipse(cx, base, tw / 2, tw * .1, 0, 0, Math.PI); g.fill();
    // label band
    var lb0 = y0 + th * .28, lbh = th * .5;
    var lg = g.createLinearGradient(x0, 0, x0 + tw, 0);
    lg.addColorStop(0, rgb(mix(B, BLACK, .5))); lg.addColorStop(hl, rgb(mix(B, WHITE, .12))); lg.addColorStop(1, rgb(mix(B, BLACK, .55)));
    g.fillStyle = lg; g.fillRect(x0, lb0, tw, lbh);
    g.strokeStyle = 'rgba(255,248,236,.55)'; g.lineWidth = 1; g.strokeRect(x0 + tw * .08, lb0 + lbh * .08, tw * .84, lbh * .84);
    g.fillStyle = '#fff6e8'; g.textAlign = 'center';
    g.font = '500 ' + Math.round(tw * .065) + 'px "Space Grotesk", sans-serif'; g.fillText('BLEND NO. 0' + (idxShown + 1), cx, lb0 + lbh * .26);
    var nm = CUPS[idxShown].name, fs = tw * .15; g.font = 'italic 400 ' + Math.round(fs) + 'px Fraunces, serif';
    while (g.measureText(nm).width > tw * .78 && fs > 8) { fs *= .92; g.font = 'italic 400 ' + Math.round(fs) + 'px Fraunces, serif'; }
    g.fillText(nm, cx, lb0 + lbh * .55);
    // a small sprig on the label
    g.strokeStyle = '#fff6e8'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(cx - tw * .14, lb0 + lbh * .78); g.quadraticCurveTo(cx, lb0 + lbh * .7, cx + tw * .14, lb0 + lbh * .78); g.stroke();
    for (var s = -2; s <= 2; s++) { var px = cx + s * tw * .06, py = lb0 + lbh * .745 - Math.abs(s) * -2; g.beginPath(); g.ellipse(px, py - 5, 3, 6, s * .3, 0, 7); g.fillStyle = '#fff6e8'; g.fill(); }
    // lid
    var lh = th * .17, lw = tw * 1.05;
    var lidg = g.createLinearGradient(cx - lw / 2, 0, cx + lw / 2, 0);
    lidg.addColorStop(0, rgb(mix(B, BLACK, .55))); lidg.addColorStop(hl, rgb(mix(B, WHITE, .3))); lidg.addColorStop(1, rgb(mix(B, BLACK, .6)));
    g.fillStyle = lidg; g.fillRect(cx - lw / 2, y0 - lh * .2, lw, lh);
    g.beginPath(); g.ellipse(cx, y0 + lh * .8, lw / 2, tw * .09, 0, 0, Math.PI); g.fill();
    g.fillStyle = rgb(mix(B, WHITE, .2)); g.beginPath(); g.ellipse(cx, y0 - lh * .2, lw / 2, tw * .1, 0, 0, 7); g.fill();
    g.fillStyle = rgb(mix(B, WHITE, .42)); g.beginPath(); g.ellipse(cx - lw * .08 + (lx - .5) * lw * .2, y0 - lh * .22, lw * .28, tw * .035, 0, 0, 7); g.fill();
    // the cup, side view, on a saucer
    var ux = W * .7, ub = H * .8, cw = m * .2;
    g.fillStyle = 'rgba(20,10,5,.26)'; g.beginPath(); g.ellipse(ux + cw * .18, ub + 6, cw * .95, cw * .12, 0, 0, 7); g.fill();
    g.fillStyle = '#efe7da'; g.beginPath(); g.ellipse(ux, ub, cw * .9, cw * .14, 0, 0, 7); g.fill();
    g.fillStyle = '#d9cfbf'; g.beginPath(); g.ellipse(ux, ub - 2, cw * .55, cw * .07, 0, 0, 7); g.fill();
    var top = ub - cw * .72;
    // handle
    g.strokeStyle = '#efe7da'; g.lineWidth = cw * .09; g.beginPath(); g.ellipse(ux + cw * .52, top + cw * .3, cw * .17, cw * .19, 0, -1.4, 1.6); g.stroke();
    var cg = g.createLinearGradient(ux - cw / 2, 0, ux + cw / 2, 0);
    cg.addColorStop(0, '#cbbfad'); cg.addColorStop(Math.max(0, Math.min(1, hl)), '#fffaf2'); cg.addColorStop(1, '#bcae9a');
    g.fillStyle = cg; g.beginPath(); g.moveTo(ux - cw / 2, top);
    g.bezierCurveTo(ux - cw / 2, top + cw * .55, ux - cw * .3, ub - cw * .06, ux, ub - cw * .06);
    g.bezierCurveTo(ux + cw * .3, ub - cw * .06, ux + cw / 2, top + cw * .55, ux + cw / 2, top); g.closePath(); g.fill();
    g.fillStyle = rgb(B); g.fillRect(ux - cw * .49, top + cw * .1, cw * .98, cw * .07);
    g.fillStyle = '#f7f0e4'; g.beginPath(); g.ellipse(ux, top, cw / 2, cw * .09, 0, 0, 7); g.fill();
    g.fillStyle = rgb(TE); g.beginPath(); g.ellipse(ux, top + 2, cw * .44, cw * .065, 0, 0, 7); g.fill();
    // steam, drawn still
    g.strokeStyle = 'rgba(255,250,240,.5)'; g.lineWidth = 2.2; g.lineCap = 'round';
    [-.12, .1].forEach(function (o, k) { var sx = ux + cw * o; g.beginPath(); g.moveTo(sx, top - 10); g.bezierCurveTo(sx - 14, top - 40, sx + 16, top - 62, sx + (k ? -4 : 6), top - 96 - k * 14); g.stroke(); });
    // loose leaves on the table
    [[.16, .86, .5], [.22, .9, -.7], [.53, .88, 1.1], [.86, .9, .2], [.9, .85, -1]].forEach(function (l) {
      g.save(); g.translate(W * l[0], H * l[1]); g.rotate(l[2]); g.fillStyle = rgb(mix(B, [40, 50, 20], .7));
      g.beginPath(); g.ellipse(0, 0, m * .018, m * .008, 0, 0, 7); g.fill(); g.restore();
    });
    // grain
    if (grain) { g.globalAlpha = 1; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); }
  }

  // ---- colours on the right (tea, accent)
  function applyColours() {
    var TE = cur.TE;
    stops[0].setAttribute('stop-color', rgb(mix(TE, WHITE, .38)));
    stops[1].setAttribute('stop-color', rgb(TE));
    stops[2].setAttribute('stop-color', rgb(mix(TE, BLACK, .3)));
    document.documentElement.style.setProperty('--acc', rgb(cur.A));
    letters.forEach(function (l) { if (l.getAttribute('data-b')) l.setAttribute('fill', rgb(cur.A)); });
    glyphs.forEach(function (gg) { gg.setAttribute('fill', gg.getAttribute('data-acc') ? rgb(cur.A) : rgb(INK)); gg.style.color = gg.getAttribute('data-acc') ? rgb(cur.A) : rgb(INK); });
  }
  var idxShown = 0;
  function showLabels(i) {
    var c = CUPS[i];
    numEl.firstChild.nodeValue = ('0' + (i + 1)).slice(-2);
    blendEl.innerHTML = c.name + '<br>' + c.brew;
    tinEl.textContent = 'Blend No. 0' + (i + 1) + ' · ' + c.name;
    idxShown = i;
  }

  // ---- steep again
  var DUR_OUT = 620, DUR_IN = 1150;
  function steep() {
    if (tl >= 0 && tl < DUR_OUT) return;
    from = idx; idx = (idx + 1) % CUPS.length;
    btn.querySelector('i').style.transform = 'rotate(' + (360 * (idx + (from > idx ? CUPS.length : 0))) + 'deg)';
    if (reduce) { setSentence(CUPS[idx]); setGlyphs(CUPS[idx]); cur = { B: CUPS[idx].B, TE: CUPS[idx].TE, A: CUPS[idx].A }; showLabels(idx); applyColours(); glyphs.forEach(function (gg) { placeGlyph(gg, 1); }); stillDirty = dirty = true; return; }
    tl = 0; t0 = performance.now(); swirlBase = swirlRot;
  }
  var t0 = 0, swapped = false;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function stepTimeline(now) {
    tl = now - t0;
    var n = letters.length;
    // colours blend across the whole press
    var kc = ease(clamp(tl / (DUR_OUT + DUR_IN * .7)));
    var A = CUPS[from], Bc = CUPS[idx];
    cur = { B: mix(A.B, Bc.B, kc), TE: mix(A.TE, Bc.TE, kc), A: mix(A.A, Bc.A, kc) };
    swirlRot = swirlBase + 360 * ease(clamp(tl / (DUR_OUT + DUR_IN)));
    if (tl < DUR_OUT) {
      var u = tl / DUR_OUT;
      animRot = -46 * ease(u);
      letters.forEach(function (l, i) { var st = (n - 1 - i) / n * .72; l.setAttribute('opacity', (1 - clamp((u - st) / .28)).toFixed(3)); });
      glyphs.forEach(function (gg, i) { var st = (NG - 1 - i) / NG * .7; placeGlyph(gg, 1 - ease(clamp((u - st) / .3))); });
      swapped = false;
    } else {
      if (!swapped) { swapped = true; setSentence(Bc); setGlyphs(Bc); showLabels(idx); letters.forEach(function (l) { l.setAttribute('opacity', 0); }); }
      var w = (tl - DUR_OUT) / DUR_IN;
      animRot = -46 * (1 - ease(clamp(w)));
      n = letters.length;
      letters.forEach(function (l, i) { var st = i / n * .78; l.setAttribute('opacity', clamp((w - st) / .2).toFixed(3)); });
      glyphs.forEach(function (gg, i) { var st = i / NG * .7, k = clamp((w - st) / .3); placeGlyph(gg, k <= 0 ? 0 : back(k)); });
      if (w >= 1) { tl = -1; animRot = 0; cur = { B: Bc.B, TE: Bc.TE, A: Bc.A }; }
    }
    applyColours(); stillDirty = true; dirty = true;
  }

  // ---- input: the button, the cup, dragging and scrolling the ring
  btn.addEventListener('click', function (e) { e.stopPropagation(); steep(); });
  function ringPoint(e) { var r = svg.getBoundingClientRect(); var s = 1000 / r.width; return { x: (e.clientX - r.left - r.width / 2) * s, y: (e.clientY - r.top - r.height / 2) * s }; }
  svg.addEventListener('pointerdown', function (e) {
    var p = ringPoint(e), d = Math.hypot(p.x, p.y);
    if (d < 180) { drag = { cup: true, x: e.clientX, y: e.clientY }; return; }
    if (d > 520) return;
    drag = { a: Math.atan2(p.y, p.x), last: performance.now(), moved: 0 };
    vel = 0; document.body.classList.add('grab'); svg.setPointerCapture(e.pointerId);
  });
  addEventListener('pointermove', function (e) {
    var rect = cv.getBoundingClientRect();
    light.tx = clamp((e.clientX - rect.left) / Math.max(1, rect.width)); light.ty = clamp((e.clientY - rect.top) / Math.max(1, rect.height));
    if (!drag || drag.cup) return;
    var p = ringPoint(e), a = Math.atan2(p.y, p.x), da = a - drag.a;
    if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    var deg = da * 180 / Math.PI; rot += deg; vel = vel * .5 + deg * .5; drag.a = a; dirty = true;
    swirlRot += deg * .35;
  });
  addEventListener('pointerup', function (e) {
    if (drag && drag.cup && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) steep();
    drag = null; document.body.classList.remove('grab');
  });
  addEventListener('wheel', function (e) { if (reduce) { rot += e.deltaY * .05; dirty = true; return; } vel = Math.max(-14, Math.min(14, vel + e.deltaY * .012)); }, { passive: true });
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') vel += 4; if (e.key === 'ArrowLeft') vel -= 4; });

  // ---- loop: it draws only while something is changing
  function frame(now) {
    if (tl >= 0) stepTimeline(now);
    if (!drag && Math.abs(vel) > .01) { rot += vel; swirlRot += vel * .35; vel *= .95; dirty = true; } else if (!drag) vel = 0;
    var lk = reduce ? 1 : .12;
    if (Math.abs(light.tx - light.x) + Math.abs(light.ty - light.y) > .0008) { light.x += (light.tx - light.x) * lk; light.y += (light.ty - light.y) * lk; stillDirty = true; }
    if (dirty) { spinG.setAttribute('transform', 'rotate(' + (rot + animRot).toFixed(2) + ')'); swirlG.setAttribute('transform', 'rotate(' + swirlRot.toFixed(2) + ')'); dirty = false; }
    if (stillDirty && W) { drawStill(); stillDirty = false; }
    requestAnimationFrame(frame);
  }

  makeGrain();
  addEventListener('resize', resize);
  DEMO.fonts(['400 40px Fraunces', 'italic 400 40px Fraunces', '700 40px Fraunces', '500 12px "Space Grotesk"', T ? '400 40px "' + T.font + '"' : '400 40px Fraunces', T ? '700 40px "' + T.font + '"' : '700 40px Fraunces']).then(function () {
    resize(); setSentence(CUPS[0]); setGlyphs(CUPS[0]); glyphs.forEach(function (gg) { placeGlyph(gg, 1); }); showLabels(0); applyColours();
    requestAnimationFrame(frame);
  });
})();
