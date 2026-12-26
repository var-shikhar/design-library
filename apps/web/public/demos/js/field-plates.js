// Field guide plates: a guide to twelve invented water towers, set in one signal colour over engraved plates.
// The plates are line drawings made in code: each tower is a shape turned round its axis, cut with contour lines,
// shaded with denser lines on one side, and stood on a hatched plain under a lined sky. Press "Index" (or I) and a
// signal-colour panel slides in with the numbered list; pointing at an entry draws that tower in the panel, and
// choosing one closes the panel and glides to it. Each plate develops line by line as it scrolls into view, then
// its number is stamped and the visit is counted and ticked in the index. Our own code, drawings and words;
// nothing moves until you scroll, point, click or press a key.
(function () {
  var reduce = DEMO.reduce;
  var doc = document.getElementById('doc'), objsEl = document.getElementById('objs'), panel = document.getElementById('panel');
  var openBtn = document.getElementById('openIdx'), closeBtn = document.getElementById('closeIdx'), list = document.getElementById('list');
  var prev = document.getElementById('preview'), pg = prev.getContext('2d'), pName = document.getElementById('pName'), pMeta = document.getElementById('pMeta');
  var countN = document.getElementById('countN'), sq = document.getElementById('sq'), heroCv = document.getElementById('heroPlate');
  var INK = '#4a3d2f';

  var TOWERS = [
    { n: 'The Mushroom', at: 'Kestrel Yard', by: 'A. Lorem', y: 1931, h: 34, v: 400, t: 'mushroom', d: 'A plain round shaft with a wide cap, built beside the first rail yard. Its cap kept the tank in shade, so the water stayed cool through long summers.', f: 'seen from the old freight gate at noon' },
    { n: 'The Goblet', at: 'Brine Street', by: 'M. Ipsum & Partners', y: 1936, h: 31, v: 520, t: 'goblet', d: 'A tall cone on a slender stem, like a glass raised to the street. The rim was once lit at night as a beacon for carts coming in from the salt pans.', f: 'from the corner of Brine Street, looking north' },
    { n: 'Ball on Stilts', at: 'Old Grain Port', by: 'Dolor Ironworks', y: 1939, h: 29, v: 300, t: 'ball', d: 'A riveted sphere on four braced legs over the grain sheds. Children called it the moon, and the name is still painted on its ladder.', f: 'over the grain sheds, early morning' },
    { n: 'The Drum', at: 'Fennel Rise', by: 'C. Amet', y: 1947, h: 27, v: 610, t: 'drum', d: 'A squat drum under a pointed roof, raised on four splayed legs. Built quickly after the war, it was meant to last ten years and is still in use.', f: 'from the fennel fields after rain' },
    { n: 'The Rook', at: 'Marrow Hill', by: 'S. Elit', y: 1949, h: 36, v: 280, t: 'rook', d: 'An eight-sided brick tower with a crenellated top, dressed up as a castle keep to please the hill\'s first residents.', f: 'up the lane to Marrow Hill' },
    { n: 'The Hourglass', at: 'Lantern Fields', by: 'Ipsum Concrete Co.', y: 1953, h: 40, v: 700, t: 'hourglass', d: 'A pinched concrete shell made of straight lines that cross as they rise. From the fields it seems to turn as you walk past it.', f: 'across Lantern Fields at dusk' },
    { n: 'The Spool', at: 'Tannery Row', by: 'R. Tempor', y: 1956, h: 30, v: 450, t: 'spool', d: 'A ribbed drum between two flat collars, like a spool of thread left on a needle. The tannery bought its water by the hour.', f: 'from the river path below Tannery Row' },
    { n: 'The Tulip', at: 'North Orchard', by: 'L. Magna', y: 1960, h: 33, v: 350, t: 'tulip', d: 'A cup on a thin stem with a scalloped rim, chosen in a vote by the orchard growers over a plainer design.', f: 'between the orchard rows in spring' },
    { n: 'The Lens', at: 'Pike Junction', by: 'Aliqua Steel', y: 1963, h: 26, v: 380, t: 'lens', d: 'A flat lens of steel held up by three long legs, built where two lines cross. Seen edge-on from a train it almost disappears.', f: 'from the platform at Pike Junction' },
    { n: 'The Stack', at: 'Saltmarsh', by: 'E. Veniam', y: 1967, h: 32, v: 560, t: 'stack', d: 'Four rings, each smaller than the one below, poured one season at a time. The marsh birds nest on the second ledge.', f: 'over the reeds of the saltmarsh' },
    { n: 'The Block', at: 'New Quarter', by: 'Nostrud Office', y: 1971, h: 28, v: 650, t: 'block', d: 'A square tank with strip windows on two thick slabs, built to match the flats around it. Its stair is hidden inside the left slab.', f: 'from the square in the New Quarter' },
    { n: 'The Spiral', at: 'Heron Bend', by: 'Q. Labore', y: 1978, h: 38, v: 420, t: 'spiral', d: 'The last tower on the plain: a drum on a column with an open stair winding round it, so visitors could climb up to the view.', f: 'from the bend in the river at Heron Bend' },
  ];
  var N = TOWERS.length;
  function pad(i) { return (i < 10 ? '0' : '') + i; }

  // ---- the plates: a tower as lines, in a 400 x 500 plate
  var PW = 400, PH = 500, CX = 200, GY = 430, E = .17;
  function revolve(prof, out, opt) {
    opt = opt || {};
    // sample the profile finely
    var S = [];
    for (var i = 0; i < prof.length - 1; i++) {
      var a = prof[i], b = prof[i + 1], n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 4));
      for (var k = 0; k < n; k++) { var t = k / n; S.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    S.push(prof[prof.length - 1]);
    var L = [], R = [];
    S.forEach(function (p) { L.push([CX - p[1], p[0]]); R.push([CX + p[1], p[0]]); });
    out.edge.push({ p: L, w: 1.7 }, { p: R, w: 1.7 });
    var top = prof[0]; if (top[1] > 4) out.edge.push({ p: ell(top[0], top[1], 0, 360), w: 1.3 });
    var facets = opt.facets, angs = [];
    if (facets) { for (var f = 0; f < facets; f++) { var aa = -90 + (f + .5) * 180 / facets; angs.push([aa, 1]); } }
    else { for (var d = -78; d <= 78; d += 13) angs.push([d, .8]); for (d = 32.5; d <= 78; d += 13) angs.push([d, .6]); for (d = 52; d <= 84; d += 6.5) angs.push([d, .5]); }
    angs.forEach(function (ad) {
      var th = ad[0] * Math.PI / 180, pts = [];
      S.forEach(function (p) { if (p[1] < 2) return; pts.push([CX + p[1] * Math.sin(th), p[0] + p[1] * E * Math.cos(th)]); });
      if (pts.length > 1) out.mer.push({ p: pts, w: ad[1] });
    });
    for (i = 1; i < prof.length; i++) { var q = prof[i]; if (q[1] > 6 && (opt.allRings || i < prof.length - 1)) out.par.push({ p: ell(q[0], q[1], -90, 90), w: 1 }); }
    return S;
  }
  function ell(y, r, a0, a1) { var pts = []; for (var a = a0; a <= a1; a += 6) { var t = a * Math.PI / 180; pts.push([CX + r * Math.sin(t), y + r * E * Math.cos(t)]); } return pts; }
  function girder(out, x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l * 2.4, ny = dx / l * 2.4; out.edge.push({ p: [[x1 - nx, y1 - ny], [x2 - nx, y2 - ny]], w: 1.4 }, { p: [[x1 + nx, y1 + ny], [x2 + nx, y2 + ny]], w: 1.4 }); }
  function line(arr, x1, y1, x2, y2, w) { arr.push({ p: [[x1, y1], [x2, y2]], w: w || .9 }); }
  function ladder(out, x, y0, y1) { line(out.edge, x - 4, y0, x - 4, y1, .9); line(out.edge, x + 4, y0, x + 4, y1, .9); for (var y = y0 + 6; y < y1; y += 9) line(out.mer, x - 4, y, x + 4, y, .7); }
  function sphere(cy, r) { var p = []; for (var a = -90; a <= 90; a += 7.5) { var t = a * Math.PI / 180; p.push([cy + r * Math.sin(t), r * Math.cos(t)]); } p[0][1] = 0; p[p.length - 1][1] = 0; return p; }

  function tower(type) {
    var o = { edge: [], mer: [], par: [] };
    switch (type) {
      case 'mushroom': revolve([[64, 0], [70, 44], [86, 84], [112, 104], [148, 104], [168, 28], [184, 20], [422, 22], [430, 30]], o); ladder(o, CX + 6, 190, 420); break;
      case 'goblet': revolve([[78, 96], [92, 98], [150, 72], [204, 22], [264, 14], [404, 14], [420, 30], [430, 42]], o, { allRings: true }); break;
      case 'ball':
        revolve(sphere(150, 72), o);
        [[-46, -96], [46, 96], [-18, -40], [18, 40]].forEach(function (l, i) { girder(o, CX + l[0], 196 - (i > 1 ? 18 : 0), CX + l[1], GY); });
        [[300, 1], [370, 1]].forEach(function (b) { var y = b[0], fx = (y - 196) / (GY - 196), xl = CX - 46 - 50 * fx, xr = CX + 46 + 50 * fx; line(o.edge, xl, y, xr, y, 1.1); });
        line(o.mer, CX - 58, 250, CX + 72, 340); line(o.mer, CX + 58, 250, CX - 72, 340); line(o.mer, CX - 72, 340, CX + 86, 410); line(o.mer, CX + 72, 340, CX - 86, 410);
        revolve([[220, 6], [430, 6]], o); break;
      case 'drum':
        revolve([[66, 0], [102, 88], [190, 88], [214, 30], [222, 0]], o, { allRings: true });
        [[-70, -104], [70, 104], [-26, -40], [26, 40]].forEach(function (l, i) { girder(o, CX + l[0], 206 - (i > 1 ? 4 : 0), CX + l[1], GY); });
        [[270, 330], [330, 390], [390, 430]].forEach(function (b, i) { var f0 = (b[0] - 206) / (GY - 206), f1 = (b[1] - 206) / (GY - 206), x0 = 70 + 34 * f0, x1 = 70 + 34 * f1; line(o.mer, CX - x0, b[0], CX + x1, b[1]); line(o.mer, CX + x0, b[0], CX - x1, b[1]); line(o.edge, CX - x0, b[0], CX + x0, b[0], 1); });
        break;
      case 'rook':
        revolve([[72, 66], [112, 66], [122, 56], [430, 62]], o, { facets: 8, allRings: true });
        for (var c = 0; c < 7; c++) { var x0 = CX - 66 + c * 19.5, x1 = x0 + 10; o.edge.push({ p: [[x0, 72 + 11], [x0, 52 + 11], [x1, 52 + 11], [x1, 72 + 11]], w: 1.3 }); }
        for (var yb = 140; yb < 428; yb += 9) for (var xb = -54; xb < 58; xb += 16) { var off = (yb / 9) % 2 ? 8 : 0; if (Math.abs(xb + off) < 58) line(o.par, CX + xb + off, yb, CX + xb + off + 8, yb, .5); }
        [[200, -18], [200, 18], [300, 0]].forEach(function (w) { o.edge.push({ p: [[CX + w[1] - 6, w[0] + 26], [CX + w[1] - 6, w[0]], [CX + w[1], w[0] - 7], [CX + w[1] + 6, w[0]], [CX + w[1] + 6, w[0] + 26]], w: 1.2 }); });
        break;
      case 'hourglass':
        var prof = []; for (var y = 70; y <= 430; y += 12) { var u = (y - 255) / 120; prof.push([y, 36 * Math.sqrt(1 + u * u * 4.2)]); }
        revolve(prof, o, { allRings: false });
        o.mer.length = 0;
        for (var k = 0; k < 24; k++) { var th0 = (k / 24) * 2 * Math.PI, th1 = th0 + 1.1; var p = []; for (var s = 0; s <= 20; s++) { var t = s / 20, yy = 70 + 360 * t, rr = 36 * Math.sqrt(1 + Math.pow((yy - 255) / 120, 2) * 4.2), th = th0 + (th1 - th0) * t; if (Math.cos(th) > -0.05) p.push([CX + rr * Math.sin(th), yy + rr * E * Math.cos(th)]); else if (p.length > 1) { o.mer.push({ p: p, w: .7 }); p = []; } else p = []; } if (p.length > 1) o.mer.push({ p: p, w: .7 }); }
        for (k = 0; k < 12; k++) { var a0 = (k / 12) * 2 * Math.PI + .3, a1 = a0 - 1.1, q = []; for (s = 0; s <= 20; s++) { t = s / 20; yy = 70 + 360 * t; rr = 36 * Math.sqrt(1 + Math.pow((yy - 255) / 120, 2) * 4.2); th = a0 + (a1 - a0) * t; if (Math.cos(th) > -0.05 && Math.sin(th) > .2) q.push([CX + rr * Math.sin(th), yy + rr * E * Math.cos(th)]); else if (q.length > 1) { o.mer.push({ p: q, w: .55 }); q = []; } else q = []; } if (q.length > 1) o.mer.push({ p: q, w: .55 }); }
        break;
      case 'spool': revolve([[82, 104], [98, 104], [102, 64], [176, 64], [180, 104], [196, 104], [200, 30], [430, 34]], o, { allRings: true }); for (var r = 110; r < 176; r += 11) o.par.push({ p: ell(r, 64, -90, 90), w: .6 }); ladder(o, CX - 14, 206, 426); break;
      case 'tulip':
        revolve([[70, 74], [92, 84], [132, 80], [172, 40], [192, 12], [430, 12]], o);
        var sc = []; for (var a = -180; a <= 180; a += 4) { var tt = a * Math.PI / 180, rw = 74 + Math.cos(tt * 8) * 4; sc.push([CX + rw * Math.sin(tt), 66 + rw * E * Math.cos(tt) - Math.abs(Math.cos(tt * 4)) * 5]); } o.edge.push({ p: sc, w: 1.3 });
        [[-1], [1]].forEach(function (d) { line(o.mer, CX + d[0] * 12, 250, CX + d[0] * 70, GY, .8); });
        break;
      case 'lens':
        revolve([[116, 0], [124, 64], [146, 104], [168, 64], [176, 0]], o, { allRings: true });
        girder(o, CX - 50, 168, CX - 118, GY); girder(o, CX + 50, 168, CX + 118, GY); girder(o, CX, 178, CX + 10, GY);
        [300, 370].forEach(function (y) { var f = (y - 168) / (GY - 168), xl = CX - 50 - 68 * f, xr = CX + 50 + 68 * f, xm = CX + 10 * f; line(o.edge, xl, y, xm, y + 10, 1); line(o.edge, xm, y + 10, xr, y, 1); });
        break;
      case 'stack': revolve([[64, 42], [94, 42], [96, 58], [152, 58], [154, 76], [228, 76], [230, 94], [328, 94], [330, 106], [430, 106]], o, { allRings: true }); ladder(o, CX + 30, 100, 420); break;
      case 'block':
        var bx0 = 106, bx1 = 270, by0 = 76, by1 = 206, dx = 46, dy = -22;
        o.edge.push({ p: [[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1], [bx0, by0]], w: 1.7 }, { p: [[bx0, by0], [bx0 + dx, by0 + dy], [bx1 + dx, by0 + dy], [bx1, by0]], w: 1.3 }, { p: [[bx1 + dx, by0 + dy], [bx1 + dx, by1 + dy], [bx1, by1]], w: 1.7 });
        for (var yy2 = by0 + 18; yy2 < by1 - 6; yy2 += 26) { o.par.push({ p: [[bx0 + 10, yy2], [bx1 - 10, yy2]], w: 1.1 }, { p: [[bx0 + 10, yy2 + 9], [bx1 - 10, yy2 + 9]], w: 1.1 }); for (var xw = bx0 + 10; xw <= bx1 - 10; xw += 22) line(o.par, xw, yy2, xw, yy2 + 9, .7); }
        for (var xs = 0; xs <= 1; xs += .08) { var sx = bx1 + dx * xs; line(o.mer, sx, by0 + dy * xs, sx, by1 + dy * xs, .7); }
        [[124, 160], [218, 254]].forEach(function (sl) { o.edge.push({ p: [[sl[0], by1], [sl[0], GY], [sl[1], GY], [sl[1], by1]], w: 1.6 }); o.edge.push({ p: [[sl[1], by1], [sl[1] + 14, by1 - 7], [sl[1] + 14, GY - 7]], w: 1.1 }); for (var hx = sl[1] + 2; hx < sl[1] + 14; hx += 3) line(o.mer, hx, by1, hx, GY - 4, .5); });
        break;
      case 'spiral':
        revolve([[80, 0], [88, 78], [150, 78], [160, 58], [166, 24], [430, 26]], o, { allRings: true });
        var hel = [], segs = [];
        for (var ang = 0; ang <= 360 * 4.3; ang += 5) {
          var th2 = ang * Math.PI / 180, y2 = 426 - ang / (360 * 4.3) * 252, x2 = CX + 46 * Math.sin(th2), front = Math.cos(th2) > -.25 || Math.abs(46 * Math.sin(th2)) > 27;
          if (front) hel.push([x2, y2 + 46 * E * Math.cos(th2)]); else if (hel.length) { segs.push(hel); hel = []; }
        }
        if (hel.length) segs.push(hel);
        segs.forEach(function (sg) { if (sg.length > 1) { o.edge.push({ p: sg, w: 1.3 }); o.mer.push({ p: sg.map(function (q) { return [q[0], q[1] - 10]; }), w: .7 }); for (var j = 0; j < sg.length; j += 3) line(o.mer, sg[j][0], sg[j][1], sg[j][0], sg[j][1] - 10, .6); } });
        break;
    }
    return o;
  }

  // the tower's width on each row of the plate, from its lines
  function extents(o) {
    var minX = new Float32Array(PH).fill(1e9), maxX = new Float32Array(PH).fill(-1e9);
    o.edge.concat(o.mer, o.par).forEach(function (st) { for (var i = 1; i < st.p.length; i++) { var a = st.p[i - 1], b = st.p[i], n = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]))); for (var k = 0; k <= n; k++) { var y = Math.round(a[1] + (b[1] - a[1]) * k / n), x = a[0] + (b[0] - a[0]) * k / n; if (y >= 0 && y < PH) { minX[y] = Math.min(minX[y], x); maxX[y] = Math.max(maxX[y], x); } } } });
    return [minX, maxX];
  }
  // surroundings: lined sky around the tower, a hatched plain, a road, shrubs, a person for scale, birds
  function surroundings(o, seedN) {
    var s = seedN * 97 + 13; function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    var ex = extents(o), minX = ex[0], maxX = ex[1];
    var sky = [], clouds = [[90 + rnd() * 60, 70 + rnd() * 50, 60, 16], [270 + rnd() * 70, 120 + rnd() * 60, 48, 13]];
    for (var y = 22, st = 4.2; y < GY - 8; y += st, st += .22) {
      var segs = [[18, PW - 18]];
      var lo = Infinity, hi = -Infinity; for (var dy = -3; dy <= 3; dy++) { var yy = Math.round(y) + dy; if (yy >= 0 && yy < PH && minX[yy] < 1e8) { lo = Math.min(lo, minX[yy]); hi = Math.max(hi, maxX[yy]); } }
      if (lo < Infinity) segs = [[18, lo - 7], [hi + 7, PW - 18]];
      clouds.forEach(function (c) { var ry = (y - c[1]) / c[3]; if (Math.abs(ry) < 1) { var hw = c[2] * Math.sqrt(1 - ry * ry), cl = c[0] - hw, cr = c[0] + hw; segs = segs.reduce(function (acc, sg) { if (cr < sg[0] || cl > sg[1]) acc.push(sg); else { if (cl > sg[0]) acc.push([sg[0], cl]); if (cr < sg[1]) acc.push([cr, sg[1]]); } return acc; }, []); } });
      segs.forEach(function (sg) { if (sg[1] - sg[0] > 4) sky.push({ p: [[sg[0], y], [sg[1], y]], w: .5 }); });
    }
    clouds.forEach(function (c) { var p = []; for (var a = 200; a <= 340; a += 10) { var t = a * Math.PI / 180; p.push([c[0] + Math.cos(t) * c[2] * .95, c[1] + Math.sin(t) * c[3] * 1.4 + 2]); } sky.push({ p: p, w: .8 }); });
    var ground = [{ p: [[18, GY], [PW - 18, GY]], w: 1.4 }];
    for (var gy = GY + 6; gy < PH - 18; gy += 5) { var spread = (gy - GY) / (PH - GY); for (var gx = 18 + (gy % 10); gx < PW - 18; gx += 7 + spread * 4) { if (Math.abs(gx - CX) < 18 + spread * 60) continue; ground.push({ p: [[gx, gy], [gx + 4, gy - 2]], w: .5 }); } }
    ground.push({ p: [[CX - 14, GY], [CX - 70, PH - 18]], w: 1 }, { p: [[CX + 14, GY], [CX + 70, PH - 18]], w: 1 });
    [[60, 1], [342, .8], [110, .6]].forEach(function (b) { var bx = b[0], r = 12 * b[1], p = []; for (var a = 180; a <= 360; a += 15) { var t = a * Math.PI / 180; p.push([bx + Math.cos(t) * r * 1.4 + (rnd() - .5) * 2, GY + Math.sin(t) * r + (rnd() - .5) * 2]); } ground.push({ p: p, w: 1 }); });
    var px = CX + 128, fig = [{ p: [[px, GY - 22], [px, GY - 9]], w: 1.2 }, { p: [[px, GY - 9], [px - 3, GY]], w: 1.1 }, { p: [[px, GY - 9], [px + 3, GY]], w: 1.1 }, { p: [[px - 4, GY - 18], [px + 4, GY - 14]], w: 1 }, { p: ell2(px, GY - 25, 2.4), w: 1.1 }];
    var birds = []; for (var bi = 0; bi < 3; bi++) { var bx2 = 40 + rnd() * 120 + bi * 26, by2 = 40 + rnd() * 50, bw = 5 + rnd() * 3; birds.push({ p: [[bx2 - bw, by2 - 2], [bx2 - bw / 3, by2 - 3], [bx2, by2], [bx2 + bw / 3, by2 - 3], [bx2 + bw, by2 - 2]], w: .8 }); }
    return { sky: sky, ground: ground, fig: fig.concat(birds) };
  }
  function ell2(x, y, r) { var p = []; for (var a = 0; a <= 360; a += 30) { var t = a * Math.PI / 180; p.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return p; }
  function plateStrokes(i) {
    var o = tower(TOWERS[i].t), env = surroundings(o, i + 1);
    var all = o.edge.concat(o.mer, o.par, env.ground, env.fig, env.sky);
    var total = 0; all.forEach(function (st) { var l = 0; for (var k = 1; k < st.p.length; k++) l += Math.hypot(st.p[k][0] - st.p[k - 1][0], st.p[k][1] - st.p[k - 1][1]); st.len = l; total += l; });
    return { all: all, total: total, tower: o.edge.concat(o.mer, o.par) };
  }
  function drawStrokes(c, strokes, amount, col) {
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    for (var s = 0; s < strokes.length && amount > 0; s++) {
      var st = strokes[s], p = st.p; c.lineWidth = st.w;
      if (st.len == null) { st.len = 0; for (var m = 1; m < p.length; m++) st.len += Math.hypot(p[m][0] - p[m - 1][0], p[m][1] - p[m - 1][1]); } c.beginPath(); c.moveTo(p[0][0], p[0][1]);
      var left = Math.min(amount, st.len); amount -= st.len;
      for (var k = 1; k < p.length && left > 0; k++) {
        var sl = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
        if (sl <= left) { c.lineTo(p[k][0], p[k][1]); left -= sl; }
        else { var t = left / sl; c.lineTo(p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t); left = 0; }
      }
      c.stroke();
    }
  }
  function frame(c, col, i) {
    c.strokeStyle = col; c.lineWidth = 1.4; c.strokeRect(8, 8, PW - 16, PH - 16); c.lineWidth = .6; c.strokeRect(13, 13, PW - 26, PH - 26);
    c.fillStyle = col; c.font = '500 10px "Space Grotesk",monospace'; c.textAlign = 'left'; c.fillText('PL. ' + pad(i + 1), 20, PH - 22); c.textAlign = 'right'; c.fillText('VELMAR PLAIN', PW - 20, PH - 22);
  }

  // ---- build the object sections and the index
  var objs = [];
  TOWERS.forEach(function (t, i) {
    var sec = document.createElement('section'); sec.className = 'obj'; sec.id = 'tower-' + (i + 1);
    sec.innerHTML = '<div class="plate"><canvas></canvas><div class="stamp">' + pad(i + 1) + '</div></div><div class="txt"><p class="mono">No. ' + pad(i + 1) + ' · ' + t.at + '</p><h3></h3><dl><dt>Engineer</dt><dd></dd><dt>Built</dt><dd>' + t.y + '</dd><dt>Height</dt><dd>' + t.h + ' m</dd><dt>Holds</dt><dd>' + t.v + ' m³</dd></dl><p class="d"></p><p class="fig"></p></div>';
    sec.querySelector('h3').textContent = t.n; sec.querySelectorAll('dd')[0].textContent = t.by; sec.querySelector('.d').textContent = t.d; sec.querySelector('.fig').textContent = 'Fig. ' + pad(i + 1) + ': ' + t.f + '.';
    objsEl.appendChild(sec);
    var cv = sec.querySelector('canvas');
    objs.push({ sec: sec, cv: cv, g: cv.getContext('2d'), st: plateStrokes(i), dev: -1, seen: false, top: 0, h: 0 });
    var li = document.createElement('li'); li.setAttribute('role', 'option'); li.innerHTML = '<b>' + pad(i + 1) + '</b><span></span><small>' + t.y + '</small><i>✓</i>';
    li.querySelector('span').textContent = t.n;
    li.addEventListener('pointerenter', function () { select(i); });
    li.addEventListener('click', function () { jump(i); });
    list.appendChild(li);
    sq.appendChild(document.createElement('i'));
  });

  // ---- smooth scrolling of the whole guide (wheel, touch, keys); it never moves by itself
  var cur = 0, target = 0, maxS = 0, H = innerHeight, W = innerWidth, vel = 0;
  function measure() {
    H = innerHeight; W = innerWidth; maxS = Math.max(0, doc.offsetHeight - H);
    objs.forEach(function (o) { var pl = o.cv.parentNode; o.top = o.sec.offsetTop + pl.offsetTop; o.h = pl.offsetHeight; o.secTop = o.sec.offsetTop; });
    objs.forEach(function (o) { var dpr = Math.min(devicePixelRatio || 1, 2); o.cv.width = Math.round(o.cv.clientWidth * dpr); o.cv.height = Math.round(o.cv.clientHeight * dpr); o.dev = -1; });
    drawHero(); target = Math.min(target, maxS); cur = Math.min(cur, maxS);
  }
  function clampT() { target = Math.max(0, Math.min(maxS, target)); }
  addEventListener('wheel', function (e) { if (panel.contains(e.target)) return; target += e.deltaY * (e.deltaMode === 1 ? 16 : 1); clampT(); }, { passive: true });
  var ty = null;
  addEventListener('touchstart', function (e) { if (panel.contains(e.target)) return; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', function (e) { if (ty == null) return; var y = e.touches[0].clientY; target += (ty - y) * 1.4; ty = y; clampT(); }, { passive: true });
  addEventListener('touchend', function () { ty = null; });

  // ---- the index panel
  var isOpen = false, sel = -1;
  function setOpen(v) {
    isOpen = v; panel.classList.toggle('open', v); panel.setAttribute('aria-hidden', v ? 'false' : 'true'); openBtn.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (v) { var now = currentIndex(); select(now < 0 ? 0 : now, true); }
  }
  openBtn.addEventListener('click', function () { setOpen(!isOpen); });
  closeBtn.addEventListener('click', function () { setOpen(false); });
  var pAnim = { i: -1, t0: 0 }, pDirty = false;
  function select(i, fromKey) {
    if (i === sel) return; sel = i;
    [].forEach.call(list.children, function (li, k) { li.classList.toggle('hot', k === i); });
    var t = TOWERS[i]; pName.textContent = pad(i + 1) + ' · ' + t.n; pMeta.textContent = t.at + ' · ' + t.y;
    pAnim = { i: i, t0: performance.now() }; pDirty = true;
    var li = list.children[i]; if (li && fromKey && isOpen) { var lt = li.offsetTop, lb = lt + li.offsetHeight; if (lt < list.scrollTop || lb > list.scrollTop + list.clientHeight) list.scrollTop = lt - list.clientHeight / 2; }
  }
  function drawPreview(now) {
    if (pAnim.i < 0) return false;
    var dpr = Math.min(devicePixelRatio || 1, 2), w = prev.clientWidth, h = prev.clientHeight;
    if (prev.width !== Math.round(w * dpr)) { prev.width = Math.round(w * dpr); prev.height = Math.round(h * dpr); }
    var col = getComputedStyle(panel).color, st = objs[pAnim.i].st, q = reduce ? 1 : Math.min(1, (now - pAnim.t0) / 520);
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, prev.width, prev.height);
    var s = Math.min(w / (PW * .9), h / (PH * .78)) * dpr; pg.setTransform(s, 0, 0, s, prev.width / 2 - CX * s, prev.height - (GY + 6) * s);
    var tl = 0; st.tower.forEach(function (x) { tl += x.len; });
    drawStrokes(pg, st.tower, tl * (1 - Math.pow(1 - q, 2)), col);
    pg.lineWidth = 1.2; pg.strokeStyle = col; pg.beginPath(); pg.moveTo(CX - 150, GY); pg.lineTo(CX + 150, GY); pg.stroke();
    return q < 1;
  }
  function jump(i) {
    setOpen(false);
    target = objs[i].secTop + (objs[i].sec.offsetHeight - H) / 2; clampT();
    if (reduce) cur = target;
  }
  function currentIndex() { var mid = cur + H * .5, best = -1; objs.forEach(function (o, k) { if (o.secTop <= mid) best = k; }); return best; }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'i' || k === 'I') { setOpen(!isOpen); return; }
    if (isOpen) {
      if (k === 'Escape') setOpen(false);
      if (k === 'ArrowDown') { e.preventDefault(); select(Math.min(N - 1, sel + 1), true); }
      if (k === 'ArrowUp') { e.preventDefault(); select(Math.max(0, sel - 1), true); }
      if (k === 'Enter' && sel >= 0) { e.preventDefault(); jump(sel); }
      return;
    }
    if (k === 'ArrowDown') target += 90; if (k === 'ArrowUp') target -= 90;
    if (k === ' ' || k === 'PageDown') target += H * .85; if (k === 'PageUp') target -= H * .85;
    if (k === 'Home') target = 0; if (k === 'End') target = maxS;
    clampT();
  });

  // ---- the hero plate: a wide plain with towers far off, drawn once
  function drawHero() {
    var g = heroCv.getContext('2d'), dpr = DEMO.fitCanvas(heroCv, g), w = heroCv.clientWidth, h = heroCv.clientHeight, hz = h * .74;
    g.clearRect(0, 0, w, h); g.strokeStyle = INK; g.lineCap = 'round';
    for (var y = 12, st = 3.6; y < hz - 4; y += st, st += .09) { g.globalAlpha = .16 + .3 * (y / hz); g.lineWidth = .6; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.globalAlpha = 1;
    // far towers
    [[.62, 'mushroom', .34], [.78, 'ball', .26], [.9, 'goblet', .3], [.13, 'lens', .2]].forEach(function (f) {
      var o = tower(f[1]), s = (h * f[2]) / (GY - 60), x = w * f[0];
      var ex = extents(o), ox = x - CX * s, oy = hz - GY * s;
      for (var r = 0; r < PH; r++) if (ex[0][r] < 1e8) g.clearRect(ox + (ex[0][r] - 4) * s, oy + r * s, (ex[1][r] - ex[0][r] + 8) * s, s + .6);
      g.save(); g.translate(x - CX * s, hz - GY * s); g.scale(s, s); g.globalAlpha = .85; drawStrokes(g, o.edge.concat(o.mer), 1e9, INK); g.restore();
    });
    g.globalAlpha = .9; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, hz); g.lineTo(w, hz); g.stroke();
    // furrows running to a far point
    g.lineWidth = .6;
    for (var k = -26; k <= 26; k++) { g.globalAlpha = .35; g.beginPath(); g.moveTo(w * .5 + k * 6, hz); g.lineTo(w * .5 + k * w * .06, h); g.stroke(); }
    for (y = hz + 6, st = 4; y < h; y += st, st *= 1.12) { g.globalAlpha = .28; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.globalAlpha = 1;
  }

  // ---- the loop: scroll, develop, stamp, count
  function tally() {
    var n = objs.filter(function (o) { return o.seen; }).length; countN.textContent = pad(n);
    var now = currentIndex();
    objs.forEach(function (o, k) { sq.children[k].className = (o.seen ? 'on' : '') + (k === now ? ' now' : ''); list.children[k].classList.toggle('seen', o.seen); });
  }
  var lastNow = -2;
  function loop(now) {
    var prevCur = cur;
    cur += (target - cur) * (reduce ? 1 : .1); if (Math.abs(target - cur) < .3) cur = target;
    vel = cur - prevCur;
    doc.style.transform = 'translate3d(0,' + (-cur).toFixed(1) + 'px,0)';
    var changed = false;
    objs.forEach(function (o, k) {
      var top = o.top - cur;
      if (top > H + 40 || top + o.h < -40) return;
      var d = Math.max(0, Math.min(1, (H * .96 - top) / (H * .62)));
      d = Math.round(d * 400) / 400;
      if (d !== o.dev) {
        o.dev = d; var g = o.g, s = o.cv.width / PW;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, o.cv.width, o.cv.height); g.setTransform(s, 0, 0, s, 0, 0);
        frame(g, INK, k); drawStrokes(g, o.st.all, o.st.total * d * (1 - .0001), INK);
      }
      var centre = top + o.h / 2;
      if (!o.seen && d >= 1 && centre > H * .12 && centre < H * .88 && Math.abs(vel) < 18) { o.seen = true; o.sec.classList.add('seen'); changed = true; }
    });
    var ci = currentIndex(); if (changed || ci !== lastNow) { lastNow = ci; tally(); }
    if (pDirty) pDirty = drawPreview(now);
    requestAnimationFrame(loop);
  }
  addEventListener('resize', measure);
  DEMO.fonts(['500 10px "Space Grotesk"', '800 40px Syne']).then(function () { measure(); objs.forEach(function (o) { o.dev = -1; }); });
  measure(); tally();
  requestAnimationFrame(loop);
})();
