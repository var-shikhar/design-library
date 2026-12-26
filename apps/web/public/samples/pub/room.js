// The room, from the library's "Layer the park": a flat, drawn picture of the pub's main room fills the frame. It
// starts dark and quiet. Five round toggles (or keys 1 to 5 while the room is on screen) each add one layer: the
// festoon lights, the fire, the band on the stage, the crowd chatting at the tables, and the quiz screen. A Mix
// counter shows how many are on. Layers move only while you are moving, scrolling or clicking, and hold still when
// you stop. Our own code and drawings; no sound.
(function () {
  var sec = document.getElementById('room'), cv = document.getElementById('scene'), g = cv.getContext('2d');
  var tgEl = document.getElementById('toggles'), mixN = document.getElementById('mixN'), bars = document.querySelectorAll('#mixBars span');
  var reduce = S.reduce;
  var LAYERS = [
    { id: 'lights', label: 'Lights', icon: '<path d="M2 6q10 8 20 0"/><circle cx="6" cy="10" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="10" r="2"/>' },
    { id: 'fire', label: 'Fire', icon: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 4 4 4 6 1-1 2-2 2-4 2 2 4 5 4 8 0 3-3 6-8 6z"/>' },
    { id: 'band', label: 'Band', icon: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/>' },
    { id: 'crowd', label: 'Crowd', icon: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-4 3-6 6-6s6 2 6 6M10 20c0-4 3-6 6-6s6 2 6 6"/>' },
    { id: 'quiz', label: 'Quiz', icon: '<path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2"/><circle cx="12" cy="18" r=".8"/><rect x="3" y="3" width="18" height="18" rx="3"/>' },
  ];
  var on = LAYERS.map(function () { return false; }), amt = LAYERS.map(function () { return 0; });
  var btns = LAYERS.map(function (L, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<span class="ring"><svg viewBox="0 0 24 24" aria-hidden="true">' + L.icon + '</svg><kbd aria-hidden="true">' + (i + 1) + '</kbd></span><span class="l">' + L.label + '</span>';
    b.addEventListener('click', function () { toggle(i); });
    tgEl.appendChild(b); return b;
  });
  function toggle(i, v) {
    on[i] = v === undefined ? !on[i] : v; btns[i].setAttribute('aria-pressed', on[i] ? 'true' : 'false');
    var n = on.filter(Boolean).length; mixN.textContent = n; [].forEach.call(bars, function (b, k) { b.classList.toggle('on', k < n); });
    if (reduce) amt[i] = on[i] ? 1 : 0;
    kick = performance.now();
  }
  document.getElementById('clearMix').addEventListener('click', function () { LAYERS.forEach(function (_, i) { toggle(i, false); }); });
  addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    var k = parseInt(e.key, 10); if (k >= 1 && k <= 5 && S.inView(cv)) toggle(k - 1);
  });

  var W, H, sc, ox, oy, kick = 0, lastSig = '';
  function fit() { S.fit(cv, g); W = cv.clientWidth; H = cv.clientHeight; sc = Math.max(W / 1600, H / 800); ox = (W - 1600 * sc) / 2; oy = (H - 800 * sc) / 2; lastSig = ''; }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function circ(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function person(x, y, s, col, bob) { g.fillStyle = col; circ(x, y - 58 * s + bob, 14 * s); rr(x - 18 * s, y - 42 * s + bob, 36 * s, 46 * s, 14 * s); g.fill(); }
  function bubble(x, y, text, a) {
    if (a <= 0) return; g.save(); g.globalAlpha = Math.min(1, a); g.font = '600 20px "Inter Tight", sans-serif';
    var w = g.measureText(text).width + 28; g.fillStyle = '#f5e8d2'; rr(x - w / 2, y - 44, w, 38, 19); g.fill();
    g.beginPath(); g.moveTo(x - 6, y - 7); g.lineTo(x, y + 6); g.lineTo(x + 8, y - 7); g.fill();
    g.fillStyle = '#1a120d'; g.textAlign = 'center'; g.fillText(text, x, y - 18); g.restore();
  }

  function draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0); var dpr = cv.width / W; g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    var L = amt[0], F = amt[1], B = amt[2], C = amt[3], Q = amt[4];
    // wall: brick above, wood panelling below
    g.fillStyle = '#2b1d16'; g.fillRect(0, 0, 1600, 520);
    g.fillStyle = 'rgba(0,0,0,.22)'; for (var r = 0; r < 14; r++) for (var c = 0; c < 18; c++) g.fillRect(c * 96 + (r % 2 ? 48 : 0) - 48, r * 36 + 34, 92, 2), g.fillRect(c * 96 + (r % 2 ? 48 : 0), r * 36, 2, 36);
    g.fillStyle = '#3a2618'; g.fillRect(0, 380, 1600, 140); g.fillStyle = 'rgba(0,0,0,.25)'; for (var p = 0; p < 32; p++) g.fillRect(p * 50, 380, 2, 140); g.fillRect(0, 380, 1600, 6);
    // floor
    g.fillStyle = '#4a3020'; g.fillRect(0, 520, 1600, 280); g.fillStyle = 'rgba(0,0,0,.2)'; for (var f = 0; f < 8; f++) g.fillRect(0, 520 + f * 36, 1600, 2);
    // windows with the night street
    [330, 470].forEach(function (x) { g.fillStyle = '#1b2a3a'; g.fillRect(x, 120, 110, 190); g.fillStyle = '#ffcf7a'; g.globalAlpha = .7; circ(x + 70, 170, 6); g.globalAlpha = 1; g.strokeStyle = '#5a3f28'; g.lineWidth = 8; g.strokeRect(x, 120, 110, 190); g.beginPath(); g.moveTo(x + 55, 120); g.lineTo(x + 55, 310); g.moveTo(x, 215); g.lineTo(x + 110, 215); g.stroke(); });
    // fireplace
    g.fillStyle = '#5a3a28'; g.fillRect(40, 250, 240, 270); g.fillStyle = '#7a5038'; g.fillRect(24, 236, 272, 22);
    g.fillStyle = '#120a06'; g.beginPath(); g.moveTo(80, 520); g.lineTo(80, 360); g.arc(160, 360, 80, Math.PI, 0); g.lineTo(240, 520); g.fill();
    g.fillStyle = '#3b2418'; g.fillRect(96, 488, 128, 16); g.fillRect(110, 474, 100, 14);
    // stage with rug, amp and mic stand
    g.fillStyle = '#5c2d22'; g.beginPath(); g.ellipse(790, 560, 260, 46, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2618'; g.fillRect(580, 500, 420, 40); g.fillStyle = '#2a1a12'; g.fillRect(580, 536, 420, 14);
    g.fillStyle = '#1a120d'; rr(900, 420, 70, 80, 6); g.fill(); g.fillStyle = '#3d2c20'; circ(935, 460, 22);
    g.strokeStyle = '#9a8a70'; g.lineWidth = 4; g.beginPath(); g.moveTo(780, 500); g.lineTo(780, 380); g.stroke(); g.fillStyle = '#9a8a70'; circ(780, 374, 8);
    // the bar: counter, shelves with mugs, plants and a clock
    g.fillStyle = '#4a2f1f'; g.fillRect(1060, 150, 500, 20); g.fillRect(1060, 250, 500, 20);
    for (var m = 0; m < 9; m++) { g.fillStyle = ['#c9b79a', '#8fa59a', '#d4553a'][m % 3]; rr(1080 + m * 52, 112, 30, 38, 6); g.fill(); }
    for (var pl = 0; pl < 4; pl++) { g.fillStyle = '#3f5a3a'; circ(1100 + pl * 130, 228, 20); g.fillStyle = '#6e4a2c'; g.fillRect(1088 + pl * 130, 232, 24, 18); }
    g.fillStyle = '#f5e8d2'; circ(1500, 60, 30); g.strokeStyle = '#1a120d'; g.lineWidth = 3; g.beginPath(); g.moveTo(1500, 60); g.lineTo(1500, 40); g.moveTo(1500, 60); g.lineTo(1514, 66); g.stroke();
    g.fillStyle = '#5a3a24'; g.fillRect(1030, 400, 570, 130); g.fillStyle = '#7a5236'; g.fillRect(1020, 390, 580, 18);
    for (var st = 0; st < 5; st++) { g.fillStyle = '#2a1a12'; g.fillRect(1080 + st * 110, 560, 8, 90); g.fillRect(1120 + st * 110, 560, 8, 90); g.fillStyle = '#6e2e22'; rr(1070 + st * 110, 548, 66, 16, 8); g.fill(); }
    // tables in front
    var TABLES = [[180, 690], [520, 700], [880, 710]];
    TABLES.forEach(function (tb) { g.fillStyle = '#2a1a12'; g.fillRect(tb[0] - 6, tb[1] - 40, 12, 80); g.fillStyle = '#6e4a2c'; g.beginPath(); g.ellipse(tb[0], tb[1] - 44, 110, 22, 0, 0, Math.PI * 2); g.fill(); });

    // ---- layer: crowd
    if (C > .01) {
      g.save(); g.globalAlpha = C;
      var cols = ['#c86a4e', '#4f8f86', '#d9a441', '#8a6fb0', '#b85a6e', '#6c8a3a'];
      TABLES.forEach(function (tb, k) { for (var s = -1; s <= 1; s += 2) person(tb[0] + s * 92, tb[1] - 30, 1.15, cols[(k * 2 + (s + 1) / 2) % 6], Math.sin(t * .004 + k + s) * 3); });
      for (var q = 0; q < 3; q++) person(1130 + q * 160, 548, 1.1, cols[(q + 3) % 6], Math.sin(t * .005 + q * 2) * 2);
      var LINES = ['Love this song!', 'Who\'s on next?', 'Save us a seat', 'Best pie in town', 'One more song!'];
      var ph = t * .0012;
      TABLES.forEach(function (tb, k) { var a = Math.sin(ph + k * 2.1); bubble(tb[0] + (k % 2 ? 90 : -90), tb[1] - 120, LINES[(Math.floor(ph / 3.14 + k) % LINES.length + LINES.length) % LINES.length], (a - .2) * 2 * C); });
      g.restore();
    }
    // ---- layer: band
    if (B > .01) {
      g.save(); g.globalAlpha = B;
      var bob = Math.sin(t * .012) * 4;
      g.fillStyle = '#1a120d';
      // drummer behind a kit
      person(680, 480, 1.2, '#1a120d', bob * .6); g.fillStyle = '#c9b79a'; g.beginPath(); g.ellipse(680, 482, 46, 14, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a1a12'; g.fillRect(640, 482, 80, 22); g.fillStyle = '#d9a441'; g.beginPath(); g.ellipse(620, 430, 26, 5, -.2, 0, Math.PI * 2); g.fill();
      // singer at the mic, guitarist with a guitar
      person(780, 500, 1.45, '#1a120d', bob);
      person(870, 500, 1.4, '#1a120d', -bob); g.fillStyle = '#d4553a'; g.beginPath(); g.ellipse(870, 462 - bob, 26, 18, .5, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#d4553a'; g.lineWidth = 6; g.beginPath(); g.moveTo(880, 455 - bob); g.lineTo(930, 410 - bob); g.stroke();
      // notes floating up
      g.fillStyle = '#ffd98a'; g.font = '700 34px "Inter Tight", sans-serif';
      for (var n = 0; n < 6; n++) { var life = ((t * .0006 + n / 6) % 1); g.globalAlpha = B * Math.sin(life * Math.PI); g.fillText(n % 2 ? '♪' : '♫', 700 + n * 40 + Math.sin(life * 6 + n) * 18, 400 - life * 260); }
      g.restore();
    }
    // ---- darkness: the room is dim until the lights come on, warmer by the fire
    var dark = .62 - L * .42 - F * .1;
    g.fillStyle = 'rgba(8,5,4,' + Math.max(0, dark).toFixed(3) + ')'; g.fillRect(0, 0, 1600, 800);
    // ---- layer: fire
    if (F > .01) {
      g.save(); g.globalCompositeOperation = 'lighter';
      var gl = g.createRadialGradient(160, 470, 10, 160, 470, 520); gl.addColorStop(0, 'rgba(255,150,60,' + (.55 * F) + ')'); gl.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl; g.fillRect(0, 0, 900, 800);
      g.restore(); g.save(); g.globalAlpha = F;
      for (var fl = 0; fl < 6; fl++) { var fx = 100 + fl * 22, hh = 60 + Math.sin(t * .01 + fl * 1.7) * 18 + (fl % 3) * 12; g.fillStyle = fl % 2 ? '#ffd27a' : '#f08a2e'; g.beginPath(); g.moveTo(fx - 18, 480); g.quadraticCurveTo(fx - 6, 470 - hh * .6, fx + Math.sin(t * .008 + fl) * 6, 480 - hh); g.quadraticCurveTo(fx + 12, 470 - hh * .4, fx + 20, 480); g.fill(); }
      g.restore();
    }
    // ---- layer: festoon lights
    if (L > .01) {
      g.save();
      var sway = Math.sin(t * .002) * 6;
      [[0, 30, 820, 60, 110], [780, 50, 1600, 30, 120]].forEach(function (sp) {
        var x0 = sp[0], y0 = sp[1], x1 = sp[2], y1 = sp[3], sag = sp[4] + sway;
        g.strokeStyle = 'rgba(30,20,14,.9)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); g.stroke();
        for (var b = 1; b < 12; b++) {
          var u = b / 12, x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * (x0 + x1) / 2 + u * u * x1, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * ((y0 + y1) / 2 + sag * 2) + u * u * y1;
          var flick = .85 + .15 * Math.sin(t * .02 + b * 3.1);
          var hg = g.createRadialGradient(x, y + 12, 0, x, y + 12, 60); hg.addColorStop(0, 'rgba(255,200,110,' + (.45 * L * flick) + ')'); hg.addColorStop(1, 'rgba(255,200,110,0)');
          g.globalCompositeOperation = 'lighter'; g.fillStyle = hg; g.fillRect(x - 60, y - 48, 120, 120); g.globalCompositeOperation = 'source-over';
          g.fillStyle = 'rgba(30,20,14,1)'; g.fillRect(x - 4, y, 8, 8);
          g.fillStyle = 'rgba(255,' + Math.round(200 + 40 * L) + ',' + Math.round(120 + 60 * L) + ',' + (.35 + .65 * L) + ')'; g.beginPath(); g.ellipse(x, y + 16, 8, 10, 0, 0, Math.PI * 2); g.fill();
        }
      });
      g.restore();
    }
    // ---- layer: quiz screen above the bar
    if (Q > .01) {
      var drop = reduce ? 1 : Q;
      g.save(); g.fillStyle = '#9a8a70'; g.fillRect(1180, 0, 4, 40 * drop); g.fillRect(1436, 0, 4, 40 * drop);
      g.fillStyle = '#0f2a2e'; rr(1130, 40 * drop - 220 + 220 * drop, 360, 190, 10); g.fill();
      var sy = 40 * drop - 220 + 220 * drop;
      g.strokeStyle = '#4fc1b0'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#4fc1b0'; g.font = '700 20px "Space Grotesk", monospace'; g.fillText('ROUND 3 · Q7', 1156, sy + 40);
      g.fillStyle = '#f5e8d2'; g.font = '800 30px "Inter Tight", sans-serif'; g.fillText('Which river', 1156, sy + 90); g.fillText('runs past here?', 1156, sy + 128);
      g.fillStyle = '#ffb547'; g.font = '700 20px "Space Grotesk", monospace'; g.fillText('00:' + String(30 - Math.floor(t / 400) % 30).padStart(2, '0'), 1156, sy + 166);
      g.globalAlpha = Q; TABLES.forEach(function (tb, k) { g.fillStyle = '#f5e8d2'; g.save(); g.translate(tb[0] + 20, tb[1] - 58); g.rotate(-.1 + k * .08); g.fillRect(-22, -14, 44, 28); g.fillStyle = '#2c1a6a'; g.font = '700 16px "Space Grotesk"'; g.fillText('A?', -10, 6); g.restore(); });
      g.restore();
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    if (!S.inView(cv)) return;
    var moving = false;
    amt.forEach(function (a, i) { var tgt = on[i] ? 1 : 0; if (Math.abs(tgt - a) > .002) { amt[i] = reduce ? tgt : a + (tgt - a) * .08; moving = true; } else amt[i] = tgt; });
    var t = reduce ? 0 : S.time();
    var sig = amt.map(function (a) { return a.toFixed(3); }).join() + '|' + (on.some(Boolean) ? t.toFixed(0) : 0) + '|' + W + 'x' + H;
    if (sig === lastSig && !moving) return; lastSig = sig;
    draw(t);
  }
  toggle(0, true); amt[0] = 1;
  fit(); addEventListener('resize', fit);
  S.fonts(['800 30px Syne', '600 20px "Inter Tight"', '700 20px "Space Grotesk"']).then(function () { lastSig = ''; });
  requestAnimationFrame(frame);
})();
