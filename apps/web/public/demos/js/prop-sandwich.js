// Prop sandwich: a toy shop's winter page where one giant word lives between the background and the toys. The word
// runs off both edges behind four drawn toys (a clockwork robot, a parade drum, a humming top and a pocket rocket),
// so its letters pass behind arms, sticks and fins. Scroll: the word slides sideways at one speed while each toy
// rises at its own speed and tilts a little, with far snow behind and near flakes in front, so the stage has depth.
// Point at a toy and it comes forward and turns to its second angle (the same toy seen turned); click turns them all.
// Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fx'), main = cv.getContext('2d'), g = main;
  var layer = document.createElement('canvas'), lg = layer.getContext('2d'), dpr = 1;
  var S = DEMO.vscroll({ max: 1, wheel: .00055, touch: .0018, ease: reduce ? 1 : .075 });
  var BG = T ? T.bg : '#0f1a3d', WORD = T ? T.fg : '#f3e6c9', ACC = T ? T.acc : '#ff6a4d';
  var DARK = !T || T.mode === 'dark';
  var FONT = T ? T.font : 'Fraunces', TEXT = 'Wind me up.';
  var capIn = document.getElementById('capIn'), capNo = document.getElementById('capNo'), capName = document.getElementById('capName'), capLine = document.getElementById('capLine');
  var viewEl = document.getElementById('view'), viewHint = document.getElementById('viewHint');

  // ---- colour helpers
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mixc(a, b, t) { var A = hex(a), B = hex(b); return 'rgb(' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t); }).join(',') + ')'; }
  function lt(c, t) { return mixc(c, '#ffffff', t); }
  function dk(c, t) { return mixc(c, '#000000', t); }
  var RED = '#e0523a', CREAM = '#f4e8cf', MUST = '#f0b43c', TEAL = '#2f9c95', SKY = '#3d63c9', TIN = '#c9ccd3', GOLD = '#e2a93b';
  // a cylinder-like fill across x0..x1: dark edges, a soft highlight a third of the way in
  function cyl(x0, x1, c) { var gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, dk(c, .35)); gr.addColorStop(.3, lt(c, .28)); gr.addColorStop(.55, c); gr.addColorStop(1, dk(c, .42)); return gr; }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function circ(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function shine(x, y, r) { var gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(.35, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; circ(x, y, r); g.fill(); }
  function stick(x1, y1, x2, y2, w) { g.lineCap = 'round'; g.strokeStyle = '#d9b07a'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = w * .3; g.beginPath(); g.moveTo(x1, y1 - w * .2); g.lineTo(x2, y2 - w * .2); g.stroke(); g.fillStyle = CREAM; circ(x1, y1, w * .9); g.fill(); shine(x1, y1, w * .9); }

  // ---- the toys, each drawn twice: front (f) and turned (s). Units: the toy is about 100 tall, centred on 0,0.
  var ART = {
    robot: {
      f: function () {
        g.strokeStyle = '#6d717b'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -40); g.lineTo(0, -48); g.stroke();
        g.fillStyle = RED; circ(0, -50, 3.6); g.fill(); shine(0, -50, 3.6);
        // arms behind the body
        [-1, 1].forEach(function (sd) {
          g.lineCap = 'round'; g.strokeStyle = cyl(-4, 4, TIN); g.lineWidth = 7; g.beginPath(); g.moveTo(sd * 18, -10); g.quadraticCurveTo(sd * 32, -2, sd * 31, 12); g.stroke();
          g.strokeStyle = dk(TIN, .25); g.lineWidth = 3.4; g.beginPath(); g.arc(sd * 31, 17, 5, sd > 0 ? -2.4 : -.74 - Math.PI * .1, sd > 0 ? 1.2 : 2.5); g.stroke();
        });
        g.fillStyle = cyl(-18, 18, TIN); rr(-18, -33, 3, 6, 1.4); g.fill(); rr(15, -33, 3, 6, 1.4); g.fill();
        g.fillStyle = cyl(-16, 16, TIN); rr(-16, -40, 32, 22, 4.5); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; rr(-13, -38.5, 26, 3, 1.5); g.fill();
        [-7, 7].forEach(function (ex) { g.fillStyle = '#fdf6e6'; circ(ex, -30, 5.2); g.fill(); g.fillStyle = '#1b2240'; circ(ex + .6, -29.6, 2.6); g.fill(); g.fillStyle = '#fff'; circ(ex - 1.6, -31.8, 1.3); g.fill(); g.strokeStyle = dk(TIN, .4); g.lineWidth = 1; circ(ex, -30, 5.2); g.stroke(); });
        g.fillStyle = '#33384a'; rr(-8, -24.5, 16, 4, 1.5); g.fill(); g.strokeStyle = TIN; g.lineWidth = .8; for (var m = -5; m <= 5; m += 2.5) { g.beginPath(); g.moveTo(m, -24.5); g.lineTo(m, -20.5); g.stroke(); }
        g.fillStyle = '#3b3f4d'; g.fillRect(-5, -18.5, 10, 4);
        g.fillStyle = cyl(-20, 20, RED); rr(-20, -15, 40, 35, 6); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)'; rr(-17, -13, 34, 4, 2); g.fill();
        g.fillStyle = CREAM; rr(-12, -8, 24, 17, 3); g.fill();
        g.strokeStyle = '#2a2f40'; g.lineWidth = 1.3; circ(-4, 0.5, 5); g.stroke(); g.beginPath(); g.moveTo(-4, .5); g.lineTo(-1, -2.6); g.stroke();
        [[7, -4, MUST], [7, .5, TEAL], [7, 5, RED]].forEach(function (l) { g.fillStyle = l[2]; circ(l[0], l[1], 1.9); g.fill(); });
        g.fillStyle = dk(RED, .35); [[-16, -11], [16, -11], [-16, 16], [16, 16]].forEach(function (r) { circ(r[0], r[1], 1.2); g.fill(); });
        [-1, 1].forEach(function (sd) { g.fillStyle = cyl(sd * 4, sd * 14, TIN); g.fillRect(Math.min(sd * 4, sd * 13), 20, 9, 15); g.fillStyle = cyl(sd * 2, sd * 17, '#40465a'); rr(Math.min(sd * 2, sd * 17), 34, 15, 7, 3); g.fill(); });
      },
      s: function () {
        g.strokeStyle = '#6d717b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-1, -40); g.lineTo(-1, -48); g.stroke();
        g.fillStyle = RED; circ(-1, -50, 3.6); g.fill(); shine(-1, -50, 3.6);
        // the wind-up key on the back
        g.fillStyle = dk(GOLD, .2); g.fillRect(-21, -2, 9, 4);
        g.fillStyle = cyl(-34, -20, GOLD); g.beginPath(); g.ellipse(-26, -8, 5, 8, -.15, 0, 7); g.fill(); g.beginPath(); g.ellipse(-26, 8, 5, 8, .15, 0, 7); g.fill();
        g.fillStyle = dk(GOLD, .3); circ(-26, 0, 3); g.fill(); shine(-27, -8, 5);
        g.fillStyle = cyl(-11, 11, TIN); rr(-11, -40, 22, 22, 4); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; rr(-9, -38.5, 18, 3, 1.5); g.fill();
        g.fillStyle = '#fdf6e6'; rr(10, -34, 5, 8, 2); g.fill(); g.fillStyle = '#1b2240'; rr(13, -32.5, 2.4, 5, 1); g.fill();
        g.fillStyle = cyl(-4, 4, '#b5b8bf'); circ(-1, -29, 4.5); g.fill(); g.strokeStyle = dk(TIN, .45); g.lineWidth = 1; circ(-1, -29, 4.5); g.stroke(); circ(-1, -29, 2); g.stroke();
        g.fillStyle = '#3b3f4d'; g.fillRect(-4, -18.5, 8, 4);
        g.fillStyle = cyl(-13, 13, RED); rr(-13, -15, 26, 35, 5); g.fill();
        g.strokeStyle = dk(RED, .35); g.lineWidth = 1.4; for (var v = -8; v <= 8; v += 4) { g.beginPath(); g.moveTo(-6, v); g.lineTo(6, v); g.stroke(); }
        g.fillStyle = cyl(-5, 5, TIN); g.fillRect(-5, 20, 10, 15); g.fillStyle = cyl(-6, 13, '#40465a'); rr(-6, 34, 19, 7, 3); g.fill();
        g.lineCap = 'round'; g.strokeStyle = cyl(-4, 8, TIN); g.lineWidth = 7; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(6, 2, 7, 12); g.stroke();
        g.strokeStyle = dk(TIN, .25); g.lineWidth = 3.4; g.beginPath(); g.arc(9, 17, 5, -2.2, 1.6); g.stroke();
      },
    },
    drum: {
      f: function () {
        stick(-36, -38, 12, -18, 3.2);
        g.fillStyle = cyl(-30, 30, RED); g.beginPath(); g.moveTo(-30, -16); g.lineTo(-30, 24); g.ellipse(0, 24, 30, 8, 0, Math.PI, 0, true); g.lineTo(30, -16); g.closePath(); g.fill();
        // zigzag cord between the rims, with lugs
        g.strokeStyle = GOLD; g.lineWidth = 1.6; g.beginPath();
        for (var i = 0; i <= 8; i++) { var a = Math.PI - i / 8 * Math.PI, x = Math.cos(a) * 29, yt = -11 + Math.sin(a) * 7.5, yb = 20 + Math.sin(a) * 7.5; if (i % 2) g.lineTo(x, yb); else if (i) g.lineTo(x, yt); else g.moveTo(x, yt); }
        g.stroke();
        g.fillStyle = dk(GOLD, .15); for (i = 1; i < 8; i += 2) { var a2 = Math.PI - i / 8 * Math.PI; rr(Math.cos(a2) * 29 - 2, 18 + Math.sin(a2) * 7.5, 4, 4, 1); g.fill(); }
        [[-16, -10], [20, 26]].forEach(function (b) { g.fillStyle = cyl(-30, 30, SKY); g.beginPath(); g.ellipse(0, b[1], 30, 8, 0, 0, Math.PI); g.lineTo(-30, b[0] - (b[0] < 0 ? 0 : 0)); g.ellipse(0, b[0], 30, 8, 0, Math.PI, 0, true); g.closePath(); g.fill(); });
        g.fillStyle = CREAM; g.beginPath(); g.ellipse(0, -16, 29, 7.6, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(160,120,70,.25)'; g.beginPath(); g.ellipse(0, -16, 9, 2.6, 0, 0, 7); g.fill();
        g.strokeStyle = lt(SKY, .3); g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -16, 30, 8, 0, 0, 7); g.stroke();
        stick(36, -36, -14, -17, 3.2);
      },
      s: function () {
        g.fillStyle = dk(SKY, .4); g.beginPath(); g.ellipse(3, 8, 36, 37, 0, 0, 7); g.fill();
        g.fillStyle = cyl(-36, 36, SKY); circ(0, 4, 36); g.fill();
        g.fillStyle = GOLD; for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; g.save(); g.translate(Math.cos(a) * 33, 4 + Math.sin(a) * 33); g.rotate(a); rr(-2.5, -2, 5, 4, 1); g.fill(); g.restore(); }
        var hg = g.createRadialGradient(-8, -6, 4, 0, 4, 30); hg.addColorStop(0, '#fffaf0'); hg.addColorStop(1, '#e6d3ad'); g.fillStyle = hg; circ(0, 4, 29); g.fill();
        g.fillStyle = 'rgba(150,110,60,.22)'; circ(0, 4, 9); g.fill();
        g.strokeStyle = 'rgba(150,110,60,.25)'; g.lineWidth = 1; circ(0, 4, 26); g.stroke();
        stick(-38, -28, 26, 30, 3.2); stick(38, -26, -24, 32, 3.2);
      },
    },
    top: {
      body: function (clipOnly) { g.beginPath(); g.moveTo(0, -28); g.bezierCurveTo(22, -28, 36, -12, 36, 2); g.bezierCurveTo(36, 18, 14, 30, 0, 42); g.bezierCurveTo(-14, 30, -36, 18, -36, 2); g.bezierCurveTo(-36, -12, -22, -28, 0, -28); g.closePath(); },
      f: function () {
        g.fillStyle = cyl(-2.5, 2.5, '#b9bcc4'); g.fillRect(-2.5, -46, 5, 20); g.fillStyle = RED; circ(0, -47, 4.4); g.fill(); shine(0, -47, 4.4);
        ART.top.body(); g.save(); g.clip();
        var bands = [CREAM, MUST, RED, CREAM, TEAL, MUST];
        for (var i = 0; i < bands.length; i++) { var y = -30 + i * 12.5; g.fillStyle = bands[i]; g.beginPath(); g.ellipse(0, y, 40, 6, 0, 0, Math.PI); g.lineTo(-40, y + 12.5); g.ellipse(0, y + 12.5, 40, 6, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.fillRect(-40, y, 80, 12.5); }
        var sh = g.createLinearGradient(-36, 0, 36, 0); sh.addColorStop(0, 'rgba(0,0,0,.38)'); sh.addColorStop(.32, 'rgba(255,255,255,.22)'); sh.addColorStop(.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = sh; g.fillRect(-40, -30, 80, 75);
        g.restore();
        g.fillStyle = dk(MUST, .1); g.beginPath(); g.ellipse(0, -26.5, 10, 2.6, 0, 0, 7); g.fill();
      },
      s: function () {
        g.fillStyle = dk(MUST, .45); circ(2, 7, 36); g.fill();
        var rings = [TEAL, CREAM, RED, MUST, CREAM, RED], r = 36;
        rings.forEach(function (c, i) { g.fillStyle = c; circ(0, 4, r - i * 5.2); g.fill(); });
        g.save(); circ(0, 4, 36); g.clip(); g.strokeStyle = 'rgba(30,25,40,.25)'; g.lineWidth = 2.2; g.beginPath();
        for (var k = 0; k < 140; k++) { var a = k * .13, rad = 4 + k * .23; g.lineTo(Math.cos(a) * rad, 4 + Math.sin(a) * rad); } g.stroke();
        var sh = g.createRadialGradient(-12, -8, 2, 0, 4, 38); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = sh; circ(0, 4, 36); g.fill();
        g.restore();
        g.fillStyle = '#b9bcc4'; circ(0, 4, 6); g.fill(); g.fillStyle = RED; circ(0, 4, 4.4); g.fill(); shine(0, 4, 4.4);
      },
    },
    rocket: {
      f: function () {
        [-1, 1].forEach(function (sd) { g.fillStyle = cyl(sd * 14, sd * 27, TEAL); g.beginPath(); g.moveTo(sd * 14, 2); g.quadraticCurveTo(sd * 27, 12, sd * 27, 32); g.lineTo(sd * 14, 24); g.closePath(); g.fill(); });
        g.fillStyle = '#3a3f52'; g.beginPath(); g.moveTo(-9, 22); g.lineTo(9, 22); g.lineTo(11, 31); g.lineTo(-11, 31); g.closePath(); g.fill();
        g.fillStyle = cyl(-15, 15, CREAM); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(15, -34, 16, -8, 15, 24); g.lineTo(-15, 24); g.bezierCurveTo(-16, -8, -15, -34, 0, -46); g.closePath(); g.fill();
        g.save(); g.clip(); g.fillStyle = cyl(-15, 15, RED); g.fillRect(-16, -48, 32, 20); g.fillStyle = cyl(-15, 15, RED); g.fillRect(-16, 10, 32, 4); g.restore();
        g.fillStyle = cyl(-8, 8, TIN); circ(0, -10, 8); g.fill(); g.fillStyle = '#25417a'; circ(0, -10, 5.6); g.fill(); shine(-1, -11, 5.6);
        g.fillStyle = cyl(-3, 3, TEAL); rr(-2.6, 12, 5.2, 21, 2); g.fill();
      },
      s: function () {
        for (var i = 0; i < 3; i++) { g.save(); g.rotate(i / 3 * Math.PI * 2 - Math.PI / 2); g.fillStyle = cyl(-3, 3, TEAL); rr(-3.5, 10, 7, 26, 3); g.fill(); g.restore(); }
        g.fillStyle = cyl(-17, 17, CREAM); circ(0, 0, 17); g.fill();
        g.strokeStyle = RED; g.lineWidth = 3; circ(0, 0, 14); g.stroke();
        g.fillStyle = '#3a3f52'; circ(0, 0, 9.5); g.fill(); g.fillStyle = '#1e2231'; circ(0, 0, 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; circ(0, 0, 7.8); g.stroke();
        shine(-4, -5, 12);
      },
    },
  };
  var PROPS = [
    { id: 'drum', x: .2, y: .66, size: .34, sp: .16, rot: -.16, drift: .05, no: 'No. 02 · £32', name: 'Parade drum', line: 'Birch shell, two sticks and a soft skin. Loud enough for a hallway parade.', views: ['Front view', 'Lying on its side'] },
    { id: 'rocket', x: .67, y: .29, size: .24, sp: .3, rot: .32, drift: -.04, no: 'No. 04 · £9', name: 'Pocket rocket', line: 'Painted pine with three fins. Small enough to fit a coat pocket.', views: ['Side view', 'Seen from below'] },
    { id: 'robot', x: .47, y: .56, size: .53, sp: .17, rot: .08, drift: 0, no: 'No. 01 · £24', name: 'Clockwork robot', line: 'Tin, wound with a key, walks six steps across the table.', views: ['Front view', 'Side view, key out'] },
    { id: 'top', x: .8, y: .68, size: .32, sp: .1, rot: .22, drift: -.06, no: 'No. 03 · £12', name: 'Humming top', line: 'Press the knob and it spins and sings. Six painted bands.', views: ['Front view', 'Seen from above'] },
  ];
  PROPS.forEach(function (p, i) { p.hot = 0; p.phi = 0; p.flip = 0; p.z = i; p.sx = 0; p.sy = 0; p.ss = 0; });

  // ---- snow: a far layer behind the word, and a few big soft flakes in front of everything
  function R(i, k) { var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
  var FAR = [], NEAR = [];
  for (var i = 0; i < 90; i++) FAR.push([R(i, 1), R(i, 2) * 1.2, .6 + R(i, 3) * 1.6, .15 + R(i, 4) * .35]);
  for (i = 0; i < 7; i++) NEAR.push([.05 + R(i, 7) * .9, .35 + R(i, 8) * 1.3, 10 + R(i, 9) * 22]);

  var W = 0, H = 0, wordW = 0, wordSize = 0;
  function resize() {
    dpr = DEMO.fitCanvas(cv, main); W = cv.clientWidth; H = cv.clientHeight;
    layer.width = cv.width; layer.height = cv.height; lg.setTransform(dpr, 0, 0, dpr, 0, 0); sig = '';
    wordSize = H * .6;
    main.font = '700 ' + wordSize + 'px "' + FONT + '"';
    wordW = main.measureText(TEXT).width;
  }

  // ---- input
  var hover = -1, flipAll = 0, mouseIn = false, touchHover = -1;
  addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') mouseIn = true; });
  document.documentElement.addEventListener('pointerleave', function () { mouseIn = false; });
  addEventListener('pointerdown', function (e) {
    var hit = hitTest(e.clientX, e.clientY);
    if (e.pointerType === 'touch' && hit >= 0 && hit !== touchHover) { touchHover = hit; return; }
    flipAll = 1 - flipAll; PROPS.forEach(function (p, k) { p.delay = performance.now() + k * 90; });
  });
  addEventListener('keydown', function (e) { if (e.key === 'Enter') { flipAll = 1 - flipAll; PROPS.forEach(function (p, k) { p.delay = performance.now() + k * 90; }); } });
  function hitTest(x, y) {
    var best = -1, bz = -1;
    PROPS.forEach(function (p, k) { var hw = p.ss * 40, hh = p.ss * 50; if (Math.abs(x - p.sx) < hw && Math.abs(y - p.sy) < hh && p.z > bz) { best = k; bz = p.z; } });
    return best;
  }
  var shownCap = 2;
  function caption(k) {
    if (k === shownCap) return; shownCap = k; var p = PROPS[k];
    if (reduce) { fill(); return; }
    capIn.classList.add('swap'); clearTimeout(caption.t); caption.t = setTimeout(function () { fill(); capIn.classList.remove('swap'); }, 220);
    function fill() { capNo.textContent = p.no; capName.textContent = p.name; capLine.textContent = p.line; }
  }

  // ---- drawing
  function background(p) {
    if (DARK) { var gr = g.createRadialGradient(W * .5, H * .45, H * .1, W * .5, H * .5, Math.max(W, H) * .8); gr.addColorStop(0, lt(BG, .1)); gr.addColorStop(1, dk(BG, .35)); g.fillStyle = gr; }
    else { var gl = g.createRadialGradient(W * .5, H * .45, H * .1, W * .5, H * .5, Math.max(W, H) * .8); gl.addColorStop(0, lt(BG, .35)); gl.addColorStop(1, dk(BG, .08)); g.fillStyle = gl; }
    g.fillRect(0, 0, W, H);
    g.fillStyle = WORD;
    FAR.forEach(function (f) { var y = ((f[1] - p * .12) % 1.2 + 1.2) % 1.2 * H - H * .1; g.globalAlpha = f[3] * (DARK ? 1 : .5); circ(f[0] * W, y, f[2]); g.fill(); });
    g.globalAlpha = 1;
  }
  function word(p) {
    var x0 = W * .04, x1 = W - wordW - W * .04, x = x0 + (x1 - x0) * p;
    g.font = '700 ' + wordSize + 'px "' + FONT + '"'; g.textBaseline = 'alphabetic'; g.fillStyle = WORD;
    g.fillText(TEXT, x, H * .5 + wordSize * .34);
  }
  function shadow(x, y, w) {
    var gr = g.createRadialGradient(x, y, 1, x, y, w); gr.addColorStop(0, DARK ? 'rgba(0,0,0,.42)' : 'rgba(20,20,30,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(x, y); g.scale(1, .22); g.translate(-x, -y); g.fillStyle = gr; circ(x, y, w); g.fill(); g.restore();
  }
  function drawProp(p, pr, now) {
    var unit = H * p.size / 100, lift = p.hot;
    var x = W * (p.x + p.drift * (pr - .5) * 2), y = H * p.y - pr * H * p.sp - lift * unit * 8;
    var sc = unit * (1 + lift * .14), tilt = p.rot * pr + S.v * 1.6 * (p.sp + .1) * 10 + lift * -.04;
    p.sx = x; p.sy = y; p.ss = sc;
    shadow(x + unit * 6, H * p.y - pr * H * p.sp * .5 + unit * 56, unit * (34 + lift * 6) * (1 - lift * .15));
    // the toy and its tag go on their own layer first, so the whole toy can cast one soft shadow onto the word
    var bx = Math.max(0, x - sc * 70), by = Math.max(0, y - sc * 75), bw = Math.min(W - bx, sc * 150), bh = Math.min(H - by, sc * 140);
    g = lg; g.clearRect(bx, by, bw, bh);
    g.save(); g.translate(x, y); g.rotate(tilt);
    var c = Math.cos(p.phi), sx = Math.max(.04, Math.abs(c));
    g.scale(sc * sx, sc);
    (c >= 0 ? ART[p.id].f : ART[p.id].s)();
    // the shade that sweeps across while it turns
    if (sx < .98) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,14,40,' + ((1 - sx) * .5).toFixed(3) + ')'; g.fillRect(-60, -60, 120, 120); g.globalCompositeOperation = 'source-over'; }
    g.restore();
    // a paper tag on a string, numbered like a shop label
    var tx = x + unit * 30 * (1 + lift * .14), ty = y - unit * 38 * (1 + lift * .14);
    g.save(); g.translate(tx, ty); g.rotate(.18 + tilt * .5 - lift * .2);
    g.strokeStyle = DARK ? 'rgba(243,230,201,.6)' : 'rgba(40,30,20,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-unit * 8, unit * 5); g.quadraticCurveTo(-unit * 3, -unit * 2, 0, 0); g.stroke();
    var tw = 46 + lift * 26, th = 20;
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(0, 0); g.lineTo(8, -th / 2); g.lineTo(tw, -th / 2); g.lineTo(tw, th / 2); g.lineTo(8, th / 2); g.closePath(); g.fill();
    g.fillStyle = BG; circ(6, 0, 2); g.fill();
    g.fillStyle = '#20202a'; g.font = '600 9.5px "Space Grotesk"'; g.textBaseline = 'middle';
    g.fillText(lift > .5 ? p.no.toUpperCase() : p.no.split(' · ')[0].toUpperCase(), 13, .5);
    g.restore();
    g = main;
    if (bw <= 0 || bh <= 0) return;
    g.save(); g.shadowColor = DARK ? 'rgba(2,4,20,.5)' : 'rgba(30,25,20,.28)'; g.shadowBlur = (18 + lift * 22) * dpr; g.shadowOffsetX = (10 + lift * 14) * dpr; g.shadowOffsetY = (14 + lift * 20) * dpr;
    g.drawImage(layer, bx * dpr, by * dpr, bw * dpr, bh * dpr, bx, by, bw, bh); g.restore();
  }
  function near(p) {
    NEAR.forEach(function (n) {
      var y = (n[1] - p * 1.1) * H, x = n[0] * W; if (y < -60 || y > H + 60) return;
      var gr = g.createRadialGradient(x, y, 0, x, y, n[2]); gr.addColorStop(0, DARK ? 'rgba(243,236,220,.5)' : 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(243,236,220,0)');
      g.fillStyle = gr; circ(x, y, n[2]); g.fill();
    });
  }

  var last = performance.now(), lastView = '', sig = '';
  function frame(now) {
    var dt = Math.min(50, now - last); last = now;
    var pr = S.progress(), k = reduce ? 1 : Math.min(1, dt / 140);
    hover = mouseIn ? hitTest(DEMO.pointer.x, DEMO.pointer.y) : touchHover;
    PROPS.forEach(function (p, j) {
      var h = hover === j ? 1 : 0;
      p.hot += (h - p.hot) * k; if (Math.abs(p.hot - h) < .002) p.hot = h;
      if (!p.delay || now >= p.delay) p.flip = flipAll;
      var want = ((p.flip ? 1 : 0) ^ h) * Math.PI;
      p.phi += (want - p.phi) * (reduce ? 1 : Math.min(1, dt / 120)); if (Math.abs(p.phi - want) < .002) p.phi = want;
    });
    if (hover >= 0) caption(hover);
    var cp = PROPS[shownCap], v = cp.views[Math.abs(Math.cos(cp.phi)) < 1e-9 || Math.cos(cp.phi) < 0 ? 1 : 0];
    if (v !== lastView) { viewEl.textContent = v; lastView = v; viewHint.textContent = flipAll ? 'Click to turn them back' : 'Point at a toy to turn it'; }
    PROPS.forEach(function (p, j) { p.z = j + p.hot * 10; });
    var ns = [pr.toFixed(4), S.v.toFixed(4)].concat(PROPS.map(function (p) { return p.hot.toFixed(3) + ',' + p.phi.toFixed(3); })).join('|');
    if (ns === sig) { requestAnimationFrame(frame); return; } sig = ns;
    var order = PROPS.slice().sort(function (a, b) { return a.z - b.z; });
    background(pr);
    word(pr);
    order.forEach(function (p) { drawProp(p, pr, now); });
    near(pr);
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  DEMO.fonts(['700 80px "' + FONT + '"', '600 10px "Space Grotesk"', 'italic 500 30px Fraunces', 'italic 600 20px Fraunces']).then(function () { resize(); requestAnimationFrame(frame); });
})();
