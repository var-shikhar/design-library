// Capsule chain: twenty-four soft capsules strung like beads on one long curve that comes out of the distance at the
// top left, curls through depth and passes behind the headline. Scroll, drag or use the arrow keys and the capsules
// slide along the curve in order, the near ones large and sharp, the far ones small, pale and blurred. Point at a
// capsule and it lifts off the string toward you, turns level so its label reads straight, and the line under the
// headline says what it stands for; click to keep it lifted. Our own code, drawing and words; nothing moves until you
// scroll, drag, point or press a key.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce, dark = !!(T && T.mode === 'dark');
  var cv = document.getElementById('cv'), G = cv.getContext('2d'), g = G;
  // far and middle capsules are drawn into smaller layers and scaled up, which softens them like depth of field
  var LAY = [{ s: 1 / 4.5 }, { s: 1 / 2.2 }].map(function (l) { l.cv = document.createElement('canvas'); l.x = l.cv.getContext('2d'); return l; });
  // one soft shadow, drawn once and stretched under each capsule
  var SHS = document.createElement('canvas'); SHS.width = 260; SHS.height = 160;
  (function () { var x = SHS.getContext('2d'); x.filter = 'blur(16px)'; x.fillStyle = '#000'; x.beginPath(); x.moveTo(80, 50); x.lineTo(180, 50); x.arc(180, 80, 30, -Math.PI / 2, Math.PI / 2); x.lineTo(80, 110); x.arc(80, 80, 30, Math.PI / 2, Math.PI * 1.5); x.fill(); })();
  var capN = document.getElementById('capN'), capT = document.getElementById('capT'), capEl = document.getElementById('cap');
  var idxEl = document.getElementById('idx'), railDot = document.getElementById('railDot');

  var ITEMS = [
    ['Buses', 'Rebuilding forty-one routes from real rider counts.'], ['Curbs', 'Who gets the edge of the street, hour by hour.'],
    ['Data', 'One open feed for every vehicle in the city.'], ['Night shift', 'Getting cleaners and nurses home after midnight.'],
    ['Bikes', 'Lanes that join up instead of stopping short.'], ['Crossings', 'Longer green for slower walkers.'],
    ['Freight', 'Fewer vans in the old town before nine.'], ['Tickets', 'One tap, every mode, a fair daily cap.'],
    ['Stations', 'Waiting rooms you would choose to wait in.'], ['Maps', 'Signs that a first-time visitor can read.'],
    ['Sensors', 'Counting footfall without counting faces.'], ['Rail', 'Timetables that meet the last tram.'],
    ['Ferries', 'The river as a street, not a border.'], ['School run', 'Safe streets for the walk to school.'],
    ['Parking', 'Turning empty bays into small parks.'], ['Access', 'Step-free from the door to the platform.'],
    ['Signals', 'Lights that give buses a head start.'], ['Trams', 'Quiet tracks laid into living streets.'],
    ['Taxis', 'Shared rides for the outer estates.'], ['Walking', 'Shade, benches and short cuts on foot.'],
    ['Noise', 'Mapping the loudest corners at night.'], ['Air', 'Cleaner air on the busiest school routes.'],
    ['Policy', 'Plain rules the council can actually pass.'], ['Pilots', 'Try it for a month, then decide together.'],
  ];
  var N = ITEMS.length;

  // ---- colours: soft pastels on warm white, or a family built from the look's accent
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    function f(t) { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    return 'rgb(' + Math.round(f(h + 1 / 3) * 255) + ',' + Math.round(f(h) * 255) + ',' + Math.round(f(h - 1 / 3) * 255) + ')';
  }
  function hueOf(hex) {
    var r = parseInt(hex.substr(1, 2), 16) / 255, gg = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn; if (!d) return 0;
    var h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4; return h * 60;
  }
  var PAL;
  if (!T) PAL = [['#d4f2e1', '#94d9b7'], ['#ffe0c7', '#f6a97f'], ['#dfe3ff', '#9eabf5'], ['#f6efc4', '#e8cf72'], ['#ece0fb', '#c2a6ef']];
  else {
    var h0 = hueOf(T.acc), L1 = dark ? .66 : .87, L2 = dark ? .47 : .72, S = dark ? .62 : .66;
    PAL = [0, 42, -48, 150, 96].map(function (dh) { return [hsl(h0 + dh, S, L1), hsl(h0 + dh + 8, S, L2)]; });
  }
  var INK = dark ? 'rgba(10,10,12,.78)' : (T ? T.fg : '#16150f');

  // ---- the curve: a sweeping axis from far top left to near bottom, with a gentle coil through depth
  var W = 0, H = 0, AR = 1, U = 1, F = 1.6, M = 900, PTS = [], LEN = [], LTOT = 1, gap = 1;
  function bez(a, b, c, d, t) { var m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; }
  function axis(u) {
    return [bez(-AR * 1.25, AR * 1.75, AR * 1.05, -AR * 1.15, u), bez(-1.3, -1.35, 1.2, -.02, u), bez(3.2, 1.9, .15, -.42, u)];
  }
  function build() {
    PTS = []; LEN = [];
    for (var i = 0; i <= M; i++) {
      var u = i / M, a = axis(u), b = axis(Math.min(1, u + .002)), c = axis(Math.max(0, u - .002));
      var tx = b[0] - c[0], ty = b[1] - c[1], tz = b[2] - c[2], tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // N: in the screen plane, across the axis; B: the rest, mostly depth
      var nx = -ty, ny = tx, nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      var bx = ty * 0 - tz * ny, by = tz * nx - tx * 0, bz = tx * ny - ty * nx;
      var th = u * Math.PI * 2 * 1.35 + .4, r = .14 + .14 * Math.sin(u * Math.PI);
      PTS.push([a[0] + r * (Math.cos(th) * nx + Math.sin(th) * bx), a[1] + r * (Math.cos(th) * ny + Math.sin(th) * by), a[2] + r * Math.sin(th) * bz * 1.6]);
      LEN.push(i ? LEN[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1], PTS[i][2] - PTS[i - 1][2]) : 0);
    }
    LTOT = LEN[M]; gap = LTOT / N;
  }
  function at(s) {
    s = Math.max(0, Math.min(LTOT, s));
    var lo = 0, hi = M; while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (LEN[mid] < s) lo = mid; else hi = mid; }
    var t = (s - LEN[lo]) / ((LEN[hi] - LEN[lo]) || 1), a = PTS[lo], b = PTS[hi];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function proj(p) { var k = F / (F + p[2]); return [W / 2 + p[0] * k * U, H / 2 + p[1] * k * U, k]; }

  var dpr = 1;
  function resize() {
    W = innerWidth; H = innerHeight; AR = W / H; U = H * .5; dpr = DEMO.fitCanvas(cv, G); build(); dirty = true;
    LAY.forEach(function (l) { l.cv.width = Math.max(1, Math.round(W * dpr * l.s)); l.cv.height = Math.max(1, Math.round(H * dpr * l.s)); l.x.setTransform(dpr * l.s, 0, 0, dpr * l.s, 0, 0); });
  }

  // ---- input
  var sc = DEMO.vscroll({ max: N, loop: true, wheel: .0002, ease: reduce ? 1 : .075 });
  var caps = ITEMS.map(function (it, i) { return { i: i, name: it[0], d: it[1], lift: 0, geo: null, pal: PAL[i % PAL.length], icon: i % 4 === 3 }; });
  var hover = -1, pinned = -1, dirty = true, down = null, moved = 0;
  function hit(q, x, y) {
    var dx = x - q.x, dy = y - q.y, ca = Math.cos(-q.a), sa = Math.sin(-q.a);
    var lx = dx * ca - dy * sa, ly = dx * sa + dy * ca, hl = Math.max(0, q.l / 2 - q.t / 2), qx = Math.max(0, Math.abs(lx) - hl);
    return qx * qx + ly * ly <= (q.t / 2) * (q.t / 2);
  }
  function pick(x, y) {
    // a lifted capsule also keeps its old place on the string, so it does not flicker as it rises out from under the pointer
    var order = caps.filter(function (c) { return c.geo && c.geo.alpha > .35; }).sort(function (a, b) { return a.geo.z - b.geo.z; });
    for (var k = 0; k < order.length; k++) { var c = order[k]; if (hit(c.geo, x, y) || (c.lift > 0 && c.base && hit(c.base, x, y))) return c.i; }
    return -1;
  }
  cv.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; moved = 0; document.body.classList.add('dragging'); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  addEventListener('pointermove', function (e) {
    if (down) {
      var dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy);
      if (!reduce) sc.target += (dx * .75 + dy) / Math.min(W, H) * 5.5;
      down = { x: e.clientX, y: e.clientY };
    }
    dirty = true;
  }, { passive: true });
  addEventListener('pointerup', function () {
    if (down && moved < 6) { var h = pick(DEMO.pointer.x, DEMO.pointer.y); pinned = h === pinned ? -1 : h; }
    down = null; document.body.classList.remove('dragging'); dirty = true;
  });
  addEventListener('pointerleave', function () { dirty = true; });
  addEventListener('resize', resize);

  function setCaption(i) {
    capEl.classList.add('swap');
    if (i < 0) { capN.textContent = String(N); capT.textContent = 'Point at a capsule to lift it off the chain'; }
    else { capN.textContent = '(' + String(i + 1).padStart(2, '0') + ')'; capT.innerHTML = '<b></b>'; capT.firstChild.textContent = caps[i].name; capT.appendChild(document.createTextNode(caps[i].d)); }
    void capEl.offsetWidth; capEl.classList.remove('swap');
  }

  // ---- drawing one capsule
  function pill(x, y, l, t) { var r = t / 2; g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + l - r, y); g.arc(x + l - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(x + r, y + t); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); }
  function icon(kind, s) {
    g.lineWidth = Math.max(1.2, s * .09); g.strokeStyle = INK; g.fillStyle = INK; g.beginPath();
    if (kind === 0) { g.arc(0, 0, s * .32, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, s * .1, 0, 7); g.fill(); }
    else if (kind === 1) { g.moveTo(-s * .3, 0); g.lineTo(s * .3, 0); g.moveTo(0, -s * .3); g.lineTo(0, s * .3); g.stroke(); }
    else if (kind === 2) { g.moveTo(-s * .32, 0); g.lineTo(s * .3, 0); g.moveTo(s * .1, -s * .2); g.lineTo(s * .3, 0); g.lineTo(s * .1, s * .2); g.stroke(); }
    else { g.rect(-s * .24, -s * .24, s * .48, s * .48); g.stroke(); }
  }
  function drawCap(c, sharp) {
    var q = c.geo, l = q.l, t = q.t;
    g.save(); g.globalAlpha = q.alpha; g.translate(q.x, q.y); g.rotate(q.a);
    var off = t * (.22 + c.lift * .4), sx = l / 160 * (1 + c.lift * .15), sy = t / 60 * (1 + c.lift * .3);
    g.globalAlpha = q.alpha * (dark ? .55 : .2) * (1 - c.lift * .25);
    g.drawImage(SHS, off * Math.sin(q.a) - 130 * sx, off * Math.cos(q.a) - 80 * sy, 260 * sx, 160 * sy);
    g.globalAlpha = q.alpha;
    var gr = g.createLinearGradient(-l / 2, 0, l / 2, 0); gr.addColorStop(0, c.pal[0]); gr.addColorStop(1, c.pal[1]);
    pill(-l / 2, -t / 2, l, t); g.fillStyle = gr; g.fill();
    var sh = g.createLinearGradient(0, -t / 2, 0, t / 2);
    sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.75, 'rgba(0,0,0,0)'); sh.addColorStop(1, dark ? 'rgba(0,0,0,.28)' : 'rgba(60,40,20,.14)');
    pill(-l / 2, -t / 2, l, t); g.fillStyle = sh; g.fill();
    // the specular strip near the top edge
    var sl = Math.max(0, l - t * .9), sg = g.createLinearGradient(-sl / 2, 0, sl / 2, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.25, 'rgba(255,255,255,.75)'); sg.addColorStop(.7, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    if (sl > 4) { pill(-sl / 2, -t * .36, sl, t * .14); g.fillStyle = sg; g.fill(); }
    // label along the length, kept upright
    if (sharp && t > 13) {
      var flip = q.flip ? Math.PI : 0; g.rotate(flip);
      if (c.icon) icon(c.i % 3 === 0 ? 2 : (c.i % 2), t * .62);
      else {
        var fs = Math.max(8, t * .25); g.font = '600 ' + fs.toFixed(1) + 'px "Space Grotesk", monospace';
        if ('letterSpacing' in g) g.letterSpacing = (fs * .16).toFixed(1) + 'px';
        g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
        var txt = c.name.toUpperCase(), tw = g.measureText(txt).width;
        if (tw < l - t * .55) g.fillText(txt, fs * .08, t * .04);
        else if (c.lift > .5) g.fillText(txt, 0, t * .04);
      }
    }
    if (c.i === pinned) { g.rotate(0); g.strokeStyle = T ? T.acc : '#3d55d6'; g.lineWidth = 2; pill(-l / 2 - 5, -t / 2 - 5, l + 10, t + 10); g.stroke(); }
    g.restore();
  }

  // ---- one frame: place every capsule on the curve, then draw far to near (only when something changed)
  var lastCur = null, lastHover = -2, frontIdx = 0;
  function frame() {
    var cur = sc.cur, moving = lastCur === null || Math.abs(cur - lastCur) > 1e-5;
    var p = DEMO.pointer, h = (!down && p.active) ? -1 : hover;
    var animating = false;
    if (dirty || moving) {
      // geometry first so the pointer can test against it
      var off = ((cur % N) + N) % N * gap;
      caps.forEach(function (c) {
        var s = (c.i * gap + off) % LTOT, len = gap * .93, thick = gap * .5;
        var a = at(s - len / 2), b = at(s + len / 2), m = at(s);
        var pa = proj(a), pb = proj(b), pm = proj(m);
        var ang = Math.atan2(pb[1] - pa[1], pb[0] - pa[0]), t = thick * pm[2] * U, l = Math.max(t, Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) + t * .1);
        var u = s / LTOT, alpha = Math.min(1, u / .08) * Math.min(1, (1 - u) / .05);
        c.base = { x: pm[0], y: pm[1], a: ang, l: l, t: t, z: m[2], alpha: Math.max(0, alpha) };
      });
    }
    if (!down) h = p.active ? pick(p.x, p.y) : -1;
    if (h !== hover) { hover = h; document.body.classList.toggle('over', h >= 0); }
    var show = hover >= 0 ? hover : pinned;
    if (show !== lastHover) { setCaption(show); lastHover = show; }
    caps.forEach(function (c) {
      var want = (c.i === hover || c.i === pinned) ? 1 : 0, prev = c.lift;
      c.lift += (want - c.lift) * (reduce ? 1 : .16); if (Math.abs(want - c.lift) < .002) c.lift = want;
      if (c.lift !== prev) animating = true;
    });
    if (dirty || moving || animating) {
      var front = null;
      caps.forEach(function (c) {
        var b = c.base, L = c.lift, a = b.a;
        var flip = a > Math.PI / 2 || a < -Math.PI / 2, up = flip ? (a > 0 ? a - Math.PI : a + Math.PI) : a;
        var aa = up * (1 - L), k = 1 + L * .32;
        var t = b.t * k, l = Math.max(b.l * k, (b.l * (1 - L) + Math.max(b.l, b.t * 3.6) * L) * k);
        var z = b.z - L * .9, blur = Math.max(0, Math.min(6, (b.z - .55) * 2.1)) * (1 - L);
        c.geo = { x: b.x, y: b.y - L * b.t * .45, a: aa, l: l, t: t, z: z, alpha: Math.max(b.alpha, L), blur: blur, flip: false };
        if (b.alpha > .6 && (!front || b.z < front.base.z)) front = c;
      });
      G.clearRect(0, 0, W, H); LAY.forEach(function (l) { l.x.clearRect(0, 0, W, H); });
      var order = caps.slice().sort(function (a, b) { return b.geo.z - a.geo.z; }).filter(function (c) { return c.geo.alpha > .01 && c.geo.t > 1; });
      order.forEach(function (c) { var b = c.geo.blur; if (b > 1.2) { g = LAY[b > 3.2 ? 0 : 1].x; drawCap(c, false); } });
      G.imageSmoothingQuality = 'high'; LAY.forEach(function (l) { G.drawImage(l.cv, 0, 0, W, H); });
      g = G; order.forEach(function (c) { if (c.geo.blur <= 1.2) drawCap(c, true); });
      var shown = show >= 0 ? show : (front ? front.i : 0);
      if (shown !== frontIdx || dirty) { frontIdx = shown; idxEl.firstChild.textContent = String(shown + 1).padStart(2, '0'); }
      railDot.style.left = 'calc(' + (((cur % N) + N) % N / N * 100).toFixed(2) + '% - 7px * ' + (((cur % N) + N) % N / N).toFixed(3) + ')';
      lastCur = cur; dirty = false;
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['600 20px "Space Grotesk"', '700 40px Syne', 'italic 400 40px Fraunces']).then(function () { resize(); requestAnimationFrame(frame); });
})();
