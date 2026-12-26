// Pass and stamp: a made-up small-town film weekend's crew call sheet, printed in one ink on warm paper. A
// volunteer pass hangs from a lanyard at the top of the sheet: a halftone picture of a film camera, labelled rows
// and a barcode. Drag the pass and it swings on its straps with a little spring, then settles; it leans a few
// degrees toward the pointer. Anywhere else on the sheet the pointer is a rubber stamp: press and hold, a ring
// fills as the stamp head comes down, and on release it prints the next stamp (GOOD TAKE, a round seal, NIGHT
// OWL, a crew ticket...) at that spot, a little rotated, with wet ink that soaks in and dries. Each print knocks
// the pass so it sways. A tally counts the stamps and "Clear sheet" lifts them off. Our own code, drawings and
// words; nothing moves until you drag, point, press or type.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var INK = (T && T.acc) || '#2440a8', PAPER = (T && T.bg) || '#efe8d8';
  var pass = document.getElementById('pass'), hang = document.getElementById('hang'), stampsEl = document.getElementById('stamps');
  var head = document.getElementById('head'), ghost = document.getElementById('ghost'), pg = document.getElementById('pg');
  var sL = document.getElementById('sL'), sR = document.getElementById('sR'), uL = document.getElementById('uL'), uR = document.getElementById('uR');
  var tallyB = document.querySelector('#tally b'), wipe = document.getElementById('wipe');

  // ---- barcodes
  var seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function bars(el, w, h, n) { var s = '', x = 0; while (x < w) { var bw = 1 + Math.floor(rnd() * 3.2); if (rnd() > .38) s += '<rect x="' + x + '" y="0" width="' + bw + '" height="' + h + '"/>'; x += bw + 1; } el.innerHTML = '<g fill="currentColor">' + s + '</g>'; }
  bars(document.getElementById('bars'), 150, 30); bars(document.getElementById('pbars'), 120, 20);
  ['tL', 'tR'].forEach(function (id) { document.getElementById(id).textContent = new Array(7).join('LATE REEL \u00b7 CREW \u00b7 '); });

  // ---- the halftone picture on the pass: a film camera on a tripod, drawn in grey and turned into ink dots
  (function portrait() {
    var c = document.getElementById('portrait'), g = c.getContext('2d'), W = c.width, H = c.height;
    var o = document.createElement('canvas'); o.width = W; o.height = H; var q = o.getContext('2d');
    var bg = q.createRadialGradient(W * .3, H * .2, 10, W * .5, H * .5, W * .8); bg.addColorStop(0, '#fff'); bg.addColorStop(1, '#b8b8b8'); q.fillStyle = bg; q.fillRect(0, 0, W, H);
    q.strokeStyle = '#2a2a2a'; q.lineWidth = 9; q.lineCap = 'round';
    [[150, 196, 92, 250], [150, 196, 152, 254], [150, 196, 212, 250]].forEach(function (l) { q.beginPath(); q.moveTo(l[0], l[1]); q.lineTo(l[2], l[3]); q.stroke(); });
    function reel(x, y, r) {
      var gr = q.createRadialGradient(x - r * .4, y - r * .4, 2, x, y, r); gr.addColorStop(0, '#9a9a9a'); gr.addColorStop(1, '#1e1e1e');
      q.fillStyle = gr; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();
      q.fillStyle = '#e8e8e8'; for (var k = 0; k < 5; k++) { var a = k / 5 * 6.283 + .3; q.beginPath(); q.arc(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .2, 0, 7); q.fill(); }
      q.fillStyle = '#111'; q.beginPath(); q.arc(x, y, r * .12, 0, 7); q.fill();
    }
    reel(118, 74, 38); reel(194, 70, 44);
    var body = q.createLinearGradient(0, 112, 0, 196); body.addColorStop(0, '#6a6a6a'); body.addColorStop(1, '#141414');
    q.fillStyle = body; q.beginPath(); q.roundRect ? q.roundRect(88, 112, 136, 82, 10) : q.rect(88, 112, 136, 82); q.fill();
    q.fillStyle = '#d0d0d0'; q.fillRect(98, 124, 46, 8);
    var lens = q.createLinearGradient(0, 128, 0, 178); lens.addColorStop(0, '#8a8a8a'); lens.addColorStop(.5, '#2a2a2a'); lens.addColorStop(1, '#0a0a0a');
    q.fillStyle = lens; q.fillRect(50, 132, 40, 42); q.beginPath(); q.moveTo(50, 126); q.lineTo(26, 116); q.lineTo(26, 190); q.lineTo(50, 180); q.closePath(); q.fill();
    q.fillStyle = '#f2f2f2'; q.beginPath(); q.ellipse(30, 140, 3, 12, 0, 0, 7); q.fill();
    var d = q.getImageData(0, 0, W, H).data;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.fillStyle = INK;
    var st = 6;
    for (var y = st / 2, row = 0; y < H; y += st, row++) for (var x = (row % 2 ? st / 2 : 0) + st / 4; x < W; x += st) {
      var i = (Math.floor(y) * W + Math.floor(x)) * 4, lum = d[i] / 255, r = (1 - lum) * st * .62;
      if (r > .35) { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
    }
  })();

  // ---- stamps: our own designs, drawn in the one ink with rough edges
  var sid = 0;
  function T_rect(big, small) { return function (S) { var w = S * 1.55, h = S * .58; return { w: w, h: h, svg: '<rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="6" fill="none" stroke="currentColor" stroke-width="3.4"/><rect x="9" y="9" width="' + (w - 18) + '" height="' + (h - 18) + '" rx="3" fill="none" stroke="currentColor" stroke-width="1.4"/><text x="' + w / 2 + '" y="' + h * .56 + '" text-anchor="middle" font-family="Syne" font-weight="800" font-size="' + h * .36 + '" letter-spacing="-.5" fill="currentColor">' + big + '</text><text x="' + w / 2 + '" y="' + h * .8 + '" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="' + h * .11 + '" letter-spacing="2.5" fill="currentColor">' + small + '</text>' }; }; }
  function T_seal(mid, small) { return function (S) { var w = S * .98, r = w / 2, id = 'sp' + (sid++); return { w: w, h: w, svg: '<defs><path id="' + id + '" d="M' + r + ' ' + r + ' m-' + (r * .74) + ' 0 a' + (r * .74) + ' ' + (r * .74) + ' 0 1 1 ' + (r * 1.48) + ' 0 a' + (r * .74) + ' ' + (r * .74) + ' 0 1 1 -' + (r * 1.48) + ' 0"/></defs><circle cx="' + r + '" cy="' + r + '" r="' + (r - 2) + '" fill="none" stroke="currentColor" stroke-width="3.4"/><circle cx="' + r + '" cy="' + r + '" r="' + (r * .58) + '" fill="none" stroke="currentColor" stroke-width="1.4"/><text font-family="Space Grotesk" font-weight="700" font-size="' + r * .2 + '" letter-spacing="2" fill="currentColor"><textPath href="#' + id + '">LATE REEL \u2736 FILM WEEKEND \u2736 CREW \u2736</textPath></text><text x="' + r + '" y="' + r * 1.14 + '" text-anchor="middle" font-family="Syne" font-weight="800" font-size="' + r * .46 + '" fill="currentColor">' + mid + '</text><text x="' + r + '" y="' + r * 1.4 + '" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="' + r * .13 + '" letter-spacing="2" fill="currentColor">' + small + '</text>' }; }; }
  function T_oval(big) { return function (S) { var w = S * 1.38, h = S * .66; return { w: w, h: h, svg: '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + (w / 2 - 2) + '" ry="' + (h / 2 - 2) + '" fill="none" stroke="currentColor" stroke-width="3.2"/><ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + (w / 2 - 9) + '" ry="' + (h / 2 - 9) + '" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="3 4"/><text x="' + w / 2 + '" y="' + h * .6 + '" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="' + h * .42 + '" fill="currentColor">' + big + '</text><text x="' + w * .14 + '" y="' + h * .58 + '" font-size="' + h * .2 + '" fill="currentColor">\u2605</text><text x="' + w * .8 + '" y="' + h * .58 + '" font-size="' + h * .2 + '" fill="currentColor">\u2605</text>' }; }; }
  function T_ticket(big, small) { return function (S) { var w = S * 1.5, h = S * .62, n = h * .16; return { w: w, h: h, svg: '<path d="M' + n + ' 2 H' + (w - n) + ' A' + n + ' ' + n + ' 0 0 0 ' + (w - 2) + ' ' + n + ' V' + (h - n) + ' A' + n + ' ' + n + ' 0 0 0 ' + (w - n) + ' ' + (h - 2) + ' H' + n + ' A' + n + ' ' + n + ' 0 0 0 2 ' + (h - n) + ' V' + n + ' A' + n + ' ' + n + ' 0 0 0 ' + n + ' 2 Z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M' + w * .72 + ' 8 V' + (h - 8) + '" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4"/><rect x="' + w * .06 + '" y="' + h * .18 + '" width="' + w * .6 + '" height="' + h * .5 + '" fill="currentColor"/><text x="' + w * .36 + '" y="' + h * .52 + '" text-anchor="middle" font-family="Syne" font-weight="800" font-size="' + h * .26 + '" fill="' + PAPER + '">' + big + '</text><text x="' + w * .36 + '" y="' + h * .86 + '" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="' + h * .11 + '" letter-spacing="2" fill="currentColor">' + small + '</text><text x="' + w * .86 + '" y="' + h * .6 + '" text-anchor="middle" font-family="Syne" font-weight="800" font-size="' + h * .3 + '" fill="currentColor" transform="rotate(-90 ' + w * .86 + ' ' + h * .5 + ')">' + 'No.' + '</text>' }; }; }
  var LABELS = [T_rect('GOOD TAKE', 'LATE REEL \u00b7 CREW'), T_seal('OK', 'FRI \u00b7 SAT \u00b7 SUN'), T_oval('Night owl'), T_ticket('CREW', 'ADMIT ONE \u00b7 0417'), T_rect('PRINT IT', 'SCREEN ONE'), T_seal('SOUP', 'AT MIDNIGHT'), T_oval('Sold out'), T_ticket('WRAP', 'LAST REEL \u00b7 00:30')];
  var next = 0, count = 0;
  function S() { return Math.max(96, Math.min(180, innerWidth * .12)); }
  function stampSvg(t, cls) { return '<svg width="' + t.w + '" height="' + t.h + '" viewBox="0 0 ' + t.w + ' ' + t.h + '"><g class="' + cls + '" filter="url(#rough)">' + t.svg + '</g></svg>'; }
  function setGhost() { var t = LABELS[next % LABELS.length](S()); ghost.innerHTML = stampSvg(t, 'g'); ghost.style.left = -t.w / 2 + 'px'; ghost.style.top = -t.h / 2 + 'px'; }
  function print(x, y) {
    var t = LABELS[next % LABELS.length](S()); next++; count++;
    var el = document.createElement('div'); el.className = 'stampx' + (reduce ? '' : ' wet');
    var rot = (rnd() - .5) * 22;
    el.style.transform = 'translate(' + (x - t.w / 2).toFixed(1) + 'px,' + (y - t.h / 2).toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg)';
    el.innerHTML = '<i class="halo"></i>' + stampSvg(t, 'ink');
    stampsEl.appendChild(el);
    if (!reduce) setTimeout(function () { el.classList.remove('wet'); }, 1400);
    tallyB.textContent = (count < 10 ? '0' : '') + count; wipe.disabled = false;
    setGhost();
    // the thud knocks the pass
    var dx = P.x - x, dy = P.y + PH * .4 - y, dd = Math.hypot(dx, dy) || 1, f = 900 * Math.exp(-dd / 520);
    V.x += dx / dd * f; V.y += dy / dd * f * .4; W2 += (dx > 0 ? 1 : -1) * f * .0024; wake();
  }
  function clearSheet() {
    [].forEach.call(stampsEl.children, function (el, i) { setTimeout(function () { el.classList.add('gone'); el.style.scale = '1.08'; }, reduce ? 0 : i * 40); });
    setTimeout(function () { stampsEl.innerHTML = ''; }, reduce ? 0 : 400 + stampsEl.children.length * 40);
    count = 0; tallyB.textContent = '00'; wipe.disabled = true;
  }
  wipe.addEventListener('click', clearSheet);

  // ---- the pass on its lanyard: the clip is a weight on two elastic straps; the card swings below the clip
  var A = { x: 0, y: -40 }, L = 120, K = 70, G = 2100, PW = 190, PH = 285;
  var P = { x: 0, y: 0 }, V = { x: 0, y: 0 }, PHI = 0, W2 = 0, sleeping = false;
  function rest() { return { x: A.x, y: A.y + L + G / K }; }
  function layout() {
    var R = hang.getBoundingClientRect();
    PW = Math.round(Math.max(140, Math.min(R.width * .48, innerHeight * .29, 230))); PH = Math.round(PW * 1.56);
    pass.style.width = PW + 'px'; pass.style.height = PH + 'px'; pass.style.setProperty('--pw', PW + 'px');
    A.x = R.left + R.width * .5; A.y = -40;
    L = Math.max(60, R.top + Math.min(R.height * .2, 110) - A.y - G / K);
    var r = rest(); P.x = r.x; P.y = r.y; V.x = V.y = 0; PHI = 0; W2 = 0;
    render(true);
  }
  function wake() { sleeping = false; }

  var drag = null, hold = null, overUI = false, HOLD = 480;
  pass.addEventListener('pointerdown', function (e) {
    e.preventDefault(); e.stopPropagation(); pass.setPointerCapture(e.pointerId);
    drag = { ox: e.clientX - P.x, oy: e.clientY - P.y, lx: P.x, ly: P.y }; pass.classList.add('held'); head.classList.remove('on'); wake();
  });
  addEventListener('pointerdown', function (e) {
    if (drag || e.target.closest('button') || e.target.closest('#pass')) return;
    hold = { x: e.clientX, y: e.clientY, t0: performance.now(), full: false };
    head.classList.add('on'); head.classList.remove('full');
  });
  addEventListener('pointermove', function (e) {
    overUI = !!(e.target.closest && (e.target.closest('button') || e.target.closest('#pass')));
    if (hold) { hold.x = e.clientX; hold.y = e.clientY; }
    if (!drag && !hold && e.pointerType === 'mouse') head.classList.toggle('on', !overUI);
  });
  function up() {
    if (drag) { drag = null; pass.classList.remove('held'); }
    if (hold) { if (hold.full) print(hold.x, hold.y); hold = null; head.classList.remove('full'); pg.setAttribute('stroke-dashoffset', '188.5'); if (overUI || !matchMedia('(hover:hover)').matches) head.classList.remove('on'); }
  }
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  document.addEventListener('pointerleave', function () { if (!hold) head.classList.remove('on'); });
  addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'c') clearSheet();
    else if (k === 'enter') { var px = DEMO.pointer.active ? DEMO.pointer.x : innerWidth * .66, py = DEMO.pointer.active ? DEMO.pointer.y : innerHeight * .58; print(px, py); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { V.x += (e.key === 'ArrowLeft' ? -1 : 1) * 700; wake(); }
  });

  // ---- drawing the straps and the card
  var last = { s: '' };
  function strap(path, use, ax, cx, cy, side) {
    var dx = cx - ax, dy = cy - A.y, d = Math.hypot(dx, dy), slack = Math.max(0, L + 30 - d) * .5;
    var mx = (ax + cx) / 2 - dy / d * slack * side * .4, my = (A.y + cy) / 2 + Math.abs(dx / d) * slack * .2 + slack * .3;
    path.setAttribute('d', 'M' + ax.toFixed(1) + ' ' + A.y + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1));
    use.style.strokeWidth = Math.max(12, PW * .075) + 'px';
  }
  function render(force) {
    var s = P.x.toFixed(1) + ',' + P.y.toFixed(1) + ',' + (PHI * 57.3).toFixed(2);
    if (!force && s === last.s) return; last.s = s;
    pass.style.transform = 'translate(' + (P.x - PW / 2).toFixed(1) + 'px,' + P.y.toFixed(1) + 'px) rotate(' + (PHI * 57.3).toFixed(2) + 'deg)';
    var c = Math.cos(PHI), sn = Math.sin(PHI), off = 7;
    strap(sL, uL, A.x - PW * .2, P.x - off * c, P.y - 10 - off * sn, -1); strap(sR, uR, A.x + PW * .2, P.x + off * c, P.y - 10 + off * sn, 1);
  }

  // ---- the frame loop
  var lastT = performance.now(), pdisp = 188.5;
  function frame(now) {
    var dt = Math.min(.033, (now - lastT) / 1000); lastT = now;
    var phT = 0, Pt = DEMO.pointer;
    if (Pt.active && !drag) phT = Math.max(-1, Math.min(1, (Pt.sx - P.x) / (innerWidth * .5))) * .07;
    if (drag) {
      var nx = Pt.x - drag.ox, ny = Pt.y - drag.oy, ax = ((nx - P.x) / dt - V.x) / dt;
      V.x = (nx - P.x) / dt; V.y = (ny - P.y) / dt; P.x = nx; P.y = ny;
      W2 += (-ax * .00009 - (PHI - phT) * 40 * dt - W2 * 4 * dt); PHI += W2 * dt; PHI = Math.max(-.9, Math.min(.9, PHI));
      sleeping = false;
    } else if (!sleeping || Math.abs(PHI - phT) > .0004) {
      for (var sub = 0; sub < 3; sub++) {
        var h = dt / 3, dx = P.x - A.x, dy = P.y - A.y, d = Math.hypot(dx, dy) || 1, fx = 0, fy = G;
        if (d > L) { fx -= K * (d - L) * dx / d; fy -= K * (d - L) * dy / d; }
        fx -= V.x * 1.5; fy -= V.y * 1.5;
        V.x += fx * h; V.y += fy * h; P.x += V.x * h; P.y += V.y * h;
        W2 += (-(fx) * .00016 - (PHI - phT) * 38 - W2 * 3.2) * h; PHI += W2 * h;
      }
      var r = rest();
      if (Math.abs(V.x) + Math.abs(V.y) < 3 && Math.hypot(P.x - r.x, P.y - r.y) < .25 && Math.abs(W2) < .002 && Math.abs(PHI - phT) < .0004) { P.x = r.x; P.y = r.y; V.x = V.y = 0; W2 = 0; PHI = phT; sleeping = true; }
    }
    render(false);
    // the stamp head: follows the pointer, the ring fills while you hold
    var hx = hold ? hold.x : Pt.x, hy = hold ? hold.y : Pt.y, p = hold ? Math.min(1, (now - hold.t0) / (reduce ? 1 : HOLD)) : 0;
    if (hold && p >= 1 && !hold.full) { hold.full = true; head.classList.add('full'); }
    var off = (188.5 * (1 - p)).toFixed(1); if (off !== String(pdisp)) { pdisp = off; pg.setAttribute('stroke-dashoffset', off); }
    head.style.transform = 'translate(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px)';
    ghost.style.transform = 'scale(' + (1.12 - .12 * p).toFixed(3) + ')'; ghost.style.opacity = (.22 + .3 * p).toFixed(2);
    requestAnimationFrame(frame);
  }

  DEMO.fonts(['800 40px Syne', '700 40px Syne', '700 12px "Space Grotesk"', '600 12px "Space Grotesk"', 'italic 400 40px "Instrument Serif"', '500 14px "Inter Tight"']).then(function () {
    layout(); setGhost(); addEventListener('resize', layout); requestAnimationFrame(frame);
  });
})();
