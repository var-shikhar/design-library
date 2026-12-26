// Porthole companion: the hero of a made-up lighthouse museum is a big brass porthole looking out on a scene drawn in
// flat bands. Scrolling rolls the porthole along a curve into the bottom-right corner, where it stays as a small
// companion with two brass buttons for the rest of the page. The buttons swing the porthole's cover shut and open on
// the next view (sea, lamp room, tide pool, foghorn). The scene moves only with the scroll; clicking the docked
// porthole rolls it back to the top. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce;
  var port = document.getElementById('port'), glass = port.querySelector('.glass'), ring = port.querySelector('.ring'), dead = port.querySelector('.dead');
  var cv = document.getElementById('sea'), g = cv.getContext('2d');
  var page = document.getElementById('page'), title = document.getElementById('title');
  var prev = document.getElementById('prev'), next = document.getElementById('next'), plate = document.getElementById('plate');
  var VIEWS = ['Open sea', 'The lamp room', 'The tide pool', 'The foghorn'];
  var view = 0, ph = 0, busy = false, need = true;

  // ----- the brass ring, drawn once in a 400 x 400 box -----
  (function ring() {
    var s = ['<defs><radialGradient id="br" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#f4d998"/><stop offset=".45" stop-color="#c79a4a"/><stop offset="1" stop-color="#6e4b18"/></radialGradient>',
      '<linearGradient id="bv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2c8" stop-opacity=".8"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3a2508" stop-opacity=".7"/></linearGradient>',
      '<radialGradient id="rv"><stop offset="0" stop-color="#fbe7b4"/><stop offset=".6" stop-color="#b98a3c"/><stop offset="1" stop-color="#5e3f12"/></radialGradient></defs>'];
    // hinge on the left and a clamp on the right, under the ring
    s.push('<rect x="-14" y="168" width="40" height="64" rx="10" fill="url(#br)" stroke="#4a3010" stroke-opacity=".4"/><rect x="-22" y="182" width="14" height="36" rx="5" fill="#7a5520"/>');
    s.push('<path d="M384 186 h34 a8 8 0 0 1 8 8 v12 a8 8 0 0 1 -8 8 h-34z" fill="url(#br)" stroke="#4a3010" stroke-opacity=".4"/><rect x="418" y="164" width="14" height="72" rx="7" fill="url(#br)" stroke="#4a3010" stroke-opacity=".5"/>');
    s.push('<circle cx="200" cy="200" r="182" fill="none" stroke="#4a3110" stroke-width="35"/><circle cx="200" cy="200" r="181" fill="none" stroke="url(#br)" stroke-width="30"/>');
    s.push('<circle cx="200" cy="200" r="194" fill="none" stroke="url(#bv)" stroke-width="5"/>');
    s.push('<circle cx="200" cy="200" r="167" fill="none" stroke="#3d2809" stroke-width="9"/><circle cx="200" cy="200" r="162" fill="none" stroke="url(#bv)" stroke-width="4" transform="rotate(180 200 200)"/>');
    s.push('<circle cx="200" cy="200" r="181" fill="none" stroke="#5a3c12" stroke-opacity=".35" stroke-width="1.5"/>');
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2 + .31, x = 200 + Math.cos(a) * 180, y = 200 + Math.sin(a) * 180;
      s.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7.5" fill="#5a3c12" opacity=".5"/><circle cx="' + (x - .8).toFixed(1) + '" cy="' + (y - .8).toFixed(1) + '" r="6.2" fill="url(#rv)"/>');
    }
    document.getElementById('ringsvg').innerHTML = s.join('');
  })();

  // ----- the four scenes, flat bands drawn on one canvas -----
  var S = 400;
  function band(y, amp, fr, off, col, rough) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, S);
    for (var x = 0; x <= S; x += S / 40) g.lineTo(x, y + Math.sin(x / S * fr + off) * amp + (rough ? Math.sin(x / S * fr * 2.7 + off * 1.3) * amp * .4 : 0));
    g.lineTo(S, S); g.closePath(); g.fill();
  }
  function circle(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function sea() {
    var sky = ['#f2bf98', '#f6cfa9', '#f9ddbb', '#fbe8cf'];
    for (var i = 0; i < 4; i++) { g.fillStyle = sky[i]; g.fillRect(0, i * S * .14, S, S * .14 + 1); }
    circle(S * .66, S * .5, S * .12, 'rgba(255,240,215,.55)'); circle(S * .66, S * .5, S * .085, '#fff3dc');
    // the headland with the lighthouse on it
    g.fillStyle = '#5b5d6e'; g.beginPath(); g.moveTo(0, S * .58); g.lineTo(0, S * .44); g.lineTo(S * .1, S * .42); g.lineTo(S * .2, S * .47); g.lineTo(S * .3, S * .52); g.lineTo(S * .36, S * .58); g.fill();
    g.fillStyle = '#f4efe6'; g.fillRect(S * .12, S * .31, S * .035, S * .12); g.fillStyle = '#cf4a2e'; g.fillRect(S * .12, S * .35, S * .035, S * .02);
    g.fillStyle = '#2b2f3e'; g.fillRect(S * .114, S * .292, S * .047, S * .02); g.fillRect(S * .127, S * .27, S * .021, S * .022);
    var rows = ['#7d9fb0', '#6a8ea3', '#577e97', '#466e8b', '#365e7e', '#2b4f70', '#213f60', '#183252', '#122843'];
    for (i = 0; i < rows.length; i++) {
      var y = S * .56 + i * i * S * .0058 + i * S * .012, amp = 1.2 + i * 1.3;
      band(y, amp, 9 + i * 2, ph * (.6 + i * .22) + i * 1.7, rows[i], true);
      if (i < 5) { g.fillStyle = 'rgba(255,240,215,' + (.5 - i * .08) + ')'; for (var k = 0; k < 4; k++) { var gx = S * .58 + ((k * 37 + ph * (9 + i * 4)) % (S * .17)); g.fillRect(gx, y + 2, 8 - i, 1.6); } }
      if (i === 5) buoy(S * .64, y + 6);
    }
    var gx2 = ((ph * 14 + 60) % (S * 1.3)) - S * .15, gy = S * .27 + Math.sin(ph * .7) * 6, fl = Math.sin(ph * 3) * 5;
    g.strokeStyle = '#3a3f52'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(gx2 - 12, gy - fl); g.quadraticCurveTo(gx2 - 6, gy - 6, gx2, gy); g.quadraticCurveTo(gx2 + 6, gy - 6, gx2 + 12, gy - fl); g.stroke();
  }
  function buoy(x, y) {
    var bob = Math.sin(ph * 2.1) * 4, tilt = Math.sin(ph * 1.7) * .14;
    g.save(); g.translate(x, y + bob); g.rotate(tilt);
    g.fillStyle = '#d9472c'; g.beginPath(); g.moveTo(-15, 0); g.lineTo(-9, -36); g.lineTo(9, -36); g.lineTo(15, 0); g.fill();
    g.fillStyle = '#f6efe4'; g.beginPath(); g.moveTo(-12.6, -14); g.lineTo(-11, -22); g.lineTo(11, -22); g.lineTo(12.6, -14); g.fill();
    g.strokeStyle = '#2b2f3e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -36); g.lineTo(-3, -50); g.lineTo(3, -50); g.lineTo(6, -36); g.stroke();
    circle(0, -53, 3.5, '#ffe9a6');
    g.restore();
  }
  function lamp() {
    var gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#1c3156'); gr.addColorStop(1, '#2f4d78'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 40; i++) circle((i * 97) % S, (i * 61) % (S * .6), (i % 3) * .5 + .6, 'rgba(255,255,255,.6)');
    // the lantern's diagonal glazing bars
    g.strokeStyle = '#0d1729'; g.lineWidth = 5;
    for (i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * S * .18, 0); g.lineTo(i * S * .18 + S * .5, S * .78); g.stroke(); g.beginPath(); g.moveTo(i * S * .18 + S * .5, 0); g.lineTo(i * S * .18, S * .78); g.stroke(); }
    g.fillStyle = '#0d1729'; g.fillRect(0, S * .76, S, S * .24);
    g.fillStyle = '#1a2a45'; g.fillRect(0, S * .76, S, 6);
    // the beam turns with the scroll
    var a = ph * .9 + 1.25, cx = S * .5, cy = S * .5, face = Math.pow(Math.max(0, Math.cos(a)), 6);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var side = 0; side < 2; side++) {
      var ang = a + side * Math.PI, w = .2 + .25 * Math.abs(Math.sin(ang)), len = S * .9, dx = Math.sin(ang);
      var bg = g.createRadialGradient(cx, cy, 0, cx, cy, len); bg.addColorStop(0, 'rgba(255,236,170,.55)'); bg.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = bg; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * len, cy - len * w * .5); g.lineTo(cx + dx * len, cy + len * w * .5); g.closePath(); g.fill();
    }
    g.restore();
    // pedestal and the beehive lens
    g.fillStyle = '#3c2c14'; g.fillRect(cx - 34, S * .76, 68, S * .2); g.fillStyle = '#7a5a26'; g.fillRect(cx - 44, S * .74, 88, 10);
    var H = S * .5, top = cy - H / 2;
    for (i = 0; i < 13; i++) {
      var t = (i + .5) / 13, y = top + t * H, wv = Math.sin(t * Math.PI), half = S * (.08 + .12 * wv);
      var lg = g.createLinearGradient(cx - half, 0, cx + half, 0);
      lg.addColorStop(0, '#7d5a22'); lg.addColorStop(.3, '#f3d58a'); lg.addColorStop(.55, '#fff6d6'); lg.addColorStop(1, '#a67c34');
      g.fillStyle = lg; g.beginPath(); g.roundRect ? g.roundRect(cx - half, y - H / 28, half * 2, H / 13 - 3, 4) : g.rect(cx - half, y - H / 28, half * 2, H / 13 - 3); g.fill();
    }
    for (i = 5; i > 0; i--) circle(cx, cy, i * 7, i % 2 ? 'rgba(255,248,214,' + (.5 + face * .5) + ')' : 'rgba(214,170,80,.8)');
    g.fillStyle = '#6b4c1c'; g.fillRect(cx - S * .22, top - 12, S * .44, 10); g.fillRect(cx - S * .1, top - 26, S * .2, 14);
    if (face > .01) { g.fillStyle = 'rgba(255,244,205,' + (face * .55) + ')'; g.fillRect(0, 0, S, S); }
  }
  function pool() {
    g.fillStyle = '#3b4450'; g.fillRect(0, 0, S, S);
    for (var i = 0; i < 18; i++) circle((i * 131) % S, (i * 89) % S, 18 + (i % 4) * 9, i % 2 ? '#454f5c' : '#333b46');
    g.save(); g.beginPath();
    for (i = 0; i <= 24; i++) { var a = i / 24 * Math.PI * 2, r = S * (.36 + .05 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 5)); g[i ? 'lineTo' : 'moveTo'](S * .5 + Math.cos(a) * r, S * .52 + Math.sin(a) * r * .92); }
    g.closePath(); g.clip();
    var wg = g.createRadialGradient(S * .45, S * .45, 10, S * .5, S * .5, S * .45); wg.addColorStop(0, '#6fbfb4'); wg.addColorStop(1, '#2a6f7c'); g.fillStyle = wg; g.fillRect(0, 0, S, S);
    circle(S * .62, S * .7, S * .14, '#cdb98e'); circle(S * .3, S * .4, S * .09, '#c3ae84');
    circle(S * .44, S * .3, 22, '#5d7a6e'); circle(S * .7, S * .38, 16, '#56705f'); circle(S * .32, S * .7, 26, '#4e675b');
    star(S * .38, S * .62, 28, '#e3733a', .3); star(S * .68, S * .62, 15, '#9a5aa0', 1.1);
    for (var n = 0; n < 3; n++) { var ax = [S * .56, S * .28, S * .7][n], ay = [S * .44, S * .5, S * .76][n], col = ['#d84a5f', '#f08a6e', '#c93b52'][n]; anem(ax, ay, 12 + n * 3, col, n); }
    for (n = 0; n < 3; n++) { var fa = ph * (.5 + n * .15) + n * 2.1, fx = S * .5 + Math.cos(fa) * S * (.2 - n * .03), fy = S * .52 + Math.sin(fa) * S * (.14 + n * .02); fish(fx, fy, fa + Math.PI / 2, ['#f2c14e', '#e8eef0', '#f2c14e'][n]); }
    g.lineWidth = 1.6;
    for (i = 0; i < 4; i++) { var k = ((ph * .08 + i / 4) % 1 + 1) % 1; g.strokeStyle = 'rgba(255,255,255,' + (.42 * (1 - k)) + ')'; g.beginPath(); g.ellipse(S * .6, S * .38, k * S * .34, k * S * .3, 0, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2;
    for (i = 0; i < 9; i++) { g.beginPath(); for (var x = 0; x <= S; x += 10) g.lineTo(x, i * S / 9 + Math.sin(x / 40 + ph * .8 + i) * 6); g.stroke(); }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath();
    for (i = 0; i <= 24; i++) { a = i / 24 * Math.PI * 2; r = S * (.36 + .05 * Math.sin(a * 3 + 1) + .03 * Math.sin(a * 5)); g[i ? 'lineTo' : 'moveTo'](S * .5 + Math.cos(a) * r, S * .52 + Math.sin(a) * r * .92); }
    g.closePath(); g.stroke();
  }
  function star(x, y, r, col, rot) {
    g.fillStyle = col; g.beginPath();
    for (var i = 0; i < 10; i++) { var a = rot + i * Math.PI / 5, rr = i % 2 ? r * .38 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill(); circle(x, y, r * .2, 'rgba(255,255,255,.25)');
  }
  function anem(x, y, r, col, n) {
    g.strokeStyle = col; g.lineWidth = 3; g.lineCap = 'round';
    for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2, sw = Math.sin(ph * 1.4 + i + n) * .35; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4); g.quadraticCurveTo(x + Math.cos(a + sw) * r * .9, y + Math.sin(a + sw) * r * .9, x + Math.cos(a + sw * 1.6) * r * 1.4, y + Math.sin(a + sw * 1.6) * r * 1.4); g.stroke(); }
    circle(x, y, r * .5, col);
  }
  function fish(x, y, a, col) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col;
    g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-7, 0); g.lineTo(-14, -5); g.lineTo(-14, 5); g.fill(); g.restore();
  }
  function horn() {
    var gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#bfc8cd'); gr.addColorStop(1, '#e4e6e1'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.fillStyle = '#9aa7b0'; g.fillRect(0, S * .58, S, S * .06); g.fillStyle = '#aeb9c0'; g.fillRect(0, S * .64, S, S * .05);
    // fog drifts with the scroll
    for (var i = 0; i < 6; i++) { var fx = ((ph * (8 + i * 5) + i * 90) % (S * 1.7)) - S * .45, fy = S * (.18 + i * .1); g.fillStyle = 'rgba(255,255,255,' + (.35 + (i % 2) * .15) + ')'; g.beginPath(); g.ellipse(fx, fy, S * .3, S * .035, 0, 0, Math.PI * 2); g.fill(); }
    // sound rings from the horn's mouth
    var mx = S * .68, my = S * .44;
    g.lineWidth = 3; g.lineCap = 'round';
    for (i = 0; i < 4; i++) { var k = ((ph * .12 + i / 4) % 1 + 1) % 1; g.strokeStyle = 'rgba(255,255,255,' + (.85 * (1 - k)) + ')'; g.beginPath(); g.arc(mx, my, 30 + k * S * .5, -.75, .75); g.stroke(); }
    // the horn on its post
    g.fillStyle = '#2b3442'; g.fillRect(S * .38, S * .46, 12, S * .3);
    g.fillStyle = '#c9402c'; g.beginPath(); g.moveTo(S * .26, S * .41); g.lineTo(mx, my - 36); g.lineTo(mx, my + 36); g.lineTo(S * .26, S * .47); g.closePath(); g.fill();
    g.fillStyle = '#a5321f'; g.beginPath(); g.moveTo(S * .26, S * .44); g.lineTo(mx, my + 8); g.lineTo(mx, my + 36); g.lineTo(S * .26, S * .47); g.fill();
    g.fillStyle = '#e15a3f'; g.beginPath(); g.ellipse(mx, my, 14, 38, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a1a12'; g.beginPath(); g.ellipse(mx + 2, my, 9, 30, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b3442'; g.fillRect(S * .22, S * .4, 18, S * .1);
    // the gallery rail in front
    g.fillStyle = '#2b3442'; g.fillRect(0, S * .74, S, 7); g.fillRect(0, S * .86, S, 5);
    for (i = 0; i < 12; i++) g.fillRect(i * S / 11 - 2, S * .74, 4, S * .26);
    g.fillStyle = '#4c5866'; g.fillRect(0, S * .93, S, S * .07);
  }
  var SCENES = [sea, lamp, pool, horn];
  function draw() { g.setTransform(cv.width / S, 0, 0, cv.height / S, 0, 0); g.clearRect(0, 0, S, S); SCENES[view](); }

  // ----- scroll, docking and the roll -----
  var fitFor = 0, W, H, D0, Dd, sc = { t: 0, c: 0, max: 0 }, k = 0, lastC = -1, last = {};
  function size() {
    W = innerWidth; H = innerHeight; D0 = Math.round(Math.min(W * .46, H * .6)); Dd = W < 640 ? 96 : 124;
    port.style.width = port.style.height = D0 + 'px';
    var inset = D0 * .085; glass.style.inset = inset + 'px'; dead.style.inset = inset + 'px';
    var dpr = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = Math.round((D0 - inset * 2) * dpr);
    sc.max = Math.max(0, page.scrollHeight - H); sc.t = Math.min(sc.t, sc.max);
    need = true; lastC = -1;
  }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function place() {
    var e = ease(k), es = 1 - Math.pow(1 - k, 2.2);
    var p0 = [W * .5, H * .5], p2 = [W - 34 - Dd / 2, H - 34 - Dd / 2], p1 = [W * .9, H * .36];
    var u = 1 - e, cx = u * u * p0[0] + 2 * u * e * p1[0] + e * e * p2[0], cy = u * u * p0[1] + 2 * u * e * p1[1] + e * e * p2[1];
    var s = lerp(1, Dd / D0, es), D = D0 * s;
    port.style.transform = 'translate(' + (cx - D / 2).toFixed(1) + 'px,' + (cy - D / 2).toFixed(1) + 'px) scale(' + s.toFixed(4) + ')';
    ring.style.transform = 'rotate(' + (e * 300).toFixed(1) + 'deg)';
    port.classList.toggle('docked', k > .97);
    // the buttons travel from either side of the glass to a little column beside the docked porthole
    var bs = lerp(1, .64, es), off = lerp(D / 2 + 50, D / 2 + 28, e);
    var px1 = lerp(cx - off, cx - off, e), py1 = lerp(cy, cy - 21, e), px2 = lerp(cx + off, cx - off, e), py2 = lerp(cy, cy + 21, e);
    prev.style.transform = 'translate(' + px1.toFixed(1) + 'px,' + py1.toFixed(1) + 'px) scale(' + bs.toFixed(3) + ')';
    next.style.transform = 'translate(' + px2.toFixed(1) + 'px,' + py2.toFixed(1) + 'px) scale(' + bs.toFixed(3) + ')';
    var pw = plate.offsetWidth, ph2 = plate.offsetHeight, ly = lerp(cy + D / 2 + 28, cy - D / 2 - 24, e), lx = lerp(cx, cx - 24, e);
    plate.style.transform = 'translate(' + (lx - pw / 2).toFixed(1) + 'px,' + (ly - ph2 / 2).toFixed(1) + 'px) scale(' + lerp(1, .86, e).toFixed(3) + ')';
    // the title sits across the glass and leaves with the page
    var th = title.offsetHeight;
    if (fitFor !== D0) { fitFor = D0; var h1 = title.querySelector('h1'), fs = D0 * .22; h1.style.fontSize = fs + 'px'; var tw = h1.scrollWidth; if (tw > D0 * .6) h1.style.fontSize = (fs * D0 * .6 / tw) + 'px'; th = title.offsetHeight; }
    title.style.transform = 'translateY(' + (H * .5 + D0 * .1 - th / 2 - sc.c * 1.15).toFixed(1) + 'px)';
    title.style.opacity = Math.max(0, 1 - k * 1.6).toFixed(3);
  }
  function frame() {
    var prevC = sc.c;
    sc.c = reduce ? sc.t : sc.c + (sc.t - sc.c) * .1;
    if (Math.abs(sc.t - sc.c) < .3) sc.c = sc.t;
    if (sc.c !== lastC) {
      ph += (sc.c - prevC) * .0065; need = need || sc.c !== prevC;
      lastC = sc.c; k = Math.max(0, Math.min(1, sc.c / (H * .82)));
      page.style.transform = 'translateY(' + (-sc.c).toFixed(1) + 'px)';
      place();
    }
    if (need) { need = false; draw(); }
    requestAnimationFrame(frame);
  }
  function go(dy) { sc.t = Math.max(0, Math.min(sc.max, sc.t + dy)); }
  addEventListener('wheel', function (e) { go(e.deltaY); }, { passive: true });
  var ty = null;
  addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') ty = e.clientY; });
  addEventListener('pointermove', function (e) {
    if (ty != null) { go(ty - e.clientY); ty = e.clientY; }
    var r = port.getBoundingClientRect(); if (r.width) { port.style.setProperty('--gx', (20 + (e.clientX - r.left) / r.width * 30).toFixed(1) + '%'); port.style.setProperty('--gy', (14 + (e.clientY - r.top) / r.height * 26).toFixed(1) + '%'); }
  });
  addEventListener('pointerup', function () { ty = null; });
  addEventListener('keydown', function (e) {
    var onBtn = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (e.key === 'ArrowDown') { go(90); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { go(-90); e.preventDefault(); }
    else if (e.key === 'PageDown' || (e.key === ' ' && !onBtn)) { go(H * .85); e.preventDefault(); }
    else if (e.key === 'PageUp') { go(-H * .85); e.preventDefault(); }
    else if (e.key === 'Home') go(-1e9); else if (e.key === 'End') go(1e9);
    else if (e.key === 'ArrowRight' && !onBtn) step(1); else if (e.key === 'ArrowLeft' && !onBtn) step(-1);
    else if (e.key === 'Escape') { var v = document.getElementById('visit'); if (sc.t < H * .9) go(document.getElementById('visit').offsetTop - sc.t - 40); v.focus({ preventScroll: true }); }
  });

  // ----- switching the view: the cover swings shut and opens on the next scene -----
  function step(d) {
    if (busy) return;
    var n = (view + d + VIEWS.length) % VIEWS.length;
    function swap() { view = n; need = true; document.getElementById('plateN').textContent = (n + 1) + ' / ' + VIEWS.length; document.getElementById('plateT').textContent = VIEWS[n]; lastC = -1; }
    if (reduce) { swap(); return; }
    busy = true; port.classList.add('shut');
    setTimeout(function () { swap(); port.classList.remove('shut'); setTimeout(function () { busy = false; }, 330); }, 360);
  }
  prev.addEventListener('click', function () { step(-1); });
  next.addEventListener('click', function () { step(1); });
  port.addEventListener('click', function () { if (port.classList.contains('docked')) sc.t = 0; });

  size(); addEventListener('resize', size);
  DEMO.fonts(['400 40px Fraunces', 'italic 400 40px Fraunces', '500 12px "Space Grotesk"']).then(function () { lastC = -1; });
  requestAnimationFrame(frame);
})();
