// Hero, from the library's "Still life, lit by you": a table at dusk, drawn and shaded in code. The pointer is the
// lamp on the wall, so highlights slide across each thing and the shadows swing round as you move. Tap a thing and
// it rocks (the loaf and the fig hop) and settles. Nothing is drawn again until you move or tap.
(function () {
  var hero = document.querySelector('.hero'), cv = document.getElementById('still'), g = cv.getContext('2d');
  var W = 0, H = 0, phone = false;
  var OBJ = [
    { kind: 'cyl', name: 'jug', x: .52, r: 50, h: 230, col: [214, 200, 176] },
    { kind: 'ball', name: 'loaf', x: .63, r: 86, col: [178, 112, 58] },
    { kind: 'cube', name: 'butter', x: .745, r: 60, h: 92, col: [240, 214, 140] },
    { kind: 'candle', name: 'candle', x: .83, r: 15, h: 170, col: [244, 236, 220] },
    { kind: 'ball', name: 'fig', x: .9, r: 36, col: [96, 46, 74] },
  ];
  OBJ.forEach(function (o) { o.a = 0; o.v = 0; o.hop = 0; o.hv = 0; });
  var ROOM = { wallTop: [196, 176, 150], wallLow: [214, 198, 176], tabTop: [150, 104, 70], tabLow: [112, 74, 48], glow: [255, 230, 186], shade: [40, 22, 10] };
  var lamp = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, moved = false, lastMove = -1e9, running = false;

  function css(c, al) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : al) + ')'; }
  function rgb(c, k) { k = k === undefined ? 1 : k; return 'rgb(' + Math.round(Math.min(255, c[0] * k)) + ',' + Math.round(Math.min(255, c[1] * k)) + ',' + Math.round(Math.min(255, c[2] * k)) + ')'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function baseY() { return phone ? H - 56 : H * .9; }
  function tableY() { return phone ? H - 150 : H * .75; }
  function objX(o) { return phone ? W * (.1 + (o.x - .52) / .38 * .8) : W * o.x; }

  function fit() {
    W = cv.clientWidth; H = cv.clientHeight; phone = W < 760;
    S.fit(cv, g);
    Sc = phone ? Math.min(W / 760, 1) : Math.min(W / 1440, H / 820) * 1.05;
    if (!moved) { lamp.x = aim.x = phone ? W * .7 : W * .7; lamp.y = aim.y = phone ? tableY() - 110 : H * .22; }
    draw();
  }
  var Sc = 1;

  function shadow(bx, by, w, hgt) {
    var dx = bx - lamp.x, dy = by - lamp.y, ang = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
    var len = hgt * (0.7 + clamp(d / (W * .6), 0, 1.4)) * (dy > 0 ? 1 : .35);
    g.save(); g.translate(bx, by); g.scale(1, .36); g.rotate(ang);
    var gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, css(ROOM.shade, .42)); gr.addColorStop(1, css(ROOM.shade, 0));
    g.fillStyle = gr; g.beginPath(); g.ellipse(len * .45, 0, len * .55 + w * .3, w * .95, 0, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = css(ROOM.shade, .38); g.beginPath(); g.ellipse(bx, by, w * 1.02, w * .22, 0, 0, Math.PI * 2); g.fill();
  }
  function lightDir(cx, cy) { var dx = lamp.x - cx, dy = lamp.y - cy, d = Math.hypot(dx, dy) || 1, k = clamp(d / 500, .25, 1); return { x: dx / d * k, y: dy / d * k }; }
  function cylBody(bx, by, r, h, col) {
    var top = by - h, L = lightDir(bx, by - h / 2), t = clamp(.5 + L.x * .38, .1, .9), e = r * .26;
    var lg = g.createLinearGradient(bx - r, 0, bx + r, 0);
    lg.addColorStop(0, rgb(col, .45)); lg.addColorStop(clamp(t - .25, .02, .98), rgb(col, .9)); lg.addColorStop(t, rgb(col, 1.35)); lg.addColorStop(clamp(t + .3, .02, .98), rgb(col, .78)); lg.addColorStop(1, rgb(col, .4));
    g.fillStyle = lg; g.beginPath(); g.moveTo(bx - r, top); g.lineTo(bx - r, by); g.ellipse(bx, by, r, e, 0, Math.PI, 0, true); g.lineTo(bx + r, top); g.closePath(); g.fill();
    g.fillStyle = rgb(col, L.y < -.2 ? 1.15 : .95); g.beginPath(); g.ellipse(bx, top, r, e, 0, 0, Math.PI * 2); g.fill();
    return { top: top, e: e, L: L };
  }

  function drawObj(o) {
    var bx = objX(o), by = baseY(), r = o.r * Sc, h = (o.h || o.r * 2) * Sc;
    shadow(bx, by, o.kind === 'candle' ? r * 2 : r, h);
    g.save(); g.translate(bx, by - o.hop * Sc); g.rotate(o.a); g.translate(-bx, -by);
    if (o.kind === 'ball') {
      var cx = bx, cy = by - r * (o.name === 'loaf' ? .82 : 1), L = lightDir(cx, cy), ry = o.name === 'loaf' ? r * .82 : r;
      var gr = g.createRadialGradient(cx + L.x * r * .5, cy + L.y * ry * .5, r * .04, cx - L.x * r * .25, cy - L.y * ry * .25, r * 1.3);
      gr.addColorStop(0, rgb(o.col, 1.5)); gr.addColorStop(.42, rgb(o.col, 1)); gr.addColorStop(.85, rgb(o.col, .52)); gr.addColorStop(1, rgb(o.col, .42));
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, r, ry, 0, 0, Math.PI * 2); g.fill();
      if (o.name === 'loaf') {
        // the baker's score: three pale cuts across the crust
        g.strokeStyle = 'rgba(255,232,190,.55)'; g.lineWidth = Math.max(2, r * .07); g.lineCap = 'round';
        for (var k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(cx - r * .5 + k * r * .12, cy - ry * .55 + k * r * .3); g.quadraticCurveTo(cx + k * r * .1, cy - ry * .7 + k * r * .3, cx + r * .5 + k * r * .12, cy - ry * .45 + k * r * .3); g.stroke(); }
        g.fillStyle = 'rgba(255,240,215,.18)'; for (var d = 0; d < 26; d++) { var a = d * 2.4, rr = r * (.2 + (d * 37 % 70) / 100); g.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .7, 1.6, 1.6); }
      } else {
        g.strokeStyle = 'rgba(70,60,30,.9)'; g.lineWidth = Math.max(2, r * .1); g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx, cy - r * .92); g.quadraticCurveTo(cx + r * .1, cy - r * 1.25, cx + r * .32, cy - r * 1.3); g.stroke();
      }
    } else if (o.kind === 'cyl') {
      var j = cylBody(bx, by, r, h, o.col);
      g.fillStyle = 'rgba(60,40,20,.35)'; g.beginPath(); g.ellipse(bx, j.top + j.e * .15, r * .8, j.e * .7, 0, 0, Math.PI * 2); g.fill();
      // a handle and a lip, so it reads as a jug
      g.strokeStyle = rgb(o.col, .7); g.lineWidth = Math.max(4, r * .16); g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx + r * .96, j.top + h * .18); g.bezierCurveTo(bx + r * 1.7, j.top + h * .2, bx + r * 1.7, j.top + h * .62, bx + r * .96, j.top + h * .66); g.stroke();
      g.fillStyle = rgb(o.col, 1.1); g.beginPath(); g.moveTo(bx - r * .9, j.top - j.e * .2); g.lineTo(bx - r * 1.3, j.top - j.e * 1.4); g.lineTo(bx - r * .5, j.top - j.e * .6); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(80,50,30,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx - r, j.top + h * .36); g.ellipse(bx, j.top + h * .36, r, j.e, 0, Math.PI, 0, true); g.stroke();
    } else if (o.kind === 'candle') {
      var holder = cylBody(bx, by, r * 2.3, r * .9, [150, 120, 86]);
      var c = cylBody(bx, holder.top, r, h - r, o.col);
      // the flame: a warm second light that flickers only while you interact
      var fl = 1 + Math.sin(S.time() * .02) * .08 + Math.sin(S.time() * .053) * .05, fy = c.top - r * 1.6;
      var fg = g.createRadialGradient(bx, fy, 0, bx, fy, r * 9 * fl); fg.addColorStop(0, 'rgba(255,214,140,.5)'); fg.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = fg; g.beginPath(); g.arc(bx, fy, r * 9 * fl, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(bx, fy - r * 1.6 * fl); g.quadraticCurveTo(bx + r * .7, fy, bx, fy + r * .8); g.quadraticCurveTo(bx - r * .7, fy, bx, fy - r * 1.6 * fl); g.fill();
      g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(bx, fy + r * .1, r * .22, r * .5, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx, c.top); g.lineTo(bx, fy + r * .6); g.stroke();
    } else if (o.kind === 'cube') {
      var s = h, dd = s * .5, x0 = bx - s * .7, y0 = by, w = s * 1.4, L3 = lightDir(bx, by - s / 2);
      var front = .82 - Math.abs(L3.x) * .1 + (L3.y > 0 ? .08 : 0), side = .55 + L3.x * .42, topk = L3.y < -.1 ? 1.08 : .9;
      // a wooden board under the butter
      g.fillStyle = 'rgb(122,84,52)'; g.beginPath(); g.ellipse(bx + dd * .3, y0, w * .95, w * .2, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = rgb(o.col, front); g.fillRect(x0, y0 - s * .6, w, s * .6);
      g.fillStyle = rgb(o.col, clamp(side, .32, 1.05)); g.beginPath(); g.moveTo(x0 + w, y0); g.lineTo(x0 + w + dd, y0 - dd * .6); g.lineTo(x0 + w + dd, y0 - s * .6 - dd * .6); g.lineTo(x0 + w, y0 - s * .6); g.closePath(); g.fill();
      g.fillStyle = rgb(o.col, topk); g.beginPath(); g.moveTo(x0, y0 - s * .6); g.lineTo(x0 + dd, y0 - s * .6 - dd * .6); g.lineTo(x0 + w + dd, y0 - s * .6 - dd * .6); g.lineTo(x0 + w, y0 - s * .6); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y0 - s * .6); g.lineTo(x0 + w, y0 - s * .6); g.lineTo(x0 + w + dd, y0 - s * .6 - dd * .6); g.stroke();
      g.strokeStyle = 'rgba(150,110,40,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + w * .3 + dd * .3, y0 - s * .6 - dd * .2); g.quadraticCurveTo(x0 + w * .55, y0 - s * .6 - dd * .45, x0 + w * .85, y0 - s * .6 - dd * .25); g.stroke();
    }
    g.restore();
    var bw = o.kind === 'cube' ? h * 2 : o.kind === 'candle' ? r * 5 : r * 2.4;
    o.box = { x: bx - bw / 2, y: by - h - r - o.hop * Sc, w: bw + (o.kind === 'cyl' ? r : 0), h: h + r * 1.2 };
  }

  function draw() {
    var ty = tableY();
    var wall = g.createLinearGradient(0, 0, 0, ty); wall.addColorStop(0, css(ROOM.wallTop)); wall.addColorStop(1, css(ROOM.wallLow)); g.fillStyle = wall; g.fillRect(0, 0, W, ty);
    var glow = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, Math.max(W, H) * .55); glow.addColorStop(0, css(ROOM.glow, .6)); glow.addColorStop(1, css(ROOM.glow, 0));
    g.fillStyle = glow; g.fillRect(0, 0, W, ty);
    // a wainscot line and a shelf on the wall, so it reads as a dining room
    g.fillStyle = 'rgba(80,50,30,.12)'; g.fillRect(phone ? 0 : W * .46, ty - (phone ? 40 : H * .1), W, 2);
    var tab = g.createLinearGradient(0, ty, 0, H); tab.addColorStop(0, css(ROOM.tabTop)); tab.addColorStop(1, css(ROOM.tabLow)); g.fillStyle = tab; g.fillRect(0, ty, W, H - ty);
    // linen runner down the table
    g.fillStyle = 'rgba(246,239,227,.82)'; g.beginPath(); g.moveTo(W * (phone ? .02 : .44), ty); g.lineTo(W * .98, ty); g.lineTo(W * 1.02, H); g.lineTo(W * (phone ? -.02 : .38), H); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(163,70,31,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * (phone ? .04 : .455), ty + 6); g.lineTo(W * (phone ? 0 : .395), H); g.stroke();
    var pool = g.createRadialGradient(lamp.x, ty + (H - ty) * .45, 0, lamp.x, ty + (H - ty) * .45, W * .4); pool.addColorStop(0, css(ROOM.glow, .3)); pool.addColorStop(1, css(ROOM.glow, 0));
    g.save(); g.translate(0, ty); g.scale(1, .5); g.translate(0, -ty); g.fillStyle = pool; g.fillRect(0, ty, W, (H - ty) * 2); g.restore();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, ty, W, 1.5);
    var lp = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 28); lp.addColorStop(0, 'rgba(255,250,235,.95)'); lp.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = lp; g.beginPath(); g.arc(lamp.x, lamp.y, 28, 0, Math.PI * 2); g.fill();
    OBJ.forEach(drawObj);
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
    if ((busy || now - lastMove < 300 || S.input.rate > 0.01) && S.inView(hero)) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
  function local(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  hero.addEventListener('pointermove', function (e) {
    var p = local(e); aim.x = p.x; aim.y = Math.min(p.y, tableY() - 6); moved = true; lastMove = performance.now();
    if (S.reduce) { lamp.x = aim.x; lamp.y = aim.y; draw(); return; }
    wake();
  });
  hero.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button')) return;
    var p = local(e), hit = null;
    OBJ.forEach(function (o) { var b = o.box; if (b && p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) hit = o; });
    if (e.pointerType !== 'mouse') { aim.x = p.x; aim.y = Math.min(p.y, tableY() - 6); moved = true; lastMove = performance.now(); }
    if (hit && !S.reduce) { if (hit.kind === 'ball') hit.hv = 10 + hit.r * .04; else hit.v += (p.x < hit.box.x + hit.box.w / 2 ? 1 : -1) * .05; }
    if (S.reduce) { lamp.x = aim.x; lamp.y = aim.y; draw(); return; }
    wake();
  });
  addEventListener('resize', fit);
  fit();
})();
