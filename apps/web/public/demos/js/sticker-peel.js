// Sticker peel: grab a sticker by its edge, peel it back with a real fold, lift it off and stick it somewhere new.
// Our own code and our own sticker art. The fold is a reflection across the line halfway between the grabbed edge point and the cursor.
(function () {
  var c = document.getElementById('c'), ctx = c.getContext('2d');
  var W = 0, H = 0, dpr = 1, S = 120;
  var probe = document.createElement('canvas').getContext('2d');
  var stickers = [], residues = [];
  var active = null; // { s, G:{x,y}, C:{x,y}, mode:'peel'|'lift'|'back', off:{x,y} }
  var lastInteract = -1e9, auto = null;
  var TAU = Math.PI * 2;

  // ---------- our own sticker art ----------
  function starPath(ro, ri, k) { var p = new Path2D(); for (var i = 0; i < k * 2; i++) { var r = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / k; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); return p; }
  function rr(p, x, y, w, h, r) { p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); }
  var DESIGNS = [
    { name: 'sun', fx: .70, fy: .26, rot: -.18, scale: 1.05,
      shape: function (s) { var p = new Path2D(); p.arc(0, 0, s * .5, 0, TAU); return p; },
      art: function (g, s) {
        var gr = g.createRadialGradient(-s * .15, -s * .2, s * .05, 0, 0, s * .55); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(1, '#f6a91b');
        g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2);
        g.fillStyle = '#2a1a08'; g.beginPath(); g.ellipse(-s * .15, -s * .07, s * .045, s * .07, 0, 0, TAU); g.ellipse(s * .15, -s * .07, s * .045, s * .07, 0, 0, TAU); g.fill();
        g.strokeStyle = '#2a1a08'; g.lineWidth = s * .045; g.lineCap = 'round'; g.beginPath(); g.arc(0, s * .04, s * .2, .25 * Math.PI, .75 * Math.PI); g.stroke();
        g.fillStyle = 'rgba(232,90,60,.55)'; g.beginPath(); g.ellipse(-s * .29, s * .1, s * .07, s * .045, 0, 0, TAU); g.ellipse(s * .29, s * .1, s * .07, s * .045, 0, 0, TAU); g.fill();
      } },
    { name: 'star', fx: .86, fy: .62, rot: .22, scale: 1,
      shape: function (s) { return starPath(s * .56, s * .3, 5); },
      art: function (g, s) {
        g.fillStyle = '#ff5c8a'; g.fillRect(-s, -s, s * 2, s * 2);
        g.fillStyle = '#ffd1df'; g.beginPath(); g.arc(-s * .12, -s * .16, s * .09, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.font = '800 ' + (s * .16) + 'px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IPSUM', 0, s * .06);
      } },
    { name: 'ghost', fx: .09, fy: .15, rot: -.1, scale: .95,
      shape: function (s) {
        var p = new Path2D(), w = s * .42, top = -s * .5, bot = s * .45; p.moveTo(-w, 0); p.arc(0, top + w, w, Math.PI, 0); p.lineTo(w, bot);
        var n = 4, step = (2 * w) / n; for (var i = 0; i < n; i++) { var x0 = w - i * step; p.quadraticCurveTo(x0 - step / 2, bot - (i % 2 ? -s * .07 : s * .1), x0 - step, bot); }
        p.closePath(); return p;
      },
      art: function (g, s) {
        var gr = g.createLinearGradient(0, -s * .5, 0, s * .5); gr.addColorStop(0, '#b9a6ff'); gr.addColorStop(1, '#7356f0'); g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2);
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * .13, -s * .12, s * .085, s * .11, 0, 0, TAU); g.ellipse(s * .13, -s * .12, s * .085, s * .11, 0, 0, TAU); g.fill();
        g.fillStyle = '#1b1240'; g.beginPath(); g.arc(-s * .11, -s * .1, s * .045, 0, TAU); g.arc(s * .15, -s * .1, s * .045, 0, TAU); g.fill();
        g.fillStyle = '#1b1240'; g.beginPath(); g.ellipse(0, s * .08, s * .05, s * .035, 0, 0, TAU); g.fill();
      } },
    { name: 'pill', fx: .3, fy: .82, rot: .08, scale: 1,
      shape: function (s) { var p = new Path2D(), w = s * 1.45, h = s * .5; rr(p, -w / 2, -h / 2, w, h, h / 2); return p; },
      art: function (g, s) {
        g.fillStyle = '#1f7a4d'; g.fillRect(-s, -s, s * 2, s * 2);
        g.fillStyle = '#d8ff5c'; g.font = '700 ' + (s * .19) + 'px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DOLOR ✦ SIT', 0, s * .01);
      } },
    { name: 'bolt', fx: .58, fy: .78, rot: -.25, scale: .9,
      shape: function (s) { var p = new Path2D(), u = s; [[.1, -.55], [-.32, .06], [-.04, .06], [-.16, .55], [.34, -.12], [.05, -.12], [.18, -.55]].forEach(function (q, i) { p[i ? 'lineTo' : 'moveTo'](q[0] * u, q[1] * u); }); p.closePath(); return p; },
      art: function (g, s) { var gr = g.createLinearGradient(-s * .3, -s * .5, s * .3, s * .5); gr.addColorStop(0, '#ff8a3d'); gr.addColorStop(1, '#e6361f'); g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-s * .02, -s * .5, s * .06, s * .5); } },
    { name: 'flower', fx: .9, fy: .14, rot: .3, scale: .85,
      shape: function (s) { var p = new Path2D(); for (var i = 0; i < 8; i++) { var a = i * TAU / 8; p.moveTo(Math.cos(a) * s * .3 + s * .2, Math.sin(a) * s * .3); p.arc(Math.cos(a) * s * .3, Math.sin(a) * s * .3, s * .2, 0, TAU); } p.moveTo(s * .3, 0); p.arc(0, 0, s * .3, 0, TAU); return p; },
      art: function (g, s) { g.fillStyle = '#4aa8ff'; g.fillRect(-s, -s, s * 2, s * 2); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(0, 0, s * .17, 0, TAU); g.fill(); g.fillStyle = '#f2b500'; for (var i = 0; i < 9; i++) { var a = i * TAU / 9; g.beginPath(); g.arc(Math.cos(a) * s * .08, Math.sin(a) * s * .08, s * .02, 0, TAU); g.fill(); } } },
  ];

  function build() {
    var size = Math.max(78, Math.min(190, Math.min(W, H) * .2));
    S = size;
    stickers.forEach(function (st) { st.x = st.fx * W; st.y = st.fy * H; });
    if (!stickers.length) DESIGNS.forEach(function (d) { stickers.push({ d: d, fx: d.fx, fy: d.fy, x: d.fx * W, y: d.fy * H, rot: d.rot, sc: 1, lift: 0 }); });
    stickers.forEach(function (st) {
      var s = S * st.d.scale; st.s = s; st.b = Math.max(4, s * .065);
      st.path = st.d.shape(s);
      // bounding radius and boundary samples (for snapping the grab to the edge)
      probe.setTransform(1, 0, 0, 1, 0, 0); probe.lineWidth = st.b * 2; probe.lineJoin = 'round';
      st.edge = []; var R = 0;
      for (var i = 0; i < 96; i++) {
        var a = i * TAU / 96, r = s * .05;
        while (r < s * 1.2 && inside(st, Math.cos(a) * r, Math.sin(a) * r)) r += 1.5;
        st.edge.push({ x: Math.cos(a) * r, y: Math.sin(a) * r }); if (r > R) R = r;
      }
      st.R = R;
      // front image
      var pad = st.b + 4, side = Math.ceil((R + pad) * 2), img = document.createElement('canvas');
      img.width = side * dpr; img.height = side * dpr; var g = img.getContext('2d'); g.scale(dpr, dpr); g.translate(side / 2, side / 2);
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(70,50,20,.14)'; g.lineWidth = st.b * 2 + 1.5; g.stroke(st.path);
      g.strokeStyle = '#fffdf8'; g.lineWidth = st.b * 2; g.stroke(st.path); g.fillStyle = '#fffdf8'; g.fill(st.path);
      g.save(); g.clip(st.path); st.d.art(g, s);
      var sh = g.createLinearGradient(-R, -R, R, R); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.42, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.28)'); sh.addColorStop(.58, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-R, -R, R * 2, R * 2);
      g.restore(); st.img = img; st.side = side;
    });
  }
  function inside(st, x, y) { return probe.isPointInPath(st.path, x, y) || probe.isPointInStroke(st.path, x, y); }
  function toLocal(st, x, y) { var dx = x - st.x, dy = y - st.y, co = Math.cos(-st.rot), si = Math.sin(-st.rot); return { x: (dx * co - dy * si) / st.sc, y: (dx * si + dy * co) / st.sc }; }
  function toWorld(st, x, y) { var co = Math.cos(st.rot), si = Math.sin(st.rot); x *= st.sc; y *= st.sc; return { x: st.x + x * co - y * si, y: st.y + x * si + y * co }; }
  function hit(x, y) {
    var order = stickers.slice().reverse();
    for (var i = 0; i < order.length; i++) { var st = order[i], l = toLocal(st, x, y); probe.lineWidth = st.b * 2; if (inside(st, l.x, l.y)) return st; }
    return null;
  }
  function nearestEdge(st, l) { var best = st.edge[0], bd = 1e9; st.edge.forEach(function (e) { var d = (e.x - l.x) * (e.x - l.x) + (e.y - l.y) * (e.y - l.y); if (d < bd) { bd = d; best = e; } }); return { x: best.x, y: best.y }; }

  // ---------- interaction ----------
  function begin(st, wx, wy) {
    stickers.splice(stickers.indexOf(st), 1); stickers.push(st); // bring to front
    var l = toLocal(st, wx, wy), G = nearestEdge(st, l);
    active = { s: st, G: G, C: { x: G.x, y: G.y }, mode: 'peel' };
    move(wx, wy);
  }
  function move(wx, wy) {
    if (!active) return; var st = active.s;
    if (active.mode === 'peel') {
      var l = toLocal(st, wx, wy); active.C.x = l.x; active.C.y = l.y;
      if (Math.hypot(l.x - active.G.x, l.y - active.G.y) > st.s * 1.15) liftOff(wx, wy);
    } else if (active.mode === 'lift') {
      var nx = wx - active.off.x, ny = wy - active.off.y;
      active.vx = nx - st.x; st.x = nx; st.y = ny;
    }
  }
  function liftOff(wx, wy) {
    var st = active.s;
    residues.push({ path: st.path, x: st.x, y: st.y, rot: st.rot, b: st.b, t: performance.now() });
    active.mode = 'lift';
    var gw = toWorld(st, active.G.x, active.G.y);
    // keep the grabbed edge under the cursor once the sticker is free
    st.x += wx - gw.x; st.y += wy - gw.y; active.off = { x: wx - st.x, y: wy - st.y }; active.vx = 0;
    gsap.fromTo(st, { sc: .92, lift: .4 }, { sc: 1.07, lift: 1, duration: .35, ease: 'back.out(2.2)' });
  }
  function release() {
    if (!active) return; var a = active, st = a.s;
    if (a.mode === 'peel') {
      a.mode = 'back';
      gsap.to(a.C, { x: a.G.x, y: a.G.y, duration: .55, ease: 'power3.out', onComplete: function () { if (active === a) active = null; } });
    } else if (a.mode === 'lift') {
      active = null;
      st.fx = st.x / W; st.fy = st.y / H;
      gsap.to(st, { sc: 1, lift: 0, rot: st.rot + (Math.random() - .5) * .2, duration: .45, ease: 'back.out(3)' });
    }
  }

  c.addEventListener('pointerdown', function (e) {
    lastInteract = performance.now(); stopAuto();
    var st = hit(e.clientX, e.clientY); if (!st) return;
    c.setPointerCapture(e.pointerId); begin(st, e.clientX, e.clientY); c.style.cursor = 'grabbing';
  });
  c.addEventListener('pointermove', function (e) {
    lastInteract = performance.now();
    if (active && !active.auto && active.mode !== 'back') move(e.clientX, e.clientY);
    else if (!active) c.style.cursor = hit(e.clientX, e.clientY) ? 'grab' : 'default';
  });
  function up() { if (active && !active.auto) { release(); c.style.cursor = 'default'; } }
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);

  // ---------- autoplay when nobody touches it (also what the small preview shows) ----------
  function stopAuto() { if (!auto) return; auto.tl.kill(); auto = null; if (active && active.auto) { active.auto = false; release(); } }
  function startAuto() {
    var st = stickers[Math.floor(Math.random() * stickers.length)];
    var e = st.edge[Math.floor(Math.random() * st.edge.length)], gw = toWorld(st, e.x, e.y);
    var dir = Math.atan2(gw.y - st.y, gw.x - st.x), p = { x: gw.x, y: gw.y };
    begin(st, gw.x, gw.y); active.auto = true;
    var tl = gsap.timeline({ onUpdate: function () { if (active && active.auto) move(p.x, p.y); } });
    var full = Math.random() < .55;
    var peelTo = { x: gw.x - Math.cos(dir) * st.s * .75, y: gw.y - Math.sin(dir) * st.s * .75 };
    tl.to(p, { x: peelTo.x, y: peelTo.y, duration: .9, ease: 'power2.inOut' });
    if (full) {
      var tx, ty, tries = 0;
      do { tx = W * (.08 + Math.random() * .84); ty = H * (.12 + Math.random() * .76); tries++; } while (tries < 40 && tx < W * .8 && ty > H * .17 && ty < H * .83);
      tl.to(p, { x: gw.x - Math.cos(dir) * st.s * 1.5, y: gw.y - Math.sin(dir) * st.s * 1.5, duration: .35, ease: 'power1.in' })
        .to(p, { x: tx, y: ty, duration: 1.1, ease: 'power3.inOut' });
    } else tl.to({}, { duration: .35 });
    tl.call(function () { if (active && active.auto) { active.auto = false; release(); } auto = null; lastInteract = performance.now() - 1400; });
    auto = { tl: tl };
  }

  // ---------- drawing ----------
  function halfPlane(P, n, sign, L) { var px = -n.y, py = n.x, p = new Path2D(); p.moveTo(P.x + px * L, P.y + py * L); p.lineTo(P.x + px * L + sign * n.x * L, P.y + py * L + sign * n.y * L); p.lineTo(P.x - px * L + sign * n.x * L, P.y - py * L + sign * n.y * L); p.lineTo(P.x - px * L, P.y - py * L); p.closePath(); return p; }
  function drawImg(st) { ctx.drawImage(st.img, -st.side / 2, -st.side / 2, st.side, st.side); }
  function setShadow(blur, ox, oy, a) { ctx.shadowColor = 'rgba(48,30,8,' + a + ')'; ctx.shadowBlur = blur * dpr; ctx.shadowOffsetX = ox * dpr; ctx.shadowOffsetY = oy * dpr; }
  function noShadow() { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; }

  function drawPeel(st, a) {
    var G = a.G, C = a.C, dx = C.x - G.x, dy = C.y - G.y, len = Math.hypot(dx, dy);
    if (len < .5) { setShadow(5, 0, 2, .2); drawImg(st); noShadow(); return; }
    var n = { x: dx / len, y: dy / len }, P = { x: (G.x + C.x) / 2, y: (G.y + C.y) / 2 }, L = st.R * 4 + len;
    // 1. the part still stuck down
    ctx.save(); ctx.clip(halfPlane(P, n, 1, L)); setShadow(5, 0, 2, .2); drawImg(st); noShadow();
    // the curl casts a soft shadow onto the face, right at the fold
    ctx.save(); ctx.clip(st.path); var sg = ctx.createLinearGradient(P.x, P.y, P.x + n.x * st.s * .22, P.y + n.y * st.s * .22);
    sg.addColorStop(0, 'rgba(30,18,4,' + Math.min(.32, len / st.s * .5) + ')'); sg.addColorStop(1, 'rgba(30,18,4,0)'); ctx.fillStyle = sg; ctx.fillRect(-L, -L, L * 2, L * 2); ctx.restore();
    ctx.restore();
    // 2. the flap: the folded part, mirrored across the fold line, showing the sticker's back
    var d = 2 * (P.x * n.x + P.y * n.y);
    ctx.save(); ctx.transform(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.y, 1 - 2 * n.y * n.y, d * n.x, d * n.y);
    ctx.clip(halfPlane(P, n, -1, L));
    ctx.lineJoin = 'round'; ctx.fillStyle = ctx.strokeStyle = '#f3efe6'; ctx.lineWidth = st.b * 2;
    setShadow(14 + len * .06, 3, 7 + len * .03, .3); ctx.stroke(st.path); noShadow(); ctx.fill(st.path);
    var gg = ctx.createLinearGradient(P.x, P.y, G.x, G.y);
    gg.addColorStop(0, '#d9d1c1'); gg.addColorStop(.07, '#fffefa'); gg.addColorStop(.35, '#f1ece2'); gg.addColorStop(1, '#cfc6b4');
    ctx.save(); ctx.clip(st.path); ctx.fillStyle = gg; ctx.fillRect(-L, -L, L * 2, L * 2); ctx.restore();
    ctx.restore();
  }

  function frame(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // faint marks where a sticker used to be
    for (var i = residues.length - 1; i >= 0; i--) {
      var r = residues[i], age = (now - r.t) / 3500; if (age > 1) { residues.splice(i, 1); continue; }
      ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.rot); ctx.lineJoin = 'round'; ctx.globalAlpha = (1 - age) * .55;
      ctx.fillStyle = ctx.strokeStyle = 'rgba(120,96,60,.12)'; ctx.lineWidth = r.b * 2; ctx.stroke(r.path); ctx.fill(r.path); ctx.restore();
    }
    stickers.forEach(function (st) {
      var tiltTo = (active && active.mode === 'lift' && active.s === st) ? Math.max(-.35, Math.min(.35, (active.vx || 0) * .02)) : 0;
      st.tilt = (st.tilt || 0) + (tiltTo - (st.tilt || 0)) * .12; if (active && active.s === st && active.vx) active.vx *= .8;
      ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(st.rot + st.tilt); ctx.scale(st.sc, st.sc);
      if (active && active.s === st && active.mode !== 'lift') drawPeel(st, active);
      else { var l = st.lift || 0; setShadow(5 + l * 30, l * 6, 2 + l * 22, .2 + l * .1); drawImg(st); noShadow(); }
      ctx.restore();
    });
    if (!active && !auto && now - lastInteract > 2600) startAuto();
    requestAnimationFrame(frame);
  }

  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, ctx); build(); }
  addEventListener('resize', resize);
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    resize(); lastInteract = performance.now() - (DEMO.reduce ? -1e9 : 1200);
    if (DEMO.reduce) lastInteract = Infinity;
    requestAnimationFrame(frame);
  });
})();
