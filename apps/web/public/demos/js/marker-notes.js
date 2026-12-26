// Marker notes: a framed poster (a dusk rooftop scene, painted in code) with a big headline that mixes a heavy
// sans with one italic serif word. Scrolling draws hand-made marker notes onto the words, one after another: a
// loop around the last word, a scribble under the italic word, a sparkle, a smiley sticker that pops on and a
// little handwritten aside with an arrow. Scroll back and the notes rub out. A click brings the next line and a
// new marker colour. Pointing moves the scene's layers. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var card = document.getElementById('card'), cv = document.getElementById('scene'), g = cv.getContext('2d');
  var hl = document.getElementById('hl'), svg = document.getElementById('marks'), countEl = document.getElementById('count');
  var NS = 'http://www.w3.org/2000/svg';
  if (T && T.font === 'Syne') document.body.classList.add('wide');
  if (T) { var tv = document.getElementById('tintv'); tv.style.background = T.acc; tv.style.opacity = T.mode === 'dark' ? '.55' : '.32'; }

  // Lines: tokens of [word, role]; roles: s = gets the sticker, u = italic word with the scribble, a = the arrow
  // points at it, o = gets the loop. Every word here is our own.
  var SETS = [
    { t: [['we'], ['make', 's'], [T ? T.words[0].toLowerCase() : 'noise', 'u'], ['for'], ['/'], ['people', 'a'], ['who'], ['scroll', 'o']], note: "that's you" },
    { t: [['big', 's'], ['ideas', 'u'], ['for'], ['/'], ['small', 'a'], ['screens', 'o']], note: 'yes, yours' },
    { t: [['made', 's'], ['to'], ['stop', 'u'], ['/'], ['your', 'a'], ['thumb', 'o']], note: 'this one' },
  ];
  var INKS = ['#ffe14d', '#7cf0c5', '#ff9bd2'], STICK = ['#6f8cff', '#ff6a3d', '#2fd1a0'];
  var setI = 0;

  function buildLine() {
    hl.innerHTML = '';
    SETS[setI].t.forEach(function (tk, i) {
      if (tk[0] === '/') { hl.appendChild(document.createElement('br')); return; }
      var el = document.createElement(tk[1] === 'u' ? 'em' : 'span'); el.className = 'wd'; el.textContent = tk[0];
      if (tk[1]) el.setAttribute('data-k', tk[1]);
      hl.appendChild(el); hl.appendChild(document.createTextNode(' '));
    });
  }

  // ---- the painted scene: sky, a striped low sun, hills, a rooftop with a water tower and a billboard
  var W = 0, H = 0;
  function hills(y, amp, f, ph, col, ox) {
    g.fillStyle = col; g.beginPath(); g.moveTo(-60 + ox, H);
    for (var x = -60; x <= W + 60; x += 20) g.lineTo(x + ox, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.3 + ph * 1.7) * amp * .35);
    g.lineTo(W + 60 + ox, H); g.closePath(); g.fill();
  }
  function scene(px, py, zoom) {
    g.save(); g.clearRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#ffcf9e'); sky.addColorStop(.42, '#ff8a6a'); sky.addColorStop(.75, '#a0417a'); sky.addColorStop(1, '#3a1840');
    g.fillStyle = sky; g.fillRect(-40, -40, W + 80, H + 80);
    // sun with stripes cut out of its lower half
    var sx = W * .5 + px * 10, sy = H * .5 + py * 8, sr = Math.min(W, H) * .3;
    var sun = g.createLinearGradient(0, sy - sr, 0, sy + sr); sun.addColorStop(0, '#fff2b8'); sun.addColorStop(1, '#ff7a3d');
    g.save(); g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.clip(); g.fillStyle = sun; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    g.globalCompositeOperation = 'destination-out';
    for (var i = 0; i < 6; i++) { var yy = sy + sr * (.12 + i * .15), hh = sr * (.025 + i * .012); g.fillRect(sx - sr, yy, sr * 2, hh); }
    g.restore();
    // birds
    g.strokeStyle = 'rgba(60,20,50,.7)'; g.lineWidth = 2; g.lineCap = 'round';
    [[.22, .22], [.27, .18], [.31, .25], [.74, .16], [.79, .2]].forEach(function (b, k) {
      var bx = W * b[0] + px * 18, by = H * b[1] + py * 10, s = 7 + (k % 2) * 3;
      g.beginPath(); g.moveTo(bx - s, by); g.quadraticCurveTo(bx - s / 2, by - s * .7, bx, by); g.quadraticCurveTo(bx + s / 2, by - s * .7, bx + s, by); g.stroke();
    });
    hills(H * .64, H * .04, .006, 1.2, '#7a2f6a', px * 22);
    hills(H * .72, H * .035, .009, 2.8, '#57204f', px * 40);
    // rooftop line with a water tower, antenna and billboard
    var ox = px * 70, oy = py * 14, roof = H * .8 + oy;
    g.fillStyle = '#2a0f2c';
    g.fillRect(-80 + ox, roof, W + 160, H - roof + 40);
    g.fillRect(W * .08 + ox, roof - H * .06, W * .22, H * .06 + 2);
    var tx = W * .16 + ox, ty = roof - H * .06;
    g.fillRect(tx - 4, ty - H * .12, 4, H * .12); g.fillRect(tx + W * .06, ty - H * .12, 4, H * .12);
    g.beginPath(); g.moveTo(tx - W * .012, ty - H * .12); g.lineTo(tx + W * .074, ty - H * .12); g.lineTo(tx + W * .068, ty - H * .23); g.lineTo(tx - W * .006, ty - H * .23); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(tx - W * .012, ty - H * .23); g.lineTo(tx + W * .031, ty - H * .28); g.lineTo(tx + W * .074, ty - H * .23); g.closePath(); g.fill();
    g.fillRect(W * .44 + ox, roof - H * .2, 3, H * .2); g.fillRect(W * .44 - 14 + ox, roof - H * .17, 31, 3); g.fillRect(W * .44 - 9 + ox, roof - H * .13, 21, 3);
    // billboard
    var bx = W * .7 + ox, bw = W * .2, bh = H * .13, by2 = roof - H * .24;
    g.fillRect(bx + bw * .2, by2 + bh, 5, H * .11); g.fillRect(bx + bw * .78, by2 + bh, 5, H * .11);
    g.fillStyle = '#fbf4ea'; g.fillRect(bx, by2, bw, bh);
    g.fillStyle = '#2a0f2c'; g.fillRect(bx + bw * .06, by2 + bh * .2, bw * .5, bh * .16); g.fillRect(bx + bw * .06, by2 + bh * .46, bw * .34, bh * .12);
    g.fillStyle = '#ff6a3d'; g.beginPath(); g.arc(bx + bw * .8, by2 + bh * .5, bh * .3, 0, 7); g.fill();
    g.fillStyle = '#2a0f2c'; g.fillRect(bx + bw * .06, by2 + bh * .7, bw * .42, bh * .08);
    g.restore();
  }

  // ---- marks
  var marks = [], last = { p: -1 };
  function el(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function poly(pts) { return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L'); }
  function box(k) { var w = hl.querySelector('[data-k="' + k + '"]'), c = card.getBoundingClientRect(), r = w.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; }
  function buildMarks() {
    svg.innerHTML = ''; marks = [];
    var ink = INKS[setI], sw = Math.max(3, Math.min(W, H) * .007);
    var o = box('o'), u = box('u'), s = box('s'), a = box('a');
    // 1 loop around the last word: a tilted hand ellipse that overshoots its start
    var cx = o.x + o.w / 2, cy = o.y + o.h * .55, rx = o.w / 2 + o.h * .32, ry = o.h * .5, pts = [];
    for (var i = 0; i <= 80; i++) { var t = -.12 + i / 80 * 1.2, an = t * Math.PI * 2 - 2.4, wob = 1 + .05 * Math.sin(t * 9); pts.push([cx + Math.cos(an) * rx * wob, cy + Math.sin(an) * ry * wob]); }
    var rot = 'rotate(-4 ' + cx.toFixed(0) + ' ' + cy.toFixed(0) + ')';
    // 2 scribble under the italic word: a swoosh out and a shorter one back
    var y0 = u.y + u.h * .92, up = [];
    for (i = 0; i <= 30; i++) { var k = i / 30; up.push([u.x - 6 + k * (u.w + 12), y0 + Math.sin(k * Math.PI * 3) * 4 + k * 5]); }
    for (i = 0; i <= 20; i++) { k = i / 20; up.push([u.x + u.w + 4 - k * u.w * .8, y0 + 12 + Math.sin(k * Math.PI * 2) * 3]); }
    // 3 sparkle at the loop's top right
    var spx = o.x + o.w + o.h * .45, spy = o.y - o.h * .08, R = o.h * .24;
    var spark = 'M' + spx + ',' + (spy - R) + ' Q' + spx + ',' + spy + ' ' + (spx + R) + ',' + spy + ' Q' + spx + ',' + spy + ' ' + spx + ',' + (spy + R) + ' Q' + spx + ',' + spy + ' ' + (spx - R) + ',' + spy + ' Q' + spx + ',' + spy + ' ' + spx + ',' + (spy - R);
    // 5 aside and arrow pointing at a word on the second line
    var nx = Math.max(16, a.x - a.h * 1.4), ny = a.y - a.h * .12, ax1 = a.x + a.w * .3, ay1 = a.y + a.h * .12;
    var arrow = 'M' + (nx + a.h * .9) + ',' + (ny + 8) + ' C' + (nx + a.h * 1.2) + ',' + (ny + a.h * .45) + ' ' + (ax1 - a.h * .5) + ',' + (ay1 - a.h * .3) + ' ' + ax1 + ',' + ay1 +
      ' M' + (ax1 - 14) + ',' + (ay1 - 4) + ' L' + ax1 + ',' + ay1 + ' L' + (ax1 - 4) + ',' + (ay1 - 15);
    function stroke(d, extra) {
      var gEl = el('g', extra || {}), p1 = el('path', { d: d, stroke: ink, 'stroke-width': sw, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: .96 });
      var p2 = el('path', { d: d, stroke: ink, 'stroke-width': sw * .45, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1, opacity: .55, transform: 'translate(1.5 1)' });
      gEl.appendChild(p1); gEl.appendChild(p2); svg.appendChild(gEl); return { kind: 'line', paths: [p1, p2] };
    }
    marks.push(stroke(poly(pts), { transform: rot }));
    marks.push(stroke(poly(up)));
    marks.push(stroke(spark));
    // 4 sticker: a smiley disc that pops onto the first word
    var stR = Math.min(s.h * .42, 46), stx = s.x + s.w * .62, sty = s.y + s.h * .08, st = el('g', { transform: 'translate(' + stx + ' ' + sty + ') scale(0)' });
    st.appendChild(el('circle', { r: stR, fill: STICK[setI], stroke: '#fbf4ea', 'stroke-width': 3 }));
    st.appendChild(el('circle', { cx: -stR * .3, cy: -stR * .18, r: stR * .09, fill: '#1d1916' }));
    st.appendChild(el('circle', { cx: stR * .3, cy: -stR * .18, r: stR * .09, fill: '#1d1916' }));
    st.appendChild(el('path', { d: 'M' + (-stR * .5) + ',' + (stR * .12) + ' Q0,' + (stR * .72) + ' ' + (stR * .5) + ',' + (stR * .12), stroke: '#1d1916', 'stroke-width': Math.max(2.5, stR * .09), fill: 'none' }));
    svg.appendChild(st); marks.push({ kind: 'pop', el: st, x: stx, y: sty });
    var note = el('text', { x: nx, y: ny, fill: ink, 'font-family': 'Instrument Serif, serif', 'font-style': 'italic', 'font-size': Math.round(a.h * .42), opacity: 0 });
    note.textContent = SETS[setI].note; svg.appendChild(note);
    var arr = stroke(arrow); arr.note = note; marks.push(arr);
    last.p = -1;
  }
  function backOut(k) { var c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }

  // ---- input
  var sc = DEMO.vscroll({ max: 1, wheel: .0008, ease: .1 }), redraw = 1, lastSig = '';
  card.addEventListener('click', function () { setI = (setI + 1) % SETS.length; buildLine(); buildMarks(); redraw = reduce ? 1 : 0; lastSig = ''; });

  function resize() { DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight; buildMarks(); lastSig = ''; }
  function frame() {
    var p = Math.max(0, Math.min(1, sc.cur)), P = DEMO.pointer, px = P.sx / innerWidth - .5, py = P.sy / innerHeight - .5;
    if (redraw < 1) { redraw = Math.min(1, redraw + .05); if (redraw > .995) redraw = 1; }
    var sig = [p.toFixed(4), px.toFixed(4), py.toFixed(4), redraw.toFixed(3), setI, W, H].join();
    if (sig !== lastSig) {
      lastSig = sig;
      scene(px, py, 1 + p * .07);
      var q = p * redraw * 5.15, done = 0;
      marks.forEach(function (m, i) {
        var k = Math.max(0, Math.min(1, q - i)), e = k * k * (3 - 2 * k); if (k >= 1) done++;
        if (m.kind === 'line') { m.paths.forEach(function (pa) { pa.setAttribute('stroke-dashoffset', (1 - e).toFixed(4)); }); if (m.note) m.note.setAttribute('opacity', Math.min(1, k * 3).toFixed(3)); }
        else m.el.setAttribute('transform', 'translate(' + m.x.toFixed(1) + ' ' + m.y.toFixed(1) + ') rotate(' + ((1 - k) * -40 - 8).toFixed(1) + ') scale(' + (k <= 0 ? 0 : backOut(k)).toFixed(3) + ')');
      });
      countEl.textContent = 'Notes ' + done + ' / 5';
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['800 40px "Inter Tight"', 'italic 400 40px "Instrument Serif"', '500 12px "Space Grotesk"']).then(function () {
    buildLine(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
  });
})();
