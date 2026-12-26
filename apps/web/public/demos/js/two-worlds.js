// Two worlds: a made-up tea and ceramics shop with one small switch in its header, "Hours: Day / Night". Flip it
// and the whole page changes world at once: ink tendrils grow out from the switch along the header, over the arch
// of the hero picture and around every product frame, leaves opening as the stems pass; the palette sinks from
// crisp white and sage into deep indigo and warm amber; the geometric wordmark gives way to a hand-lettered italic
// that draws itself; the drawn pots catch a moon glow while the sun sets and the moon rises in the hero; and every
// line of copy swaps to its night twin (same facts, softer words). Flip back and the tendrils retract along the
// same paths. Our own code, words and drawings; nothing moves until you flip the switch, press a key or point.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  var sw = document.getElementById('sw'), vines = document.getElementById('vines'), body = document.body;
  var markDay = document.getElementById('markDay'), markText = document.getElementById('markText'), swash = document.getElementById('swash');
  var hero = document.getElementById('heroArt'), frameEl = document.getElementById('heroFrame');

  function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var A = hex(a), B = hex(b); return '#' + A.map(function (x, i) { var v = Math.round(x + (B[i] - x) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  if (T) {
    var r = document.documentElement.style;
    r.setProperty('--nbg', mix(T.acc, '#0a0b1c', .8)); r.setProperty('--nacc', mix(T.acc, '#ffc46b', .55));
    r.setProperty('--nfg', '#f4ead6'); r.setProperty('--nmut', mix(T.acc, '#c9c6e0', .6));
  }
  if (T) markText.textContent = T.brand;
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  // ---- drawn art: a teapot under a sun that sets and a moon that rises, and three pots for the row
  var glow = function (id) { return '<defs><radialGradient id="' + id + '"><stop offset="0" stop-color="var(--nacc)" stop-opacity=".55"/><stop offset=".55" stop-color="var(--nacc)" stop-opacity=".14"/><stop offset="1" stop-color="var(--nacc)" stop-opacity="0"/></radialGradient></defs>'; };
  var stars = ''; for (var s = 0; s < 22; s++) { var sx = (Math.sin(s * 91.3) * .5 + .5) * 500 + 10, sy = (Math.sin(s * 47.7) * .5 + .5) * 200 + 10; stars += '<circle class="star" cx="' + sx.toFixed(0) + '" cy="' + sy.toFixed(0) + '" r="' + (1 + (s % 3) * .5) + '" fill="var(--nacc)" style="transition-delay:' + (s * 40) + 'ms"/>'; }
  hero.innerHTML = glow('hg') + stars +
    '<circle class="glow" cx="410" cy="96" r="190" fill="url(#hg)"/>' +
    '<g class="sun"><circle cx="410" cy="92" r="34" class="glaze" opacity=".55"/><circle cx="410" cy="92" r="50" fill="none" class="ink" opacity=".25" stroke-dasharray="3 7"/></g>' +
    '<path class="moon" d="M406 62 A30 30 0 1 0 406 122 A40 40 0 0 1 406 62Z" fill="var(--nacc)"/>' +
    '<rect x="-200" y="262" width="920" height="200" class="clay"/><path d="M-200 262H720" class="ink" opacity=".5"/>' +
    '<g transform="translate(71 0) scale(.78)"><ellipse cx="204" cy="336" rx="104" ry="11" class="shade"/>' +
    '<g id="pot">' +
      '<path d="M290 270 C 318 262, 322 232, 342 214 L 350 220 C 334 240, 330 280, 296 292 Z" class="glaze"/><path d="M290 270 C 318 262, 322 232, 342 214 L 350 220 C 334 240, 330 280, 296 292 Z" class="ink"/>' +
      '<path d="M120 238 C 70 230, 70 300, 126 300" class="ink" style="stroke-width:9"/>' +
      '<path d="M112 270 C 112 214, 160 196, 204 196 C 248 196, 296 214, 296 270 C 296 316, 258 334, 204 334 C 150 334, 112 316, 112 270 Z" class="glaze"/>' +
      '<path d="M114 286 C 140 300, 170 292, 204 300 C 240 308, 270 294, 294 286 C 290 318, 256 334, 204 334 C 152 334, 118 318, 114 286 Z" class="deep"/>' +
      '<path d="M112 270 C 112 214, 160 196, 204 196 C 248 196, 296 214, 296 270 C 296 316, 258 334, 204 334 C 150 334, 112 316, 112 270 Z" class="ink"/>' +
      '<path d="M150 236 C 160 222, 180 214, 196 214" class="ink" style="stroke:var(--bg);opacity:.6;stroke-width:3"/>' +
      '<ellipse cx="204" cy="200" rx="46" ry="10" class="clay"/><ellipse cx="204" cy="200" rx="46" ry="10" class="ink"/>' +
      '<path d="M190 192 C 190 178, 218 178, 218 192" class="deep"/><circle cx="204" cy="176" r="8" class="glaze"/><circle cx="204" cy="176" r="8" class="ink"/>' +
    '</g>' +
    '<g transform="translate(318 300)"><path d="M0 0 h44 l-4 30 c-1 5 -5 6 -18 6 c-13 0 -17 -1 -18 -6 Z" class="clay"/><path d="M0 0 h44 l-4 30 c-1 5 -5 6 -18 6 c-13 0 -17 -1 -18 -6 Z" class="ink"/><path d="M4 9 h36" class="ink" opacity=".5"/></g>' +
    '<path d="M346 196 c -8 -12, 8 -18, 0 -32 M 358 200 c -8 -12, 8 -18, 0 -34" class="ink" opacity=".35"/></g>';
  var pot = document.getElementById('pot');
  var ART = {
    bowl: '<ellipse cx="80" cy="94" rx="46" ry="6" class="shade"/><path d="M36 48 Q38 92 80 92 Q122 92 124 48 Z" class="glaze"/><path d="M40 70 Q60 78 80 72 Q100 66 120 72 Q114 92 80 92 Q46 92 40 70Z" class="deep"/><path d="M36 48 Q38 92 80 92 Q122 92 124 48" class="ink"/><ellipse cx="80" cy="48" rx="44" ry="9" class="clay"/><ellipse cx="80" cy="49" rx="36" ry="6" class="deep" opacity=".55"/><ellipse cx="80" cy="48" rx="44" ry="9" class="ink"/>',
    tin: '<ellipse cx="80" cy="95" rx="34" ry="5" class="shade"/><rect x="56" y="30" width="48" height="62" rx="5" class="clay"/><rect x="56" y="48" width="48" height="28" class="glaze"/><path d="M72 68 C 72 58, 80 52, 90 52 C 90 62, 82 68, 72 68 Z M72 68 L 84 58" class="ink" style="stroke:var(--bg)"/><rect x="56" y="30" width="48" height="62" rx="5" class="ink"/><rect x="52" y="22" width="56" height="12" rx="4" class="deep"/><rect x="52" y="22" width="56" height="12" rx="4" class="ink"/>',
    vase: '<ellipse cx="80" cy="95" rx="28" ry="5" class="shade"/><path d="M73 22 C 70 10, 60 6, 54 8 M 75 22 C 78 8, 92 4, 100 10 M 74 30 L 74 18" class="ink"/><path d="M60 12 C 54 16, 56 22, 62 20 Z M96 12 C 104 14, 102 20, 96 20 Z" class="glaze"/><path d="M72 30 h16 v8 C 104 50, 104 70, 100 80 C 96 92, 88 93, 80 93 C 72 93, 64 92, 60 80 C 56 70, 56 50, 72 38 Z" class="glaze"/><path d="M60 70 C 70 76, 90 66, 101 72 C 99 88, 90 93, 80 93 C 70 93, 62 88, 60 70Z" class="deep"/><path d="M72 30 h16 v8 C 104 50, 104 70, 100 80 C 96 92, 88 93, 80 93 C 72 93, 64 92, 60 80 C 56 70, 56 50, 72 38 Z" class="ink"/>',
  };
  [].forEach.call(document.querySelectorAll('.pArt'), function (el, i) { el.innerHTML = glow('pg' + i) + '<circle class="glow" cx="80" cy="58" r="56" fill="url(#pg' + i + ')"/>' + ART[el.getAttribute('data-kind')]; });

  // ---- the switch and the copy that swaps to its night twin
  var night = false, swaps = [].slice.call(document.querySelectorAll('.swap'));
  swaps.forEach(function (el) { el.setAttribute('data-day', el.innerHTML); });
  var bs = sw.querySelectorAll('b'), knob = sw.querySelector('i');
  function placeKnob() { var b = bs[night ? 1 : 0]; knob.style.setProperty('--kw', b.offsetWidth + 'px'); knob.style.transform = 'translateX(' + (b.offsetLeft - 4) + 'px)'; bs[0].className = night ? '' : 'on'; bs[1].className = night ? 'on' : ''; }
  function setWorld(n) {
    if (n === night) return; night = n;
    body.classList.toggle('night', n); sw.setAttribute('aria-checked', n ? 'true' : 'false'); placeKnob();
    target = n ? 1 : 0; if (reduce) G = target;
    swaps.forEach(function (el, i) {
      var html = el.getAttribute(n ? 'data-night' : 'data-day');
      if (reduce) { el.innerHTML = html; return; }
      setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.innerHTML = html; el.classList.remove('out'); }, 230); }, 120 + i * 55);
    });
  }
  sw.addEventListener('click', function () { setWorld(!night); });
  addEventListener('keydown', function (e) { var k = e.key.toLowerCase(); if (k === 'n') setWorld(true); else if (k === 'd') setWorld(false); else if (k === 't') setWorld(!night); });

  // ---- the tendrils: routes along the switch, the header, the hero arch and every frame, grown as one value G
  var V = [], G = 0, target = 0;
  function rnd(i) { var v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function smooth(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  function walk(route, seed, amp, phase) {
    var out = [], acc = 0;
    for (var i = 0; i < route.length - 1; i++) {
      var a = route[i], b = route[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / 16));
      for (var k = (i ? 1 : 0); k <= n; k++) {
        var t = k / n, px = a[0] + dx * t, py = a[1] + dy * t, off = amp * Math.sin((acc + len * t) * .045 + seed + phase) + (rnd(seed * 31 + out.length) - .5) * amp * .5;
        out.push([px - dy / len * off, py + dx / len * off]);
      }
      acc += len;
    }
    // a curl at the end
    var p = out[out.length - 1], q = out[out.length - 2], ang = Math.atan2(p[1] - q[1], p[0] - q[0]), sg = seed % 2 ? 1 : -1;
    for (var c = 1; c <= 16; c++) { ang += sg * .36 * (1 + c / 14); var st = 9 * (1 - c / 19); p = [p[0] + Math.cos(ang) * st, p[1] + Math.sin(ang) * st]; out.push(p); }
    return out;
  }
  function build() {
    vines.innerHTML = ''; V = [];
    var W = innerWidth, H = innerHeight, sr = sw.getBoundingClientRect(), hb = document.querySelector('header').getBoundingClientRect().bottom;
    var f = frameEl.getBoundingClientRect();
    var routes = [];
    var edge = Math.max(8, parseFloat(getComputedStyle(document.querySelector('.page')).paddingLeft) * .34);
    routes.push([[sr.left - 4, hb + 1], [edge, hb + 1], [edge, f.bottom - 30]]);
    routes.push([[sr.right + 4, hb + 1], [W - edge, hb + 1], [W - edge, H * .62]]);
    var rr = Math.min(f.width / 2, f.height * .98), cx = f.left + f.width / 2, cy = f.top + rr, arch = [[f.right + 6, Math.min(f.bottom - 30, cy + 40)]];
    for (var a = 0; a <= 1.0001; a += .06) { var an = -a * Math.PI; arch.push([cx + Math.cos(an) * (rr + 6), cy + Math.sin(an) * (rr + 6)]); }
    arch.push([f.left - 6, f.bottom - 50]); routes.push(arch);
    [].forEach.call(document.querySelectorAll('.card .art'), function (el, i) {
      var b = el.getBoundingClientRect();
      if (i % 2 === 0) routes.push([[b.right - 14, b.top - 5], [b.left - 5, b.top - 5], [b.left - 5, b.top + b.height * .62]]);
      else routes.push([[b.left + 14, b.top - 5], [b.right + 5, b.top - 5], [b.right + 5, b.top + b.height * .6]]);
    });
    var st = document.querySelector('.story').getBoundingClientRect();
    if (st.width) routes.push([[st.left + 18, st.top - 5], [st.right + 5, st.top - 5], [st.right + 5, st.bottom - 40]]);
    var cp = document.querySelector('.copy').getBoundingClientRect();
    routes.push([[f.left - 18, f.bottom + 8], [cp.left + 40, f.bottom + 8]]);
    var sc = [(sr.left + sr.right) / 2, sr.bottom], maxD = 0;
    routes.forEach(function (rt) { maxD = Math.max(maxD, Math.hypot(rt[0][0] - sc[0], rt[0][1] - sc[1])); });
    routes.forEach(function (rt, i) {
      var g = svg('g', {}, vines);
      var pts = walk(rt, i + 1, 3.6, 0), pts2 = walk(rt, i + 1, 3.1, 1.7);
      var main = svg('path', { d: smooth(pts), class: 'st', 'stroke-width': 2.8 }, g), thin = svg('path', { d: smooth(pts2), class: 'st', 'stroke-width': 1.1, opacity: .7 }, g);
      var L = main.getTotalLength(), L2 = thin.getTotalLength();
      main.style.strokeDasharray = L + ' ' + (L + 10); thin.style.strokeDasharray = L2 + ' ' + (L2 + 10);
      var leaves = [], d = 22 + rnd(i * 7) * 16, side = i === 1 ? -1 : 1, k = 0, fixed = i < 2;
      while (d < L - 40) {
        var p = main.getPointAtLength(d), p2 = main.getPointAtLength(d + 1), ang = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI + side * 52;
        var lg = svg('g', { transform: 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')' }, g), sc2 = .8 + rnd(i * 13 + k) * .6;
        var inner = svg('g', {}, lg);
        svg('path', { d: 'M0 0 C 4 -6, 13 -7, 18 0 C 13 6, 4 6, 0 0 Z', class: 'lf' }, inner);
        svg('path', { d: 'M1 0 L 15 0', class: 'vn' }, inner);
        leaves.push({ el: inner, at: d / L, s: sc2 });
        d += (fixed ? 26 : 34) + rnd(i * 17 + k) * 22; if (!fixed) side = -side; k++;
      }
      var bud = svg('circle', { cx: pts[pts.length - 1][0].toFixed(1), cy: pts[pts.length - 1][1].toFixed(1), r: 3.4, class: 'lf' }, g);
      V.push({ main: main, thin: thin, L: L, L2: L2, leaves: leaves, bud: bud, delay: Math.hypot(rt[0][0] - sc[0], rt[0][1] - sc[1]) / maxD * .42 });
    });
    placeKnob(); draw(true);
  }
  function draw() {
    V.forEach(function (v) {
      var g = clamp((G - v.delay) / .58), e = g * g * (3 - 2 * g);
      v.main.style.strokeDashoffset = (v.L * (1 - e)).toFixed(1); v.thin.style.strokeDashoffset = (v.L2 * (1 - clamp(e * 1.08 - .04))).toFixed(1);
      v.main.style.opacity = v.thin.style.opacity = e > 0 ? '' : 0;
      v.leaves.forEach(function (l) { var s = clamp((e - l.at) * 9) * l.s; l.el.setAttribute('transform', 'scale(' + s.toFixed(3) + ')'); });
      v.bud.setAttribute('r', (3.4 * clamp((e - .97) * 30)).toFixed(2));
    });
    var w = clamp((G - .05) / .5);
    markDay.style.opacity = (1 - clamp(G * 2.6)).toFixed(3); markDay.style.filter = 'blur(' + (clamp(G * 2.6) * 4).toFixed(1) + 'px)';
    markText.style.strokeDashoffset = (160 * (1 - w)).toFixed(1); markText.parentNode.style.opacity = G > 0 ? 1 : 0; markText.style.fillOpacity = clamp((G - .38) / .35).toFixed(3);
    swash.style.strokeDasharray = '260'; swash.style.strokeDashoffset = (260 * (1 - clamp((G - .3) / .45))).toFixed(1);
  }
  var lastT = performance.now(), drawnG = -1, tilt = 0, tiltDrawn = 1e9;
  function frame(t) {
    var dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    if (G !== target) { var sp = target > G ? dt / 1.9 : -dt / 1.2; G += sp; if ((sp > 0 && G > target) || (sp < 0 && G < target)) G = target; }
    if (G !== drawnG) { drawnG = G; draw(); }
    // the teapot leans a little toward the pointer
    tilt = (DEMO.pointer.sx / innerWidth - .5) * 9;
    if (Math.abs(tilt - tiltDrawn) > .01) { tiltDrawn = tilt; pot.setAttribute('transform', 'rotate(' + tilt.toFixed(2) + ' 204 334)'); }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['italic 400 34px "Instrument Serif"', '700 15px Syne', '500 40px "Inter Tight"']).then(function () {
    build(); addEventListener('resize', build); requestAnimationFrame(frame);
  });
})();
