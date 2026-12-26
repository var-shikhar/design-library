// One key: a made-up overnight piano radio show opens on one single drawn piano key standing on a pale page. Each
// scroll step presses a key: the first press shrinks the hero key into its place as the rest of the keyboard slides
// in from both edges, and every further step holds down the next note of one chord. Each press lights one line of
// the headline from shadow, dims the room one notch and makes that key's string glow and shake above the keys. The
// last step settles the keyboard into a footer and shows tonight's hours. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce, t = DEMO.v;
  var board = document.getElementById('board'), cv = document.getElementById('strings'), g = cv.getContext('2d');
  var lines = [].slice.call(document.querySelectorAll('#hl .ln')), sub = document.getElementById('sub');
  var air = document.getElementById('air'), count = document.getElementById('count'), chrome = document.querySelector('.chrome');
  var labs = [].slice.call(document.querySelectorAll('.lab'));

  // ----- colours: a pale room that goes dark, in any look -----
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
  var LIGHT = hex(t ? (t.mode === 'light' ? t.bg : t.fg) : '#ebe5d8');
  var DARK = hex(t ? (t.mode === 'dark' ? t.bg : t.fg) : '#0e0f13');
  var ACC = hex(DEMO.col('acc', '#f0a23b'));

  // ----- the keyboard: 15 white keys (C3 to C5) and their black keys -----
  var WHITE = 15, MID = 7, NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], OFFS = [0, 2, 4, 5, 7, 9, 11];
  var keys = [];
  for (var i = 0; i < WHITE; i++) keys.push({ white: true, i: i, name: NAMES[i % 7] + (3 + Math.floor(i / 7)), midi: 48 + 12 * Math.floor(i / 7) + OFFS[i % 7] });
  for (i = 0; i < WHITE - 1; i++) if ([0, 1, 3, 4, 5].indexOf(i % 7) > -1) keys.push({ white: false, i: i, name: NAMES[i % 7] + '#', midi: 48 + 12 * Math.floor(i / 7) + OFFS[i % 7] + 1 });
  keys.forEach(function (k) {
    var el = document.createElement('div'); el.className = 'key ' + (k.white ? 'wk' : 'bk');
    el.innerHTML = (k.white ? '<i class="felt"></i>' : '') + '<i class="sh"></i><span class="nt">' + (k.white ? k.name.replace(/\d/, '') : '') + '</span>';
    board.appendChild(el); k.el = el; k.sh = el.querySelector('.sh'); k.nt = el.querySelector('.nt');
    k.p = 0; k.hold = 0; k.tap = 0; k.amp = 0; k.lit = 0;
    el.addEventListener('pointerdown', function (e) { if (vis < .9) return; e.preventDefault(); k.tap = 1; strike(k); });
  });
  addEventListener('pointerup', function () { keys.forEach(function (k) { k.tap = 0; }); });
  var hero = keys[MID];
  // the chord the show opens with, one note per scroll step (A minor nine, spread)
  var CHORD = [7, 9, 11, 13, 5];
  var STEPS = CHORD.length + 1, DIM = [0, .16, .32, .62, .86, 1, 1];

  // ----- sound: Web Audio, off until the toggle turns it on -----
  var ac = null, sound = false, snd = document.getElementById('snd');
  snd.addEventListener('click', function () {
    sound = !sound; snd.textContent = sound ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', sound);
    if (sound && !ac) { var A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume();
  });
  function tone(midi) {
    if (!sound || !ac) return;
    var f = 440 * Math.pow(2, (midi - 69) / 12), now = ac.currentTime, out = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2400; out.connect(lp); lp.connect(ac.destination);
    out.gain.setValueAtTime(0.0001, now); out.gain.exponentialRampToValueAtTime(.16, now + .008); out.gain.exponentialRampToValueAtTime(.0001, now + 3.4);
    [[1, 1, 'sine'], [2, .32, 'triangle'], [3, .08, 'sine']].forEach(function (h) {
      var o = ac.createOscillator(), gg = ac.createGain(); o.type = h[2]; o.frequency.value = f * h[0]; gg.gain.value = h[1];
      o.connect(gg); gg.connect(out); o.start(now); o.stop(now + 3.5);
    });
  }
  function strike(k) { k.amp = 1; tone(k.midi); }

  // ----- steps: wheel, swipe and keys move one step at a time -----
  var step = 0, vis = 0, dim = 0, lock = 0, acc = 0;
  function go(d) {
    var n = Math.max(0, Math.min(STEPS, step + d)); if (n === step) return;
    var now = performance.now(); if (now < lock) return; lock = now + 380;
    if (d > 0 && n <= CHORD.length) strike(keys[CHORD[n - 1]]);
    step = n; count.textContent = '0' + Math.min(step, CHORD.length) + ' / 0' + CHORD.length;
  }
  addEventListener('wheel', function (e) { acc += e.deltaY; if (Math.abs(acc) > 40) { go(acc > 0 ? 1 : -1); acc = 0; } }, { passive: true });
  var ty = null;
  addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', function (e) { if (ty == null) return; var dy = ty - e.touches[0].clientY; if (Math.abs(dy) > 42) { go(dy > 0 ? 1 : -1); ty = e.touches[0].clientY; } }, { passive: true });
  addEventListener('keydown', function (e) {
    if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].indexOf(e.key) > -1) { e.preventDefault(); go(1); }
    if (['ArrowUp', 'ArrowLeft', 'PageUp'].indexOf(e.key) > -1) { e.preventDefault(); go(-1); }
  });
  document.getElementById('listen').addEventListener('click', function () { keys.forEach(function (k, j) { if (CHORD.indexOf(j) > -1) strike(k); }); });

  // ----- layout -----
  var W, H, ww, wh, x0, y0, dpr;
  function layout() {
    W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(cv, g);
    ww = Math.min(W * .9 / WHITE, 76); wh = Math.min(ww * 4.3, H * .34);
    x0 = W / 2 - WHITE / 2 * ww; y0 = H - 74 - wh;
    keys.forEach(function (k) {
      var w = k.white ? ww : ww * .58, h = k.white ? wh : wh * .62, x = k.white ? x0 + k.i * ww : x0 + (k.i + 1) * ww - w / 2;
      k.x = x; k.w = w; k.h = h; k.cx = x + w / 2;
      k.el.style.cssText = 'left:' + x + 'px;top:' + y0 + 'px;width:' + (k.white ? w - 1.5 : w) + 'px;height:' + h + 'px';
      k.nt.style.fontSize = Math.max(8, Math.min(12, ww * .2)) + 'px';
    });
    var lh = parseFloat(getComputedStyle(lines[0]).fontSize) * .98, top = document.getElementById('hl').getBoundingClientRect().top;
    sub.style.top = (top + lh * lines.length + 14) + 'px';
    count.style.top = (y0 - 30) + 'px';
  }
  addEventListener('resize', layout);

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  var lit = lines.map(function () { return 0; }).concat([0]), fresh = lit.slice(), last = performance.now();

  function frame(now) {
    var dt = Math.min(50, now - last) / 1000; last = now;
    var k1 = reduce ? 1 : 1 - Math.pow(.0016, dt), k2 = reduce ? 1 : 1 - Math.pow(.02, dt);
    vis += (step - vis) * k1; if (Math.abs(step - vis) < .001) vis = step;
    dim += (DIM[step] - dim) * k2;
    var bg = mix(LIGHT, DARK, dim), litC = mix(DARK, LIGHT, smooth(.38, .6, dim));
    document.body.style.background = css(bg);

    // the hero key becomes one key among many, then the keyboard settles into a footer
    var z = ease(vis), f = ease(vis - CHORD.length), S = Math.min(H * .66 / wh, W * .2 / ww);
    var sc = (S + (1 - S) * z) * (1 - .2 * f), oy = (H * .88 - (y0 + wh)) * (1 - z) + (40 + wh * .36) * f;
    var ox = W / 2, oyB = y0 + wh;
    keys.forEach(function (k, j) {
      var d = Math.abs(k.cx - W / 2) / (WHITE / 2 * ww), a = k === hero ? 1 : ease((vis - .12 - d * .5) / .38);
      var side = k.cx < W / 2 ? -1 : 1, slide = side * (W * .65 / Math.max(sc, 1)) * Math.pow(1 - a, 2);
      var want = Math.max(k.tap, CHORD.indexOf(j) > -1 && CHORD.indexOf(j) < step ? 1 : 0);
      k.p += (want - k.p) * (reduce ? 1 : Math.min(1, dt * 22));
      k.lit += ((CHORD.indexOf(j) > -1 && CHORD.indexOf(j) < step ? 1 : 0) - k.lit) * k2;
      var px = (k.x - ox) * sc + ox + slide * sc, py = (y0 - oyB) * sc + oyB + oy, press = k.p * wh * .022 * sc;
      k.el.style.transform = 'translate(' + (px - k.x).toFixed(2) + 'px,' + (py - y0 + press).toFixed(2) + 'px) scale(' + sc.toFixed(4) + ',' + (sc * (1 - k.p * .012)).toFixed(4) + ')';
      k.el.style.transformOrigin = '0 0';
      k.el.style.opacity = k === hero ? 1 : a.toFixed(3);
      k.sh.style.opacity = (k.p * .9).toFixed(3);
      k.nt.style.color = k.lit > .02 ? css(mix(k.white ? [60, 48, 30] : [255, 255, 255], ACC, k.lit), .3 + .7 * k.lit) : '';
      k.nt.style.fontWeight = k.lit > .5 ? 700 : 500;
      k.amp *= reduce ? 0 : Math.pow(.32, dt);
    });

    // the headline: each pressed key lights one line from shadow; the newest glows in the accent
    var shadow = mix(bg, mix(bg, litC, 1), .1);
    lit.forEach(function (v, j) {
      lit[j] += ((step > j ? 1 : 0) - v) * k2; fresh[j] += ((step === j + 1 ? 1 : 0) - fresh[j]) * k2;
      var c = mix(mix(shadow, litC, lit[j]), ACC, fresh[j] * .9);
      if (j < lines.length) lines[j].style.color = css(c); else sub.style.color = css(c);
    });
    var muted = css(mix(bg, litC, .62));
    labs.forEach(function (l) { l.style.color = muted; });
    if (!t) chrome.style.color = muted;
    count.style.color = muted; count.style.opacity = (z * (1 - f)).toFixed(3);
    air.style.color = css(litC); air.style.opacity = f.toFixed(3); air.style.transform = 'translateY(' + (1 - f) * 18 + 'px)'; air.style.pointerEvents = f > .5 ? 'auto' : 'none';

    // inside the piano: one string per white key above the keyboard; a struck key's string glows and shakes
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (z > .02) {
      var topY = H * .06, sAlpha = .1 * smooth(.1, .6, dim) * z;
      keys.forEach(function (k) {
        if (!k.white) return;
        var x = (k.cx - ox) * sc + ox, bot = (y0 - oyB) * sc + oyB + oy - 8, glow = Math.max(k.lit * .55, k.amp);
        g.beginPath();
        for (var y = topY; y <= bot; y += 6) { var u = (y - topY) / (bot - topY); var off = Math.sin(u * Math.PI) * Math.sin(u * 9 + now * .045) * 7 * k.amp; y === topY ? g.moveTo(x + off, y) : g.lineTo(x + off, y); }
        g.strokeStyle = glow > .02 ? css(ACC, Math.min(1, sAlpha * 2 + glow * .85)) : css(litC, sAlpha);
        g.lineWidth = 1 + glow * 1.4; g.stroke();
        if (glow > .05) { g.fillStyle = css(ACC, glow * .9); g.beginPath(); g.arc(x, bot - 4, 2.5 + glow * 2, 0, 7); g.fill(); }
      });
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['300 40px Fraunces', 'italic 300 40px Fraunces', '500 12px "Space Grotesk"']).then(function () { layout(); requestAnimationFrame(frame); });
  layout();
})();
