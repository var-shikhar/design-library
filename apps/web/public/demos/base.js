// Shared helpers for the Premium demos. Our own code; no data leaves the page.
window.DEMO = (function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointer = { x: innerWidth / 2, y: innerHeight / 2, sx: innerWidth / 2, sy: innerHeight / 2, vx: 0, vy: 0, active: false };
  // Pieces react only to real input. "last" is when the person last moved, clicked, scrolled, touched or typed;
  // "time" is a clock that runs only while they do (and eases to a stop a moment after), so any ambient motion
  // (shader flow, drifting particles) holds still when nobody interacts. Nothing plays by itself.
  var input = { last: -1e9, time: 0, rate: 0 };
  function touched() { input.last = performance.now(); }
  addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; touched(); }, { passive: true });
  addEventListener('pointerleave', function () { pointer.active = false; });
  ['pointerdown', 'wheel', 'touchstart', 'touchmove', 'keydown'].forEach(function (ev) { addEventListener(ev, touched, { passive: true }); });
  var lastT = performance.now();
  function tick(t) {
    var dt = Math.min(50, t - lastT); lastT = t;
    input.rate += ((t - input.last < 1200 ? 1 : 0) - input.rate) * 0.06;
    if (input.rate < 0.002) input.rate = 0;
    input.time += dt * input.rate;
    var nx = pointer.sx + (pointer.x - pointer.sx) * 0.12, ny = pointer.sy + (pointer.y - pointer.sy) * 0.12;
    pointer.vx = nx - pointer.sx; pointer.vy = ny - pointer.sy; pointer.sx = nx; pointer.sy = ny;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  // ms of "someone is interacting" time, for ambient motion; and how long since the last input.
  function time() { return input.time; }
  function idleFor() { return performance.now() - input.last; }
  function fitCanvas(c, ctx2d) {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
    if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    return dpr;
  }
  // Points sampled from text drawn on a hidden canvas: the shape for particles and dot grids.
  function textPoints(text, w, h, step, font) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var size = h * 0.62; g.font = font.replace('{s}', size + 'px');
    while (g.measureText(text).width > w * 0.9 && size > 10) { size *= 0.94; g.font = font.replace('{s}', size + 'px'); }
    g.fillText(text, w / 2, h / 2);
    var d = g.getImageData(0, 0, w, h).data, pts = [];
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x, y]);
    return pts;
  }
  return { reduce: reduce, pointer: pointer, input: input, time: time, idleFor: idleFor, fitCanvas: fitCanvas, textPoints: textPoints };
})();
// A tiny WebGL helper: one full-screen quad and a fragment shader, plus textures drawn on 2D canvases.
window.GLQ = function (canvas, fragSrc) {
  var gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: false });
  if (!gl) return null;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 vUv;' + fragSrc));
  gl.linkProgram(p); gl.useProgram(p);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var units = 0;
  return {
    gl: gl,
    u: function (name) { return gl.getUniformLocation(p, name); },
    texture: function (name, source) {
      var unit = units++, t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(gl.getUniformLocation(p, name), unit);
      return function update(src) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src || source); };
    },
    draw: function () { gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 6); },
  };
};
// A smooth "virtual scroll" for pieces that live in a fixed frame: wheel, touch drag and arrow keys move a
// target and the value eases toward it. It never scrolls by itself.
window.DEMO.vscroll = function (opts) {
  opts = opts || {};
  var s = { target: 0, cur: 0, v: 0, max: opts.max || 1, loop: !!opts.loop, last: -1e9, dir: 1, speed: opts.speed || .12 };
  function clampT() { if (s.loop) return; s.target = Math.max(0, Math.min(s.max, s.target)); }
  function touched() { s.last = performance.now(); }
  addEventListener('wheel', function (e) { touched(); s.target += e.deltaY * (opts.wheel || .0012) * s.max; clampT(); }, { passive: true });
  var ty = null;
  addEventListener('touchstart', function (e) { touched(); ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', function (e) { if (ty == null) return; touched(); var y = e.touches[0].clientY; s.target += (ty - y) * (opts.touch || .003) * s.max; ty = y; clampT(); }, { passive: true });
  addEventListener('touchend', function () { ty = null; });
  addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === ' ') { touched(); s.target += s.max * .08; clampT(); } if (e.key === 'ArrowUp') { touched(); s.target -= s.max * .08; clampT(); } });
  var lastT = performance.now();
  function tick(t) {
    var dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    var prev = s.cur; s.cur += (s.target - s.cur) * (opts.ease || .085); s.v = s.cur - prev;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  s.progress = function () { return s.loop ? s.cur : s.cur / s.max; };
  return s;
};
// Canvas text only uses a web font once the font has loaded, so pieces that draw text wait for these.
window.DEMO.fonts = function (list) {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all((list || ['700 40px Syne', '800 40px Syne', '400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '500 12px "Space Grotesk"', '400 40px Fraunces', '500 20px "Inter Tight"']).map(function (f) { return document.fonts.load(f).catch(function () {}); }));
};
// Variants: ?v=1..6 re-dresses a piece as a different kind of site, with its own brand, words, typeface, palette,
// light or dark mode and pace. The effect's code stays the same; the look and the copy change.
window.DEMO.THEMES = [
  null,
  { id: 'noir', name: 'Noir', kind: 'Motion studio', mode: 'dark', bg: '#0c0c0d', fg: '#f1eee8', acc: '#d4ff3a', muted: '#8a877f', font: 'Syne', hue: 0, sat: .9, pace: 1.15, brand: 'Nocturne — Studio', words: ['Noir', 'Nocturne'], h1: 'Made for<br><em>the night shift.</em>' },
  { id: 'atelier', name: 'Atelier', kind: 'Architecture practice', mode: 'light', bg: '#f3ede2', fg: '#1f1a14', acc: '#b0472c', muted: '#8a7f70', font: 'Fraunces', hue: -18, sat: .7, pace: .8, brand: 'Atelier Lorem', words: ['Atelier', 'Lumen'], h1: 'Spaces with a<br><em>quiet pulse.</em>' },
  { id: 'ledger', name: 'Ledger', kind: 'Fintech product', mode: 'light', bg: '#f4f6fb', fg: '#0e1a2b', acc: '#3355ff', muted: '#6b7a90', font: 'Inter Tight', hue: 200, sat: 1.1, pace: 1, brand: 'Ipsum Pay', words: ['Ledger', 'Ipsum'], h1: 'Money that<br><em>moves with you.</em>' },
  { id: 'maison', name: 'Maison', kind: 'Fashion label', mode: 'light', bg: '#f4e4de', fg: '#2a1512', acc: '#e0412b', muted: '#9a7d74', font: 'Instrument Serif', hue: 320, sat: .9, pace: .9, brand: 'Maison Dolor', words: ['Maison', 'Couture'], h1: 'Dressed in<br><em>motion.</em>' },
  { id: 'velo', name: 'Velo', kind: 'Sports brand', mode: 'dark', bg: '#0f1712', fg: '#eaf5e8', acc: '#ff5b1f', muted: '#7f8f84', font: 'Syne', hue: 95, sat: 1.25, pace: 1.35, brand: 'Velo Sit', words: ['Velo', 'Sprint'], h1: 'Faster than<br><em>the scroll.</em>' },
  { id: 'rituals', name: 'Rituals', kind: 'Wellness brand', mode: 'light', bg: '#e7eee5', fg: '#1d2a22', acc: '#4f8a5b', muted: '#748577', font: 'Fraunces', hue: 115, sat: .6, pace: .7, brand: 'Amet Rituals', words: ['Amet', 'Rituals'], h1: 'Slow down,<br><em>breathe in.</em>' },
];
(function () {
  var m = /[?&]v=(\d+)/.exec(location.search), t = m ? DEMO.THEMES[+m[1]] : null;
  DEMO.v = t || null;
  DEMO.word = function (fallback, i) {
    if (!t) return fallback; var w = t.words[i || 0] || t.words[0];
    return fallback === fallback.toUpperCase() ? w.toUpperCase() : w;
  };
  DEMO.col = function (key, fallback) { return t && t[key] ? t[key] : fallback; };
  DEMO.pace = t ? t.pace : 1;
  if (!t) return;
  var tone = document.body.getAttribute('data-tone') || 'dark';
  var flip = tone !== t.mode ? 'invert(1) hue-rotate(180deg) ' : '';
  var filter = (flip + 'hue-rotate(' + t.hue + 'deg) saturate(' + t.sat + ')').trim();
  var r = document.documentElement.style;
  r.setProperty('--v-bg', t.bg); r.setProperty('--v-fg', t.fg); r.setProperty('--v-acc', t.acc); r.setProperty('--v-muted', t.muted);
  var own = document.body.hasAttribute('data-v-ownbg');
  var css = (own ? '' : 'body{background:' + t.bg + '!important;color:' + t.fg + '!important}.paper,.frame{background:' + t.bg + '!important}') +
    '.chrome{color:' + t.muted + '!important;mix-blend-mode:normal!important}' +
    'h1,h2,.w,#big{font-family:"' + t.font + '",serif!important}' +
    'h1 em,h2 em,.lede em,.hero em{color:' + t.acc + '!important}' +
    '.lede,.cap,.hero p,.hero h1,.hero .eyebrow,.title,.title small,.hud,.meta p,.info p,.info h1,.head p,.head h1,.side,.k,#intro p,#intro h1,.top h1,.top span,.top b,.t h1,.foot,#idx,#pct,.ui .logo,.ui .hud,.ui .hud span{color:inherit!important}' +
    'canvas,.tint{filter:' + filter + '}' +
    '[data-v-keep] canvas,canvas[data-v-keep]{filter:none}.card h2 em,.panel h2 em,[data-v-ownbg] h1 em{color:inherit!important}';
  var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  [].forEach.call(document.querySelectorAll('[data-v="brand"]'), function (el) { el.textContent = t.brand; });
  [].forEach.call(document.querySelectorAll('[data-v="h1"]'), function (el) { el.innerHTML = t.h1; });
  [].forEach.call(document.querySelectorAll('[data-v="kind"]'), function (el) { el.textContent = t.kind; });
})();
// A small hint of the one gesture that moves the piece (from data-hint on <body>). It fades out at the first
// real interaction; nothing on the page moves until then.
(function () {
  var text = document.body && document.body.getAttribute('data-hint');
  if (!text) return;
  var el = document.createElement('div'); el.className = 'demo-hint'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><span></span>'; el.querySelector('span').textContent = text;
  document.body.appendChild(el);
  var gone = false;
  function hide() { if (gone) return; gone = true; el.classList.add('is-gone'); setTimeout(function () { el.remove(); }, 900); }
  ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, hide, { passive: true, once: true }); });
  var moved = 0; addEventListener('pointermove', function (e) { moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (moved > 260) hide(); }, { passive: true });
})();
// Where the idea came from, from data-credit-* on <body>: the site to see it in real action, and the reel it was
// shown in. Plain links in the same tab (the page has no pop-ups); nothing is loaded from those sites.
(function () {
  var b = document.body; if (!b) return;
  var site = b.getAttribute('data-credit-site'), url = b.getAttribute('data-credit-url'), reel = b.getAttribute('data-credit-reel'), by = b.getAttribute('data-credit-by');
  if (!site && !reel) return;
  var el = document.createElement('div'); el.className = 'demo-credit';
  function link(href, text) { var a = document.createElement('a'); a.href = href; a.rel = 'noopener noreferrer'; a.textContent = text; return a; }
  el.appendChild(document.createTextNode('Idea from '));
  if (site && url) el.appendChild(link(url, site + ' ↗')); else el.appendChild(document.createTextNode(site || 'a reel'));
  if (reel) { el.appendChild(document.createTextNode(' · ')); el.appendChild(link(reel, 'reel' + (by ? ' by @' + by : '') + ' ↗')); }
  b.appendChild(el);
})();
