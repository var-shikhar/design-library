// Motion presets: a big list of named moves on the left, and twelve painted poster cards on the right. Scroll and
// the list rolls past a reading line; the cards leave one formation and fly, one after another, into the next
// (orbit, fan, grid, wave, drift, helix, domino). While you scroll, the formation itself moves: the orbit turns,
// the wave travels, the dominoes tip. Pointing tilts the whole rig. Our own code, drawings and words; nothing moves
// until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var FONT = T ? T.font : 'Syne';
  var PRESETS = [
    { n: 'Orbit', d: 'The cards ride a tilted ring around one centre; scrolling turns the ring.' },
    { n: 'Fan', d: 'A hand of cards spreads from one pivot and breathes wider as you scroll.' },
    { n: 'Grid', d: 'A calm grid of four by three, with a ripple that runs through it as you move.' },
    { n: 'Wave', d: 'One line of cards rides a wave that travels along the row with your scroll.' },
    { n: 'Drift', d: 'Cards float at different depths and slide past each other like a slow crowd.' },
    { n: 'Helix', d: 'A rising spiral of cards that winds up or down with the scroll.' },
    { n: 'Domino', d: 'A row of standing cards; a tipping wave runs from one end to the other.' },
  ];
  var NP = PRESETS.length, N = 12;
  var WORDS = ['Lorem', 'Ipsum', 'Dolor', 'Sit', 'Amet', 'Tempor', 'Magna', 'Aliqua', 'Veniam', 'Nostrud', 'Fugiat', 'Cillum'];

  // ---- palette: our own; re-made from the variant's accent in the 7 looks
  function hex2rgb(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgb2hsl(c) { var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { var d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l]; }
  function hslHex(h, s, l) { h = ((h % 360) + 360) % 360; var a = s * Math.min(l, 1 - l); function f(n) { var k = (n + h / 30) % 12, c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); } return '#' + f(0) + f(8) + f(4); }
  var PAL = [['#ff4b1f', '#16150f', '#f4efe6'], ['#16150f', '#f4efe6', '#ff4b1f'], ['#2a3bff', '#f4efe6', '#ffcf3a'], ['#f4efe6', '#16150f', '#2a3bff'],
    ['#ffcf3a', '#16150f', '#ff4b1f'], ['#0f7a5c', '#f4efe6', '#ffcf3a'], ['#e9d8c4', '#16150f', '#0f7a5c'], ['#c4c9ff', '#16150f', '#ff4b1f']];
  if (T) {
    var ah = rgb2hsl(hex2rgb(T.acc)), light = T.mode === 'light';
    PAL = PAL.map(function (_, i) {
      if (i % 4 === 0) return [T.acc, T.mode === 'dark' ? T.bg : T.fg, T.mode === 'dark' ? T.fg : T.bg];
      if (i % 4 === 1) return [T.mode === 'dark' ? T.fg : T.fg, T.bg, T.acc];
      var h = ah[0] + (i * 53) % 150 - 50, s = Math.min(.7, .3 + ah[1] * .4);
      return [hslHex(h, s, light ? .78 : .55), hslHex(h + 180, Math.min(.8, s + .2), light ? .22 : .9), T.acc];
    });
  }

  // ---- posters: drawn once on small canvases (our own compositions)
  function poster(i, w, h) {
    var cv = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    var p = PAL[i % PAL.length], bg = p[0], ink = p[1], acc = p[2], k = i % 6;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save();
    if (k === 0) { // big circle and bar
      g.fillStyle = acc; g.beginPath(); g.arc(w * .62, h * .42, w * .36, 0, 7); g.fill();
      g.fillStyle = ink; g.fillRect(w * .1, h * .58, w * .8, h * .05);
    } else if (k === 1) { // stacked stripes
      for (var s = 0; s < 7; s++) { g.fillStyle = s % 2 ? acc : ink; g.globalAlpha = s % 2 ? 1 : .9; g.fillRect(0, h * (.12 + s * .07), w * (1 - s * .1), h * .035); }
    } else if (k === 2) { // arch window
      g.fillStyle = acc; g.beginPath(); g.moveTo(w * .2, h * .72); g.lineTo(w * .2, h * .38); g.arc(w * .5, h * .38, w * .3, Math.PI, 0); g.lineTo(w * .8, h * .72); g.closePath(); g.fill();
      g.fillStyle = ink; g.beginPath(); g.arc(w * .5, h * .5, w * .1, 0, 7); g.fill();
    } else if (k === 3) { // grid of dots
      g.fillStyle = ink; for (var y = 0; y < 6; y++) for (var x = 0; x < 5; x++) { g.beginPath(); g.arc(w * (.18 + x * .16), h * (.14 + y * .09), w * (.025 + ((x + y + i) % 3) * .012), 0, 7); g.fill(); }
      g.fillStyle = acc; g.fillRect(w * .1, h * .7, w * .5, h * .02);
    } else if (k === 4) { // tilted square and shadow
      g.translate(w * .5, h * .4); g.rotate(.35); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-w * .24 + 8, -w * .24 + 10, w * .48, w * .48);
      g.fillStyle = acc; g.fillRect(-w * .24, -w * .24, w * .48, w * .48); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    } else { // quarter circles
      g.fillStyle = acc; g.beginPath(); g.moveTo(0, h * .66); g.arc(0, h * .66, w * .6, -Math.PI / 2, 0); g.closePath(); g.fill();
      g.fillStyle = ink; g.beginPath(); g.moveTo(w, h * .08); g.arc(w, h * .08, w * .42, Math.PI / 2, Math.PI); g.closePath(); g.fill();
    }
    g.restore();
    g.fillStyle = ink; g.textBaseline = 'alphabetic';
    g.font = '500 ' + Math.round(w * .06) + 'px "Space Grotesk",monospace'; g.fillText('NO. ' + String(i + 1).padStart(2, '0'), w * .08, h * .1);
    g.textAlign = 'right'; g.fillText('26', w * .92, h * .1); g.textAlign = 'left';
    var fs = Math.round(w * .2); g.font = '800 ' + fs + 'px "' + FONT + '",sans-serif';
    var mw = g.measureText(WORDS[i]).width; if (mw > w * .84) { fs = Math.floor(fs * w * .84 / mw); g.font = '800 ' + fs + 'px "' + FONT + '",sans-serif'; }
    g.fillText(WORDS[i], w * .08, h * .9);
    g.font = '400 ' + Math.round(w * .055) + 'px "Inter Tight",sans-serif'; g.globalAlpha = .75; g.fillText('Lorem ipsum · motion study', w * .08, h * .8);
    return cv;
  }

  // ---- DOM
  var rig = document.getElementById('rig'), stage = document.getElementById('stage'), menu = document.getElementById('menu');
  var descEl = document.getElementById('desc'), dName = document.getElementById('dName'), dText = document.getElementById('dText'), idx = document.getElementById('idx');
  var cards = [], names = [], R = 600, cw = 120, ch = 160;
  PRESETS.forEach(function (p, i) {
    var b = document.createElement('button'); b.className = 'name'; b.setAttribute('role', 'listitem'); b.innerHTML = '<i>→</i><span></span>';
    b.querySelector('span').textContent = p.n; b.addEventListener('click', function () { go(i); }); menu.appendChild(b); names.push(b);
  });
  function build() {
    R = Math.min(stage.clientWidth, stage.clientHeight * 1.15); cw = Math.round(Math.max(70, R * .17)); ch = Math.round(cw * 1.34);
    rig.innerHTML = ''; cards = [];
    for (var i = 0; i < N; i++) {
      var c = document.createElement('div'); c.className = 'card'; c.style.width = cw + 'px'; c.style.height = ch + 'px'; c.style.marginLeft = -cw / 2 + 'px'; c.style.marginTop = -ch / 2 + 'px';
      c.setAttribute('data-v-keep', ''); var cv = poster(i, cw, ch); c.appendChild(cv);
      var bk = document.createElement('div'); bk.className = 'back'; var pp = PAL[i % PAL.length]; bk.style.setProperty('--bk1', pp[1]); bk.style.setProperty('--bk2', pp[0]); c.appendChild(bk);
      rig.appendChild(c); cards.push(c);
    }
    dirty = true;
  }

  // ---- formations: pose(preset, card, m) -> x, y, z, rx, ry, rz, s (m = motion clock driven by scroll)
  function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  var D2R = 180 / Math.PI;
  function pose(p, i, m) {
    var c = i - (N - 1) / 2, a;
    switch (p) {
      case 0: a = i / N * Math.PI * 2 + m * 1.2; return [Math.sin(a) * R * .36, Math.sin(a * 2 + m) * R * .03, Math.cos(a) * R * .36, 0, a * D2R, 0, .92];
      case 1: a = c * (.085 + .04 * Math.sin(m * 1.4)); return [Math.sin(a) * R * .6, R * .62 - Math.cos(a) * R * .6 - R * .02, i * 1.5, 0, 0, a * D2R, .95];
      case 2: var col = i % 4, row = Math.floor(i / 4), wv = Math.sin(m * 2.2 - col * .9 - row * .6);
        return [(col - 1.5) * cw * 1.16, (row - 1) * ch * 1.12, wv * R * .07, wv * -10, wv * 8, 0, .9];
      case 3: a = i * .62 - m * 2.4; return [c * cw * .6, Math.sin(a) * R * .17, Math.cos(a) * R * .06, 0, Math.cos(a) * 18, Math.cos(a) * -12, .78];
      case 4: var dz = Math.sin(m * .9 + i * 1.7); return [(rnd(i, 1) - .5) * R * .95 + Math.cos(m * .7 + i) * R * .05, (rnd(i, 2) - .5) * R * .7 + dz * R * .04, (rnd(i, 3) - .5) * R * .9 + dz * R * .12, (rnd(i, 4) - .5) * 24, (rnd(i, 5) - .5) * 40 + dz * 6, (rnd(i, 6) - .5) * 26, .82];
      case 5: a = i * .6 + m * 1.3; return [Math.sin(a) * R * .3, c * ch * .23, Math.cos(a) * R * .3, 0, a * D2R, 0, .78];
      default: var tip = Math.sin(m * 2.2 - i * .55); return [c * cw * .55, R * .08, -Math.abs(c) * 6, Math.max(0, tip) * -78, -22, 0, .82];
    }
  }
  function wrapDeg(v) { return ((v + 180) % 360 + 360) % 360 - 180; }

  // ---- state: a scroll value along the presets (snaps to a preset when you stop) and a motion clock
  var target = 0, cur = 0, mTarget = 0, m = 0, last = -1e9, dirty = true, tiltX = 0, tiltY = 0, shown = -1;
  function go(i) { target = Math.max(0, Math.min(NP - 1, i)); mTarget += 1.2; last = performance.now(); dirty = true; }
  addEventListener('wheel', function (e) { var d = e.deltaY; if (e.deltaMode === 1) d *= 30; target = Math.max(0, Math.min(NP - 1, target + d * .0021)); mTarget += d * .0032; last = performance.now(); dirty = true; }, { passive: true });
  var ty = null;
  addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', function (e) { if (ty == null) return; var y = e.touches[0].clientY, d = (ty - y) * 2.4; ty = y; target = Math.max(0, Math.min(NP - 1, target + d * .0021)); mTarget += d * .0032; last = performance.now(); dirty = true; }, { passive: true });
  addEventListener('touchend', function () { ty = null; });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') go(Math.round(target) + 1);
    if (e.key === 'ArrowUp' || e.key === 'PageUp') go(Math.round(target) - 1);
  });
  addEventListener('pointermove', function () { dirty = true; }, { passive: true });

  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function frame(t) {
    // snap to the nearest preset a moment after the last scroll
    if (t - last > 260) { var sn = Math.round(target); if (Math.abs(sn - target) > 1e-4) { target += (sn - target) * .2; dirty = true; } else target = sn; }
    var k = reduce ? 1 : .085;
    var dc = target - cur, dm = mTarget - m;
    if (Math.abs(dc) > 1e-4 || Math.abs(dm) > 1e-4) { cur += dc * k; m += dm * (reduce ? 1 : .07); dirty = true; } else { cur = target; m = mTarget; }
    var p = DEMO.pointer, tx = (p.sy / innerHeight - .5) * -12, tyy = (p.sx / innerWidth - .5) * 18;
    if (Math.abs(tx - tiltX) > .01 || Math.abs(tyy - tiltY) > .01) { tiltX = tx; tiltY = tyy; dirty = true; }
    if (dirty) { render(); dirty = false; }
    requestAnimationFrame(frame);
  }
  function render() {
    var a = Math.floor(cur), f = cur - a, b = Math.min(NP - 1, a + 1), mm = reduce ? 0 : m;
    rig.style.transform = 'rotateX(' + (tiltX - 8).toFixed(2) + 'deg) rotateY(' + tiltY.toFixed(2) + 'deg)';
    for (var i = 0; i < N; i++) {
      var A = pose(a, i, mm), B = pose(b, i, mm), s = smooth((f - i * .028) / (1 - N * .028)), lift = Math.sin(s * Math.PI) * R * .12, q = [];
      for (var j = 0; j < 7; j++) { var av = A[j], bv = B[j]; if (j >= 3 && j <= 5) { av = wrapDeg(av); bv = av + wrapDeg(bv - av); } q.push(av + (bv - av) * s); }
      cards[i].style.transform = 'translate3d(' + q[0].toFixed(1) + 'px,' + (q[1] - lift * .4).toFixed(1) + 'px,' + (q[2] + lift).toFixed(1) + 'px) rotateX(' + q[3].toFixed(1) + 'deg) rotateY(' + q[4].toFixed(1) + 'deg) rotateZ(' + q[5].toFixed(1) + 'deg) scale(' + q[6].toFixed(3) + ')';
    }
    // the list rolls past the reading line
    var lh = names[0].offsetHeight || 90;
    names.forEach(function (el, i) {
      var d = i - cur, ad = Math.abs(d), sc = Math.max(.42, 1 - ad * .2);
      var gap = d > 0 ? Math.min(d, 1) * lh * .95 : 0;
      el.style.transform = 'translateY(' + (d * lh * .92 + gap - lh / 2) + 'px) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = Math.max(0, 1 - ad * (d < 0 ? .45 : .36)).toFixed(3);
      el.classList.toggle('on', Math.round(cur) === i);
    });
    var on = Math.round(cur);
    descEl.style.opacity = Math.max(0, 1 - Math.abs(cur - on) * 3.2).toFixed(3);
    if (on !== shown) { shown = on; dName.textContent = String(on + 1).padStart(2, '0') + ' · ' + PRESETS[on].n; dText.textContent = PRESETS[on].d; idx.firstChild.nodeValue = String(on + 1).padStart(2, '0'); }
  }
  DEMO.fonts().then(function () { build(); addEventListener('resize', build); requestAnimationFrame(frame); });
})();
