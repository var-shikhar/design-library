// Ink rise: a night radio station's slogan set as one huge serif headline in near-black ink. Scroll and colour
// soaks up through the letters like ink wicking up paper: each glyph fills from the bottom at its own pace, letter by
// letter in reading order, with a wavy wet edge, a darker rim where the pigment pools, thin capillary threads
// running ahead and a damp tint just above. Scroll back and it drains. Point at a word and a blot of extra colour
// blooms inside it. The dial at the top tunes toward the station as the colour climbs, the ring badge turns with the
// scroll, and when the last letter is full the On Air lamp lights. Our own code and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fx'), g = cv.getContext('2d');
  var col = document.createElement('canvas'), cg = col.getContext('2d');
  var mask = document.createElement('canvas'), mg = mask.getContext('2d');
  var S = DEMO.vscroll({ max: 1, wheel: .00048, touch: .0016, ease: reduce ? 1 : .08 });
  var INK = T ? T.fg : '#16130f', ACC = T ? T.acc : '#e8401c', BG = T ? T.bg : '#f4eee3';
  var FONT = T ? T.font : 'Instrument Serif', WEIGHT = FONT === 'Instrument Serif' ? '400' : (FONT === 'Syne' ? '800' : '600');
  var LINES = ['Late shows', 'for the ones', 'still awake.'];
  var ticks = document.getElementById('ticks'), needle = document.getElementById('needle'), air = document.getElementById('air');
  var freqNow = document.getElementById('freqNow'), ring = document.getElementById('ring');

  function hex(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mixc(a, b, t, al) { var A = hex(a), B = hex(b); var v = A.map(function (x, i) { return Math.round(x + (B[i] - x) * t); }); return al == null ? 'rgb(' + v.join(',') + ')' : 'rgba(' + v.join(',') + ',' + al + ')'; }
  var DEEP = mixc(ACC, '#000000', .22), LIGHT = mixc(ACC, '#ffffff', .32), RIM = mixc(ACC, '#000000', .45);

  // ---- the dial: ticks from 88 to 108, the needle tunes from 88.0 to 98.4 as the colour rises
  (function () {
    for (var f = 88; f <= 108; f += .5) {
      var i = document.createElement('i'), x = (f - 88) / 20 * 100; i.style.left = x + '%';
      if (f % 2 === 0) { i.className = 'm'; var e = document.createElement('em'); e.textContent = f; e.style.left = x + '%'; ticks.appendChild(e); }
      ticks.appendChild(i);
    }
  })();
  // paper grain, made once here
  (function () {
    var n = document.createElement('canvas'); n.width = n.height = 160; var x = n.getContext('2d'), d = x.createImageData(160, 160);
    var s = 7; function r() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var k = 0; k < d.data.length; k += 4) { var v = r(); d.data[k] = d.data[k + 1] = d.data[k + 2] = v > .5 ? 255 : 0; d.data[k + 3] = Math.round(r() * 14); }
    x.putImageData(d, 0, 0); document.body.style.backgroundImage = 'url(' + n.toDataURL() + ')';
  })();

  // ---- layout: every glyph gets its own box, a start time in reading order, a pace and a wobble
  var W = 0, H = 0, size = 0, glyphs = [], words = [], lineBase = [], X0 = 0, grain = null;
  function rnd(i, k) { var v = Math.sin(i * 91.7 + k * 47.3) * 24634.6345; return v - Math.floor(v); }
  function font() { return WEIGHT + ' ' + size + 'px "' + FONT + '"'; }
  function resize() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    col.width = mask.width = cv.width; col.height = mask.height = cv.height; cg.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    X0 = Math.max(18, W * .035);
    var availW = W - X0 - Math.max(18, W * .04), top = H * .17, bot = H * .74;
    size = 200; g.font = font();
    var IND = [0, .9, .35];
    var widest = Math.max.apply(null, LINES.map(function (l, i) { return g.measureText(l).width + IND[i] * 200; }));
    size = Math.min(availW / widest * 200, (bot - top) / (LINES.length * .9));
    g.font = font();
    var lh = size * .9, total = lh * LINES.length;
    glyphs = []; words = []; lineBase = [];
    var gi = 0, count = LINES.join('').replace(/ /g, '').length;
    LINES.forEach(function (line, li) {
      var base = top + (bot - top - total) / 2 + lh * (li + .78);
      lineBase.push(base);
      var x = X0 + IND[li] * size, wd = null;
      for (var c = 0; c < line.length; c++) {
        var ch = line[c], w = g.measureText(line.slice(0, c + 1)).width - g.measureText(line.slice(0, c)).width;
        if (ch === ' ') { wd = null; x += w; continue; }
        var gl = { ch: ch, x: x, w: w, base: base, top: base - size * .8, bot: base + size * .2, d: gi / count * .62, sp: .82 + rnd(gi, 1) * .36, ph: rnd(gi, 2) * 6.28, lv: 0, extra: 0 };
        gl.fingers = []; for (var f = 0; f < 4; f++) gl.fingers.push([rnd(gi, 3 + f), .35 + rnd(gi, 9 + f) * .65, 1.2 + rnd(gi, 15 + f) * 1.8]);
        if (!wd) { wd = { glyphs: [], bloom: 0, line: li }; words.push(wd); }
        wd.glyphs.push(gl); glyphs.push(gl); x += w; gi++;
      }
    });
    words.forEach(function (w) { var a = w.glyphs[0], b = w.glyphs[w.glyphs.length - 1]; w.x0 = a.x; w.x1 = b.x + b.w; w.top = a.top; w.bot = a.bot; });
    // pigment granulation, laid over the colour
    var p = document.createElement('canvas'); p.width = p.height = 96; var px = p.getContext('2d');
    for (var k = 0; k < 900; k++) { px.fillStyle = 'rgba(70,10,0,' + (rnd(k, 31) * .22).toFixed(3) + ')'; px.fillRect(rnd(k, 32) * 96, rnd(k, 33) * 96, 1 + rnd(k, 34) * 1.6, 1 + rnd(k, 35) * 1.6); }
    grain = cg.createPattern(p, 'repeat');
    // the letters as one mask, so the colour can be kept inside them in a single step
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mask.width, mask.height); mg.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    mg.font = font(); mg.fillStyle = '#000'; mg.textBaseline = 'alphabetic';
    glyphs.forEach(function (gl) { mg.fillText(gl.ch, gl.x, gl.base); });
    sig = '';
  }

  // ---- input: which word the pointer is over, and the soft pointer position for the bloom
  var over = -1, mouseIn = false, bx = 0, by = 0;
  addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') mouseIn = true; });
  document.documentElement.addEventListener('pointerleave', function () { mouseIn = false; });
  addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') { mouseIn = true; } });
  function wordAt(x, y) {
    x -= cv.getBoundingClientRect().left;
    for (var i = 0; i < words.length; i++) { var w = words[i]; if (x > w.x0 - 6 && x < w.x1 + 6 && y > w.top && y < w.bot) return i; }
    return -1;
  }

  function easeIO(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function edge(gl, x, front, amp, t) { return front + amp * (Math.sin(x * .045 + gl.ph + t * 7) * .6 + Math.sin(x * .11 - gl.ph * 1.7 + t * 4) * .3 + Math.sin(x * .31 + gl.ph * 3) * .1); }
  function drawColour(p, t) {
    cg.clearRect(0, 0, W, H);
    glyphs.forEach(function (gl) {
      var L = Math.max(0, Math.min(1, (p - gl.d) / .38 * gl.sp));
      L = Math.min(1, easeIO(L) + gl.extra); gl.lv = L;
      if (L <= 0) return;
      var h = gl.bot - gl.top, front = gl.bot - L * (h + size * .08), amp = size * .035 * Math.sin(Math.PI * Math.min(1, L * 1.1)) + size * .004;
      var x0 = gl.x - 1.5, x1 = gl.x + gl.w + 1.5, n = Math.max(6, Math.ceil((x1 - x0) / 5)), k, x;
      // the ink just above the front already takes on the colour, fading up into plain ink
      var rise = size * .11 * Math.sin(Math.PI * Math.min(1, L * 1.15)), dg = cg.createLinearGradient(0, front + amp, 0, front - amp - rise);
      dg.addColorStop(0, mixc(ACC, INK, .45, .85)); dg.addColorStop(1, mixc(ACC, INK, .7, 0));
      cg.fillStyle = dg; cg.beginPath(); cg.moveTo(x0, gl.bot + 4);
      for (k = 0; k <= n; k++) { x = x0 + (x1 - x0) * k / n; cg.lineTo(x, edge(gl, x, front, amp, t) - rise); }
      cg.lineTo(x1, gl.bot + 4); cg.closePath(); cg.fill();
      // the colour body: deep at the bottom, lighter toward the wet edge
      var gr = cg.createLinearGradient(0, gl.bot, 0, Math.min(gl.bot - 1, front));
      gr.addColorStop(0, DEEP); gr.addColorStop(.7, ACC); gr.addColorStop(1, LIGHT);
      cg.fillStyle = gr; cg.beginPath(); cg.moveTo(x0, gl.bot + 4);
      var pts = [];
      for (k = 0; k <= n; k++) { x = x0 + (x1 - x0) * k / n; var y = edge(gl, x, front, amp, t); pts.push([x, y]); cg.lineTo(x, y); }
      cg.lineTo(x1, gl.bot + 4); cg.closePath(); cg.fill();
      // the darker rim where pigment pools at the edge
      if (L < 1) {
        cg.strokeStyle = RIM; cg.globalAlpha = .55; cg.lineWidth = Math.max(1.5, size * .014); cg.beginPath();
        pts.forEach(function (q, i) { i ? cg.lineTo(q[0], q[1] + cg.lineWidth * .4) : cg.moveTo(q[0], q[1] + cg.lineWidth * .4); }); cg.stroke(); cg.globalAlpha = 1;
        // capillary threads running ahead of the edge
        cg.strokeStyle = mixc(ACC, '#ffffff', .25, .9); cg.lineCap = 'round';
        gl.fingers.forEach(function (f) {
          var fx = x0 + (x1 - x0) * f[0], fy = edge(gl, fx, front, amp, t), len = size * .1 * f[1] * Math.sin(Math.PI * Math.min(1, L * 1.05));
          if (len < 1) return; cg.lineWidth = f[2]; cg.beginPath(); cg.moveTo(fx, fy + 2); cg.quadraticCurveTo(fx + len * .25, fy - len * .5, fx - len * .1, fy - len); cg.stroke();
        });
      }
    });
    // blooms: a blot of extra colour inside the word under the pointer
    words.forEach(function (w) {
      if (w.bloom <= .01) return;
      var r = size * .55 * w.bloom, cx = Math.max(w.x0, Math.min(w.x1, w.bx)), cy = (w.top + w.bot) / 2 + size * .08;
      var gb = cg.createRadialGradient(cx, cy, r * .1, cx, cy, r);
      gb.addColorStop(0, mixc(ACC, '#ffffff', .5)); gb.addColorStop(.45, LIGHT); gb.addColorStop(.7, ACC); gb.addColorStop(.86, RIM); gb.addColorStop(1, mixc(ACC, '#000000', .45, 0));
      cg.fillStyle = gb; cg.beginPath();
      for (var k = 0; k <= 40; k++) { var a = k / 40 * 6.283, rr = r * (1 + .08 * Math.sin(a * 5 + w.x0) + .05 * Math.sin(a * 11 + w.x1)); k ? cg.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : cg.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      cg.closePath(); cg.fill();
    });
    cg.globalCompositeOperation = 'source-atop'; cg.fillStyle = grain; cg.fillRect(0, 0, W, H);
    // keep the colour only inside the letters
    cg.globalCompositeOperation = 'destination-in'; cg.drawImage(mask, 0, 0, W, H);
    cg.globalCompositeOperation = 'source-over';
  }

  var last = performance.now(), sig = '', wasFull = false;
  function frame(now) {
    var dt = Math.min(50, now - last); last = now;
    var p = Math.max(0, Math.min(1, S.progress())), t = DEMO.time() / 1000 * (reduce ? 0 : 1) * .35 + p * 1.2;
    over = mouseIn ? wordAt(DEMO.pointer.x, DEMO.pointer.y) : -1;
    var k = reduce ? 1 : Math.min(1, dt / 260);
    words.forEach(function (w, i) {
      var on = i === over ? 1 : 0;
      w.bloom += (on - w.bloom) * k; if (Math.abs(w.bloom - on) < .003) w.bloom = on;
      if (on) w.bx = w.bx == null ? DEMO.pointer.x - cv.getBoundingClientRect().left : w.bx + (DEMO.pointer.x - cv.getBoundingClientRect().left - w.bx) * k;
      w.glyphs.forEach(function (gl) { gl.extra = w.bloom * .22; });
    });
    // the dial, the ring badge and the lamp follow the scroll
    var f = 88 + p * 10.4; needle.style.left = ((f - 88) / 20 * 100) + '%';
    var ft = 'FM ' + f.toFixed(1); if (freqNow.textContent !== ft) freqNow.textContent = ft;
    ring.style.transform = 'rotate(' + (S.cur * 540).toFixed(2) + 'deg)';
    var full = glyphs.length && glyphs.every(function (gl) { return gl.lv >= 1; });
    if (full !== wasFull) { air.classList.toggle('on', full); wasFull = full; }
    var ns = p.toFixed(4) + '|' + t.toFixed(3) + '|' + words.map(function (w) { return w.bloom.toFixed(3) + (w.bloom ? ',' + Math.round(w.bx) : ''); }).join(',');
    if (ns !== sig) {
      sig = ns;
      drawColour(p, t);
      g.clearRect(0, 0, W, H);
      // ruled baselines, like lines on a page
      g.strokeStyle = mixc(INK, BG, .82); g.lineWidth = 1;
      lineBase.forEach(function (b) { g.beginPath(); g.moveTo(0, b + size * .04); g.lineTo(W, b + size * .04); g.stroke(); });
      g.font = font(); g.fillStyle = INK; g.textBaseline = 'alphabetic';
      glyphs.forEach(function (gl) { g.fillText(gl.ch, gl.x, gl.base); });
      g.drawImage(col, 0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  DEMO.fonts(['400 100px "Instrument Serif"', 'italic 400 24px "Instrument Serif"', WEIGHT + ' 100px "' + FONT + '"', '500 12px "Space Grotesk"']).then(function () { resize(); requestAnimationFrame(frame); });
})();
