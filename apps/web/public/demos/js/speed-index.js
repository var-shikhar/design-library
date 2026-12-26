// Speed index: a project index that reads your speed. Scroll fast and every row folds down to a thin strip, so
// the names pour past like an index you are skimming, leaning and trailing behind your hand. Slow down and the
// row on the reading line opens into a full picture with its story; stop and it settles there.
// Our own code and our own painted pictures; nothing moves until you do.
(function () {
  var ITEMS = [
    ['Lorem Field', 'Identity', 'A night league that plays under one long row of lights'],
    ['Ipsum Coast', 'Campaign', 'Swimmers, cold water and a sunrise that never quite arrives'],
    ['Dolor Arena', 'Platform', 'A home for the fans who travel to every away game'],
    ['Sit Ridge', 'Film', 'Three days on foot along a ridge above the clouds'],
    ['Amet Club', 'Membership', 'A members room that opens only when the music starts'],
    ['Elit Dunes', 'Packaging', 'Colour taken from sand at five different hours'],
    ['Tempor Track', 'Digital', 'An app that turns every lap into a small story'],
    ['Magna Valley', 'Spatial', 'A pavilion folded into a green valley floor'],
    ['Veniam Lights', 'Event', 'One night, ten thousand lanterns, one shared field'],
    ['Nostrud Bay', 'Identity', 'A harbour town rebuilt around its fishing boats'],
  ];
  var PAL = [
    ['#1b2340', '#ff8a4c', '#2c3a68', '#0d1226', '#ffd9a0'], ['#9fd3e8', '#fff1d6', '#3d7ea6', '#1c4a66', '#ffffff'],
    ['#2b0f2f', '#ff4d6d', '#5a1f4f', '#160719', '#ffc2d1'], ['#e9d7c0', '#f6efe4', '#b9876a', '#6e4b3a', '#fff7ea'],
    ['#101418', '#c8ff4d', '#26303a', '#07090b', '#efffd0'], ['#f2c48d', '#fff0d9', '#d98a4e', '#9a5634', '#fff7e8'],
    ['#0f2a24', '#ff6a3d', '#1e4a40', '#071612', '#ffe0cc'], ['#b9d9a8', '#eef6e2', '#5f8f4e', '#2f4f2a', '#fbfff4'],
    ['#140c2b', '#ffd23f', '#2e1f5a', '#090519', '#fff3c4'], ['#cfe0ee', '#f4f8fb', '#5c7f9c', '#29425a', '#ffffff']];
  function rnd(i) { var x = Math.sin(i * 91.7 + 3.3) * 43758.5453; return x - Math.floor(x); }
  function paint(cv, i) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d'), p = PAL[i % PAL.length];
    var sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, p[0]); sky.addColorStop(.62, p[2]); sky.addColorStop(1, p[3]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // sun or moon with a halo
    var sx = w * (.25 + rnd(i) * .5), sy = h * (.26 + rnd(i + 1) * .14), sr = h * (.09 + rnd(i + 2) * .05);
    var halo = g.createRadialGradient(sx, sy, sr * .5, sx, sy, sr * 5); halo.addColorStop(0, p[1]); halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = .45; g.fillStyle = halo; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    g.fillStyle = p[4]; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
    // three layers of land, each darker and nearer
    for (var L = 0; L < 3; L++) {
      var base = h * (.5 + L * .14), amp = h * (.16 - L * .035), col = L === 0 ? p[2] : L === 1 ? p[3] : '#000';
      g.fillStyle = col; g.globalAlpha = L === 2 ? .55 : .9; g.beginPath(); g.moveTo(0, h);
      for (var x = 0; x <= w; x += w / 60) { var y = base - amp * (.5 + .5 * Math.sin(x / w * (3 + L * 2) + i * 1.7 + L)) * (.6 + .4 * Math.sin(x / w * 11 + i)); g.lineTo(x, y); }
      g.lineTo(w, h); g.closePath(); g.fill();
    }
    g.globalAlpha = 1;
    // a row of lights, or a long arch, as the scene's one human mark
    if (i % 2 === 0) { g.fillStyle = p[4]; for (var k = 0; k < 14; k++) { var lx = w * (.08 + k * .065), ly = h * (.66 + Math.sin(k * .6 + i) * .015); g.globalAlpha = .9; g.beginPath(); g.arc(lx, ly, h * .006, 0, 7); g.fill(); g.globalAlpha = .18; g.beginPath(); g.arc(lx, ly, h * .03, 0, 7); g.fill(); } }
    else { g.strokeStyle = p[4]; g.globalAlpha = .7; g.lineWidth = h * .008; g.beginPath(); g.ellipse(w * .5, h * .78, w * .32, h * .2, 0, Math.PI, 0); g.stroke(); }
    g.globalAlpha = 1;
    // film grain, drawn once
    var img = g.getImageData(0, 0, w, h), d = img.data;
    var seed = 1234567 + i * 7919; for (var q = 0; q < d.length; q += 4) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; var n = (seed / 0x7fffffff - .5) * 22; d[q] += n; d[q + 1] += n; d[q + 2] += n; }
    g.putImageData(img, 0, 0);
    // a soft dark foot so the white title reads
    var foot = g.createLinearGradient(0, h * .5, 0, h); foot.addColorStop(0, 'rgba(0,0,0,0)'); foot.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = foot; g.fillRect(0, 0, w, h);
  }

  var list = document.getElementById('list'), rail = document.getElementById('rail');
  var mSkim = document.getElementById('mSkim'), mRead = document.getElementById('mRead');
  var N = ITEMS.length, reduce = DEMO.reduce;
  var rows = ITEMS.map(function (it, i) {
    var el = document.createElement('article'); el.className = 'row';
    el.innerHTML = '<div class="strip"><span class="no">(' + String(i + 1).padStart(2, '0') + ')</span><h2></h2><span class="tag"></span><span class="yr">20' + (26 - (i % 5)) + '</span></div><div class="pic" data-v-keep><canvas></canvas><div class="big"><b></b><span></span></div></div>';
    el.querySelector('h2').textContent = it[0]; el.querySelector('.tag').textContent = it[1];
    el.querySelector('.big b').textContent = it[0]; el.querySelector('.big span').textContent = it[2];
    list.appendChild(el);
    var tick = document.createElement('i'); rail.appendChild(tick);
    el.addEventListener('click', function () { sc.target = i; sc.last = performance.now(); });
    return { el: el, strip: el.querySelector('.strip'), pic: el.querySelector('.pic'), cv: el.querySelector('canvas'), big: el.querySelector('.big'), tick: tick, last: '' };
  });

  var sc = DEMO.vscroll({ max: N - 1, wheel: .00055, touch: .0016, ease: .09 });
  sc.target = sc.cur = 0;
  // drag up and down with the mouse too
  var dy = null;
  addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button === 0) dy = e.clientY; });
  addEventListener('pointermove', function (e) { if (dy === null || !(e.buttons & 1)) return; var d = e.clientY - dy; dy = e.clientY; sc.target = Math.max(0, Math.min(sc.max, sc.target - d / 70)); sc.last = performance.now(); });
  addEventListener('pointerup', function () { dy = null; });

  var W, H, S, O, picW, picH;
  function layout() {
    W = innerWidth; H = innerHeight; S = W < 640 ? 50 : 58; O = Math.round(Math.min(H * .6, W * .62));
    document.documentElement.style.setProperty('--strip', S + 'px');
    picW = rows[0].pic.clientWidth || W - 80; picH = Math.round(O * 1.18);
    rows.forEach(function (r, i) { r.cv.width = Math.round(picW * Math.min(devicePixelRatio || 1, 1.5)); r.cv.height = Math.round(picH * Math.min(devicePixelRatio || 1, 1.5)); r.cv.style.height = picH + 'px'; paint(r.cv, i); r.last = ''; });
  }

  var sp = 0, lastKey = '', shown = -1, mode = 'read';
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function frame() {
    var now = performance.now();
    if (now - sc.last > 220 && dy === null) { var r0 = Math.round(sc.target); if (Math.abs(sc.target - r0) > 1e-4) sc.target += (r0 - sc.target) * .25; else sc.target = r0; }
    var cur = sc.cur, v = sc.v;
    if (Math.abs(sc.target - cur) < 1e-4) { sc.cur = cur = sc.target; v = 0; }
    var want = reduce ? 0 : Math.min(1, Math.abs(v) / .1);
    sp += (want - sp) * (want > sp ? .3 : .08); if (sp < 1e-3 && v === 0) sp = 0;
    // heights: the row on the reading line opens, but only as far as your speed allows
    var hs = rows.map(function (r, i) { var o = smooth(1 - Math.abs(i - cur)) * (1 - sp); return { o: o, h: S + (O - S) * o }; });
    var fl = Math.max(0, Math.min(N - 1, Math.floor(cur))), fr = cur - fl, Y = [], acc = 0;
    hs.forEach(function (x) { Y.push(acc); acc += x.h; });
    var nxt = hs[Math.min(N - 1, fl + 1)];
    var A = Y[fl] + hs[fl].h / 2 + fr * (hs[fl].h / 2 + nxt.h / 2);
    var shift = H * .55 - A;
    var key = Math.round(shift * 2) + '|' + hs.map(function (x) { return Math.round(x.h); }).join(',') + '|' + Math.round(v * 4000);
    if (key !== lastKey) {
      lastKey = key;
      rows.forEach(function (r, i) {
        var h = hs[i].h, o = hs[i].o, d = i - cur;
        // rows away from the reading line trail behind the motion: the list pours, then settles
        var lag = reduce ? 0 : Math.max(-1, Math.min(1, -v * 12)) * (6 + 9.5 * Math.min(4, Math.abs(d)));
        var skew = reduce ? 0 : Math.max(-14, Math.min(14, v * 160));
        var t = 'translate3d(0,' + (Y[i] + shift).toFixed(1) + 'px,0)';
        var s = r.el.style; s.transform = t; s.height = h.toFixed(1) + 'px';
        r.strip.style.transform = 'translateX(' + lag.toFixed(1) + 'px) skewX(' + (-skew).toFixed(2) + 'deg)';
        // the picture is revealed by the row, not stretched: it stays its own size and drifts a little
        var ph = h - S; r.cv.style.transform = 'translate3d(0,' + ((ph - picH) / 2 + d * 30).toFixed(1) + 'px,0)';
        r.big.style.opacity = o > .02 ? Math.min(1, (o - .25) / .6).toFixed(3) : '0';
        r.big.style.transform = 'translateY(' + ((1 - o) * 40).toFixed(1) + 'px)';
      });
    }
    var idx = Math.round(cur);
    if (idx !== shown) { shown = idx; rows.forEach(function (r, i) { r.tick.classList.toggle('on', i === idx); }); }
    var m = sp > .35 ? 'skim' : 'read';
    if (m !== mode) { mode = m; mSkim.classList.toggle('on', m === 'skim'); mRead.classList.toggle('on', m === 'read'); }
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () { layout(); addEventListener('resize', function () { layout(); lastKey = ''; }); requestAnimationFrame(frame); });
})();
