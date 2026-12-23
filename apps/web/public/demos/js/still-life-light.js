// Still life, lit by you: five objects on a table, drawn and shaded in 2D. The pointer is the lamp on the wall
// behind them, so highlights slide across each object and the shadows swing round as you move. Click an object
// and it rocks (or hops) and settles. Nothing is drawn again until you move or click. Our own code and drawing.
(function () {
  var cv = document.getElementById('c'), g = cv.getContext('2d'), W, H, S, dpr;
  var OBJ = [
    { kind: 'cyl', x: .40, r: 52, h: 270, col: [200, 183, 156] },
    { kind: 'ball', x: .52, r: 86, col: [181, 69, 47] },
    { kind: 'cube', x: .645, r: 66, h: 132, col: [233, 227, 216] },
    { kind: 'cone', x: .755, r: 70, h: 196, col: [47, 59, 51] },
    { kind: 'ball', x: .845, r: 38, col: [217, 164, 65] },
  ];
  OBJ.forEach(function (o) { o.a = 0; o.v = 0; o.hop = 0; o.hv = 0; });
  // In another look, draw the room in that look's own colours (dark looks get a dark room) rather than
  // colour-inverting the finished picture, which turns the warm lamp into a dark blot.
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, al) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : al) + ')'; }
  var V = DEMO.v, dark = V && V.mode === 'dark';
  var ROOM = { wallTop: [207, 196, 180], wallLow: [221, 211, 197], tabTop: [191, 174, 151], tabLow: [168, 149, 124], glow: [255, 236, 200], shade: [40, 28, 18] };
  if (V) {
    var bg = hex(V.bg), fg = hex(V.fg), acc = hex(V.acc);
    ROOM.wallTop = mix(bg, fg, dark ? .04 : .06); ROOM.wallLow = mix(bg, fg, dark ? .08 : .02);
    ROOM.tabTop = mix(bg, fg, dark ? .16 : .2); ROOM.tabLow = mix(bg, fg, dark ? .1 : .3);
    ROOM.glow = dark ? mix(acc, [255, 255, 255], .5) : [255, 244, 225]; ROOM.shade = dark ? [0, 0, 0] : mix(fg, [0, 0, 0], .3);
    OBJ[1].col = acc; if (dark) { OBJ[3].col = mix(fg, [0, 0, 0], .15); OBJ[2].col = mix(bg, fg, .55); }
  }
  var lamp = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, lastMove = -1e9, running = false;

  function fit() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W / 1400, H / 820); if (W < 700) S = W / 900;
    if (!lastMove || lastMove < 0) { lamp.x = aim.x = W * .28; lamp.y = aim.y = H * .3; }
    draw();
  }
  function rgb(c, k) { k = k === undefined ? 1 : k; return 'rgb(' + Math.round(Math.min(255, c[0] * k)) + ',' + Math.round(Math.min(255, c[1] * k)) + ',' + Math.round(Math.min(255, c[2] * k)) + ')'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function baseY() { return H * (W < 700 ? .8 : .79); }
  function tableY() { return H * .6; }

  function shadow(o, bx, by, w, hgt) {
    var dx = bx - lamp.x, dy = by - lamp.y, ang = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
    var len = hgt * (0.7 + clamp(d / (W * .6), 0, 1.4)) * (dy > 0 ? 1 : .35);
    g.save(); g.translate(bx, by); g.scale(1, .36); g.rotate(ang);
    var gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, css(ROOM.shade, dark ? .55 : .38)); gr.addColorStop(1, css(ROOM.shade, 0));
    g.fillStyle = gr; g.beginPath(); g.ellipse(len * .45, 0, len * .55 + w * .3, w * .95, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = css(ROOM.shade, dark ? .5 : .35); g.beginPath(); g.ellipse(bx, by, w * 1.02, w * .22, 0, 0, Math.PI * 2); g.fill();
  }
  function lightDir(cx, cy) { var dx = lamp.x - cx, dy = lamp.y - cy, d = Math.hypot(dx, dy) || 1, k = clamp(d / 500, .25, 1); return { x: dx / d * k, y: dy / d * k }; }

  function drawObj(o) {
    var bx = W * o.x, by = baseY(), r = o.r * S, h = (o.h || o.r * 2) * S;
    if (W < 700) bx = W * (.12 + (o.x - .4) * 1.7);
    shadow(o, bx, by, r, h);
    g.save(); g.translate(bx, by - o.hop * S); g.rotate(o.a); g.translate(-bx, -by);
    if (o.kind === 'ball') {
      var cx = bx, cy = by - r, L = lightDir(cx, cy);
      var gr = g.createRadialGradient(cx + L.x * r * .5, cy + L.y * r * .5, r * .04, cx - L.x * r * .25, cy - L.y * r * .25, r * 1.3);
      gr.addColorStop(0, rgb(o.col, 1.55)); gr.addColorStop(.42, rgb(o.col, 1)); gr.addColorStop(.85, rgb(o.col, .5)); gr.addColorStop(1, rgb(o.col, .42));
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      var bounce = g.createRadialGradient(cx, by, 1, cx, by, r * .9); bounce.addColorStop(0, 'rgba(255,240,220,.18)'); bounce.addColorStop(1, 'rgba(255,240,220,0)');
      g.fillStyle = bounce; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    } else if (o.kind === 'cyl' || o.kind === 'cone') {
      var top = by - h, L2 = lightDir(bx, by - h / 2), t = clamp(.5 + L2.x * .38, .1, .9), e = r * .26;
      var lg = g.createLinearGradient(bx - r, 0, bx + r, 0);
      lg.addColorStop(0, rgb(o.col, .45)); lg.addColorStop(clamp(t - .25, .02, .98), rgb(o.col, .9)); lg.addColorStop(t, rgb(o.col, 1.4)); lg.addColorStop(clamp(t + .3, .02, .98), rgb(o.col, .78)); lg.addColorStop(1, rgb(o.col, .4));
      g.fillStyle = lg; g.beginPath();
      if (o.kind === 'cyl') { g.moveTo(bx - r, top); g.lineTo(bx - r, by); g.ellipse(bx, by, r, e, 0, Math.PI, 0, true); g.lineTo(bx + r, top); g.closePath(); g.fill();
        g.fillStyle = rgb(o.col, L2.y < -.2 ? 1.2 : .95); g.beginPath(); g.ellipse(bx, top, r, e, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = rgb(o.col, .35); g.beginPath(); g.ellipse(bx, top + e * .15, r * .78, e * .7, 0, 0, Math.PI * 2); g.fill(); }
      else { g.moveTo(bx, top); g.lineTo(bx - r, by); g.ellipse(bx, by, r, e, 0, Math.PI, 0, true); g.closePath(); g.fill(); }
    } else if (o.kind === 'cube') {
      var s = h, d = s * .34, x0 = bx - s * .58, y0 = by, L3 = lightDir(bx, by - s / 2);
      var front = .82 - Math.abs(L3.x) * .1 + (L3.y > 0 ? .08 : 0), side = .55 + L3.x * .42, topk = L3.y < -.1 ? 1.08 : .86;
      g.fillStyle = rgb(o.col, front); g.fillRect(x0, y0 - s, s, s);
      g.fillStyle = rgb(o.col, clamp(side, .32, 1.05)); g.beginPath(); g.moveTo(x0 + s, y0); g.lineTo(x0 + s + d, y0 - d * .6); g.lineTo(x0 + s + d, y0 - s - d * .6); g.lineTo(x0 + s, y0 - s); g.closePath(); g.fill();
      g.fillStyle = rgb(o.col, topk); g.beginPath(); g.moveTo(x0, y0 - s); g.lineTo(x0 + d, y0 - s - d * .6); g.lineTo(x0 + s + d, y0 - s - d * .6); g.lineTo(x0 + s, y0 - s); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0 - s); g.lineTo(x0 + s, y0 - s); g.lineTo(x0 + s + d, y0 - s - d * .6); g.stroke();
    }
    g.restore();
    o.box = { x: bx - r * 1.1, y: by - h - r * .4 - o.hop * S, w: r * 2.3 + (o.kind === 'cube' ? h * .3 : 0), h: h + r * .6 };
  }

  function draw() {
    var ty = tableY();
    var wall = g.createLinearGradient(0, 0, 0, ty); wall.addColorStop(0, css(ROOM.wallTop)); wall.addColorStop(1, css(ROOM.wallLow)); g.fillStyle = wall; g.fillRect(0, 0, W, ty);
    var glow = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, Math.max(W, H) * .55); glow.addColorStop(0, css(ROOM.glow, dark ? .32 : .55)); glow.addColorStop(1, css(ROOM.glow, 0));
    g.fillStyle = glow; g.fillRect(0, 0, W, ty);
    var tab = g.createLinearGradient(0, ty, 0, H); tab.addColorStop(0, css(ROOM.tabTop)); tab.addColorStop(1, css(ROOM.tabLow)); g.fillStyle = tab; g.fillRect(0, ty, W, H - ty);
    var pool = g.createRadialGradient(lamp.x, ty + (H - ty) * .45, 0, lamp.x, ty + (H - ty) * .45, W * .4); pool.addColorStop(0, css(ROOM.glow, dark ? .18 : .28)); pool.addColorStop(1, css(ROOM.glow, 0));
    g.save(); g.translate(0, ty); g.scale(1, .5); g.translate(0, -ty); g.fillStyle = pool; g.fillRect(0, ty, W, (H - ty) * 2); g.restore();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, ty, W, 1.5);
    // the lamp itself: a small warm point where the pointer is
    var lp = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 26); lp.addColorStop(0, 'rgba(255,250,235,.95)'); lp.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = lp; g.beginPath(); g.arc(lamp.x, lamp.y, 26, 0, Math.PI * 2); g.fill();
    OBJ.slice().sort(function (a, b) { return a.x - b.x; }).forEach(drawObj);
  }

  function tick() {
    var busy = false, now = performance.now();
    lamp.x += (aim.x - lamp.x) * .2; lamp.y += (aim.y - lamp.y) * .2;
    if (Math.abs(aim.x - lamp.x) + Math.abs(aim.y - lamp.y) > .3) busy = true;
    OBJ.forEach(function (o) {
      o.v += (-o.a * .09 - o.v * .07); o.a += o.v;
      o.hv -= .9; o.hop += o.hv; if (o.hop < 0) { o.hop = 0; o.hv = -o.hv * .45; if (o.hv < 1.2) o.hv = 0; }
      if (Math.abs(o.a) > .0008 || Math.abs(o.v) > .0008 || o.hop > 0 || o.hv) busy = true; else { o.a = 0; o.v = 0; }
    });
    draw();
    if (busy || now - lastMove < 150) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }

  cv.addEventListener('pointermove', function (e) {
    aim.x = e.clientX; aim.y = Math.min(e.clientY, tableY() - 6); lastMove = performance.now();
    if (DEMO.reduce) { lamp.x = aim.x; lamp.y = aim.y; draw(); return; }
    wake();
  });
  cv.addEventListener('pointerdown', function (e) {
    var hit = null;
    OBJ.forEach(function (o) { var b = o.box; if (b && e.clientX > b.x && e.clientX < b.x + b.w && e.clientY > b.y && e.clientY < b.y + b.h) hit = o; });
    if (e.pointerType !== 'mouse') { aim.x = e.clientX; aim.y = Math.min(e.clientY, tableY() - 6); lastMove = performance.now(); }
    if (hit && !DEMO.reduce) {
      if (hit.kind === 'ball') hit.hv = 11 + hit.r * .04; else hit.v += (e.clientX < hit.box.x + hit.box.w / 2 ? 1 : -1) * .05;
    }
    wake();
  });
  addEventListener('resize', fit);
  DEMO.fonts().then(fit); fit();
})();
