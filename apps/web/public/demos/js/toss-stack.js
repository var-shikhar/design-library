// Toss stack: a made-up open-air pool's "why swim here" band. A deep pool-blue band with wavy edges and a faint
// pattern of ripples and rings holds, on the left, a single-line drawing of an otter in a yellow swim cap sitting
// on the pool edge, one sentence, two round sun-yellow arrows and a counter; on the right, a slightly fanned pile
// of five painted cards. Drag the top card: it leans with the drag; let go past the line (or flick it) and it
// flies off and slides back in under the pile, while a ripple runs along the band's edge. Short of the line it
// springs back. Each new top card swaps the sentence, and the otter changes pose, its arms and props drawing
// themselves in. The otter's eyes follow the pointer. Arrows, arrow keys and the scroll wheel step the pile too.
// Our own code, paintings, drawing and words; nothing moves until you drag, point, click, scroll or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var band = document.getElementById('band'), fillP = document.getElementById('bandFill'), patP = document.getElementById('bandPat'), art = document.getElementById('bandArt');
  var pileEl = document.getElementById('pile'), right = document.getElementById('right'), otter = document.getElementById('otter'), lineEl = document.getElementById('line'), numEl = document.getElementById('num'), toss = document.getElementById('tossme');

  function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return '#' + A.map(function (x, i) { var v = Math.round(x + (B[i] - x) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  if (T) {
    var rs = document.documentElement.style;
    rs.setProperty('--band', mix(T.acc, '#0b1c26', .6));
    rs.setProperty('--sun', mix(T.acc, '#ffd25a', .75));
  }

  var CARDS = [
    { cap: 'Lanes at seven', pose: 'goggles', text: 'Lanes open at seven: slow, steady and \u201cI brought a podcast\u201d.' },
    { cap: 'Mist on the water', pose: 'wave', text: 'Early swims come with mist on the water and nobody in a hurry.' },
    { cap: 'The sauna hut', pose: 'towel', text: 'The sauna hut warms up at dusk. Bring a towel, leave the phone.' },
    { cap: 'Tea on the bench', pose: 'cup', text: 'Hot tea on the bench after every swim. The flask is on us.' },
    { cap: 'One diving board', pose: 'point', text: 'One diving board, one rule: count to three, then go.' },
  ];

  // ---- the paintings, drawn once on canvases
  var seed = 3; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function paint(i, c) {
    var g = c.getContext('2d'), W = c.width, H = c.height; seed = 17 + i * 31;
    function lin(y0, y1, stops) { var gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }
    function circ(x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
    function ell(x, y, rx, ry, col, rot) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); g.fill(); }
    function poly(pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(function (p, k) { k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); }
    function squig(x, y, len, amp, col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (var k = 0; k <= 12; k++) { var t = k / 12; g[k ? 'lineTo' : 'moveTo'](x + len * t, y + Math.sin(t * 6.283 + x) * amp); } g.stroke(); }
    if (i === 0) { // the pool from above: lanes, ropes, a swimmer and their wake
      g.fillStyle = lin(0, H, [[0, '#33b2d6'], [1, '#1679a8']]); g.fillRect(0, 0, W, H);
      for (var k = 0; k < 70; k++) squig(rnd() * W - 40, rnd() * H, 60 + rnd() * 90, 4 + rnd() * 5, 'rgba(255,255,255,' + (.06 + rnd() * .12) + ')', 2 + rnd() * 3);
      [W * .17, W * .5, W * .83].forEach(function (lx) { g.fillStyle = 'rgba(10,50,90,.45)'; g.fillRect(lx - W * .165 - 7, 0, 14, H); g.fillRect(lx - W * .165 - 30, H * .9, 60, 12); });
      [W * .33, W * .67].forEach(function (rx, r) { for (var y = -10; y < H + 20; y += 26) { circ(rx + 2, y + 3, 10, 'rgba(0,30,60,.25)'); circ(rx, y, 10, (Math.floor(y / 26) + r) % 4 < 2 ? '#e94b3c' : '#fbf3e4'); circ(rx - 3, y - 3, 3, 'rgba(255,255,255,.6)'); } });
      var sx = W * .5, sy = H * .44;
      for (var w = 0; w < 9; w++) { g.strokeStyle = 'rgba(255,255,255,' + (.5 - w * .05) + ')'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx - 18 - w * 6, sy + 30 + w * 34); g.lineTo(sx - 4, sy + 18); g.lineTo(sx + 18 + w * 6, sy + 30 + w * 34); g.stroke(); }
      ell(sx, sy + 40, 22, 52, 'rgba(240,190,150,.55)'); ell(sx - 40, sy - 6, 34, 9, '#e9b08a', -.5); ell(sx + 40, sy - 6, 34, 9, '#e9b08a', .5);
      circ(sx, sy, 20, '#f6c445'); circ(sx - 6, sy - 6, 6, 'rgba(255,255,255,.55)');
    } else if (i === 1) { // mist on the water at dawn
      g.fillStyle = lin(0, H * .55, [[0, '#f4c9b8'], [1, '#f6e6d6']]); g.fillRect(0, 0, W, H * .55);
      circ(W * .68, H * .36, 64, '#fff3d8'); circ(W * .68, H * .36, 110, 'rgba(255,243,216,.25)');
      g.fillStyle = lin(H * .52, H, [[0, '#9fc7cf'], [1, '#4f8a9d']]); g.fillRect(0, H * .52, W, H * .48);
      for (k = 0; k < 14; k++) { g.fillStyle = 'rgba(255,248,240,.85)'; g.fillRect(W * .68 - 40 + rnd() * 80 - k * 2, H * .54 + k * 14, 30 + rnd() * 60 - k * 2, 3); }
      for (k = 0; k < 9; k++) ell(rnd() * W, H * .5 + rnd() * 70, 120 + rnd() * 140, 18 + rnd() * 16, 'rgba(255,255,255,.28)');
      g.strokeStyle = '#2d4f5e'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(W * .12, H * .78); g.lineTo(W * .12, H * .42); g.quadraticCurveTo(W * .12, H * .36, W * .2, H * .36); g.stroke();
      g.beginPath(); g.moveTo(W * .2, H * .8); g.lineTo(W * .2, H * .44); g.quadraticCurveTo(W * .2, H * .38, W * .28, H * .38); g.stroke();
      g.lineWidth = 4; [.56, .64, .72].forEach(function (f) { g.beginPath(); g.moveTo(W * .12, H * f); g.lineTo(W * .2, H * f); g.stroke(); });
      var hx = W * .52, hy = H * .7; [70, 46, 24].forEach(function (r, n) { g.strokeStyle = 'rgba(255,255,255,' + (.25 + n * .15) + ')'; g.lineWidth = 3; g.beginPath(); g.ellipse(hx, hy + 8, r, r * .28, 0, 0, Math.PI * 2); g.stroke(); });
      circ(hx, hy, 15, '#e94b3c'); ell(hx, hy + 8, 14, 5, 'rgba(40,70,80,.35)');
    } else if (i === 2) { // the sauna hut at dusk
      g.fillStyle = lin(0, H * .62, [[0, '#24335e'], [.6, '#8a5b7a'], [1, '#f09a6b']]); g.fillRect(0, 0, W, H * .62);
      for (k = 0; k < 26; k++) circ(rnd() * W, rnd() * H * .3, 1 + rnd() * 1.6, 'rgba(255,240,220,' + (.4 + rnd() * .5) + ')');
      poly([[0, H * .62], [W * .3, H * .52], [W * .6, H * .58], [W, H * .5], [W, H * .62]], '#3a3150');
      var bx = W * .26, by = H * .3, bw = W * .48, bh = H * .3;
      poly([[bx - 24, by + 6], [bx + bw / 2, by - 70], [bx + bw + 24, by + 6]], '#4a2a22');
      g.fillStyle = '#9b6440'; g.fillRect(bx, by, bw, bh); for (k = 1; k < 9; k++) { g.fillStyle = 'rgba(60,30,15,.35)'; g.fillRect(bx, by + k * bh / 9, bw, 3); }
      g.fillStyle = '#ffcf6a'; g.fillRect(bx + bw * .58, by + bh * .22, bw * .26, bh * .3); circ(bx + bw * .71, by + bh * .37, 70, 'rgba(255,200,100,.22)');
      g.fillStyle = '#3a2016'; g.fillRect(bx + bw * .12, by + bh * .3, bw * .24, bh * .7); g.fillRect(bx + bw * .7, by - 74, 26, 60);
      for (k = 0; k < 6; k++) circ(bx + bw * .7 + 13 + k * 14 + Math.sin(k) * 10, by - 90 - k * 34, 16 + k * 6, 'rgba(230,220,230,' + (.42 - k * .06) + ')');
      g.fillStyle = '#d9cfc0'; g.fillRect(0, H * .62, W, 26);
      g.fillStyle = lin(H * .62 + 26, H, [[0, '#1f3a5e'], [1, '#0f2238']]); g.fillRect(0, H * .62 + 26, W, H);
      for (k = 0; k < 16; k++) { g.fillStyle = 'rgba(255,207,106,' + (.55 - k * .03) + ')'; g.fillRect(bx + bw * .6 + Math.sin(k * 2) * 14, H * .66 + k * 13, bw * .22 - k * 2, 4); }
    } else if (i === 3) { // tea on the bench: towel, flask, cup and steam
      g.fillStyle = '#bfe0e6'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3;
      for (var ty = 0; ty < H * .55; ty += 48) { g.beginPath(); g.moveTo(0, ty); g.lineTo(W, ty); g.stroke(); } for (var tx = 0; tx < W; tx += 48) { g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx, H * .55); g.stroke(); }
      poly([[0, H * .55], [W, H * .5], [W, H * .66], [0, H * .72]], '#d7965a'); poly([[0, H * .72], [W, H * .66], [W, H * .69], [0, H * .76]], '#a86a35');
      g.fillStyle = '#7d4f2a'; g.fillRect(W * .1, H * .75, 18, H * .25); g.fillRect(W * .86, H * .68, 18, H * .32);
      g.fillStyle = '#e9eef0'; g.fillRect(0, H * .9, W, H * .1);
      var tw = [[W * .08, H * .5], [W * .5, H * .47], [W * .52, H * .6], [W * .1, H * .64]]; poly(tw, '#fbf3e4');
      ['#f6c445', '#2b78a8', '#f6c445'].forEach(function (col, n) { var f = .2 + n * .22; poly([[tw[0][0] + (tw[1][0] - tw[0][0]) * f, tw[0][1] + (tw[1][1] - tw[0][1]) * f], [tw[0][0] + (tw[1][0] - tw[0][0]) * (f + .09), tw[0][1] + (tw[1][1] - tw[0][1]) * (f + .09)], [tw[3][0] + (tw[2][0] - tw[3][0]) * (f + .09), tw[3][1] + (tw[2][1] - tw[3][1]) * (f + .09)], [tw[3][0] + (tw[2][0] - tw[3][0]) * f, tw[3][1] + (tw[2][1] - tw[3][1]) * f]], col); });
      var fx = W * .64, fy = H * .22; g.fillStyle = '#d6453a'; g.fillRect(fx, fy, 70, H * .36); g.fillStyle = '#a8302a'; g.fillRect(fx + 50, fy, 20, H * .36); g.fillStyle = '#2d2d33'; g.fillRect(fx - 4, fy - 30, 78, 34); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(fx + 10, fy + 14, 8, H * .3);
      var cx2 = W * .4, cy2 = H * .4; g.fillStyle = '#fbf3e4'; g.beginPath(); g.moveTo(cx2 - 40, cy2); g.lineTo(cx2 + 40, cy2); g.lineTo(cx2 + 32, cy2 + 70); g.lineTo(cx2 - 32, cy2 + 70); g.closePath(); g.fill();
      g.strokeStyle = '#fbf3e4'; g.lineWidth = 9; g.beginPath(); g.arc(cx2 + 42, cy2 + 30, 16, -1.4, 1.4); g.stroke(); ell(cx2, cy2, 40, 9, '#7a4a2a'); g.fillStyle = '#2b78a8'; g.fillRect(cx2 - 36, cy2 + 30, 70, 10);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.lineCap = 'round'; [-14, 6, 24].forEach(function (o) { g.beginPath(); g.moveTo(cx2 + o, cy2 - 14); g.bezierCurveTo(cx2 + o - 18, cy2 - 50, cx2 + o + 18, cy2 - 70, cx2 + o, cy2 - 110); g.stroke(); });
      ell(W * .3, H * .86, 46, 20, '#f6c445', -.2); ell(W * .48, H * .87, 46, 20, '#f6c445', .15); g.strokeStyle = '#163a52'; g.lineWidth = 4; [[W * .3, H * .86], [W * .48, H * .87]].forEach(function (p) { g.beginPath(); g.moveTo(p[0] - 20, p[1] - 6); g.lineTo(p[0], p[1] + 4); g.lineTo(p[0] + 20, p[1] - 6); g.stroke(); });
    } else { // the diving board, the sun and a splash
      g.fillStyle = lin(0, H * .6, [[0, '#6cc6ee'], [1, '#c9ecf7']]); g.fillRect(0, 0, W, H * .6);
      circ(W * .78, H * .16, 62, '#ffd34d'); g.strokeStyle = '#ffd34d'; g.lineWidth = 7; g.lineCap = 'round';
      for (k = 0; k < 12; k++) { var a = k / 12 * 6.283; g.beginPath(); g.moveTo(W * .78 + Math.cos(a) * 82, H * .16 + Math.sin(a) * 82); g.lineTo(W * .78 + Math.cos(a) * 108, H * .16 + Math.sin(a) * 108); g.stroke(); }
      for (k = 0; k < 4; k++) ell(W * (.1 + k * .22), H * (.12 + (k % 2) * .1), 60, 18, 'rgba(255,255,255,.7)');
      g.fillStyle = lin(H * .58, H, [[0, '#2aa3d6'], [1, '#0f5f92']]); g.fillRect(0, H * .58, W, H * .42);
      for (k = 0; k < 40; k++) squig(rnd() * W - 30, H * .62 + rnd() * H * .38, 50 + rnd() * 60, 3, 'rgba(255,255,255,.18)', 3);
      g.fillStyle = '#e9e4da'; g.fillRect(0, H * .5, W * .14, H * .1); g.fillStyle = '#9aa7b0'; g.fillRect(W * .08, H * .42, 18, H * .16);
      poly([[0, H * .4], [W * .56, H * .37], [W * .56, H * .39], [0, H * .43]], '#fbf3e4'); poly([[0, H * .43], [W * .56, H * .39], [W * .56, H * .4], [0, H * .445]], '#c9c2b5');
      var spx = W * .66, spy = H * .66; [90, 60, 34].forEach(function (r, n) { g.strokeStyle = 'rgba(255,255,255,' + (.35 + n * .2) + ')'; g.lineWidth = 4; g.beginPath(); g.ellipse(spx, spy, r * 1.4, r * .34, 0, 0, Math.PI * 2); g.stroke(); });
      for (k = 0; k < 16; k++) { var aa = Math.PI + .2 + rnd() * (Math.PI - .4), rr = 30 + rnd() * 70; circ(spx + Math.cos(aa) * rr * .8, spy + Math.sin(aa) * rr, 5 + rnd() * 9, 'rgba(255,255,255,.9)'); }
      ell(spx, spy - 8, 38, 26, 'rgba(255,255,255,.95)');
    }
    // soft vignette and a fine grain, so it reads as a painting
    var vg = g.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,40,.28)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    var im = g.getImageData(0, 0, W, H), d = im.data;
    for (var p = 0; p < d.length; p += 4) { var n = (rnd() - .5) * 18; d[p] += n; d[p + 1] += n; d[p + 2] += n; }
    g.putImageData(im, 0, 0);
  }

  // ---- the otter: one cream line, a sun-yellow cap, a pose per card
  var POSES = {
    goggles: '<path class="ln" d="M110 150 C 92 138, 88 114, 100 98"/><path class="ln" d="M150 150 C 168 138, 172 114, 160 98"/><ellipse class="ln" cx="100" cy="95" rx="6" ry="5"/><ellipse class="ln" cx="160" cy="95" rx="6" ry="5"/><circle class="ln" cx="118" cy="88" r="8.5"/><circle class="ln" cx="142" cy="88" r="8.5"/><path class="ln" d="M126.5 88 H133.5 M109.5 88 H104 M150.5 88 H156"/>',
    wave: '<path class="ln" d="M110 150 C 102 170, 110 186, 128 186"/><path class="ln" d="M150 150 C 170 140, 182 116, 186 98"/><circle class="ln" cx="188" cy="91" r="7.5"/><path class="ln fine" d="M201 80 C 207 87, 207 96, 201 103 M209 74 C 218 85, 218 99, 209 110"/>',
    towel: '<path class="ln" d="M102 130 C 116 148, 144 148, 158 130"/><path class="ln" d="M104 134 C 100 158, 100 182, 104 204 L 120 204 C 118 184, 118 160, 122 144"/><path class="ln" d="M156 134 C 160 158, 160 182, 156 204 L 140 204 C 142 184, 142 160, 138 144"/><path class="spot" d="M103 186 L 119 186 L 119.4 194 L 103.4 194 Z M141 186 L 157 186 L 156.6 194 L 140.6 194 Z"/><path class="ln fine" d="M200 128 C 192 118, 206 110, 198 98 C 192 88, 204 82, 198 72 M214 132 C 206 122, 220 114, 212 102"/>',
    cup: '<path class="ln" d="M110 150 C 102 168, 110 180, 122 178"/><path class="ln" d="M150 150 C 158 168, 150 180, 140 178"/><path class="ln" d="M118 164 H 142 V 184 C 142 189, 118 189, 118 184 Z"/><path class="ln" d="M142 168 C 151 168, 151 181, 142 181"/><path class="ln fine" d="M125 156 C 121 148, 129 144, 125 136 M135 156 C 131 148, 139 144, 135 136"/>',
    point: '<path class="ln" d="M110 150 C 102 170, 110 186, 128 186"/><path class="ln" d="M150 150 C 176 140, 198 126, 216 112"/><path class="ln" d="M216 112 C 220 106, 224 104, 236 98 M216 112 C 222 114, 226 112, 228 108"/><path class="ln fine" d="M242 86 L 250 80 M246 98 L 256 98 M238 76 L 240 66"/>',
  };
  otter.innerHTML =
    '<path class="ln fine" d="M8 262 C 26 256, 40 268, 58 262 S 90 256, 100 262 M164 262 C 180 256, 196 268, 214 262 S 244 256, 254 262"/>' +
    '<path class="ln fine" d="M30 284 C 48 278, 62 290, 80 284 S 112 278, 130 284 S 168 290, 186 284 S 220 278, 238 284"/>' +
    '<path class="ln" d="M6 236 H 254 M6 246 H 254"/><path class="ln fine" d="M40 236 V 246 M90 236 V 246 M190 236 V 246 M230 236 V 246"/>' +
    '<path class="ln" d="M112 246 C 112 256, 110 264, 108 272 M100 276 C 104 270, 114 270, 117 277"/><path class="ln" d="M148 246 C 148 256, 150 264, 152 272 M143 277 C 146 270, 156 270, 160 276"/>' +
    '<path class="ln fine" d="M100 262 C 104 258, 116 258, 120 262 M140 262 C 144 258, 156 258, 160 262"/>' +
    '<path class="ln" d="M158 230 C 186 236, 210 232, 222 216 C 228 208, 222 200, 214 204"/>' +
    '<path class="ln" d="M110 132 C 96 150, 90 190, 102 236 M150 132 C 164 150, 170 190, 158 236"/>' +
    '<path class="ln fine" d="M118 152 C 112 178, 114 210, 120 234 M142 152 C 148 178, 146 210, 140 234"/>' +
    '<path class="ln" d="M130 72 C 152 72, 166 86, 166 104 C 166 124, 150 136, 130 136 C 110 136, 94 124, 94 104 C 94 86, 108 72, 130 72 Z"/>' +
    '<path class="spot" d="M95 98 C 95 78, 111 67, 130 67 C 149 67, 165 78, 165 98 C 150 91, 110 91, 95 98 Z"/><path class="ln" d="M95 98 C 95 78, 111 67, 130 67 C 149 67, 165 78, 165 98 C 150 91, 110 91, 95 98 Z"/><path class="ln fine" d="M130 67 C 127 77, 127 85, 130 92"/>' +
    '<path class="ln" d="M95 102 C 88 101, 88 110, 95 111 M165 102 C 172 101, 172 110, 165 111"/>' +
    '<circle class="ln" cx="117" cy="108" r="5"/><circle class="ln" cx="143" cy="108" r="5"/><circle class="pupil" id="pL" cx="117" cy="108" r="2.3"/><circle class="pupil" id="pR" cx="143" cy="108" r="2.3"/>' +
    '<ellipse class="ln fine" cx="130" cy="122" rx="13" ry="8"/><path class="pupil" d="M125 116.5 L 135 116.5 L 130 121.5 Z"/><path class="ln fine" d="M130 121.5 V 124 M124 126 C 127 129, 130 127.5, 130 124 C 130 127.5, 133 129, 136 126"/>' +
    '<path class="ln fine" d="M114 121 L 97 117 M114 125 L 96 127 M146 121 L 163 117 M146 125 L 164 127"/>' +
    Object.keys(POSES).map(function (k) { return '<g class="pose" data-pose="' + k + '">' + POSES[k] + '</g>'; }).join('');
  var pupils = [document.getElementById('pL'), document.getElementById('pR')];
  var poseEls = {}; [].forEach.call(otter.querySelectorAll('.pose'), function (g) { poseEls[g.getAttribute('data-pose')] = g; });
  function showPose(k, instant) {
    Object.keys(poseEls).forEach(function (n) {
      var g = poseEls[n], on = n === k; g.classList.toggle('on', on);
      if (!on || reduce || instant) return;
      [].forEach.call(g.querySelectorAll('path.ln, circle.ln, ellipse.ln'), function (p, i) {
        var L = p.getTotalLength ? p.getTotalLength() : 100;
        p.style.transition = 'none'; p.style.strokeDasharray = L + ' ' + L; p.style.strokeDashoffset = L;
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset .55s cubic-bezier(.5,0,.2,1) ' + (i * 60) + 'ms'; p.style.strokeDashoffset = 0;
      });
    });
  }

  // ---- the cards
  var cards = CARDS.map(function (c, i) {
    var el = document.createElement('div'); el.className = 'cardx';
    var cv = document.createElement('canvas'); cv.width = 480; cv.height = 600; paint(i, cv);
    el.appendChild(cv);
    var chip = document.createElement('span'); chip.className = 'chip'; chip.textContent = c.cap; el.appendChild(chip);
    var no = document.createElement('span'); no.className = 'no'; no.textContent = '0' + (i + 1); el.appendChild(no);
    pileEl.appendChild(el);
    return { i: i, el: el, x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, phase: null, tx: 0, ty: 0, tr: 0, ts: 1, z: 0 };
  });
  var order = cards.slice(); // order[0] is the top card
  var CW = 300, CH = 375, PX = 0, PY = 0;
  var TILT = [0, 5, -6, 8, -3];
  function slotOf(k) { return { x: PX + k * 7, y: PY - k * 9, r: TILT[k], s: 1 - k * .035 }; }
  function layout() {
    var R = right.getBoundingClientRect();
    CW = Math.round(Math.min(R.width * .62, (R.height - 30) / 1.25, 380)); CH = Math.round(CW * 1.25);
    PX = R.width / 2 - CW / 2 + 10; PY = Math.max(24, (R.height - CH) / 2 + 12);
    cards.forEach(function (c) { c.el.style.width = CW + 'px'; c.el.style.height = CH + 'px'; });
    toss.style.left = (PX - 100) + 'px'; toss.style.top = (PY + CH * .62) + 'px';
    drawBand();
  }

  // ---- the band: wavy top and bottom edges, with a ripple that runs along after each toss
  var ripple = { t0: -1e9, dir: 1 };
  function drawBand(now) {
    var W = band.clientWidth, H = band.clientHeight + 28, t = now ? (now - ripple.t0) / 1000 : 9;
    art.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    function edge(y0, sgn, phase) {
      var pts = [];
      for (var x = 0; x <= W + 20; x += 20) {
        var base = Math.sin(x / 92 * 6.283 * .5 + phase) * 7;
        var rip = t < 2.6 ? 9 * Math.exp(-t * 1.6) * Math.sin(x / 70 - t * 9 * ripple.dir) * Math.exp(-Math.pow((x - (ripple.dir > 0 ? t * W * .55 : W - t * W * .55)) / (W * .35), 2)) : 0;
        pts.push([x, y0 + sgn * (base + rip)]);
      }
      return pts;
    }
    var top = edge(14, 1, 0), bot = edge(H - 14, -1, 1.7);
    var d = 'M' + top.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' L' + bot.reverse().map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + ' Z';
    fillP.setAttribute('d', d); patP.setAttribute('d', d);
  }

  // ---- what the top card says
  var shown = -1;
  function showTop(first) {
    var c = order[0].i; if (c === shown) return; shown = c;
    numEl.innerHTML = '<b>0' + (c + 1) + '</b> / 0' + CARDS.length;
    if (first || reduce) { lineEl.textContent = CARDS[c].text; showPose(CARDS[c].pose, true); return; }
    lineEl.classList.add('out');
    setTimeout(function () { lineEl.textContent = CARDS[c].text; lineEl.classList.remove('out'); }, 260);
    showPose(CARDS[c].pose);
  }

  // ---- tossing, bringing back and dragging
  var busy = 0;
  function tossTop(dir, vy) {
    var c = order[0]; c.phase = 'fly'; c.t0 = performance.now();
    c.tx = PX + dir * (CW * 1.35 + 60); c.ty = c.y + (vy || 0) * 10 - 40; c.tr = dir * 26; c.ts = 1;
    c.vx += dir * 18;
    ripple.t0 = performance.now(); ripple.dir = dir; toss.classList.add('gone');
    setTimeout(function () { order.push(order.shift()); c.phase = 'under'; restack(); showTop(); }, reduce ? 0 : 230);
  }
  function bringBack() {
    var c = order[order.length - 1]; c.phase = 'fetch';
    c.tx = PX - CW * 1.2; c.ty = PY + 20; c.tr = -20;
    ripple.t0 = performance.now(); ripple.dir = -1; toss.classList.add('gone');
    setTimeout(function () { order.unshift(order.pop()); c.phase = null; restack(); showTop(); }, reduce ? 0 : 240);
  }
  function restack() { order.forEach(function (c, k) { c.z = order.length - k; if (c.phase === 'fly') return; var s = slotOf(k); c.tx = s.x; c.ty = s.y; c.tr = s.r; c.ts = s.s; if (c.phase === 'under') setTimeout(function () { if (c.phase === 'under') c.phase = null; }, 400); }); }
  function step(dir) { if (busy > performance.now()) return; busy = performance.now() + 300; if (dir > 0) tossTop(-1, 0); else bringBack(); }

  var drag = null;
  pileEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.cardx'); if (!el || el !== order[0].el || order[0].phase) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    var c = order[0]; drag = { c: c, sx: e.clientX, sy: e.clientY, x0: c.x, y0: c.y, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY }; el.classList.add('held');
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.vx = drag.vx * .5 + (e.clientX - drag.lx) * .5; drag.vy = drag.vy * .5 + (e.clientY - drag.ly) * .5; drag.lx = e.clientX; drag.ly = e.clientY;
  });
  function release() {
    if (!drag) return; var c = drag.c, dx = drag.lx - drag.sx; c.el.classList.remove('held');
    if (Math.abs(dx) > CW * .32 || Math.abs(drag.vx) > 14) { c.vx = drag.vx * .6; c.vy = drag.vy * .6; tossTop(dx === 0 ? (drag.vx > 0 ? 1 : -1) : (dx > 0 ? 1 : -1), drag.vy); }
    else { c.vx = drag.vx * .3; restack(); }
    drag = null;
  }
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  document.getElementById('next').addEventListener('click', function () { step(1); });
  document.getElementById('prev').addEventListener('click', function () { step(-1); });
  addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });
  var wheelAcc = 0;
  addEventListener('wheel', function (e) { wheelAcc += e.deltaY + e.deltaX; if (Math.abs(wheelAcc) > 110) { step(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; } }, { passive: true });

  // ---- the frame loop: springs for every card, the dragged card follows the hand
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.034, (now - last) / 1000); last = now; var f = dt * 60;
    order.forEach(function (c, k) {
      if (drag && drag.c === c) {
        var dx = drag.lx - drag.sx, dy = drag.ly - drag.sy;
        c.x = drag.x0 + dx; c.y = drag.y0 + dy * .8; c.r = slotOf(0).r + dx * .07 + dy * .02; c.s = 1.03;
      } else if (reduce) { c.x = c.tx; c.y = c.ty; c.r = c.tr; c.s = c.ts; }
      else {
        var k1 = c.phase === 'fly' ? .09 : .075, damp = c.phase === 'fly' ? .8 : .78;
        c.vx = (c.vx + (c.tx - c.x) * k1 * f) * Math.pow(damp, f); c.vy = (c.vy + (c.ty - c.y) * k1 * f) * Math.pow(damp, f);
        c.vr = (c.vr + (c.tr - c.r) * .07 * f) * Math.pow(.76, f); c.vs = (c.vs + (c.ts - c.s) * .1 * f) * Math.pow(.7, f);
        c.x += c.vx * f; c.y += c.vy * f; c.r += c.vr * f; c.s += c.vs * f;
      }
      // the top card leans a touch toward the pointer while nobody holds it
      var lean = 0;
      if (k === 0 && !drag && !c.phase) { var R = right.getBoundingClientRect(), P = DEMO.pointer; lean = Math.max(-1, Math.min(1, (P.sx - (R.left + c.x + CW / 2)) / (CW * 1.6))) * 3; }
      var tf = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px) rotate(' + (c.r + lean).toFixed(2) + 'deg) scale(' + c.s.toFixed(4) + ')';
      if (tf !== c.tf) { c.tf = tf; c.el.style.transform = tf; }
      var zi = String(c.phase === 'fly' || (drag && drag.c === c) ? 99 : c.z); if (zi !== c.zi) { c.zi = zi; c.el.style.zIndex = zi; }
    });
    // the otter's eyes follow the pointer
    var ob = otter.getBoundingClientRect(), P2 = DEMO.pointer, sc = ob.width / 260;
    [117, 143].forEach(function (ex, n) {
      var ax = ob.left + ex * sc, ay = ob.top + 108 * sc, dx2 = P2.sx - ax, dy2 = P2.sy - ay, dd = Math.hypot(dx2, dy2) || 1, m = Math.min(2.4, dd / 60);
      var nx = (ex + dx2 / dd * m).toFixed(1), ny = (108 + dy2 / dd * m).toFixed(1);
      if (pupils[n].getAttribute('cx') !== nx) pupils[n].setAttribute('cx', nx);
      if (pupils[n].getAttribute('cy') !== ny) pupils[n].setAttribute('cy', ny);
    });
    if (now - ripple.t0 < 2700) drawBand(now);
    requestAnimationFrame(frame);
  }

  DEMO.fonts(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '800 18px Syne', '600 12px "Space Grotesk"', '400 18px "Inter Tight"']).then(function () {
    layout(); addEventListener('resize', function () { layout(); restack(); });
    restack(); cards.forEach(function (c) { c.x = c.tx; c.y = c.ty; c.r = c.tr; c.s = c.ts; });
    showTop(true); requestAnimationFrame(frame);
  });
})();
