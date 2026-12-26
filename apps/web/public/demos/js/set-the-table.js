// Set the table: a made-up garden tableware shop. A whole terrace is sketched in one sepia ink line (pergola,
// string for lights, a long table with a linen runner, bench, chairs, an olive tree, a cypress and gravel), and on
// a shelf below sit eight solid, softly shaded pieces in flat colour. Drag a piece into the scene: it shrinks with
// the depth you drop it at, casts a small shadow and settles lightly onto the table top; the lantern hangs from
// the pergola beam on a cord. The lantern and the candle glow while you carry them and once placed, and the ink
// lines near them turn warm. A counter says how much of the table is set; with all eight in place the string
// lights come on. "Clear the table" hops everything back to the shelf. Our own code, drawings and words; nothing
// moves until you drag, point, click or press a key.
(function () {
  var reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  var scene = document.getElementById('scene'), back = document.getElementById('back'), mid = document.getElementById('mid');
  var blooms = document.getElementById('blooms'), gmc = document.getElementById('gmc'), bulbsG = document.getElementById('bulbs'), cords = document.getElementById('cords');
  var objsEl = document.getElementById('objs'), shelf = document.getElementById('shelf'), labels = document.getElementById('labels'), tag = document.getElementById('tagx');
  var countEl = document.getElementById('count'), totalEl = document.getElementById('total'), clearBtn = document.getElementById('clear'), bagN = document.getElementById('bagN'), hl = document.getElementById('hl');

  // ---- a hand-drawn line: points subdivided, nudged a little and smoothed; drawn twice for a sketchy double line
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function j(a) { return (rnd() - .5) * 2 * a; }
  function smooth(p) {
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }
  function wob(pts, amp) {
    var out = [];
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 28));
      for (var k = i ? 1 : 0; k <= n; k++) { var t = k / n; out.push([a[0] + (b[0] - a[0]) * t + j(amp), a[1] + (b[1] - a[1]) * t + j(amp)]); }
    }
    return out;
  }
  var buf = { back: '', mid: '' };
  function ln(layer, pts, o) {
    o = o || {}; var amp = o.amp == null ? .9 : o.amp, w = o.w ? ' stroke-width="' + o.w + '"' : '', op = o.op ? ' opacity="' + o.op + '"' : '';
    buf[layer] += '<path d="' + smooth(wob(pts, amp)) + '"' + w + op + '/>';
    if (o.single) return;
    var sh = pts.map(function (p) { return [p[0] + j(1.1), p[1] + j(1.1)]; });
    if (sh.length === 2) { var a = sh[0], b = sh[1]; sh = [[a[0] + (b[0] - a[0]) * .05, a[1] + (b[1] - a[1]) * .05], [a[0] + (b[0] - a[0]) * .93, a[1] + (b[1] - a[1]) * .93]]; }
    buf[layer] += '<path d="' + smooth(wob(sh, amp * 1.2)) + '" stroke-width=".8" opacity=".5"/>';
  }
  function ell(layer, cx, cy, rx, ry, o) {
    o = o || {}; var n = o.n || 14, a0 = rnd() * 6, pts = [];
    for (var i = 0; i <= n + 1; i++) { var a = a0 + i / n * Math.PI * 2, r = 1 + j(.06); pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
    ln(layer, pts, { amp: o.amp == null ? .4 : o.amp, single: o.single, w: o.w, op: o.op });
  }

  // ---- the terrace, in a 1200 x 560 box
  function drawScene() {
    // far hills, a sun, birds, a low wall, a cypress and an olive tree (the back layer moves a touch with the pointer)
    ln('back', [[0, 262], [150, 240], [300, 254], [470, 228], [640, 246], [820, 232], [990, 252], [1200, 238]], { amp: 1.6 });
    ln('back', [[90, 236], [240, 222], [420, 236]], { amp: 1.2, op: .5, single: true });
    ln('back', [[700, 224], [860, 212], [1040, 228]], { amp: 1.2, op: .5, single: true });
    ell('back', 880, 54, 20, 20, { n: 12 });
    for (var r = 0; r < 8; r++) { var a = r / 8 * Math.PI * 2; ln('back', [[880 + Math.cos(a) * 28, 54 + Math.sin(a) * 28], [880 + Math.cos(a) * 38, 54 + Math.sin(a) * 38]], { single: true, amp: .3 }); }
    ln('back', [[520, 150], [528, 144], [536, 150], [544, 144], [552, 150]], { single: true, amp: .3, w: 1.2 });
    ln('back', [[600, 128], [606, 124], [612, 128], [618, 124], [624, 128]], { single: true, amp: .3, w: 1.1 });
    ln('back', [[0, 296], [1200, 296]], { amp: 1 }); ln('back', [[0, 318], [1200, 318]], { amp: 1, op: .6 });
    for (var x = 10; x < 1190; x += 44 + rnd() * 26) ln('back', [[x, 297], [x + j(4), 317]], { single: true, op: .55, amp: .4 });
    // cypress
    ln('back', [[52, 318], [36, 260], [40, 200], [56, 140], [66, 108], [78, 140], [94, 200], [96, 260], [82, 318]], { amp: 1.4 });
    for (var c = 0; c < 9; c++) { var cy2 = 140 + c * 19; ln('back', [[56 + j(6), cy2], [66 + j(4), cy2 + 8], [80 + j(6), cy2 + 2]], { single: true, op: .45, amp: .6 }); }
    // olive tree: a twisting trunk and a cloud of small leaves
    ln('back', [[1004, 318], [998, 280], [1012, 246], [994, 214], [980, 178]], { amp: 1 });
    ln('back', [[1030, 318], [1024, 282], [1036, 250], [1020, 216], [1030, 182]], { amp: 1 });
    ln('back', [[1010, 230], [1060, 200], [1110, 180]], { amp: .8 }); ln('back', [[996, 214], [950, 196], [910, 186]], { amp: .8 });
    var blobs = [[960, 170, 70, 40], [1060, 150, 80, 46], [1130, 196, 50, 34], [910, 206, 46, 26], [1020, 206, 60, 28]];
    blobs.forEach(function (b) {
      for (var k = 0; k < 26; k++) {
        var aa = rnd() * 6.283, rr = Math.sqrt(rnd()), lx = b[0] + Math.cos(aa) * b[2] * rr, ly = b[1] + Math.sin(aa) * b[3] * rr, ang = (rnd() - .5) * 1.6, L = 7 + rnd() * 5;
        ln('back', [[lx - Math.cos(ang) * L, ly - Math.sin(ang) * L], [lx + Math.sin(ang) * 2.4, ly - Math.cos(ang) * 2.4], [lx + Math.cos(ang) * L, ly + Math.sin(ang) * L]], { single: true, amp: .2, w: 1.2 });
      }
    });

    // the pergola: posts, beams, rafters and a vine
    [[118, 132, 64, 548], [1068, 1082, 64, 548]].forEach(function (p) { ln('mid', [[p[0], p[2]], [p[0], p[3]]], { amp: .7 }); ln('mid', [[p[1], p[2]], [p[1], p[3]]], { amp: .7 }); ln('mid', [[p[0] - 4, p[3]], [p[1] + 4, p[3]]], { single: true }); });
    [[246, 254], [946, 954]].forEach(function (p) { ln('mid', [[p[0], 100], [p[0], 318]], { amp: .6 }); ln('mid', [[p[1], 100], [p[1], 318]], { amp: .6, single: true }); });
    ln('mid', [[84, 60], [1116, 60]], { amp: .8 }); ln('mid', [[84, 82], [1116, 82]], { amp: .8 }); ln('mid', [[84, 60], [80, 71], [84, 82]], { single: true }); ln('mid', [[1116, 60], [1120, 71], [1116, 82]], { single: true });
    ln('mid', [[226, 96], [974, 96]], { amp: .6 }); ln('mid', [[226, 104], [974, 104]], { amp: .6, single: true });
    for (var i = 0; i <= 8; i++) { var fx = 150 + i * 112.5, bx = 262 + i * 84.5; ln('mid', [[fx, 60], [bx, 96]], { single: true, amp: .4 }); ln('mid', [[fx + 9, 60], [bx + 7, 96]], { single: true, amp: .4, op: .7 }); }
    var vine = []; for (var vx = 90; vx < 640; vx += 18) vine.push([vx, 84 + Math.sin(vx * .05) * 7 + 6]);
    ln('mid', vine, { amp: 1.2, single: true });
    for (var vl = 100; vl < 630; vl += 26) { var vy = 90 + Math.sin(vl * .05) * 7, sgn = vl % 52 < 26 ? 1 : -1; ell('mid', vl, vy + sgn * 8, 6, 3, { n: 8, single: true, w: 1.1 }); }
    ln('mid', [[640, 92], [650, 120], [646, 150]], { single: true, amp: .6, w: 1.1 });

    // the string for the lights, sagging between the front posts, with its bulbs
    var str = []; for (var sx = 132; sx <= 1068; sx += 26) str.push([sx, 118 + 52 * (1 - Math.pow((sx - 600) / 468, 2))]);
    ln('mid', str, { amp: .5, single: true, w: 1.3 });
    var bulbs = '';
    for (var bx2 = 180; bx2 <= 1030; bx2 += 70) {
      var by = 118 + 52 * (1 - Math.pow((bx2 - 600) / 468, 2));
      ln('mid', [[bx2, by], [bx2, by + 8]], { single: true, amp: .1, w: 1.2 });
      bulbs += '<circle class="bulb" cx="' + bx2 + '" cy="' + (by + 14) + '" r="6"/>';
      BULBS.push([bx2, by + 14]);
    }
    bulbsG.innerHTML = bulbs;

    // the bench behind the table
    ln('mid', [[432, 322], [768, 322]]); ln('mid', [[428, 330], [772, 330]], { single: true }); ln('mid', [[440, 330], [440, 342]], { single: true }); ln('mid', [[760, 330], [760, 342]], { single: true });
    // the long table: top, edge, legs and hatching underneath
    ln('mid', [[400, 340], [800, 340]]); ln('mid', [[330, 420], [870, 420]]); ln('mid', [[400, 340], [330, 420]]); ln('mid', [[800, 340], [870, 420]]);
    ln('mid', [[330, 420], [330, 432], [870, 432], [870, 420]], { amp: .5 });
    [346, 842].forEach(function (lx) { ln('mid', [[lx, 432], [lx + 2, 526]]); ln('mid', [[lx + 12, 432], [lx + 13, 526]], { single: true }); });
    [418, 772].forEach(function (lx) { ln('mid', [[lx, 432], [lx, 452]], { single: true, op: .7 }); });
    for (var h = 0; h < 22; h++) { var hx = 372 + h * 22; ln('mid', [[hx, 440], [hx - 14, 470]], { single: true, op: .35, amp: .4, w: 1 }); }
    // a linen runner down the middle, over the front edge, with a fringe
    ln('mid', [[566, 340], [538, 420], [538, 450]], { amp: .6 }); ln('mid', [[634, 340], [662, 420], [662, 450]], { amp: .6 });
    ln('mid', [[538, 450], [662, 450]], { single: true }); for (var f = 542; f < 662; f += 7) ln('mid', [[f, 451], [f + j(1), 458]], { single: true, amp: .2, w: 1 });
    ln('mid', [[560, 356], [640, 356]], { single: true, op: .6 }); ln('mid', [[541, 438], [659, 438]], { single: true, op: .6 }); ln('mid', [[541, 443], [659, 443]], { single: true, op: .6 });
    // a chair at each end, side on, facing the table
    [1, -1].forEach(function (s) {
      function X(v) { return s > 0 ? v : 1200 - v; }
      ln('mid', [[X(232), 350], [X(240), 524]]); ln('mid', [[X(226), 352], [X(238), 345]], { single: true });
      ln('mid', [[X(240), 430], [X(304), 430]]); ln('mid', [[X(240), 438], [X(304), 438]], { single: true });
      ln('mid', [[X(300), 438], [X(305), 524]]); ln('mid', [[X(236), 372], [X(236), 420]], { single: true, op: .5 }); ln('mid', [[X(234), 390], [X(240), 390]], { single: true });
      ln('mid', [[X(244), 470], [X(300), 470]], { single: true, op: .6 });
    });
    // gravel and a few flagstones
    for (var g = 0; g < 300; g++) {
      var gx = rnd() * 1200, gy = 330 + Math.pow(rnd(), .7) * 225;
      if (gx > 320 && gx < 880 && gy < 436) continue;
      buf.mid += '<circle fill="currentColor" stroke="none" cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" r="' + (.6 + rnd() * .9).toFixed(2) + '" opacity="' + (.35 + rnd() * .4).toFixed(2) + '"/>';
    }
    [[420, 486, 520, 482, 530, 510, 414, 516], [560, 492, 690, 490, 700, 532, 552, 534], [740, 484, 820, 488, 826, 514, 734, 510], [880, 500, 980, 496, 990, 540, 872, 544], [180, 496, 290, 492, 296, 536, 170, 540]].forEach(function (q) {
      ln('mid', [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]], [q[0], q[1]]], { single: true, op: .55, amp: .8 });
    });
    // pots at the corners: lavender on the left, a round shrub on the right
    ln('mid', [[40, 506], [94, 506], [86, 552], [48, 552], [40, 506]], { amp: .5 }); ln('mid', [[36, 500], [98, 500], [98, 506], [36, 506]], { single: true });
    for (var l = 0; l < 9; l++) { var lx2 = 46 + l * 5.5; ln('mid', [[lx2, 500], [lx2 + (l - 4) * 3.4, 444 + (l % 3) * 8]], { single: true, amp: .4, w: 1.1 }); ell('mid', lx2 + (l - 4) * 3.4, 440 + (l % 3) * 8, 2.4, 6, { n: 6, single: true, w: 1 }); }
    ln('mid', [[1108, 506], [1166, 506], [1158, 552], [1116, 552], [1108, 506]], { amp: .5 });
    ell('mid', 1137, 470, 40, 34, { n: 18, amp: 1.5 }); ell('mid', 1126, 462, 22, 18, { n: 10, single: true, op: .5 });
    back.innerHTML = buf.back; mid.innerHTML = buf.mid;
  }
  var BULBS = [];

  // ---- the pieces: drawn in flat colour with soft shading, in units of the scene box at full depth
  function lg(id, a, b, c) { return '<linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".45" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>'; }
  var BRASS = ['#e3c06a', '#bf923f', '#7f5f24'];
  var OBJ = [
    { k: 'jug', name: 'Pinch jug', price: 34, w: 70, h: 92, at: [470, 362],
      svg: '<defs>' + lg('gJ', '#e8915f', '#cf6a3e', '#953f20') + lg('gJc', '#f4e6cf', '#e3cfb2', '#bfa483') + '</defs>' +
        '<path d="M56 30 C 76 30, 77 60, 58 66" fill="none" stroke="#953f20" stroke-width="6.5" stroke-linecap="round"/>' +
        '<path d="M19 22 C 13 36, 7 50, 8 66 C 9 82, 21 90, 35 90 C 49 90, 61 82, 62 66 C 63 50, 57 36, 51 22 Z" fill="url(#gJ)"/>' +
        '<path d="M8.6 70 C 22 77, 48 77, 61.4 70 C 59 84, 48 90, 35 90 C 22 90, 11 84, 8.6 70 Z" fill="url(#gJc)"/>' +
        '<path d="M8 11 C 13 10, 17 12, 20 13.5 L 52 13 C 54 16, 53 20, 51 22 L 19 22 C 14 19, 10 15, 8 11 Z" fill="#b9562f"/>' +
        '<ellipse cx="36" cy="14.5" rx="15" ry="2.4" fill="#6e2f17" opacity=".55"/>' +
        '<path d="M18 36 C 15 46, 15 54, 16 62" stroke="#fff" stroke-opacity=".38" stroke-width="3" fill="none" stroke-linecap="round"/>' },
    { k: 'salad', name: 'Salad bowl', price: 18, w: 84, h: 50, at: [600, 404],
      svg: '<defs>' + lg('gB', '#b5c79c', '#879b70', '#5a6c49') + '</defs>' +
        '<ellipse cx="42" cy="20" rx="36" ry="6" fill="#5a6c49"/>' +
        '<ellipse cx="30" cy="13" rx="13" ry="7" fill="#6f9a45" transform="rotate(-20 30 13)"/><ellipse cx="52" cy="12" rx="14" ry="7" fill="#8cbf5a" transform="rotate(18 52 12)"/><ellipse cx="42" cy="9" rx="10" ry="6" fill="#a7d36f"/>' +
        '<circle cx="24" cy="17" r="4.6" fill="#d8432f"/><circle cx="60" cy="17" r="4" fill="#e85b3c"/><circle cx="46" cy="16" r="3.4" fill="#d8432f"/>' +
        '<path d="M3 20 C 5 40, 20 48, 42 48 C 64 48, 79 40, 81 20 C 70 26, 14 26, 3 20 Z" fill="url(#gB)"/>' +
        '<path d="M3 20 C 14 26, 70 26, 81 20" fill="none" stroke="#cfdcbb" stroke-width="2.4"/>' +
        '<path d="M12 30 C 16 38, 22 42, 28 44" stroke="#fff" stroke-opacity=".32" stroke-width="3" fill="none" stroke-linecap="round"/>' },
    { k: 'lemons', name: 'Lemon bowl', price: 26, w: 72, h: 50, at: [735, 372],
      svg: '<defs>' + lg('gL', '#7d9cc4', '#4d6e96', '#2c4568') + '</defs>' +
        '<ellipse cx="36" cy="22" rx="31" ry="5.4" fill="#22385a"/>' +
        '<ellipse cx="22" cy="17" rx="11" ry="8" fill="#e9c22f"/><ellipse cx="50" cy="16" rx="11" ry="8.4" fill="#f2d03e" transform="rotate(12 50 16)"/><ellipse cx="35" cy="9" rx="11" ry="8" fill="#f7da4e" transform="rotate(-8 35 9)"/>' +
        '<path d="M42 3 C 50 -2, 58 0, 60 4 C 54 6, 47 6, 42 3 Z" fill="#5f8f3e"/><ellipse cx="31" cy="6" rx="3" ry="1.6" fill="#fff6c2" opacity=".7"/>' +
        '<path d="M4 22 C 6 40, 20 49, 36 49 C 52 49, 66 40, 68 22 C 58 27, 14 27, 4 22 Z" fill="url(#gL)"/>' +
        '<path d="M4 22 C 14 27, 58 27, 68 22" fill="none" stroke="#a9c1e0" stroke-width="2.2"/>' +
        '<path d="M14 34 C 26 30, 30 40, 40 36 S 56 30, 60 34" stroke="#f3efe6" stroke-width="2" fill="none" opacity=".8"/>' },
    { k: 'lantern', name: 'Brass lantern', price: 48, w: 46, h: 96, at: [600, 0], light: [23, 54, 200], hang: true,
      svg: '<defs>' + lg('gBr', BRASS[0], BRASS[1], BRASS[2]) + '<radialGradient id="gLit" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#ffc35a"/><stop offset="1" stop-color="#f08a2a"/></radialGradient></defs>' +
        '<circle cx="23" cy="6" r="4.5" fill="none" stroke="#8a6a2f" stroke-width="2.4"/>' +
        '<path d="M9 23 L23 10 L37 23 Z" fill="url(#gBr)"/><rect x="7" y="22" width="32" height="5" rx="2" fill="#8a6a2f"/>' +
        '<rect x="11" y="27" width="24" height="51" rx="3" fill="#ece5d2"/><rect class="glass-lit" x="11" y="27" width="24" height="51" rx="3" fill="url(#gLit)"/>' +
        '<rect x="19" y="56" width="8" height="18" rx="1.2" fill="#f8f1e2"/><path d="M23 56 V51" stroke="#3b2a1c" stroke-width="1"/>' +
        '<path class="flame" d="M23 38 C 28 45, 27 50, 23 51.5 C 19 50, 18 45, 23 38 Z" fill="#ff9d2e"/><path class="flame" d="M23 43 C 25 47, 25 49.5, 23 50.5 C 21 49.5, 21 47, 23 43 Z" fill="#fff4c8"/>' +
        '<path d="M11 27 V78 M35 27 V78 M11 52 H15 M31 52 H35" stroke="#8a6a2f" stroke-width="2.4"/><path d="M14 31 V60" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>' +
        '<path d="M6 78 H40 L36 89 H10 Z" fill="url(#gBr)"/><rect x="12" y="89" width="22" height="5" rx="1.5" fill="#6d5222"/>' },
    { k: 'vase', name: 'Cobalt vase', price: 30, w: 56, h: 112, at: [600, 352],
      svg: '<defs>' + lg('gV', '#6f8fd6', '#3f5eac', '#223a75') + '</defs>' +
        '<path d="M28 52 C 26 36, 18 22, 12 12 M28 52 C 30 32, 34 18, 40 6 M28 52 C 31 40, 42 31, 48 25" stroke="#5e7d43" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="20" cy="30" rx="6" ry="2.6" fill="#6f9a45" transform="rotate(50 20 30)"/><ellipse cx="34" cy="26" rx="6" ry="2.4" fill="#86b25a" transform="rotate(-60 34 26)"/><ellipse cx="40" cy="36" rx="5.5" ry="2.4" fill="#6f9a45" transform="rotate(-25 40 36)"/>' +
        '<g fill="#fffaf0">' + [[12, 12], [40, 6], [48, 25]].map(function (p) { var s = ''; for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; s += '<circle cx="' + (p[0] + Math.cos(a) * 4.2).toFixed(1) + '" cy="' + (p[1] + Math.sin(a) * 4.2).toFixed(1) + '" r="3"/>'; } return s + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="#f2c23a"/>'; }).join('') + '</g>' +
        '<path d="M22 50 H34 V56 C 48 64, 50 84, 46 96 C 42 108, 34 110, 28 110 C 22 110, 14 108, 10 96 C 6 84, 8 64, 22 56 Z" fill="url(#gV)"/>' +
        '<ellipse cx="28" cy="50.5" rx="7" ry="2" fill="#1b2f63"/>' +
        '<path d="M9 82 C 17 76, 23 88, 31 82 S 43 76, 47 82" stroke="#f3efe6" stroke-width="2.4" fill="none" opacity=".85"/>' +
        '<path d="M15 68 C 13 74, 13 80, 14 86" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>' },
    { k: 'cake', name: 'Cake stand', price: 42, w: 84, h: 88, at: [430, 404],
      svg: '<defs>' + lg('gP', '#f6d0cd', '#e5a9a6', '#c47f7c') + lg('gC', '#fbeed6', '#f2dcb8', '#d9b98b') + '</defs>' +
        '<ellipse cx="42" cy="84" rx="16" ry="3.6" fill="#c47f7c"/><path d="M38 64 H46 L49 83 H35 Z" fill="url(#gP)"/>' +
        '<path d="M2 63 C 4 67, 80 67, 82 63 L 80 66 C 70 71, 14 71, 4 66 Z" fill="#c98a87"/><ellipse cx="42" cy="62" rx="40" ry="6" fill="#f3c9c6"/>' +
        '<path d="M14 34 V58 C 14 62.5, 70 62.5, 70 58 V34 Z" fill="url(#gC)"/><path d="M14 46 C 14 50, 70 50, 70 46" stroke="#e0a85a" stroke-width="3" fill="none"/>' +
        '<ellipse cx="42" cy="34" rx="28" ry="6" fill="#fffaf2"/><path d="M14 34 C 14 41, 18 43, 19 38 C 21 45, 26 45, 27 39 C 30 43, 34 42, 34 39 C 38 46, 43 45, 44 40 C 48 44, 53 43, 54 40 C 57 46, 63 45, 63 39 C 66 42, 70 41, 70 34 Z" fill="#fffaf2"/>' +
        '<circle cx="32" cy="29" r="4.2" fill="#b8243f"/><circle cx="43" cy="27" r="4.4" fill="#c7304a"/><circle cx="53" cy="30" r="4" fill="#b8243f"/><path d="M42 23 C 46 19, 50 19, 52 21 C 48 23, 45 23, 42 23 Z" fill="#5f8f3e"/>' +
        '<circle cx="31" cy="27.6" r="1.2" fill="#fff" opacity=".6"/><circle cx="42" cy="25.6" r="1.2" fill="#fff" opacity=".6"/>' },
    { k: 'napkins', name: 'Linen napkins', price: 24, w: 76, h: 42, at: [775, 410],
      svg: [0, 1, 2].map(function (i) { var y = 30 - i * 11, o = i * 2.4 - 2, c = i % 2 ? '#3f5eac' : '#c0453a';
        return '<path d="M' + (7 + o) + ' ' + y + ' L' + (67 + o) + ' ' + y + ' L' + (72 + o) + ' ' + (y + 11) + ' L' + (2 + o) + ' ' + (y + 11) + ' Z" fill="#f6efe1" stroke="#cdbfa6" stroke-width=".9"/>' +
          '<path d="M' + (52 + o) + ' ' + y + ' L' + (55.5 + o) + ' ' + (y + 11) + ' M' + (58 + o) + ' ' + y + ' L' + (61.5 + o) + ' ' + (y + 11) + '" stroke="' + c + '" stroke-width="2.2"/>' +
          '<path d="M' + (5 + o) + ' ' + (y + 7) + ' L' + (69 + o) + ' ' + (y + 7) + '" stroke="#d9ccb4" stroke-width=".8"/>'; }).join('') },
    { k: 'candle', name: 'Taper candle', price: 16, w: 32, h: 84, at: [530, 392], light: [16, 9, 120],
      svg: '<defs>' + lg('gBr2', BRASS[0], BRASS[1], BRASS[2]) + '</defs>' +
        '<ellipse cx="16" cy="80" rx="15" ry="3.6" fill="#6d5222"/><path d="M1 78 C 1 82.5, 31 82.5, 31 78 L 28 73 H4 Z" fill="url(#gBr2)"/>' +
        '<rect x="11" y="61" width="10" height="13" fill="url(#gBr2)"/><ellipse cx="16" cy="61.5" rx="9" ry="2.6" fill="#e3c06a"/>' +
        '<rect x="12" y="20" width="8" height="42" rx="1.5" fill="#f6eedb"/><path d="M14 24 V56" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/><path d="M16 20 V15" stroke="#3b2a1c" stroke-width="1"/>' +
        '<path class="flame" d="M16 1 C 21.5 8, 20.5 13.5, 16 15 C 11.5 13.5, 10.5 8, 16 1 Z" fill="#ff9d2e"/><path class="flame" d="M16 6 C 18.5 10, 18.3 12.6, 16 13.6 C 13.7 12.6, 13.5 10, 16 6 Z" fill="#fff4c8"/>' },
  ];

  // ---- geometry
  var ctm = null, shelfR = null, shelfS = 1;
  var BEAM_Y = 82, CORD = 26, HANG_DEPTH = .86, SIZE = 1.3;
  function depth(v) { return .55 + .45 * Math.max(0, Math.min(1, (v - 300) / 240)); }
  function toS(u, v) { return [ctm.a * u + ctm.e, ctm.d * v + ctm.f]; }
  function toU(x, y) { return [(x - ctm.e) / ctm.a, (y - ctm.f) / ctm.d]; }
  function layout() {
    ctm = scene.getScreenCTM(); shelfR = shelf.getBoundingClientRect();
    var slotW = shelfR.width / 8; shelfS = Math.min((shelfR.height - 30 - 12) / 112, slotW * .82 / 84);
  }
  function slot(i) { return [shelfR.left + shelfR.width * (i + .5) / 8, shelfR.bottom - 30]; }
  function tableClamp(u, v) {
    var vv = Math.max(348, Math.min(414, v)), t = (vv - 340) / 80, l = 400 - 70 * t + 16, r = 800 + 70 * t - 16;
    return [Math.max(l, Math.min(r, u)), vv];
  }
  function placedScale(o) { return ctm.a * SIZE * (o.mode === 'beam' ? HANG_DEPTH : depth(o.v)); }
  function hangV(o) { return BEAM_Y + CORD + o.h * HANG_DEPTH * SIZE; }

  // ---- build the pieces
  var objs = OBJ.map(function (d, i) {
    var el = document.createElement('div'); el.className = 'obj';
    el.style.width = d.w + 'px'; el.style.height = d.h + 'px';
    el.innerHTML = '<i class="sh"></i><svg viewBox="0 0 ' + d.w + ' ' + d.h + '" role="img" aria-label="' + d.name + '">' + d.svg + '</svg>';
    objsEl.appendChild(el);
    var lab = document.createElement('span'); lab.innerHTML = d.name + '<small>' + d.price + '.00</small>'; labels.appendChild(lab);
    return { d: d, i: i, el: el, lab: lab, w: d.w, h: d.h, mode: 'shelf', u: 0, v: 0, x: 0, y: 0, s: 1, r: 0, glow: 0, land: -1e9, hop: null, origin: '' };
  });

  // ---- placing: table top, the beam for the lantern, the gravel in front, or back to the shelf
  function place(o, u, v) {
    if (v > 575 || v < 30 || u < -20 || u > 1220) { o.mode = 'shelf'; return; }
    if (o.d.hang && v < 300) { o.mode = 'beam'; o.u = Math.max(170, Math.min(1030, u)); o.v = hangV(o); return; }
    var t = tableClamp(u, v), dT = Math.hypot(t[0] - u, t[1] - v);
    var gu = Math.max(70, Math.min(1130, u)), gv = Math.max(462, Math.min(548, v)), dG = Math.hypot(gu - u, gv - v);
    if (dT < 70 || v < 440 && dT < dG + 120) { o.mode = 'table'; o.u = t[0]; o.v = t[1]; }
    else { o.mode = 'ground'; o.u = gu; o.v = gv; }
    // nudge aside so pieces do not land inside each other
    objs.forEach(function (p) {
      if (p === o || p.mode !== o.mode || o.mode === 'beam') return;
      var need = (p.w + o.w) * .4 * SIZE * depth(o.v), du = o.u - p.u;
      if (Math.abs(p.v - o.v) < 16 && Math.abs(du) < need) o.u = p.u + (du >= 0 ? need : -need);
    });
    if (o.mode === 'table') { t = tableClamp(o.u, o.v); o.u = t[0]; o.v = t[1]; } else o.u = Math.max(70, Math.min(1130, o.u));
  }
  function settle(o) { o.land = performance.now(); update(); }

  // ---- the counter, the total and the string lights
  var allWas = false, H1 = hl.innerHTML, H1_DONE = 'Table\u2019s set. <em>Let them in.</em>';
  function update() {
    var onTable = 0, inScene = 0, sum = 0;
    objs.forEach(function (o) {
      if (o.mode === 'table' || o.mode === 'beam') onTable++;
      if (o.mode !== 'shelf') { inScene++; sum += o.d.price; }
      o.lab.classList.toggle('gone', o.mode !== 'shelf');
    });
    countEl.innerHTML = onTable + ' <i>of</i> 8';
    totalEl.textContent = inScene ? inScene + (inScene === 1 ? ' piece' : ' pieces') + ' \u00b7 ' + sum + '.00' : 'Nothing on the table yet';
    if (bagN.textContent !== String(inScene)) { bagN.textContent = inScene; bagN.classList.add('pop'); setTimeout(function () { bagN.classList.remove('pop'); }, 260); }
    clearBtn.disabled = !inScene;
    var all = onTable === 8;
    if (all !== allWas) {
      allWas = all; scene.classList.toggle('allset', all);
      hl.classList.add('out'); setTimeout(function () { hl.innerHTML = all ? H1_DONE : H1; hl.classList.remove('out'); }, reduce ? 0 : 230);
    }
  }

  // ---- dragging
  var drag = null, hover = null;
  objs.forEach(function (o) {
    var sv = o.el.querySelector('svg');
    sv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (o.hop) o.hop = null;
      drag = { o: o, ox: (o.x - e.clientX) / o.s, oy: (o.y - e.clientY) / o.s, px: e.clientX, py: e.clientY, vx: 0, from: o.mode };
      o.mode = 'drag'; o.el.classList.add('drag'); o.el.classList.remove('hung'); tag.classList.remove('on'); hover = null;
    });
    sv.addEventListener('pointerenter', function () { if (!drag) { hover = o; tag.innerHTML = o.d.name + '<b>' + o.d.price + '.00</b>'; tag.classList.add('on'); } });
    sv.addEventListener('pointerleave', function () { if (hover === o) { hover = null; tag.classList.remove('on'); } });
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    drag.vx = drag.vx * .6 + (e.clientX - drag.px) * .4; drag.px = e.clientX; drag.py = e.clientY;
  });
  function endDrag() {
    if (!drag) return; var o = drag.o;
    o.el.classList.remove('drag');
    var b = toU(o.x, o.y); place(o, b[0], b[1]);
    if (o.mode === 'shelf') { o.hop = { t0: performance.now(), fx: o.x, fy: o.y, fs: o.s, dur: 420 }; }
    settle(o); drag = null;
  }
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

  // keys: 1-8 set a piece in its spot, C clears the table
  function hopTo(o, mode, u, v, delay) {
    o.hop = { t0: performance.now() + (delay || 0), fx: o.x, fy: o.y, fs: o.s, dur: 560 };
    o.mode = mode; o.u = u; o.v = v; o.el.classList.remove('hung');
  }
  function clearAll() {
    var n = 0; objs.forEach(function (o) { if (o.mode !== 'shelf' && o.mode !== 'drag') hopTo(o, 'shelf', 0, 0, (n++) * 70); });
    update();
  }
  clearBtn.addEventListener('click', clearAll);
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'c') { clearAll(); return; }
    var n = +k; if (!(n >= 1 && n <= 8) || drag) return;
    var o = objs[n - 1];
    if (o.mode !== 'shelf') { hopTo(o, 'shelf', 0, 0, 0); update(); return; }
    if (o.d.hang) hopTo(o, 'beam', o.d.at[0], hangV(o)); else { place(o, o.d.at[0], o.d.at[1]); hopTo(o, o.mode, o.u, o.v); }
    update();
  });

  // ---- the lights: a mask circle and a bloom for the lantern, the candle and the string bulbs
  function svgEl(tag2, attrs, parent) { var e = document.createElementNS(NS, tag2); for (var a in attrs) e.setAttribute(a, attrs[a]); parent.appendChild(e); return e; }
  var lights = objs.filter(function (o) { return o.d.light; }).map(function (o) {
    return { o: o, m: svgEl('circle', { r: 0, fill: 'url(#lg)' }, gmc), b: svgEl('circle', { r: 0, fill: 'url(#bloomG)' }, blooms) };
  });
  var bulbLights = [], strGlow = 0;
  function makeBulbLights() { BULBS.forEach(function (p) { bulbLights.push({ m: svgEl('circle', { cx: p[0], cy: p[1], r: 0, fill: 'url(#lg)' }, gmc), b: svgEl('circle', { cx: p[0], cy: p[1], r: 0, fill: 'url(#bloomG)' }, blooms) }); }); }
  var cordEl = svgEl('path', { class: 'cord', d: '' }, cords);

  // ---- the frame loop
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var kE = 1 - Math.pow(1 - .2, dt * 60), kD = 1 - Math.pow(1 - .5, dt * 60);
    objs.forEach(function (o) {
      var tx, ty, ts, tr = 0, hung = o.mode === 'beam';
      if (o.mode === 'drag') {
        var px = drag.px, py = drag.py, b = toU(px + drag.ox * o.s, py + drag.oy * o.s);
        var inScene = b[1] <= 575 && b[1] > 30 && b[0] > -20 && b[0] < 1220;
        ts = (inScene ? ctm.a * SIZE * (o.d.hang && b[1] < 300 ? HANG_DEPTH : depth(Math.max(330, b[1]))) : shelfS) * 1.07;
        o.s += (ts - o.s) * kD; tx = px + drag.ox * o.s; ty = py + drag.oy * o.s;
        o.x += (tx - o.x) * kD; o.y += (ty - o.y) * kD;
        tr = Math.max(-14, Math.min(14, drag.vx * 1.4)); drag.vx *= .9;
        o.r += (tr - o.r) * kD;
      } else {
        if (o.mode === 'shelf') { var sl = slot(o.i); tx = sl[0]; ty = sl[1]; ts = shelfS; }
        else { var sp = toS(o.u, o.v); tx = sp[0]; ty = sp[1]; ts = placedScale(o); }
        if (o.hop && now >= o.hop.t0) {
          var p = Math.min(1, (now - o.hop.t0) / (reduce ? 1 : o.hop.dur)), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          o.x = o.hop.fx + (tx - o.hop.fx) * e; o.y = o.hop.fy + (ty - o.hop.fy) * e - Math.sin(p * Math.PI) * 70; o.s = o.hop.fs + (ts - o.hop.fs) * e;
          if (p >= 1) { o.hop = null; o.land = now; }
        } else if (!o.hop) { o.x += (tx - o.x) * kE; o.y += (ty - o.y) * kE; o.s += (ts - o.s) * kE; }
        o.r += (0 - o.r) * kE;
      }
      if (hung !== o.el.classList.contains('hung')) o.el.classList.toggle('hung', hung);
      // the landing: a small squash, and a swing for the hung lantern
      var t = (now - o.land) / 1000, sqy = 1, rot = o.r;
      if (!reduce && t < 1.6) { if (hung) rot += 9 * Math.exp(-t * 2.6) * Math.sin(t * 7.5); else sqy = 1 - .11 * Math.exp(-t * 7) * Math.cos(t * 21); }
      var sqx = 1 + (1 - sqy) * .6, origin = hung ? '50% 0' : '50% 100%';
      if (origin !== o.origin) { o.origin = origin; o.el.style.transformOrigin = origin; }
      var ty2 = hung ? o.y - o.h * o.s : o.y - o.h;
      o.el.style.transform = 'translate(' + (o.x - o.w / 2).toFixed(1) + 'px,' + ty2.toFixed(1) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + (o.s * sqx).toFixed(4) + ',' + (o.s * sqy).toFixed(4) + ')';
      o.el.style.zIndex = o.mode === 'drag' ? 900 : o.mode === 'shelf' || o.hop ? 500 : hung ? 460 : 100 + Math.round(o.v - 300);
      var lit = !!o.d.light && o.mode !== 'shelf' && !(o.hop && o.mode === 'shelf');
      if (lit !== o.el.classList.contains('lit')) o.el.classList.toggle('lit', lit);
      o.glow += ((lit ? 1 : 0) - o.glow) * (reduce ? 1 : kE * .7);
    });
    // light circles follow the lantern and the candle, in scene units
    lights.forEach(function (L) {
      var o = L.o, lx = o.x + (o.d.light[0] - o.w / 2) * o.s, ly = o.mode === 'beam' ? o.y - o.h * o.s + o.d.light[1] * o.s : o.y - (o.h - o.d.light[1]) * o.s;
      var c = toU(lx, ly), r = o.d.light[2] * (o.s / ctm.a / SIZE) * o.glow;
      L.m.setAttribute('cx', c[0].toFixed(1)); L.m.setAttribute('cy', c[1].toFixed(1)); L.m.setAttribute('r', r.toFixed(1));
      L.b.setAttribute('cx', c[0].toFixed(1)); L.b.setAttribute('cy', c[1].toFixed(1)); L.b.setAttribute('r', (r * 1.25).toFixed(1));
    });
    strGlow += ((allWas ? 1 : 0) - strGlow) * (reduce ? 1 : kE * .5);
    bulbLights.forEach(function (B, i) { var r = 46 * Math.max(0, Math.min(1, strGlow * 1.6 - i * .05)); B.m.setAttribute('r', r.toFixed(1)); B.b.setAttribute('r', (r * 1.4).toFixed(1)); });
    // the cord for the hung lantern
    var lan = objs[3];
    if (lan.mode === 'beam' && !lan.hop) { var top = toU(lan.x, lan.y - lan.h * lan.s); cordEl.setAttribute('d', 'M' + lan.u.toFixed(1) + ' ' + BEAM_Y + ' L' + top[0].toFixed(1) + ' ' + (top[1] + 2).toFixed(1)); }
    else if (cordEl.getAttribute('d')) cordEl.setAttribute('d', '');
    // the hover tag sits over the piece
    if (hover) { tag.style.left = hover.x + 'px'; tag.style.top = (hover.y - hover.h * hover.s - 10) + 'px'; }
    // the far hills, wall and trees shift a touch with the pointer
    var P = DEMO.pointer, bx = ((P.sx / innerWidth - .5) * -16).toFixed(2), by = ((P.sy / innerHeight - .5) * -4).toFixed(2);
    back.setAttribute('transform', 'translate(' + bx + ' ' + by + ')');
    requestAnimationFrame(frame);
  }

  DEMO.fonts(['400 40px Fraunces', 'italic 400 40px Fraunces', 'italic 500 21px Fraunces', '500 12px "Space Grotesk"', '500 13px "Inter Tight"']).then(function () {
    drawScene(); makeBulbLights(); layout();
    objs.forEach(function (o) { var s = slot(o.i); o.x = s[0]; o.y = s[1]; o.s = shelfS; });
    addEventListener('resize', layout);
    update(); requestAnimationFrame(frame);
  });
})();
