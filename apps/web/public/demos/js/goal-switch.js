// Goal switch: a made-up home energy adviser's hero, "Make your home ___", with three goals: warmer, cheaper,
// quieter. The visitor picks one with a three-stop slider (drag it, scroll over the page, or press 1, 2 or 3). The
// keyword rolls to the new word and its underline draws again; the bar under each goal's point fills by how close
// the slider sits to that goal; and the flat, hard-shadow scene on the right takes itself apart and rebuilds as the
// slider moves: the same shapes travel between scenes, so the radiator's fins become the bars of a falling bill and
// then the frame of a window, the thermometer becomes a meter and then a pane, and the heat waves become a falling
// trend line and then sound waves that shrink. Our own code, words and drawings; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('scene'), g = cv.getContext('2d'), panel = cv.parentNode;
  var kw = document.getElementById('kw'), roll = document.getElementById('roll'), ulp = document.getElementById('ulp');
  var pts = [].slice.call(document.querySelectorAll('#pts li')), bars = pts.map(function (li) { return li.querySelector('.bar i'); });
  var slider = document.getElementById('slider'), knob = document.getElementById('knob'), fill = document.getElementById('fill'), labs = [].slice.call(slider.querySelectorAll('.lab'));
  var sticker = document.getElementById('sticker'), cap = document.getElementById('cap');
  var WORDS = ['warmer.', 'cheaper.', 'quieter.'], CAPS = ['Radiator · thermostat', 'Meter · coin stack', 'Window · curtains'], NAMES = ['Warmer', 'Cheaper', 'Quieter'];

  // ---- colours: our own three-colour flat palette; a look swaps the panel, the ink and the teal
  var INK = T ? T.fg : '#1d1d1f', PAPER = T ? (T.mode === 'dark' ? mix(T.bg, '#ffffff', .07) : mix(T.bg, '#ffffff', .6)) : '#fffdf6';
  panel.style.background = PAPER;
  var TEAL = T ? T.acc : '#1fa39c', CORAL = '#ff7a59', BUTTER = '#ffd166', MINT = T ? mix(T.acc, PAPER, .72) : '#cdeee9', SAND = T ? mix(T.acc, PAPER, .86) : '#f3e3c2', ROSE = '#ffd9cc';
  function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return '#' + A.map(function (x, i) { var v = Math.round(x + (B[i] - x) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }

  // ---- the parts: every shape has a place in each of the three scenes (a 100 x 130 box)
  function R(x, y, w, h, r, c, rot) { return { x: x, y: y, w: w, h: h, r: r, c: c, rot: rot || 0 }; }
  function sine(x, y0, y1, amp, ph) { var p = []; for (var i = 0; i < 20; i++) { var t = i / 19; p.push([x + Math.sin(t * Math.PI * 3 + ph) * amp, y0 + (y1 - y0) * t]); } return p; }
  function seg(x0, y0, x1, y1, zig) { var p = []; for (var i = 0; i < 20; i++) { var t = i / 19; p.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + (zig ? Math.sin(t * Math.PI * 4) * zig : 0)]); } return p; }
  function arc(cx, cy, r, a0, a1) { var p = []; for (var i = 0; i < 20; i++) { var a = a0 + (a1 - a0) * i / 19; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; }
  var H5 = [46, 38, 30, 22, 14], WIN = [R(20, 26, 6, 58, 1.5, PAPER), R(20, 21, 60, 6, 1.5, PAPER), R(47, 26, 6, 58, 1.5, PAPER), R(74, 26, 6, 58, 1.5, PAPER), R(15, 84, 70, 7, 2, PAPER)];
  var PARTS = [
    { k: 'r', s: [R(-60, 104, 220, 40, 0, SAND), R(-60, 98, 220, 46, 0, MINT), R(-60, 100, 220, 44, 0, ROSE)] },              // floor
    { k: 'r', s: [R(81, 28, 10, 58, 5, PAPER), R(10, 14, 70, 11, 5.5, PAPER), R(26, 27, 21, 57, 0, MINT)] },            // tube / meter / left pane
    { k: 'r', s: [R(84, 42, 4, 42, 2, CORAL), R(12, 16.5, 16, 6, 3, CORAL), R(53, 27, 21, 57, 0, MINT)] },              // mercury / meter fill / right pane
  ];
  for (var i = 0; i < 5; i++) PARTS.push({ k: 'r', s: [R(14 + i * 12, 60, 9, 38, 4.5, CORAL), R(10 + i * 13.5, 96 - H5[i], 10, H5[i], 2, TEAL), WIN[i]] }); // fins / bars / window
  PARTS.push({ k: 'r', s: [R(10, 97, 66, 6, 3, TEAL), R(6, 96, 74, 3, 1.5, INK), R(26, 93, 48, 6, 3, TEAL)] });          // pipe / axis / radiator under the sill
  PARTS.push({ k: 'r', s: [R(79.5, 79, 13, 13, 6.5, CORAL), R(74, 30, 21, 21, 10.5, BUTTER), R(31, 33, 11, 11, 5.5, BUTTER)] }); // bulb / coin / moon
  PARTS.push({ k: 'r', s: [R(8, 10, 18, 18, 9, BUTTER), R(72, 56, 25, 8, 4, BUTTER), R(61, 75.5, 10, 9, 2, CORAL)] });   // sun / coin / plant pot
  PARTS.push({ k: 'r', s: [R(5, 94, 7, 7, 3.5, INK), R(72, 65, 25, 8, 4, BUTTER), R(4, 18, 11, 72, 3, CORAL)] });       // valve / coin / curtain
  PARTS.push({ k: 'r', s: [R(73, 94, 7, 7, 3.5, INK), R(72, 74, 25, 8, 4, BUTTER), R(85, 18, 11, 72, 3, CORAL)] });     // valve / coin / curtain
  PARTS.push({ k: 'l', s: [sine(23, 54, 24, 3, 0), seg(15, 46, 70, 80, 0), arc(50, 56, 8, -.9, .9)] });                 // heat wave / trend line / sound wave
  PARTS.push({ k: 'l', s: [sine(39, 54, 20, 3, 1.2), seg(70, 80, 62, 79, 0), arc(50, 56, 14, -.9, .9)] });
  PARTS.push({ k: 'l', s: [sine(55, 54, 24, 3, 2.4), seg(70, 80, 67.5, 72.5, 0), arc(50, 56, 20, -.9, .9)] });
  var N = PARTS.length;
  // the order parts leave in: shuffled once, so the scene comes apart in a scatter, not a sweep
  PARTS.forEach(function (p, j) { p.d = ((j * 7) % N) / N * .38; p.sg = j % 2 ? 1 : -1; p.m = j ? 1 : 0; });

  function lerp(a, b, t) { return a + (b - a) * t; }
  function lc(a, b, t) { var A = hex(a), B = hex(b); return 'rgb(' + A.map(function (x, i) { return Math.round(x + (B[i] - x) * t); }).join(',') + ')'; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rr(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  var W = 0, H = 0, U = 1, OX = 0, OY = 0;
  function resize() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    U = Math.min(W / 100, H / 124) * .92; OX = (W - 100 * U) / 2; OY = (H - 130 * U) / 2 + 10;
    drawn = -1; placeWord(true);
  }
  function drawScene(s) {
    g.clearRect(0, 0, W, H);
    var k = Math.min(1, Math.floor(s)), u = s - k, q = clamp((s - 1.5) * 2);
    // a soft disc behind the scene, in the colour of the goal nearest the slider
    g.fillStyle = lc(mix(CORAL, PAPER, .86), mix(TEAL, PAPER, .86), clamp(s)); if (s > 1) g.fillStyle = lc(mix(TEAL, PAPER, .86), mix(BUTTER, PAPER, .7), clamp(s - 1));
    g.beginPath(); g.arc(OX + 50 * U, OY + 58 * U, 46 * U, 0, 7); g.fill();
    var lw = Math.max(1.6, U * .45), sh = U * 2.1;
    PARTS.forEach(function (p) {
      var t = ease(clamp((u - p.d) / .62)), A = p.s[k], B = p.s[k + 1] || p.s[k], lift = Math.sin(Math.PI * t) * 7 * p.m, spin = Math.sin(Math.PI * t) * 14 * p.sg * p.m;
      if (p.k === 'r') {
        var x = lerp(A.x, B.x, t), y = lerp(A.y, B.y, t) - lift, w = lerp(A.w, B.w, t), h = lerp(A.h, B.h, t), r = lerp(A.r, B.r, t);
        g.save(); g.translate(OX + (x + w / 2) * U, OY + (y + h / 2) * U); g.rotate((lerp(A.rot, B.rot, t) + spin) * Math.PI / 180);
        var X = -w / 2 * U, Y = -h / 2 * U;
        if (w * U > 3 && h * U > 3) { g.fillStyle = INK; rr(X + sh, Y + sh, w * U, h * U, r * U); g.fill(); }
        g.fillStyle = lc(A.c, B.c, t); rr(X, Y, w * U, h * U, r * U); g.fill();
        g.lineWidth = lw; g.strokeStyle = INK; g.stroke();
        g.restore();
      } else {
        var shrink = k === 1 ? 1 - .45 * q * t : 1;
        g.beginPath();
        for (var i = 0; i < 20; i++) {
          var px = lerp(A[i][0], B[i][0], t), py = lerp(A[i][1], B[i][1], t) - lift;
          if (shrink !== 1) { px = 50 + (px - 50) * shrink; py = 56 + (py - 56) * shrink; }
          if (i) g.lineTo(OX + px * U, OY + py * U); else g.moveTo(OX + px * U, OY + py * U);
        }
        g.lineWidth = U * 1.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.globalAlpha = k === 1 ? 1 - .5 * q * t : 1; g.stroke(); g.globalAlpha = 1;
      }
    });
    // little details that belong to one scene only fade in near it: a coin mark, the meter label, a draught gap
    var near = function (i) { return clamp(1 - Math.abs(s - i) * 3); };
    if (near(1) > 0) { g.globalAlpha = near(1); g.fillStyle = INK; g.font = '700 ' + (U * 10) + 'px "Inter Tight", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¢', OX + 84.5 * U, OY + 41 * U); g.font = '600 ' + (U * 3.6) + 'px "Space Grotesk", monospace'; g.textAlign = 'left'; g.fillText('THIS MONTH', OX + 12 * U, OY + 31 * U); g.globalAlpha = 1; }
    if (near(0) > 0) { g.globalAlpha = near(0); g.strokeStyle = INK; g.lineWidth = lw; for (var m = 0; m < 5; m++) { g.beginPath(); g.moveTo(OX + 91 * U, OY + (36 + m * 9) * U); g.lineTo(OX + 94 * U, OY + (36 + m * 9) * U); g.stroke(); } g.globalAlpha = 1; }
    if (near(2) > 0) { g.globalAlpha = near(2); g.fillStyle = TEAL; g.strokeStyle = INK; g.lineWidth = lw; for (var l = 0; l < 3; l++) { g.beginPath(); g.ellipse(OX + (63 + l * 3) * U, OY + (72 - l * 2) * U, 2.2 * U, 4.2 * U, (l - 1) * .5, 0, 7); g.fill(); g.stroke(); } g.globalAlpha = 1; }
  }

  // ---- the keyword, the points and the slider
  var cur = 0, target = 0, word = -1, drawn = -1;
  function placeWord(force) {
    var i = Math.max(0, Math.min(2, Math.round(cur)));
    if (i === word && !force) return;
    var changed = i !== word; word = i;
    var b = roll.children[i];
    roll.style.transform = 'translateY(' + (-i * b.offsetHeight) + 'px)';
    kw.style.width = (b.scrollWidth + 6) + 'px';
    pts.forEach(function (li, k) { li.classList.toggle('on', k === i); });
    labs.forEach(function (l, k) { l.classList.toggle('on', k === i); });
    sticker.textContent = 'Goal 0' + (i + 1) + ' / 03'; cap.textContent = CAPS[i];
    slider.setAttribute('aria-valuenow', i + 1); slider.setAttribute('aria-valuetext', NAMES[i]);
    if (changed) {
      var L = ulp.getTotalLength(); ulp.style.transition = 'none'; ulp.style.strokeDasharray = L; ulp.style.strokeDashoffset = reduce ? 0 : L;
      void ulp.getBoundingClientRect(); if (!reduce) { ulp.style.transition = 'stroke-dashoffset .7s cubic-bezier(.6,0,.2,1) .25s'; ulp.style.strokeDashoffset = 0; }
    }
  }
  function setTarget(v, snap) { target = Math.max(0, Math.min(2, v)); if (snap) target = Math.round(target); if (reduce) cur = target; }
  var dragging = false, snapT = null;
  function fromX(x) { var r = slider.querySelector('.track').getBoundingClientRect(); return (x - r.left) / r.width * 2; }
  slider.addEventListener('pointerdown', function (e) { dragging = true; slider.classList.add('drag'); slider.setPointerCapture(e.pointerId); setTarget(fromX(e.clientX)); });
  slider.addEventListener('pointermove', function (e) { if (dragging) setTarget(fromX(e.clientX)); });
  function up() { if (!dragging) return; dragging = false; slider.classList.remove('drag'); setTarget(target, true); }
  slider.addEventListener('pointerup', up); slider.addEventListener('pointercancel', up);
  addEventListener('wheel', function (e) { setTarget(target + e.deltaY * .0016); clearTimeout(snapT); snapT = setTimeout(function () { setTarget(target, true); }, 260); }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === '1' || e.key === '2' || e.key === '3') setTarget(+e.key - 1, true);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setTarget(Math.round(target) + 1, true);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setTarget(Math.round(target) - 1, true);
  });

  function frame() {
    cur += (target - cur) * (dragging ? .3 : .1);
    if (Math.abs(target - cur) < .0004) cur = target;
    if (cur !== drawn) {
      drawn = cur; drawScene(cur); placeWord();
      var pct = cur / 2;
      knob.style.left = 'calc(14px + (100% - 28px) * ' + pct.toFixed(4) + ')'; fill.style.width = (pct * 100).toFixed(2) + '%';
      bars.forEach(function (b, k) { b.style.width = (clamp(1 - Math.abs(cur - k)) * 100).toFixed(1) + '%'; });
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['italic 400 40px "Instrument Serif"', '700 40px "Inter Tight"', '600 12px "Space Grotesk"']).then(function () {
    resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
  });
})();
