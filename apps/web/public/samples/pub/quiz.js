// Quiz & mic nights, from the library's "Sing-along subtitles": the pub talks in karaoke lines over an old TV. A
// grainy dusk gradient with scan lines and soft colour orbs fills a round-cornered screen, with a big extruded,
// lettered title in the middle. Scrolling through the section is the tape: the main line fills word by word with a
// colour wipe tied to the scroll while a ball hops from word to word, and once a line is full the pair swaps for
// the next. Scroll back and it unfills. Next and Previous step a whole line. The orbs lean toward the pointer, and
// the tape counter and a tracking band roll with the scroll. Our own code, words and lettering; no sound.
(function () {
  var reduce = S.reduce;
  var LINES = [
    ['Tuesday is quiz night.', 'Eight rounds · free to play · teams of up to six'],
    ['Bring a team name you can say out loud.', 'The quizmaster reads every single one'],
    ['Winners pick the music for the last hour.', 'Runners-up get first go at the snacks'],
    ['Thursday, the mic is yours.', 'Open mic from 20:00 · sign up from 19:00'],
    ['Sing it badly. Sing it loud.', 'Everybody gets a cheer'],
  ];
  var N = LINES.length, HOLD = .82;
  var sec = document.getElementById('quiz'), tv = sec.querySelector('.tv'), cv = document.getElementById('scr'), g = cv.getContext('2d');
  var enBase = document.getElementById('enBase'), enFill = document.getElementById('enFill'), en2 = document.getElementById('en2'), enP = enBase.parentNode;
  var ball = document.getElementById('ball'), mode = document.getElementById('mode'), clock = document.getElementById('clock'), lineN = document.getElementById('lineN');

  var SKY = ['#24142e', '#6a2a4a', '#d4553a', '#ffb547', '#2a7f78'];
  var ORBS = [{ x: .16, y: .3, r: .2, c: '255,211,107', k: .1 }, { x: .82, y: .22, r: .17, c: '255,95,120', k: .16 },
    { x: .7, y: .7, r: .23, c: '79,193,176', k: .07 }, { x: .3, y: .78, r: .14, c: '245,232,210', k: .2 }, { x: .5, y: .12, r: .1, c: '255,255,255', k: .26 }];
  var W = 0, H = 0, dpr = 1, grain = document.createElement('canvas'), title = document.createElement('canvas'), TITLE = { cx: 0, cy: 0, w: 0, size: 0 };
  var P = { x: -1, y: -1 };
  function seeded(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  (function () { grain.width = grain.height = 256; var x = grain.getContext('2d'), d = x.createImageData(256, 256), r = seeded(17);
    for (var k = 0; k < d.data.length; k += 4) { var v = r() * 255; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 26; } x.putImageData(d, 0, 0); })();
  function star(x, cx, cy, r) { x.beginPath(); for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .28 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); }
  function makeTitle() {
    title.width = W * dpr; title.height = H * dpr;
    var x = title.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    var word = 'Quiz & Mic', size = Math.min(W * .17, H * .24);
    x.font = 'italic 800 ' + size + 'px Syne';
    while (x.measureText(word).width > W * .8 && size > 20) { size *= .95; x.font = 'italic 800 ' + size + 'px Syne'; }
    var cx = W / 2, cy = H * (W < 700 ? .36 : .4), tw = x.measureText(word).width;
    x.save(); x.translate(cx, cy); x.rotate(-.07); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    var depth = Math.max(6, size * .09);
    for (var i = depth; i > 0; i -= 1) { x.fillStyle = i > depth * .6 ? '#4a1a2e' : '#a0362a'; x.fillText(word, i * .7, i); }
    x.shadowColor = 'rgba(255,170,80,.75)'; x.shadowBlur = size * .35;
    var gr = x.createLinearGradient(0, -size * .75, 0, size * .1); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(.45, '#ffb547'); gr.addColorStop(1, '#d4553a');
    x.fillStyle = gr; x.fillText(word, 0, 0); x.shadowBlur = 0;
    x.lineWidth = Math.max(2, size * .025); x.strokeStyle = '#24102f'; x.lineJoin = 'round'; x.strokeText(word, 0, 0);
    x.globalAlpha = .7; x.lineWidth = Math.max(1, size * .012); x.strokeStyle = '#fffbe8'; x.strokeText(word, -size * .012, -size * .016); x.globalAlpha = 1;
    var y0 = size * .26, L = tw * .52;
    x.beginPath(); x.moveTo(-L, y0 + size * .07); x.quadraticCurveTo(0, y0 - size * .2, L * 1.05, y0 - size * .03); x.quadraticCurveTo(-L * .1, y0 + size * .05, -L, y0 + size * .07);
    x.fillStyle = '#4fc1b0'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#24102f'; x.stroke();
    x.font = '700 ' + Math.max(11, size * .13) + 'px "Space Grotesk"'; x.textAlign = 'right';
    var tag = 'TUE · THU', tagW = x.measureText(tag).width + 18, tx = L * 1.02, ty = y0 + size * .2;
    x.fillStyle = '#24102f'; x.beginPath(); x.rect(tx - tagW, ty - size * .14, tagW, size * .19); x.fill();
    x.fillStyle = '#ffd98a'; x.fillText(tag, tx - 9, ty);
    x.restore();
    TITLE = { cx: cx, cy: cy, w: tw, size: size };
  }
  var STARS = [[-.58, -.62, .1], [.62, -.55, .07], [.5, .48, .06], [-.42, .52, .05], [.04, -.82, .05]];
  var flash = 0, jitter = 0;
  function draw(p) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var sky = g.createLinearGradient(0, 0, 0, H); SKY.forEach(function (c, i) { sky.addColorStop(i / (SKY.length - 1), c); });
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    var mx = P.x < 0 ? W / 2 : P.x, my = P.y < 0 ? H / 2 : P.y;
    g.globalCompositeOperation = 'screen';
    ORBS.forEach(function (o, i) {
      var bx = o.x * W, by = o.y * H, k = reduce ? 0 : o.k, x = bx + (mx - bx) * k, y = by + (my - by) * k + Math.sin(p * 2.1 + i) * H * .015, rr = o.r * Math.min(W, H) * 1.4;
      var gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(' + o.c + ',.7)'); gr.addColorStop(.45, 'rgba(' + o.c + ',.22)'); gr.addColorStop(1, 'rgba(' + o.c + ',0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    });
    g.globalCompositeOperation = 'source-over';
    var lx = reduce ? 0 : (mx / W - .5) * -10, ly = reduce ? 0 : (my / H - .5) * -6;
    g.setTransform(1, 0, 0, 1, lx * dpr, ly * dpr); g.drawImage(title, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = 'rgba(255,246,200,.9)';
    STARS.forEach(function (s, i) { var sc = 1 + flash * (1.2 - i * .12); star(g, TITLE.cx + s[0] * TITLE.w + lx, TITLE.cy + s[1] * TITLE.size + ly, s[2] * TITLE.size * sc); });
    var pat = g.createPattern(grain, 'repeat'); g.save(); g.translate(jitter * 37 % 256, jitter * 91 % 256); g.fillStyle = pat; g.fillRect(-256, -256, W + 512, H + 512); g.restore();
    var band = ((p * .37) % 1) * (H + 80) - 40;
    var bgr = g.createLinearGradient(0, band - 26, 0, band + 26); bgr.addColorStop(0, 'rgba(255,255,255,0)'); bgr.addColorStop(.5, 'rgba(255,255,255,.1)'); bgr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = bgr; g.fillRect(0, band - 26, W, 52);
  }

  // ---- the subtitle lines
  var cur = -1, wordBox = [], lastFill = 0, lineW = 0;
  function setLine(i, dir) {
    cur = i; var a = LINES[i][0];
    enBase.innerHTML = ''; enFill.innerHTML = '';
    a.split(' ').forEach(function (w, k, all) {
      var s = document.createElement('span'); s.textContent = w; enBase.appendChild(s);
      var s2 = document.createElement('span'); s2.textContent = w; enFill.appendChild(s2);
      if (k < all.length - 1) { enBase.appendChild(document.createTextNode(' ')); enFill.appendChild(document.createTextNode(' ')); }
    });
    en2.textContent = LINES[i][1];
    [enP, en2].forEach(function (el) { el.classList.remove('swap'); void el.offsetWidth; if (!reduce && dir) el.classList.add('swap'); });
    measure(); lineN.textContent = 'Line ' + (i + 1) + ' / ' + N;
  }
  function measure() {
    lineW = enBase.offsetWidth;
    wordBox = [].map.call(enBase.querySelectorAll('span'), function (s) { return [s.offsetLeft, s.offsetWidth, s.offsetTop]; });
  }
  // The fill runs across one word at a time. On a phone the line can wrap, so each word's wipe is a clip on that word.
  function wipe(f) {
    var n = wordBox.length; if (!n) return;
    var pos = f * n, k = Math.min(n - 1, Math.floor(pos)), local = Math.min(1, pos - k);
    if (f >= 1) { k = n - 1; local = 1; }
    if (f <= 0) { k = 0; local = 0; }
    [].forEach.call(enFill.querySelectorAll('span'), function (s, j) {
      var amt = j < k ? 1 : j === k ? local : 0; if (f <= 0) amt = 0;
      s.style.clipPath = 'inset(-20px ' + ((1 - amt) * 100).toFixed(1) + '% -20px -20px)';
    });
    var b = wordBox[k], bx = b[0] + b[1] * local;
    var hop = f >= 1 || f <= 0 ? 0 : Math.sin(local * Math.PI), by = b[2] - 10 - hop * Math.min(34, enP.offsetHeight * .4);
    ball.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)';
    ball.style.opacity = f <= 0 ? .55 : 1;
  }
  // ---- Next and Previous scroll the page to the moment a line is complete
  function scrollForP(pp) { var top = sec.getBoundingClientRect().top + scrollY, total = sec.offsetHeight - innerHeight; return top + total * (pp / N); }
  function step(dir) {
    var p = S.progress(sec) * N, to = null;
    if (dir > 0) { for (var i = 0; i < N; i++) { var st = i + HOLD + .02; if (st > p + .01) { to = st; break; } } }
    else { for (var j = N - 1; j >= 0; j--) { var st2 = j + HOLD + .02; if (st2 < p - .01) { to = st2; break; } } if (to == null) to = 0; }
    if (to != null) scrollTo({ top: scrollForP(Math.min(N - .001, to)), behavior: reduce ? 'auto' : 'smooth' });
  }
  document.getElementById('nextLine').addEventListener('click', function () { step(1); });
  document.getElementById('prevLine').addEventListener('click', function () { step(-1); });
  tv.addEventListener('pointermove', function (e) { var r = tv.getBoundingClientRect(); P.x = e.clientX - r.left; P.y = e.clientY - r.top; need = true; });

  function resize() { dpr = S.fit(cv, g); W = cv.clientWidth; H = cv.clientHeight; makeTitle(); measure(); need = true; lastP = -1; }
  var need = true, lastP = -1, lastIdx = 0, last = performance.now(), lastMove = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!S.inView(sec)) return;
    var p = Math.max(0, Math.min(N - .0001, S.progress(sec) * N)), idx = Math.min(N - 1, Math.floor(p)), f = Math.min(1, Math.max(0, (p - idx) / HOLD));
    if (idx !== cur) { setLine(idx, idx > lastIdx ? 1 : -1); lastIdx = idx; lastP = -1; }
    if (Math.abs(p - lastP) > 1e-4) {
      wipe(f);
      if (f >= 1 && lastFill < 1) flash = 1;
      if (lastP >= 0) { mode.textContent = p > lastP ? 'PLAY ▶' : 'REW ◀◀'; lastMove = now; }
      lastFill = f; jitter++;
      var secs = Math.round(p * 14);
      clock.textContent = 'SP 0:' + ('0' + Math.floor(secs / 60)).slice(-2) + ':' + ('0' + secs % 60).slice(-2);
      lastP = p; need = true;
    } else if (lastMove && now - lastMove > 400 && mode.textContent !== 'PAUSE ❚❚') mode.textContent = 'PAUSE ❚❚';
    if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); need = true; }
    if (need) { draw(p); need = false; }
  }
  addEventListener('resize', resize);
  resize(); setLine(0, 0); wipe(0);
  S.fonts(['italic 800 100px Syne', '800 40px "Inter Tight"', '700 20px "Space Grotesk"']).then(function () { makeTitle(); measure(); wipe(Math.max(0, lastFill)); need = true; });
  requestAnimationFrame(frame);
})();
