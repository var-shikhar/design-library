// Tag grid: a work jacket drawn flat in the middle of a white page cut into five hairline columns, with small coded
// labels pinned into the cells around it, like a garment tag blown up into a page. Move the pointer across the
// columns: the column under it brightens, a scan line runs down it, and each of its coded labels decodes letter by
// letter into plain words while a thin leader line draws from the label to the part of the jacket it describes. The
// rest of the jacket fades back so the slice you are reading stands out. Leave the column and the labels fold back
// into code; click to pin a column open. Our own code, drawing and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var ACC = T ? T.acc : '#2335ff', FG = T ? T.fg : '#141413', BG = T ? T.bg : '#f1f1ee';
  var cv = document.getElementById('fx'), g = cv.getContext('2d');
  var colsEl = document.getElementById('cols'), labEl = document.getElementById('labels');
  var nameEl = document.getElementById('name'), cntEl = document.getElementById('cnt'), totEl = document.getElementById('tot');

  // ---- what each column says. t = the point on the jacket (jacket units) that the label describes.
  var TITLES = ['Cloth & seams', 'Left side', 'Collar & front', 'Right side', 'Care & make'];
  var TAGS = [
    { c: 0, y: .30, code: 'FB-12OZ', name: 'Canvas', dt: 'Duck weave, 12 oz', t: [-388, 420] },
    { c: 0, y: .49, code: 'SM//3X', name: 'Side seam', dt: 'Stitched three times', t: [-314, 640] },
    { c: 0, y: .68, code: 'HM-25', name: 'Hem', dt: 'Turned 25 mm', t: [-190, 984] },
    { c: 1, y: .36, code: 'SL-RGL', name: 'Sleeve', dt: 'Roomy at the elbow', t: [-396, 540] },
    { c: 1, y: .56, code: 'PK-H1', name: 'Hip pocket', dt: 'Bar-tacked corners', t: [-182, 770] },
    { c: 1, y: .76, code: 'CF-2B', name: 'Cuff', dt: 'Two-button tab', t: [-384, 944] },
    { c: 2, y: 'top', code: 'CL-08W', name: 'Collar', dt: '8-wale corduroy', t: [-150, 190] },
    { c: 2, y: 'top2', code: 'WV-LB', name: 'Woven tag', dt: 'On the chest pocket', t: [-200, 452] },
    { c: 2, y: 'bot', code: 'BT-05', name: 'Buttons', dt: 'Five, riveted', t: [0, 660] },
    { c: 3, y: .33, code: 'SH-YK', name: 'Shoulder', dt: 'Felled yoke seam', t: [300, 128] },
    { c: 3, y: .53, code: 'PK-C2', name: 'Chest pocket', dt: 'Pen slot inside', t: [178, 500] },
    { c: 3, y: .73, code: 'TL-LP', name: 'Tool loop', dt: 'Fits a hammer', t: [318, 760] },
    { c: 4, y: .30, code: 'WS-30', name: 'Care', dt: 'Wash cold, line dry', t: [0, 70] },
    { c: 4, y: .49, code: 'BT//04', name: 'Batch', dt: '04 of 06 this season', t: null },
    { c: 4, y: .68, code: 'MK-01', name: 'Made by', dt: 'One small workshop', t: null },
  ];
  var withT = TAGS.filter(function (t) { return t.t; }).length; totEl.textContent = String(withT).padStart(2, '0');

  var cols = [];
  for (var i = 0; i < 5; i++) {
    var c = document.createElement('div'); c.className = 'col';
    c.innerHTML = '<span class="pin"><i></i>PINNED</span>' + (i ? '<b class="x">+</b>' : '');
    colsEl.appendChild(c);
    cols.push({ el: c, open: 0, on: false, lock: false, scan: -1e9 });
  }
  TAGS.forEach(function (t, k) {
    var el = document.createElement('div'); el.className = 'tag';
    el.innerHTML = '<span class="ix">' + String(k + 1).padStart(2, '0') + '</span><b></b><span class="dt"></span>';
    labEl.appendChild(el);
    t.el = el; t.b = el.querySelector('b'); t.d = el.querySelector('.dt'); t.k = 0; t.line = 0; t.shown = null; t.shownD = null;
    t.b.textContent = t.code;
  });

  // ---- the jacket, drawn once per size into an offscreen canvas (plus a faded copy for the columns not in use)
  var W = 0, H = 0, S = 1, OX = 0, OY = 0, dpr = 1, jL = 0, jR = 0, jT = 0, jB = 0;
  var cache = document.createElement('canvas'), cg = cache.getContext('2d');
  var veil = document.createElement('canvas'), vg = veil.getContext('2d');
  function P(pts) { var x = cg; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) { var p = pts[i]; if (p.length === 4) x.quadraticCurveTo(p[0], p[1], p[2], p[3]); else x.lineTo(p[0], p[1]); } x.closePath(); }
  function mirror(pts) { return pts.map(function (p) { return p.length === 4 ? [-p[0], p[1], -p[2], p[3]] : [-p[0], p[1]]; }); }
  function stitch(path, col, w) { cg.save(); cg.setLineDash([7, 6]); cg.lineWidth = w || 2.2; cg.strokeStyle = col || 'rgba(70,45,18,.55)'; cg.beginPath(); cg.moveTo(path[0][0], path[0][1]); for (var i = 1; i < path.length; i++) { var p = path[i]; if (p.length === 4) cg.quadraticCurveTo(p[0], p[1], p[2], p[3]); else cg.lineTo(p[0], p[1]); } cg.stroke(); cg.restore(); }
  function rr(x, y, w, h, r) { cg.beginPath(); cg.moveTo(x + r, y); cg.lineTo(x + w - r, y); cg.quadraticCurveTo(x + w, y, x + w, y + r); cg.lineTo(x + w, y + h - r); cg.quadraticCurveTo(x + w, y + h, x + w - r, y + h); cg.lineTo(x + r, y + h); cg.quadraticCurveTo(x, y + h, x, y + h - r); cg.lineTo(x, y + r); cg.quadraticCurveTo(x, y, x + r, y); cg.closePath(); }
  var twill = null;
  function twillPattern() {
    var p = document.createElement('canvas'); p.width = p.height = 24; var x = p.getContext('2d');
    x.strokeStyle = 'rgba(60,38,12,.10)'; x.lineWidth = 1.4;
    for (var i = -24; i < 48; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 24, 24); x.stroke(); }
    x.strokeStyle = 'rgba(255,240,210,.10)'; x.lineWidth = 1;
    for (i = -21; i < 48; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 24, 24); x.stroke(); }
    return cg.createPattern(p, 'repeat');
  }
  var BODY = [[-112, 46], [-298, 116], [-312, 330], [-318, 1000], [318, 1000], [312, 330], [298, 116], [112, 46], [0, 64, -112, 46]];
  var SLEEVE = [[-298, 116], [-352, 128, -366, 196], [-438, 888], [-446, 990], [-324, 994], [-318, 890], [-312, 330]];
  var FLAP = [[-114, 44], [-214, 98], [-170, 266], [-12, 346], [-64, 176]];
  function drawJacket() {
    var x = cg;
    x.save();
    // soft shadow of the whole garment
    x.shadowColor = 'rgba(30,20,10,.22)'; x.shadowBlur = 46; x.shadowOffsetY = 26;
    x.fillStyle = '#b88d55'; P(BODY); x.fill(); P(SLEEVE); x.fill(); P(mirror(SLEEVE)); x.fill();
    x.restore();
    // body panels with side shading
    var gb = x.createLinearGradient(-320, 0, 320, 0);
    gb.addColorStop(0, '#a77c45'); gb.addColorStop(.2, '#c39860'); gb.addColorStop(.48, '#cfa66c'); gb.addColorStop(.52, '#c49a61'); gb.addColorStop(.8, '#bf945b'); gb.addColorStop(1, '#9d7340');
    x.fillStyle = gb; P(BODY); x.fill();
    if (!twill) twill = twillPattern();
    x.fillStyle = twill; P(BODY); x.fill();
    // a soft fold under each arm and a slight belly shadow toward the hem
    var fv = x.createLinearGradient(0, 600, 0, 1000); fv.addColorStop(0, 'rgba(0,0,0,0)'); fv.addColorStop(1, 'rgba(60,35,10,.16)');
    x.fillStyle = fv; P(BODY); x.fill();
    x.strokeStyle = 'rgba(70,42,12,.18)'; x.lineWidth = 10; x.lineCap = 'round';
    [[-300, 360, -248, 470, -262, 560], [300, 360, 250, 476, 262, 560]].forEach(function (f) { x.beginPath(); x.moveTo(f[0], f[1]); x.quadraticCurveTo(f[2], f[3], f[4], f[5]); x.stroke(); });
    // hip pockets, rounded at the bottom, with bar tacks
    [-1, 1].forEach(function (sd) {
      var px = sd < 0 ? -284 : 84;
      x.save(); x.shadowColor = 'rgba(60,35,10,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 3;
      x.fillStyle = sd < 0 ? '#c79d63' : '#c09559'; rr(px, 660, 200, 220, 26); x.fill(); x.restore();
      x.fillStyle = twill; rr(px, 660, 200, 220, 26); x.fill();
      x.strokeStyle = 'rgba(70,45,18,.28)'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, 690); x.lineTo(px + 200, 690); x.stroke();
      cg.save(); rr(px + 10, 670, 180, 200, 20); cg.setLineDash([7, 6]); cg.lineWidth = 2.2; cg.strokeStyle = 'rgba(70,45,18,.55)'; cg.stroke(); cg.restore();
      x.fillStyle = '#5b3d1e'; x.fillRect(px + 4, 662, 6, 22); x.fillRect(px + 190, 662, 6, 22);
    });
    // chest pockets; the right one has a pen slot, the left one carries the woven tag
    [-1, 1].forEach(function (sd) {
      var px = sd < 0 ? -264 : 94;
      x.save(); x.shadowColor = 'rgba(60,35,10,.25)'; x.shadowBlur = 6; x.shadowOffsetY = 3;
      x.fillStyle = sd < 0 ? '#caa068' : '#c2975c'; rr(px, 420, 170, 160, 10); x.fill(); x.restore();
      x.fillStyle = twill; rr(px, 420, 170, 160, 10); x.fill();
      cg.save(); rr(px + 9, 429, 152, 142, 7); cg.setLineDash([7, 6]); cg.lineWidth = 2.2; cg.strokeStyle = 'rgba(70,45,18,.55)'; cg.stroke(); cg.restore();
      if (sd > 0) { stitch([[px + 128, 432], [px + 128, 570]]); x.fillStyle = '#1d1d22'; x.fillRect(px + 138, 396, 10, 40); x.fillStyle = '#c9c9cc'; x.fillRect(px + 138, 396, 10, 8); }
      else { x.fillStyle = ACC; x.fillRect(px + 34, 440, 62, 24); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(px + 42, 449, 30, 3); x.fillRect(px + 42, 455, 20, 3); }
    });
    // tool loop on the right hip
    x.fillStyle = '#9e7240'; rr(296, 706, 34, 110, 8); x.fill(); stitch([[304, 716], [304, 806]], 'rgba(60,38,12,.6)', 1.8); stitch([[322, 716], [322, 806]], 'rgba(60,38,12,.6)', 1.8);
    x.fillStyle = '#5b3d1e'; x.fillRect(298, 708, 30, 5); x.fillRect(298, 808, 30, 5);
    // placket and buttons
    x.fillStyle = 'rgba(255,240,210,.16)'; x.fillRect(-22, 346, 44, 654);
    x.strokeStyle = 'rgba(70,45,18,.4)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(22, 346); x.lineTo(22, 1000); x.stroke();
    stitch([[-14, 350], [-14, 996]]); stitch([[14, 350], [14, 996]]);
    [380, 520, 660, 800, 940].forEach(function (by) {
      var gr = x.createRadialGradient(-4, by - 5, 2, 0, by, 15); gr.addColorStop(0, '#8f8b82'); gr.addColorStop(.5, '#4a4740'); gr.addColorStop(1, '#25231f');
      x.fillStyle = gr; x.beginPath(); x.arc(0, by, 14, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, by, 9, 3.6, 5.4); x.stroke();
    });
    // hem stitch
    stitch([[-312, 974], [312, 974]]);
    // sleeves (darker, set in at the shoulder) with cuffs and button tabs
    [1, -1].forEach(function (sd) {
      var pts = sd > 0 ? SLEEVE : mirror(SLEEVE);
      var gs = x.createLinearGradient(sd * -300, 0, sd * -446, 0); gs.addColorStop(0, '#9f7542'); gs.addColorStop(.45, '#bf945c'); gs.addColorStop(1, '#93693a');
      x.fillStyle = gs; P(pts); x.fill(); x.fillStyle = twill; P(pts); x.fill();
      x.strokeStyle = 'rgba(70,42,12,.2)'; x.lineWidth = 9; x.beginPath(); x.moveTo(sd * -330, 540); x.quadraticCurveTo(sd * -380, 600, sd * -420, 610); x.stroke();
      x.beginPath(); x.moveTo(sd * -326, 660); x.quadraticCurveTo(sd * -370, 690, sd * -428, 700); x.stroke();
      stitch([[sd * -298, 120], [sd * -290, 230, sd * -312, 330]], 'rgba(70,45,18,.6)');
      // cuff band
      x.fillStyle = 'rgba(70,42,12,.18)'; P([[sd * -437, 894], [sd * -446, 990], [sd * -324, 994], [sd * -319, 896]]); x.fill();
      stitch([[sd * -437, 902], [sd * -320, 904]]); stitch([[sd * -444, 980], [sd * -324, 984]]);
      x.fillStyle = '#a97d48'; rr(sd > 0 ? -414 : 350, 912, 64, 30, 12); x.fill();
      x.fillStyle = '#2e2b26'; x.beginPath(); x.arc(sd * -366, 927, 8, 0, 7); x.fill();
    });
    // the inside of the back neck, seen between the collar flaps, with the care tag
    x.fillStyle = '#2e2620'; P([[-112, 46], [-84, 128], [0, 150, 84, 128], [112, 46], [0, 30, -112, 46]]); x.fill();
    x.fillStyle = '#f3efe6'; x.fillRect(-26, 58, 52, 34); x.fillStyle = ACC; x.fillRect(-26, 58, 52, 9);
    x.fillStyle = 'rgba(0,0,0,.35)'; for (var l = 0; l < 3; l++) x.fillRect(-18, 72 + l * 6, 36 - l * 8, 2);
    // corduroy collar: the back band and two flaps
    function cord(pts) {
      var gc = x.createLinearGradient(0, 30, 0, 340); gc.addColorStop(0, '#6e4527'); gc.addColorStop(1, '#4f301a');
      x.fillStyle = gc; P(pts); x.fill();
      x.save(); P(pts); x.clip(); x.strokeStyle = 'rgba(255,220,180,.13)'; x.lineWidth = 2.2;
      for (var r = -260; r < 260; r += 8) { x.beginPath(); x.moveTo(r, 0); x.lineTo(r + 70, 360); x.stroke(); }
      x.restore();
      x.strokeStyle = 'rgba(30,15,5,.4)'; x.lineWidth = 2; P(pts); x.stroke();
    }
    cord([[-114, 46], [-60, 14, 0, 12], [60, 14, 114, 46], [96, 58], [0, 30, -96, 58]]);
    x.save(); x.shadowColor = 'rgba(40,20,5,.35)'; x.shadowBlur = 10; x.shadowOffsetY = 6; x.fillStyle = '#5c3a20'; P(FLAP); x.fill(); P(mirror(FLAP)); x.fill(); x.restore();
    cord(FLAP); cord(mirror(FLAP));
  }
  function resize() {
    dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    var top = H * .2, bot = H * .835;
    S = (bot - top) / 1010; if (S * 920 > W * .42) S = W * .42 / 920;
    OX = W / 2; OY = top + ((bot - top) - S * 1010) / 2;
    jL = OX - 446 * S; jR = OX + 446 * S; jT = OY; jB = OY + 1000 * S;
    [cache, veil].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, cache.width, cache.height);
    cg.setTransform(dpr * S, 0, 0, dpr * S, dpr * OX, dpr * OY); twill = null; drawJacket();
    vg.setTransform(1, 0, 0, 1, 0, 0); vg.clearRect(0, 0, veil.width, veil.height); vg.drawImage(cache, 0, 0);
    vg.globalCompositeOperation = 'source-atop'; vg.globalAlpha = .62; vg.fillStyle = BG; vg.fillRect(0, 0, veil.width, veil.height);
    vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
    placeTags();
  }
  function placeTags() {
    var cw = W / 5;
    TAGS.forEach(function (t) {
      var x0 = t.c * cw, left = x0 + 12, maxw = cw - 24, y;
      if (t.c === 1) maxw = Math.max(70, jL - x0 - 26);
      if (t.c === 3) { left = Math.min(x0 + cw - 90, jR + 16); maxw = x0 + cw - left - 10; }
      if (t.y === 'top') y = Math.max(H * .08 + 30, jT - 62);
      else if (t.y === 'top2') { y = Math.max(H * .08 + 30, jT - 62); left = x0 + cw * .55; maxw = cw * .45 - 8; }
      else if (t.y === 'bot') y = jB + 16;
      else y = H * t.y;
      t.el.style.left = left + 'px'; t.el.style.top = y + 'px'; t.el.style.maxWidth = maxw + 'px';
      t.d.style.maxWidth = maxw + 'px';
    });
  }

  // ---- input: the column under the pointer, a pinned column, or the keyboard column
  var hover = -1, keyCol = -1, active = -1;
  function colAt(x) { return Math.max(0, Math.min(4, Math.floor(x / (W / 5)))); }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; hover = colAt(e.clientX); keyCol = -1; });
  document.documentElement.addEventListener('pointerleave', function () { hover = -1; });
  addEventListener('blur', function () { hover = -1; });
  addEventListener('pointerdown', function (e) { var c = colAt(e.clientX); if (e.pointerType === 'touch') { hover = c; } cols[c].lock = !cols[c].lock; active = c; setName(TITLES[c]); });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { keyCol = Math.max(0, Math.min(4, (keyCol < 0 ? (hover < 0 ? (e.key === 'ArrowRight' ? -1 : 5) : hover) : keyCol) + (e.key === 'ArrowRight' ? 1 : -1))); hover = -1; }
    if ((e.key === 'Enter' || e.key === ' ') && keyCol >= 0) { cols[keyCol].lock = !cols[keyCol].lock; e.preventDefault(); }
  });

  // ---- the big readout under the jacket: its letters leave upward and the new ones rise in, one after another
  var curName = '', nameTimer = 0;
  function build(s, animate) {
    nameEl.innerHTML = '';
    s.split('').forEach(function (ch) { var sp = document.createElement('span'); sp.textContent = ch; if (animate) sp.className = 'dn'; nameEl.appendChild(sp); });
    if (!animate) return;
    void nameEl.offsetWidth;
    [].forEach.call(nameEl.children, function (sp, i) { sp.style.transitionDelay = (i * 22) + 'ms'; sp.classList.remove('dn'); });
  }
  function setName(s) {
    if (s === curName) return; curName = s;
    if (reduce) { build(s, false); return; }
    [].forEach.call(nameEl.children, function (sp, i) { sp.style.transitionDelay = (i * 12) + 'ms'; sp.classList.add('up'); });
    clearTimeout(nameTimer); nameTimer = setTimeout(function () { build(s, true); }, 260);
  }
  curName = 'Work jacket 03'; build(curName, false);

  // ---- decoding: code letters are replaced from the left, with a few scrambled letters running ahead
  var GLY = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789/-+#';
  var seed = 1; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function mix(a, b, k) {
    if (k <= 0) return a; if (k >= 1) return b;
    var n = Math.max(a.length, b.length), r = k * (n + 3), out = '';
    for (var i = 0; i < n; i++) {
      if (i < r - 3) out += b[i] || '';
      else if (i < r) out += (i < b.length || i < a.length) ? GLY[Math.floor(rnd() * GLY.length)] : '';
      else out += a[i] || '';
    }
    return out;
  }

  // ---- drawing
  function jx(u) { return OX + u * S; }
  function jy(v) { return OY + v * S; }
  function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function anchorFor(t, tx, ty) {
    var r = t.el.getBoundingClientRect();
    if (t.c !== 2) { var my = t.b.getBoundingClientRect(); var sx = tx > (r.left + r.right) / 2 ? Math.max(r.left + t.b.offsetWidth, r.left + t.el.querySelector('.ix').offsetWidth) : r.left; return [sx + (tx > sx ? 8 : -8), (my.top + my.bottom) / 2]; }
    var bx = Math.max(r.left, Math.min(r.right, tx)), by = Math.max(r.top + 4, Math.min(r.bottom, ty));
    if (bx > r.left && bx < r.right && by > r.top + 4 && by < r.bottom) bx = tx > (r.left + r.right) / 2 ? r.right : r.left;
    var dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1;
    return [bx + dx / d * 7, by + dy / d * 7];
  }
  function leader(t, k) {
    var tx = jx(t.t[0]), ty = jy(t.t[1]), a = anchorFor(t, tx, ty), ax = a[0], ay = a[1];
    var dx = tx - ax, dy = ty - ay, m;
    if (Math.abs(dx) > Math.abs(dy) * .6) m = [tx - Math.sign(dx) * Math.min(Math.abs(dx) * .4, 70), ay];
    else m = [ax, ty - Math.sign(dy) * Math.min(Math.abs(dy) * .4, 60)];
    var l1 = Math.hypot(m[0] - ax, m[1] - ay), l2 = Math.hypot(tx - m[0], ty - m[1]), L = (l1 + l2) * k;
    g.strokeStyle = ACC; g.lineWidth = 1.1; g.beginPath(); g.moveTo(ax, ay);
    if (L <= l1) g.lineTo(ax + (m[0] - ax) * L / l1, ay + (m[1] - ay) * L / l1);
    else { g.lineTo(m[0], m[1]); var q = (L - l1) / l2; g.lineTo(m[0] + (tx - m[0]) * q, m[1] + (ty - m[1]) * q); }
    g.stroke();
    g.fillStyle = ACC; g.fillRect(ax - 2, ay - 2, 4, 4);
    if (k > .96) {
      var e = Math.min(1, (k - .96) / .04);
      g.beginPath(); g.arc(tx, ty, 3.2, 0, 7); g.fill();
      g.lineWidth = 1.2; g.beginPath(); g.arc(tx, ty, 6 + 7 * e, 0, 7); g.stroke();
      g.globalAlpha = .14 * e; g.beginPath(); g.arc(tx, ty, 13 * e, 0, 7); g.fill(); g.globalAlpha = 1;
      g.beginPath(); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { g.moveTo(tx + d[0] * (15 + 2 * e), ty + d[1] * (15 + 2 * e)); g.lineTo(tx + d[0] * (21 + 3 * e), ty + d[1] * (21 + 3 * e)); }); g.stroke();
    }
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(50, now - last); last = now;
    var cw = W / 5, anyOn = 0;
    cols.forEach(function (c, i) {
      var on = hover === i || keyCol === i || c.lock;
      if (on && !c.on) { c.scan = now; active = i; setName(TITLES[i]); }
      c.on = on;
      c.el.classList.toggle('on', on); c.el.classList.toggle('lock', c.lock);
      c.open += ((on ? 1 : 0) - c.open) * (reduce ? 1 : Math.min(1, dt / 160));
      if (Math.abs(c.open - (on ? 1 : 0)) < .002) c.open = on ? 1 : 0;
      anyOn = Math.max(anyOn, c.open);
    });
    var done = 0;
    TAGS.forEach(function (t) {
      var c = cols[t.c], ly = parseFloat(t.el.style.top) || 0;
      var want = c.on && (reduce || now - c.scan > 60 + (ly / H) * 480) ? 1 : 0;
      var rate = reduce ? 1 : dt / (want ? 520 : 320);
      t.k = want ? Math.min(1, t.k + rate) : Math.max(0, t.k - rate);
      var lw = want && t.k >= 1 ? 1 : 0, lr = reduce ? 1 : dt / (lw ? 420 : 220);
      t.line = lw ? Math.min(1, t.line + lr) : Math.max(0, t.line - lr);
      var s = mix(t.code, t.name, t.k);
      if (s !== t.shown) { t.b.textContent = s; t.shown = s; }
      var dk = Math.max(0, (t.k - .45) / .55), ds = t.dt.slice(0, Math.round(dk * t.dt.length));
      if (ds !== t.shownD) { t.d.textContent = ds; t.shownD = ds; }
      t.el.classList.toggle('open', t.k >= 1);
      if (t.t && t.k >= 1) done++;
    });
    var ds2 = String(done).padStart(2, '0'); if (cntEl.textContent !== ds2) cntEl.textContent = ds2;

    g.clearRect(0, 0, W, H);
    g.drawImage(cache, 0, 0, W, H);
    // fade the jacket outside the open columns, so the slice being read stands out
    if (anyOn > 0) cols.forEach(function (c, i) {
      var a = anyOn * (1 - c.open); if (a <= .01) return;
      g.save(); g.globalAlpha = a; g.beginPath(); g.rect(i * cw, 0, cw, H); g.clip(); g.drawImage(veil, 0, 0, W, H); g.restore();
    });
    // scan line running down a column as it opens
    cols.forEach(function (c, i) {
      if (!c.on || reduce) return; var p = (now - c.scan) / 620; if (p >= 1) return;
      var y = ease(p) * H, gr = g.createLinearGradient(0, y - 90, 0, y);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, ACC);
      g.globalAlpha = .16 * (1 - p); g.fillStyle = gr; g.fillRect(i * cw, y - 90, cw, 90);
      g.globalAlpha = 1 - p * .6; g.fillStyle = ACC; g.fillRect(i * cw, y - 1, cw, 2); g.globalAlpha = 1;
    });
    TAGS.forEach(function (t) { if (t.t && t.line > 0) leader(t, ease(t.line)); });
    requestAnimationFrame(frame);
  }
  addEventListener('resize', resize);
  DEMO.fonts(['600 11px "Inter Tight"', '800 30px "Inter Tight"', '500 10px "Space Grotesk"']).then(function () { resize(); requestAnimationFrame(frame); });
})();
