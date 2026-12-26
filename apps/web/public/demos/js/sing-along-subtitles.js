// Sing-along subtitles: a made-up rooftop roller rink talks in karaoke lines over an old TV screen. A grainy dusk
// gradient with faint scan lines and soft colour orbs fills a round-cornered screen, with a big extruded,
// hand-lettered title in the middle. At the bottom sit two subtitle lines, English over Spanish. Scrolling is the
// tape: the English line fills word by word with a colour wipe tied exactly to the scroll, a ball hops from word to
// word above it, and once a line is full the pair swaps for the next one. Scroll back and the wipe unfills.
// Next and Previous (or the arrow keys) step a whole line. The orbs lean toward the pointer, the tape counter and
// a tracking band move with the scroll, and the mic button plays a short chime made in code when a line completes.
// Our own code, words and lettering; nothing moves until you scroll, point, click or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var LINES = [
    ['Lace up.', 'Átate los patines.'],
    ['Doors at nine.', 'Abrimos a las nueve.'],
    ['Disco on Fridays.', 'Disco los viernes.'],
    ['Bring a friend, take the stairs.', 'Trae a un amigo, sube por la escalera.'],
    ['See you up top.', 'Nos vemos arriba.'],
  ];
  var N = LINES.length, HOLD = .84;  // each line: the wipe runs over the first part of its scroll, then holds full
  var S = DEMO.vscroll({ max: N, wheel: .0007, touch: .0022, ease: reduce ? 1 : .09 });
  var tv = document.getElementById('tv'), cv = document.getElementById('scr'), g = cv.getContext('2d');
  var enBase = document.getElementById('enBase'), enFill = document.getElementById('enFill'), esEl = document.getElementById('es'), enP = document.getElementById('en');
  var ball = document.getElementById('ball'), mode = document.getElementById('mode'), clock = document.getElementById('clock'), lineN = document.getElementById('lineN');
  var micBtn = document.getElementById('mic'), micT = document.getElementById('micT');

  // ---- palette: dusk violet, magenta, tangerine and teal; a look turns the hues and keeps the screen glowing
  function hsl(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, gg = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (gg - b) / d + (gg < b ? 6 : 0) : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function col(hex, a) {
    var c = hsl(hex), h = c[0], s = c[1], l = c[2];
    if (T) { h = (h + T.hue + 360) % 360; s = Math.min(1, s * T.sat); if (T.mode === 'light') l = Math.min(.9, l + .06); }
    return 'hsla(' + h.toFixed(1) + ',' + (s * 100).toFixed(1) + '%,' + (l * 100).toFixed(1) + '%,' + (a == null ? 1 : a) + ')';
  }
  var SKY = ['#33205e', '#8e3f8f', '#ff7f50', '#ffb05c', '#1f8f8c'];
  var ORBS = [
    { x: .16, y: .3, r: .2, c: '#ffd36b', k: .1 }, { x: .82, y: .22, r: .17, c: '#ff5fa2', k: .16 },
    { x: .7, y: .7, r: .23, c: '#5fe0d0', k: .07 }, { x: .3, y: .78, r: .14, c: '#9d7bff', k: .2 }, { x: .5, y: .12, r: .1, c: '#ffffff', k: .26 },
  ];
  var TFONT = T ? T.font : 'Fraunces', TW = TFONT === 'Instrument Serif' ? '400' : (TFONT === 'Syne' ? '800' : '900');

  // ---- static layers made once per size: tape grain and the lettered title
  var W = 0, H = 0, dpr = 1, grain = document.createElement('canvas'), title = document.createElement('canvas');
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function makeGrain() {
    grain.width = 256; grain.height = 256; var x = grain.getContext('2d'), d = x.createImageData(256, 256), r = seeded(17);
    for (var k = 0; k < d.data.length; k += 4) { var v = r() * 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 26; }
    x.putImageData(d, 0, 0);
  }
  function star(x, cx, cy, r) { x.beginPath(); for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
  function makeTitle() {
    title.width = W * dpr; title.height = H * dpr;
    var x = title.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    var word = T ? T.words[0] : 'Skate Club', size = Math.min(W * .17, H * .26);
    x.font = 'italic ' + TW + ' ' + size + 'px "' + TFONT + '"';
    while (x.measureText(word).width > W * .74 && size > 20) { size *= .95; x.font = 'italic ' + TW + ' ' + size + 'px "' + TFONT + '"'; }
    var cx = W / 2, cy = H * .42, tw = x.measureText(word).width;
    x.save(); x.translate(cx, cy); x.rotate(-.07); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    // the extrusion: the word stacked down and to the right in a deep tone
    var depth = Math.max(6, size * .09);
    for (var i = depth; i > 0; i -= 1) { x.fillStyle = col(i > depth * .6 ? '#5a1a4a' : '#a8285e'); x.fillText(word, i * .7, i); }
    // a soft glow, then the face in a sunset gradient, a dark outline and a bright edge
    x.shadowColor = col('#ff6aa8', .75); x.shadowBlur = size * .35;
    var gr = x.createLinearGradient(0, -size * .75, 0, size * .1);
    gr.addColorStop(0, col('#fff3a8')); gr.addColorStop(.45, col('#ffb347')); gr.addColorStop(1, col('#ff3d8b'));
    x.fillStyle = gr; x.fillText(word, 0, 0); x.shadowBlur = 0;
    x.lineWidth = Math.max(2, size * .025); x.strokeStyle = '#24102f'; x.lineJoin = 'round'; x.strokeText(word, 0, 0);
    x.globalAlpha = .7; x.lineWidth = Math.max(1, size * .012); x.strokeStyle = '#fffbe8'; x.strokeText(word, -size * .012, -size * .016); x.globalAlpha = 1;
    // the swoosh under it with the tag on top
    var y0 = size * .26, L = tw * .52;
    x.beginPath(); x.moveTo(-L, y0 + size * .07); x.quadraticCurveTo(0, y0 - size * .2, L * 1.05, y0 - size * .03); x.quadraticCurveTo(-L * .1, y0 + size * .05, -L, y0 + size * .07);
    x.fillStyle = col('#ffe46b'); x.fill(); x.lineWidth = 2; x.strokeStyle = '#24102f'; x.stroke();
    x.font = '700 ' + Math.max(11, size * .13) + 'px "Space Grotesk"'; x.textAlign = 'right';
    var tag = (T ? T.words[1] || 'Up top' : 'Up top').toUpperCase(), tagW = x.measureText(tag).width + 18, tx = L * 1.02, ty = y0 + size * .2;
    x.fillStyle = '#24102f'; x.beginPath(); if (x.roundRect) x.roundRect(tx - tagW, ty - size * .14, tagW, size * .19, 6); else x.rect(tx - tagW, ty - size * .14, tagW, size * .19); x.fill();
    x.fillStyle = col('#5fe0d0'); x.fillText(tag, tx - 9, ty);
    x.restore();
    TITLE = { cx: cx, cy: cy, w: tw, size: size };
  }
  var TITLE = { cx: 0, cy: 0, w: 0, size: 0 };
  var STARS = [[-.58, -.62, .1], [.62, -.55, .07], [.5, .48, .06], [-.42, .52, .05], [.04, -.82, .05]];

  // ---- draw the screen: gradient sky, orbs that lean to the pointer, title, stars, grain and a tracking band
  var flash = 0, jitter = 0;
  function draw(p) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sky = g.createLinearGradient(0, 0, 0, H);
    SKY.forEach(function (c, i) { sky.addColorStop(i / (SKY.length - 1), col(c)); });
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    var r = tv.getBoundingClientRect(), mx = DEMO.pointer.sx - r.left, my = DEMO.pointer.sy - r.top;
    g.globalCompositeOperation = 'screen';
    ORBS.forEach(function (o, i) {
      var bx = o.x * W, by = o.y * H, k = reduce ? 0 : o.k, x = bx + (mx - bx) * k, y = by + (my - by) * k + Math.sin(p * 2.1 + i) * H * .015, rr = o.r * Math.min(W, H) * 1.4;
      var gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, col(o.c, .7)); gr.addColorStop(.45, col(o.c, .22)); gr.addColorStop(1, col(o.c, 0));
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    });
    g.globalCompositeOperation = 'source-over';
    // the title leans a touch away from the pointer, like a sticker on the glass
    var lx = reduce ? 0 : (mx / W - .5) * -10, ly = reduce ? 0 : (my / H - .5) * -6;
    g.setTransform(1, 0, 0, 1, lx * dpr, ly * dpr); g.drawImage(title, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = col('#fff6c8', .9);
    STARS.forEach(function (s, i) { var sc = 1 + flash * (1.2 - i * .12); star(g, TITLE.cx + s[0] * TITLE.w + lx, TITLE.cy + s[1] * TITLE.size + ly, s[2] * TITLE.size * sc); });
    // tape grain, shifted a little with every scroll step, and the tracking band that rolls with the tape
    var pat = g.createPattern(grain, 'repeat'); g.save(); g.translate(jitter * 37 % 256, jitter * 91 % 256); g.fillStyle = pat; g.fillRect(-256, -256, W + 512, H + 512); g.restore();
    var band = ((p * .37) % 1) * (H + 80) - 40;
    var bg = g.createLinearGradient(0, band - 26, 0, band + 26); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(.5, 'rgba(255,255,255,.1)'); bg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = bg; g.fillRect(0, band - 26, W, 52);
  }

  // ---- the subtitle lines
  var cur = -1, wordBox = [], lastFill = 0, lineW = 0;
  function setLine(i, dir) {
    cur = i; var en = LINES[i][0], es = LINES[i][1];
    enBase.innerHTML = ''; enFill.textContent = en;
    en.split(' ').forEach(function (w, k, all) { var s = document.createElement('span'); s.textContent = w; enBase.appendChild(s); if (k < all.length - 1) enBase.appendChild(document.createTextNode(' ')); });
    esEl.textContent = es;
    [enP, esEl].forEach(function (el) { el.classList.remove('swap'); void el.offsetWidth; if (!reduce && dir) el.classList.add('swap'); });
    measure(); lineN.textContent = 'Line ' + (i + 1) + ' / ' + N;
  }
  function measure() {
    lineW = enBase.offsetWidth;
    wordBox = [].map.call(enBase.querySelectorAll('span'), function (s) { return [s.offsetLeft, s.offsetWidth]; });
  }
  function wipe(f) {
    // the fill runs across one word at a time: each word gets an equal share of the line's scroll
    var n = wordBox.length, pos = f * n, k = Math.min(n - 1, Math.floor(pos)), local = Math.min(1, pos - k);
    var px = f >= 1 ? lineW : wordBox[k][0] + wordBox[k][1] * local;
    if (f <= 0) px = 0;
    enFill.style.clipPath = 'inset(-20px ' + Math.max(0, lineW - px).toFixed(1) + 'px -20px -20px)';
    // the ball hops: it lands at the start of each word and arcs over it
    var bx = f >= 1 ? wordBox[n - 1][0] + wordBox[n - 1][1] : wordBox[k][0] + wordBox[k][1] * local;
    var hop = f >= 1 ? 0 : Math.sin(local * Math.PI), by = -10 - hop * Math.min(34, enP.offsetHeight * .55);
    ball.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px) scale(' + (1 + (1 - hop) * .15).toFixed(2) + ',' + (1 - (1 - hop) * .15).toFixed(2) + ')';
    ball.style.opacity = f <= 0 ? .55 : 1;
  }

  // ---- the chime, only when the mic is on
  var actx = null, micOn = false;
  micBtn.addEventListener('click', function () {
    micOn = !micOn; micBtn.setAttribute('aria-pressed', micOn); micT.textContent = micOn ? 'Chime on' : 'Chime off';
    if (micOn && !actx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
  });
  function chime() {
    if (!micOn || !actx) return; var t = actx.currentTime;
    [659.3, 987.8, 1318.5].forEach(function (f, i) {
      var o = actx.createOscillator(), gn = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
      gn.gain.setValueAtTime(0, t + i * .07); gn.gain.linearRampToValueAtTime(.12, t + i * .07 + .01); gn.gain.exponentialRampToValueAtTime(.0001, t + i * .07 + .6);
      o.connect(gn); gn.connect(actx.destination); o.start(t + i * .07); o.stop(t + i * .07 + .7);
    });
  }

  // ---- Next and Previous step to the moment a line is complete
  function stops() { var a = []; for (var i = 0; i < N; i++) a.push(i + HOLD + .02); return a; }
  function step(dir) {
    var st = stops(), t = S.target, to = null;
    if (dir > 0) { for (var i = 0; i < st.length; i++) if (st[i] > t + .01) { to = st[i]; break; } }
    else { for (var j = st.length - 1; j >= 0; j--) if (st[j] < t - .01) { to = st[j]; break; } if (to == null) to = 0; }
    if (to != null) { S.target = Math.min(N - .001, to); S.last = performance.now(); }
  }
  document.getElementById('next').addEventListener('click', function () { step(1); });
  document.getElementById('prev').addEventListener('click', function () { step(-1); });
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

  // ---- size and loop: redraw only when the tape or the pointer moved
  function resize() { dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; makeTitle(); measure(); need = true; }
  var need = true, lastP = -1, lastMx = -1, lastMy = -1, lastIdx = 0, last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var p = Math.max(0, Math.min(N - .0001, S.cur)), idx = Math.min(N - 1, Math.floor(p)), f = Math.min(1, Math.max(0, (p - idx) / HOLD));
    if (idx !== cur) { setLine(idx, idx > lastIdx ? 1 : -1); lastIdx = idx; }
    if (Math.abs(p - lastP) > 1e-4) {
      wipe(f);
      if (f >= 1 && lastFill < 1) { chime(); flash = 1; }
      lastFill = f; jitter++;
      var secs = Math.round(p * 14), v = S.target - S.cur;
      if (S.last > 0) mode.textContent = Math.abs(v) < .002 ? 'PAUSE ❚❚' : v > 0 ? 'PLAY ▶' : 'REW ◀◀';
      clock.textContent = 'SP 0:' + ('0' + Math.floor(secs / 60)).slice(-2) + ':' + ('0' + secs % 60).slice(-2);
      lastP = p; need = true;
    } else if (lastP >= 0 && S.last > 0 && mode.textContent !== 'PAUSE ❚❚' && Math.abs(S.target - S.cur) < .002) mode.textContent = 'PAUSE ❚❚';
    if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); need = true; }
    var mx = Math.round(DEMO.pointer.sx), my = Math.round(DEMO.pointer.sy);
    if (mx !== lastMx || my !== lastMy) { lastMx = mx; lastMy = my; if (lastMx >= 0 && DEMO.input.last > 0) need = true; }
    if (need) { draw(p); need = false; }
    requestAnimationFrame(frame);
  }
  makeGrain();
  addEventListener('resize', resize);
  resize(); setLine(0, 0); wipe(0);
  DEMO.fonts(['italic ' + TW + ' 100px "' + TFONT + '"', '800 40px "Inter Tight"', '700 20px "Space Grotesk"']).then(function () { makeTitle(); measure(); wipe(Math.max(0, lastFill)); need = true; });
  requestAnimationFrame(frame);
})();
