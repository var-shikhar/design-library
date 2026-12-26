// Filter gate: a row of six drawn scenes from a made-up night market (a noodle bar, a lantern lane, a dumpling
// queue, a skewer grill, a tea cart, a river wheel). One hairline stands still in the middle of the page. Everything
// left of it is shown after dark, everything right of it in daylight: the page halves, the headline, and each scene
// at the exact point where it crosses the line. Drag or scroll the row and each card turns from day to night as it
// passes; pointing at a card lifts it and opens its caption; a switch swaps the two sides.
// Our own code, scenes and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('row'), g = cv.getContext('2d');
  var readL = document.getElementById('readL'), readR = document.getElementById('readR'), countEl = document.getElementById('count');
  var gateEl = document.getElementById('gate');
  var W = 0, H = 0, dpr = 1, N = 6, Wc = 0, Hc = 0, gap = 0, step = 0, total = 0, top = 0, rad = 14;
  var sprites = [], shadow = null, swapped = false;

  // ---- the two sides' colours (page halves and type), from the look
  var root = document.documentElement.style, SIDE;
  if (T) {
    var dk = T.mode === 'dark';
    SIDE = { nb: dk ? T.bg : T.fg, ni: dk ? T.fg : T.bg, db: dk ? T.fg : T.bg, di: dk ? T.bg : T.fg, ga: T.acc };
  } else SIDE = { nb: '#15123a', ni: '#f6ead2', db: '#f4ead6', di: '#1c1840', ga: '#ffb547' };
  ['nb', 'ni', 'db', 'di', 'ga'].forEach(function (k) { root.setProperty('--' + k, SIDE[k]); });

  // the headline stays on one line, so the line through the middle cuts it in two
  [].forEach.call(document.querySelectorAll('.hl h1'), function (h) { h.innerHTML = h.innerHTML.replace(/<br\s*\/?>/g, ' '); });

  var CARDS = [
    { t: 'The noodle bar', n: '22:40', d: '12:10', w: 'steam you can see from the bridge' },
    { t: 'Lantern lane', n: '23:05', d: '13:30', w: 'lit one string at a time at dusk' },
    { t: 'The dumpling queue', n: '21:50', d: '11:40', w: 'worth every minute of the wait' },
    { t: 'Skewer grill', n: '00:15', d: '14:05', w: 'the coals glow brighter after ten' },
    { t: 'Tea cart', n: '20:30', d: '10:50', w: 'one cup, two sugars, no hurry' },
    { t: 'River wheel', n: '23:55', d: '15:20', w: 'one slow turn over the water' },
  ];

  // ---- palettes for the two renderings of every scene
  var NIGHT = { night: true, sky: ['#090824', '#26185a', '#6a2c6e'], far: '#1d1846', mid: '#262055', near: '#30286a', win: '#ffcf6b', ground: '#140f2c', road: '#1f1946',
    lant: ['#ff4f7b', '#ffb23f', '#ff7a3d', '#ff6fd8'], awn: ['#c2366a', '#3a2466'], wood: '#3b2a52', fig: '#08071c', steam: 'rgba(214,196,255,.34)', sign: '#ffe3a8', signBg: '#2a1f55',
    coal: '#ff7a1a', smk: '255,150,190', water: ['#1b1650', '#0c0a2a'], cart: '#43347a', umb: ['#ff4f7b', '#2b2152'], metal: '#4a4470', bulb: '#ffe6a0' };
  var DAY = { night: false, sky: ['#6cbcff', '#b9e2ff', '#ffeccc'], far: '#e6c9a8', mid: '#dba77f', near: '#c98a60', win: '#46698f', ground: '#e8c28c', road: '#dcb27b',
    lant: ['#d4473a', '#e0822c', '#d9603a', '#c84b92'], awn: ['#e8493b', '#fff4e0'], wood: '#8d5a38', fig: '#5a3f37', steam: 'rgba(255,255,255,.8)', sign: '#2b1a10', signBg: '#ffd56a',
    coal: '#5a5552', smk: '150,150,160', water: ['#5cb4e6', '#2f86c4'], cart: '#2f7fbf', umb: ['#ffd23f', '#ffffff'], metal: '#7d8a9a', bulb: '#f3efe6' };
  var seed = 1; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---- shared drawing pieces (c = context, P = palette)
  function sky(c, w, h, P, hz) {
    var gr = c.createLinearGradient(0, 0, 0, h * hz); P.sky.forEach(function (s, i) { gr.addColorStop(i / (P.sky.length - 1), s); });
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    if (P.night) {
      for (var i = 0; i < 46; i++) { var x = rnd() * w, y = rnd() * h * hz * .8, r = .5 + rnd() * 1.2; c.fillStyle = 'rgba(255,245,220,' + (.35 + rnd() * .6).toFixed(2) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(w * .78, h * .14, h * .055, 0, 7); c.fill();
      c.fillStyle = P.sky[0]; c.beginPath(); c.arc(w * .78 + h * .022, h * .14 - h * .012, h * .05, 0, 7); c.fill();
    } else {
      for (var j = 0; j < 46; j++) { rnd(); rnd(); rnd(); rnd(); }
      var sg = c.createRadialGradient(w * .78, h * .14, 0, w * .78, h * .14, h * .16); sg.addColorStop(0, 'rgba(255,250,220,1)'); sg.addColorStop(.35, 'rgba(255,236,170,1)'); sg.addColorStop(.36, 'rgba(255,236,170,.35)'); sg.addColorStop(1, 'rgba(255,236,170,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(w * .78, h * .14, h * .16, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)'; [[.22, .12], [.5, .2]].forEach(function (k) { c.beginPath(); c.ellipse(w * k[0], h * k[1], w * .1, h * .022, 0, 0, 7); c.ellipse(w * k[0] + w * .05, h * k[1] - h * .015, w * .06, h * .02, 0, 0, 7); c.fill(); });
    }
  }
  function skyline(c, w, h, P, base, col, hMin, hMax, lit) {
    var x = -rnd() * 20;
    while (x < w) {
      var bw = w * (.09 + rnd() * .12), bh = h * (hMin + rnd() * (hMax - hMin));
      c.fillStyle = col; c.fillRect(x, base - bh, bw + 1, bh + 1);
      if (rnd() < .3) { c.fillRect(x + bw * .3, base - bh - h * .03, bw * .1, h * .03); }
      var cols = Math.max(1, Math.floor(bw / (w * .03))), rows = Math.max(1, Math.floor(bh / (h * .045)));
      for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
        var on = rnd() < lit; if (!on && P.night) continue;
        var wx = x + bw * .15 + i * (bw * .7 / cols), wy = base - bh + h * .02 + j * h * .045;
        c.fillStyle = P.night ? P.win : 'rgba(70,105,143,.55)'; c.fillRect(wx, wy, w * .012, h * .018);
      }
      x += bw + w * .006;
    }
  }
  function glow(c, x, y, r, col, a) { var gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; }
  function lantern(c, x, y, s, col, P) {
    if (P.night) glow(c, x, y + s * .6, s * 2.6, col, .55);
    c.strokeStyle = P.night ? 'rgba(0,0,0,.6)' : 'rgba(60,30,20,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - s * .2); c.lineTo(x, y + s * .1); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y + s * .6, s * .5, s * .55, 0, 0, 7); c.fill();
    if (P.night) { c.fillStyle = 'rgba(255,240,200,.55)'; c.beginPath(); c.ellipse(x - s * .1, y + s * .5, s * .18, s * .32, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(x - s * .2, y + s * .1); c.quadraticCurveTo(x - s * .32, y + s * .6, x - s * .2, y + s * 1.1); c.moveTo(x + s * .2, y + s * .1); c.quadraticCurveTo(x + s * .32, y + s * .6, x + s * .2, y + s * 1.1); c.stroke();
    c.fillStyle = '#2a1a14'; c.fillRect(x - s * .25, y + s * .02, s * .5, s * .1); c.fillRect(x - s * .25, y + s * 1.08, s * .5, s * .1);
  }
  function string(c, x1, y1, x2, y2, sag, n, s, P, off) {
    c.strokeStyle = P.night ? 'rgba(10,6,30,.8)' : 'rgba(60,40,30,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2); c.stroke();
    for (var i = 1; i < n; i++) { var t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2; lantern(c, x, y, s, P.lant[(i + (off || 0)) % P.lant.length], P); }
  }
  function bulbs(c, x1, y1, x2, y2, sag, n, P) {
    c.strokeStyle = P.night ? 'rgba(10,6,30,.8)' : 'rgba(60,40,30,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + sag * 2, x2, y2); c.stroke();
    for (var i = 1; i < n; i++) { var t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
      if (P.night) glow(c, x, y + 3, 12, P.bulb, .6); c.fillStyle = P.bulb; c.beginPath(); c.arc(x, y + 3, 2.6, 0, 7); c.fill(); }
  }
  function figure(c, x, y, s, P, k) {
    c.fillStyle = P.fig;
    c.beginPath(); c.arc(x, y - s * 1.55, s * .3, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - s * .42, y); c.lineTo(x - s * .34, y - s * 1.0); c.quadraticCurveTo(x, y - s * 1.3, x + s * .34, y - s * 1.0); c.lineTo(x + s * .42, y); c.closePath(); c.fill();
    if (k === 1) { c.fillRect(x - s * .5, y - s * 1.6, s, s * .1); }
    if (k === 2) { c.beginPath(); c.arc(x + s * .5, y - s * .9, s * .18, 0, Math.PI); c.fill(); }
  }
  function awning(c, x, y, w, h, P, n) {
    var sw = w / n;
    for (var i = 0; i < n; i++) { c.fillStyle = P.awn[i % 2]; c.beginPath(); c.moveTo(x + i * sw, y); c.lineTo(x + (i + 1) * sw, y); c.lineTo(x + (i + 1) * sw, y + h); c.arc(x + (i + .5) * sw, y + h, sw / 2, 0, Math.PI); c.closePath(); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x, y, w, h * .18);
  }
  function steam(c, x, y, s, P) { c.fillStyle = P.steam; [[0, 0, 1], [-.5, -.9, .8], [.4, -1.7, .9], [-.2, -2.6, .7], [.3, -3.3, .55]].forEach(function (b) { c.beginPath(); c.arc(x + b[0] * s, y + b[1] * s, s * b[2], 0, 7); c.fill(); }); }
  function sign(c, x, y, w, h, text, P, vert) {
    c.fillStyle = P.signBg; rr(c, x, y, w, h, 4); c.fill();
    c.fillStyle = P.sign; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (P.night) { c.shadowColor = P.sign; c.shadowBlur = 10; }
    if (vert) { c.font = '800 ' + Math.round(w * .62) + 'px Syne, sans-serif'; for (var i = 0; i < text.length; i++) c.fillText(text[i], x + w / 2, y + (i + .7) * (h / (text.length + .4))); }
    else { var fs = h * .62; c.font = '800 ' + Math.round(fs) + 'px Syne, sans-serif'; while (c.measureText(text).width > w * .86) { fs *= .92; c.font = '800 ' + Math.round(fs) + 'px Syne, sans-serif'; } c.fillText(text, x + w / 2, y + h * .54); }
    c.shadowBlur = 0; c.textBaseline = 'alphabetic';
  }
  function ground(c, w, h, P, y) { c.fillStyle = P.ground; c.fillRect(0, y, w, h - y); c.fillStyle = P.night ? 'rgba(255,200,120,.06)' : 'rgba(255,255,255,.18)'; for (var i = 0; i < 5; i++) c.fillRect(0, y + i * (h - y) / 5, w, 1); }

  // ---- the six scenes
  var SCENES = [
    function noodle(c, w, h, P) {
      seed = 101; sky(c, w, h, P, .7); skyline(c, w, h, P, h * .62, P.far, .18, .34, .35); ground(c, w, h, P, h * .8);
      c.fillStyle = P.wood; c.fillRect(w * .1, h * .3, w * .035, h * .5); c.fillRect(w * .865, h * .3, w * .035, h * .5);
      sign(c, w * .22, h * .18, w * .56, h * .1, 'NOODLES', P);
      awning(c, w * .06, h * .29, w * .88, h * .07, P, 9);
      figure(c, w * .63, h * .64, h * .1, P, 1);
      c.fillStyle = P.wood; c.fillRect(w * .1, h * .62, w * .8, h * .2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(w * .1, h * .62, w * .8, h * .02);
      c.fillStyle = P.metal; rr(c, w * .24, h * .53, w * .2, h * .1, 6); c.fill(); c.fillRect(w * .22, h * .52, w * .24, h * .015);
      if (P.night) glow(c, w * .34, h * .64, w * .18, '#ff9a3c', .35);
      steam(c, w * .34, h * .47, w * .055, P);
      for (var b = 0; b < 3; b++) { c.fillStyle = P.night ? '#f2e6ff' : '#ffffff'; c.beginPath(); c.ellipse(w * (.55 + b * .1), h * .615, w * .04, h * .012, 0, 0, 7); c.fill(); c.fillStyle = P.awn[0]; c.beginPath(); c.arc(w * (.55 + b * .1), h * .615, w * .04, 0, Math.PI); c.fill(); }
      string(c, -5, h * .09, w + 5, h * .07, h * .04, 7, h * .03, P, 0);
      figure(c, w * .18, h * .96, h * .12, P, 0); figure(c, w * .82, h * .97, h * .13, P, 2);
    },
    function lane(c, w, h, P) {
      seed = 202; sky(c, w, h, P, .6);
      var vx = w * .5, vy = h * .5;
      c.fillStyle = P.near; c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .34, h * .28); c.lineTo(w * .34, h * .62); c.lineTo(0, h); c.closePath(); c.fill();
      c.fillStyle = P.mid; c.beginPath(); c.moveTo(w, 0); c.lineTo(w * .66, h * .28); c.lineTo(w * .66, h * .62); c.lineTo(w, h); c.closePath(); c.fill();
      c.fillStyle = P.far; c.fillRect(w * .34, h * .34, w * .32, h * .28);
      for (var i = 0; i < 5; i++) { var t = i / 5, wy = h * (.2 + t * .1); c.fillStyle = P.night ? P.win : 'rgba(70,105,143,.6)';
        c.beginPath(); c.moveTo(w * (.04 + t * .26), wy + h * .1 * (1 - t)); c.lineTo(w * (.08 + t * .25), wy + h * .1 * (1 - t) + h * .012); c.lineTo(w * (.08 + t * .25), wy + h * .1 * (1 - t) + h * (.12 - t * .08)); c.lineTo(w * (.04 + t * .26), wy + h * .1 * (1 - t) + h * (.11 - t * .08)); c.closePath(); if (P.night ? i % 2 === 0 : true) c.fill();
        c.beginPath(); c.moveTo(w * (.96 - t * .26), wy + h * .1 * (1 - t)); c.lineTo(w * (.92 - t * .25), wy + h * .1 * (1 - t) + h * .012); c.lineTo(w * (.92 - t * .25), wy + h * .1 * (1 - t) + h * (.12 - t * .08)); c.lineTo(w * (.96 - t * .26), wy + h * .1 * (1 - t) + h * (.11 - t * .08)); c.closePath(); if (P.night ? i % 2 === 1 : true) c.fill(); }
      c.fillStyle = P.road; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .34, h * .62); c.lineTo(w * .66, h * .62); c.lineTo(w, h); c.closePath(); c.fill();
      [[.04, .55, .9, .018, 9], [.12, .42, .6, .014, 7], [.2, .33, .35, .011, 6], [.27, .27, .18, .008, 5]].forEach(function (s, k) {
        string(c, w * s[0], h * (s[1] - .02), w * (1 - s[0]), h * s[1], h * .02 * s[2], s[4], h * s[3] * 2.2, P, k);
      });
      for (var f = 0; f < 9; f++) { var fx = w * (.08 + f * .105), sz = h * (.07 + (f % 3) * .012); figure(c, fx, h * (.97 - (f % 2) * .03), sz, P, f % 3); }
      void vx; void vy;
    },
    function queue(c, w, h, P) {
      seed = 303; sky(c, w, h, P, .7); skyline(c, w, h, P, h * .66, P.mid, .2, .42, .4); ground(c, w, h, P, h * .78);
      c.fillStyle = P.wood; c.fillRect(w * .62, h * .44, w * .34, h * .36);
      awning(c, w * .58, h * .38, w * .42, h * .07, P, 5);
      sign(c, w * .5, h * .24, w * .09, h * .5, 'DUMPLING', P, true);
      for (var s = 0; s < 4; s++) { var bx = w * .68, by = h * (.62 - s * .045); c.fillStyle = P.night ? '#7a5a3a' : '#c79a5a'; rr(c, bx, by, w * .16, h * .045, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(bx, by + h * .02, w * .16, 2); }
      steam(c, w * .76, h * .42, w * .04, P);
      if (P.night) glow(c, w * .78, h * .56, w * .25, '#ffb25a', .3);
      var q = [[.08, .1], [.17, .105], [.26, .11], [.34, .108], [.42, .115], [.5, .112]];
      q.forEach(function (p, i) { figure(c, w * p[0], h * .92, h * p[1], P, i % 3); });
      string(c, -5, h * .12, w + 5, h * .16, h * .03, 6, h * .028, P, 2);
    },
    function grill(c, w, h, P) {
      seed = 404; sky(c, w, h, P, .75); skyline(c, w, h, P, h * .64, P.far, .16, .3, .3); ground(c, w, h, P, h * .76);
      for (var k = 0; k < 10; k++) { var px = w * (.45 + Math.sin(k * 1.3) * .07 + k * .022), py = h * (.52 - k * .05), pr = w * (.09 + k * .016), pg = c.createRadialGradient(px, py, 0, px, py, pr);
        pg.addColorStop(0, 'rgba(' + P.smk + ',' + (P.night ? .32 : .42) + ')'); pg.addColorStop(1, 'rgba(' + P.smk + ',0)'); c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill(); }
      figure(c, w * .76, h * .74, h * .13, P, 1);
      c.fillStyle = P.metal; c.fillRect(w * .16, h * .58, w * .56, h * .1); c.fillRect(w * .2, h * .68, w * .02, h * .14); c.fillRect(w * .66, h * .68, w * .02, h * .14);
      for (var i = 0; i < 26; i++) { var x = w * (.18 + rnd() * .52), y = h * (.58 + rnd() * .03); c.fillStyle = P.night ? (i % 3 ? '#ff7a1a' : '#ffd25a') : (i % 4 ? '#5a5552' : '#c0612a'); c.beginPath(); c.arc(x, y, w * .012, 0, 7); c.fill(); }
      if (P.night) { glow(c, w * .44, h * .58, w * .32, '#ff7a1a', .55); }
      for (var sk = 0; sk < 7; sk++) { var sx = w * (.2 + sk * .07); c.strokeStyle = P.night ? '#d9c39a' : '#b08a5a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx - w * .02, h * .6); c.lineTo(sx + w * .03, h * .5); c.stroke();
        for (var m = 0; m < 3; m++) { c.fillStyle = P.night ? '#8a3a2a' : '#a8502e'; c.beginPath(); c.arc(sx - w * .01 + m * w * .012, h * (.585 - m * .022), w * .011, 0, 7); c.fill(); } }
      c.fillStyle = P.awn[1]; for (var f = 0; f < 10; f++) { c.fillStyle = P.lant[f % 4]; c.beginPath(); c.moveTo(w * f / 10, h * .06 + Math.sin(f / 9 * Math.PI) * h * .04); c.lineTo(w * (f + 1) / 10, h * .06 + Math.sin((f + 1) / 9 * Math.PI) * h * .04); c.lineTo(w * (f + .5) / 10, h * .13 + Math.sin((f + .5) / 9 * Math.PI) * h * .04); c.closePath(); c.fill(); }
      sign(c, w * .18, h * .7, w * .2, h * .06, 'GRILL', P);
    },
    function tea(c, w, h, P) {
      seed = 505; sky(c, w, h, P, .7); skyline(c, w, h, P, h * .66, P.mid, .14, .3, .3); ground(c, w, h, P, h * .78);
      bulbs(c, w * .5, h * .22, w + 4, h * .34, h * .05, 7, P);
      c.strokeStyle = P.metal; c.lineWidth = 3; c.beginPath(); c.moveTo(w * .5, h * .25); c.lineTo(w * .5, h * .58); c.stroke();
      for (var i = 0; i < 8; i++) { var a0 = Math.PI + i / 8 * Math.PI, a1 = Math.PI + (i + 1) / 8 * Math.PI; c.fillStyle = P.umb[i % 2]; c.beginPath(); c.moveTo(w * .5, h * .24); c.arc(w * .5, h * .34, w * .38, a0, a1); c.closePath(); c.fill(); }
      if (P.night) glow(c, w * .5, h * .6, w * .4, '#ffcf6b', .35);
      c.fillStyle = P.cart; rr(c, w * .18, h * .56, w * .64, h * .18, 8); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(w * .2, h * .6, w * .6, h * .015);
      sign(c, w * .36, h * .62, w * .28, h * .08, 'TEA', P);
      [.24, .76].forEach(function (x) { c.fillStyle = '#1c1430'; c.beginPath(); c.arc(w * x, h * .78, h * .05, 0, 7); c.fill(); c.fillStyle = P.metal; c.beginPath(); c.arc(w * x, h * .78, h * .02, 0, 7); c.fill(); });
      for (var k = 0; k < 4; k++) { var cx = w * (.28 + k * .13); c.fillStyle = P.night ? '#f2e6ff' : '#ffffff'; c.fillRect(cx - w * .025, h * .515, w * .05, h * .045); c.fillStyle = P.awn[0]; c.fillRect(cx - w * .025, h * .53, w * .05, h * .01); }
      steam(c, w * .34, h * .49, w * .022, P);
      figure(c, w * .1, h * .95, h * .12, P, 0); figure(c, w * .9, h * .96, h * .11, P, 2);
    },
    function wheel(c, w, h, P) {
      seed = 606; sky(c, w, h, P, .66); skyline(c, w, h, P, h * .66, P.far, .1, .26, .3);
      var cx = w * .5, cy = h * .4, R = Math.min(w * .36, h * .24);
      c.strokeStyle = P.metal; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - R * .5, h * .66); c.lineTo(cx, cy); c.lineTo(cx + R * .5, h * .66); c.stroke();
      c.lineWidth = 2.4; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R * .82, 0, 7); c.stroke();
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(x, y); c.stroke();
        if (P.night) glow(c, x, y, 10, P.bulb, .7);
        c.fillStyle = P.lant[i % 4]; rr(c, x - R * .07, y + 2, R * .14, R * .12, 3); c.fill(); c.fillStyle = P.night ? P.bulb : '#ffffff'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }
      var wy = h * .7, wg = c.createLinearGradient(0, wy, 0, h); wg.addColorStop(0, P.water[0]); wg.addColorStop(1, P.water[1]); c.fillStyle = wg; c.fillRect(0, wy, w, h - wy);
      c.fillStyle = P.near; c.fillRect(0, h * .66, w, h * .04);
      for (var r = 0; r < 14; r++) { var rx = rnd() * w, ry = wy + h * .02 + rnd() * (h - wy - h * .04); c.fillStyle = P.night ? (r % 2 ? 'rgba(255,207,107,.55)' : 'rgba(255,111,216,.45)') : 'rgba(255,255,255,.6)'; c.fillRect(rx, ry, w * (.04 + rnd() * .1), 1.6); }
      if (P.night) { for (var s = 0; s < 12; s++) { var a2 = s / 12 * Math.PI * 2, rx2 = cx + Math.cos(a2) * R; c.fillStyle = P.lant[s % 4]; c.globalAlpha = .35; for (var z = 0; z < 5; z++) c.fillRect(rx2 - 3 + Math.sin(z * 2 + s) * 3, wy + h * .03 + z * h * .035, 6 + z, 1.6); } c.globalAlpha = 1; }
      c.strokeStyle = P.near; c.lineWidth = h * .025; c.beginPath(); c.moveTo(-10, h * .74); c.quadraticCurveTo(w * .18, h * .6, w * .42, h * .74); c.stroke();
      figure(c, w * .2, h * .66, h * .06, P, 0); figure(c, w * .27, h * .655, h * .055, P, 2);
    },
  ];

  // ---- sizes, pre-drawn sprites (each scene twice), the card shadow
  function layout() {
    W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(cv);
    var hb = document.querySelector('.hl.d h1').getBoundingClientRect().bottom;
    Hc = Math.max(180, Math.min(H * .4, 380));
    top = Math.max(H * .34, H * .56 - Hc / 2, hb + 88);
    if (top + Hc + 140 > H) Hc = Math.max(150, H - 140 - top);
    Wc = Math.min(Hc * .8, W * .62); gap = Math.max(16, Hc * .09);
    step = Wc + gap; total = N * step; rad = Math.round(Hc * .045);
    sprites = CARDS.map(function (_, i) {
      return [NIGHT, DAY].map(function (P) {
        var c = document.createElement('canvas'); c.width = Math.round(Wc * dpr); c.height = Math.round(Hc * dpr);
        var x = c.getContext('2d'); x.scale(dpr, dpr); SCENES[i](x, Wc, Hc, P); return c;
      });
    });
    shadow = document.createElement('canvas'); var pad = 40; shadow.width = Math.round((Wc + pad * 2) * dpr); shadow.height = Math.round((Hc + pad * 2) * dpr);
    var s = shadow.getContext('2d'); s.scale(dpr, dpr); s.shadowColor = 'rgba(0,0,0,.35)'; s.shadowBlur = 26; s.shadowOffsetY = 14; s.fillStyle = '#000'; rr(s, pad, pad, Wc, Hc, rad); s.fill();
    s.globalCompositeOperation = 'destination-out'; rr(s, pad, pad, Wc, Hc, rad); s.fill();
    readL.style.top = readR.style.top = Math.max(top - 74, 0) + 'px';
    dirty = true;
  }

  // ---- motion: drag (with a fling), wheel, keys
  var off = 0, target = 0, vel = 0, drag = null, hover = -1, lifts = [0, 0, 0, 0, 0, 0], dirty = true;
  cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, last: e.clientX, t: performance.now() }; vel = 0; cv.setPointerCapture(e.pointerId); document.body.classList.add('grab'); });
  cv.addEventListener('pointermove', function (e) {
    if (drag) { var dx = e.clientX - drag.last, now = performance.now(); target += dx; off = target; vel = vel * .5 + dx * .5 * (16 / Math.max(8, now - drag.t)); drag.last = e.clientX; drag.t = now; dirty = true; }
    hover = hitCard(e.clientX, e.clientY);
  });
  function endDrag() { if (!drag) return; drag = null; document.body.classList.remove('grab'); if (reduce) vel = 0; }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('pointerleave', function () { hover = -1; });
  addEventListener('wheel', function (e) { target -= (e.deltaY + e.deltaX) * .9; }, { passive: true });
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target -= step; if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target += step; });
  document.getElementById('swap').addEventListener('click', function () {
    swapped = !swapped; document.body.classList.toggle('swap', swapped);
    gateEl.classList.remove('flash'); void gateEl.offsetWidth; if (!reduce) gateEl.classList.add('flash'); dirty = true; shownCard = -1;
  });
  function mod(a, b) { return ((a % b) + b) % b; }
  function cardXs(i) { var base = mod(i * step + off + W / 2 - Wc / 2 - step * 2, total) - step, out = []; for (var x = base; x < W + step; x += total) out.push(x); return out; }
  function hitCard(px, py) {
    for (var i = 0; i < N; i++) { var xs = cardXs(i); for (var k = 0; k < xs.length; k++) if (px >= xs[k] && px <= xs[k] + Wc && py >= top - 10 && py <= top + Hc + 60) return i; }
    return -1;
  }

  // ---- draw
  function sideClip(left, fn) { var gx = W / 2; g.save(); g.beginPath(); if (left) g.rect(0, 0, gx, H); else g.rect(gx, 0, W - gx, H); g.clip(); fn(); g.restore(); }
  var shownCard = -1, lastSig = '';
  function frame() {
    requestAnimationFrame(frame);
    if (!drag) { if (Math.abs(vel) > .05) { target += vel; vel *= .93; } else vel = 0; }
    off += (target - off) * (drag ? 1 : reduce ? .5 : .16);
    if (Math.abs(target - off) < .02) off = target;
    for (var i = 0; i < N; i++) { var lt = i === hover ? 1 : 0; lifts[i] += (lt - lifts[i]) * (reduce ? 1 : .16); if (Math.abs(lifts[i] - lt) < .002) lifts[i] = lt; }
    var sig = off.toFixed(2) + '|' + lifts.map(function (l) { return l.toFixed(3); }).join(',') + '|' + swapped;
    if (sig === lastSig && !dirty) return; lastSig = sig; dirty = false;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var gx = W / 2, Lp = swapped ? 1 : 0, Rp = swapped ? 0 : 1; // sprite index: 0 night, 1 day
    var crossing = -1, best = 1e9;
    for (var ci = 0; ci < N; ci++) {
      var xs = cardXs(ci), lift = lifts[ci];
      for (var k = 0; k < xs.length; k++) {
        var x = xs[k], y = top - lift * Hc * .05;
        if (x > W || x + Wc < 0) continue;
        var dc = Math.abs(x + Wc / 2 - gx); if (dc < best) { best = dc; crossing = ci; }
        g.globalAlpha = .7 + lift * .3; g.drawImage(shadow, x - 40, y - 40 + lift * 6, Wc + 80, Hc + 80); g.globalAlpha = 1;
        g.save(); rr(g, x, y, Wc, Hc, rad); g.clip();
        if (x < gx) { g.save(); g.beginPath(); g.rect(x, y, gx - x, Hc); g.clip(); g.drawImage(sprites[ci][Lp], x, y, Wc, Hc); g.restore(); }
        if (x + Wc > gx) { g.save(); g.beginPath(); g.rect(gx, y, x + Wc - gx, Hc); g.clip(); g.drawImage(sprites[ci][Rp], x, y, Wc, Hc); g.restore(); }
        if (x < gx && x + Wc > gx) { var sg = g.createLinearGradient(gx - 18, 0, gx + 18, 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(gx - 18, y, 36, Hc); }
        g.restore();
        // caption, converted at the line like everything else
        (function (x, y, ci, lift) {
          var cd = CARDS[ci];
          [true, false].forEach(function (left) {
            if (left ? x > gx : x + Wc < gx) return;
            var isNight = left !== swapped;
            sideClip(left, function () {
              var ink = isNight ? SIDE.ni : SIDE.di;
              g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
              g.font = '400 ' + Math.round(Math.max(15, Hc * .062)) + 'px Fraunces, serif';
              g.fillText(cd.t, x + 2, y + Hc + Math.max(26, Hc * .1));
              g.font = '500 ' + Math.round(Math.max(10, Hc * .032)) + 'px "Space Grotesk", monospace';
              g.globalAlpha = .62; g.fillText(('Stall 0' + (ci + 1) + ' · ' + (isNight ? cd.n : cd.d)).toUpperCase(), x + 2, y + Hc + Math.max(44, Hc * .16));
              if (lift > .01) { g.globalAlpha = lift * .9; g.font = 'italic 400 ' + Math.round(Math.max(13, Hc * .05)) + 'px Fraunces, serif'; g.fillText(cd.w, x + 2, y + Hc + Math.max(64, Hc * .22) - (1 - lift) * 8); }
              g.globalAlpha = 1;
            });
          });
        })(x, y, ci, lift);
      }
    }
    if (crossing !== shownCard) {
      shownCard = crossing; var cd = CARDS[crossing];
      var nT = '<small>Night · stall 0' + (crossing + 1) + '</small>', dT = '<small>Day · stall 0' + (crossing + 1) + '</small>';
      readL.innerHTML = (swapped ? cd.d : cd.n) + (swapped ? dT : nT); readR.innerHTML = (swapped ? cd.n : cd.d) + (swapped ? nT : dT);
      countEl.innerHTML = '<b>0' + (crossing + 1) + '</b>of 06 stalls';
    }
  }
  DEMO.fonts(['800 40px Syne', '400 20px Fraunces', 'italic 400 20px Fraunces', '500 12px "Space Grotesk"']).then(function () {
    layout(); addEventListener('resize', layout); requestAnimationFrame(frame);
  });
})();
