// Fold index: a made-up index of 24 paper-plane designs. The names run down a curved arc like a drum; wheel, drag,
// arrow keys or a click roll the arc so one name sits on the centre line, large and dark, while the others shrink,
// fade and turn away along the curve. The specimen card beside it shows that plane drawn in folded paper, which glides
// in and settles, and its numbers roll. "+ Compare" pins the plane in the empty slot on the right: roll to another
// and each stat gets two bars with the winner lit, and both glide paths are drawn over one strip. The dice spins the
// arc to a random plane; chips narrow it to darts, gliders or stunt planes. Our own code, drawings, names and numbers.
(function () {
  var reduce = DEMO.reduce;
  // ----- data: our own invented planes, numbers from a seeded generator so they never change -----
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rint(a, b) { return Math.round(a + rnd() * (b - a)); }
  var KIND = { D: 'Dart', G: 'Glider', S: 'Stunt' };
  var PAPER = [['#f4ead2', '#e0cfa6', '#a8936a'], ['#d6e7f3', '#adc9e2', '#6f93b6'], ['#dcbc92', '#c39e6d', '#8c6a43'], ['#d4ecdc', '#acd6bb', '#6fa588'], ['#f3d7cf', '#e2b2a6', '#ad7769']];
  var NAMES = { D: ['Swift', 'Pike', 'Comet', 'Flick', 'Brick', 'Ninepin', 'Long Tom', 'Biscuit', 'Hob'], G: ['Heron', 'Moth', 'Wren', 'Lantern', 'Fieldfare', 'Paper Moon', 'Owlet', 'Swallowtail', 'Kestrel'], S: ['Skipper', 'Tin Duck', 'Barnstorm', 'Pebble', 'Corkscrew', 'Hiccup'] };
  var ALL = [];
  Object.keys(NAMES).forEach(function (k) {
    NAMES[k].forEach(function (n) {
      ALL.push({ n: n, k: k,
        span: k === 'D' ? rint(13, 17) : k === 'G' ? rint(22, 27) : rint(16, 21),
        folds: k === 'D' ? rint(5, 8) : k === 'G' ? rint(7, 11) : rint(9, 14),
        glide: k === 'D' ? rint(10, 17) : k === 'G' ? rint(17, 28) : rint(6, 12),
        diff: k === 'D' ? rint(1, 2) : k === 'G' ? rint(2, 4) : rint(3, 5),
        year: rint(1912, 2019), paper: PAPER[ALL.length % PAPER.length], v: rnd() });
    });
  });
  ALL.sort(function (a, b) { return a.n < b.n ? -1 : 1; });
  ALL.forEach(function (p, i) { p.no = i + 1; });
  var STATS = [
    { id: 'span', n: 'Wingspan', u: 'cm', max: 28, better: 1 },
    { id: 'glide', n: 'Glide', u: 'm', max: 30, better: 1 },
    { id: 'folds', n: 'Folds', u: '', max: 15, better: -1, note: 'fewer wins' },
    { id: 'diff', n: 'Difficulty', u: '/5', max: 5, better: -1, note: 'easier wins' },
  ];

  // ----- the drawing: a folded plane, seen from above, tilted to fly up and right -----
  function shape(p) {
    var s, v = p.v;
    if (p.k === 'D') { s = 42 + p.span * 1.2; return { half: [[0, -122], [-s, 96 - v * 12], [-s * .34, 114], [0, 100]], keel: 104, tip: null }; }
    if (p.k === 'G') { s = 52 + p.span * 2.1; return { half: [[0, -124], [-13, -74], [-s, -14 + v * 16], [-s + 6, 22 + v * 12], [-17, 46], [-15, 106], [0, 98]], keel: 100, tip: null }; }
    s = 64 + p.span * 2; return { half: [[0, -108], [-s, 38], [-s * .8, 70], [-s * .56, 50], [-s * .34, 96], [0, 86]], keel: 90, tip: [[-s, 38], [-s - 10, 6], [-s + 8, 28]] };
  }
  function pts(a, m) { return a.map(function (q) { return (q[0] * m).toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }
  function plane(p, opts) {
    opts = opts || {};
    var sh = shape(p), c = p.paper, h = sh.half, f = [], i;
    var n = Math.max(1, Math.round(p.folds / 3));
    for (i = 1; i <= n; i++) { var q = h[Math.min(h.length - 2, 1 + Math.floor(i / (n + 1) * (h.length - 2)))]; f.push('M0,' + h[0][1] + 'L' + (q[0] * (.4 + i * .12)).toFixed(1) + ',' + q[1]); }
    var folds = f.map(function (d) { return '<path d="' + d + '" stroke="' + c[2] + '" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/><path d="' + d + '" transform="scale(-1 1)" stroke="' + c[2] + '" stroke-width="1" stroke-dasharray="3 3" opacity=".7"/>'; }).join('');
    var path = opts.path === false ? '' : '<path d="M-250,170 C-190,150 -150,140 -60,110" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round" opacity=".35"/>';
    return '<svg viewBox="-150 -150 300 300" aria-hidden="true"' + (opts.cls ? ' class="' + opts.cls + '"' : '') + '>' + path +
      '<ellipse cx="18" cy="138" rx="' + (h[2] ? Math.abs(h[2][0]) * .9 : 70) + '" ry="9" fill="var(--fg)" opacity=".08"/>' +
      '<g transform="rotate(42) scale(.92)">' +
      '<polygon points="' + pts(h, 1) + '" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<polygon points="' + pts(h, -1) + '" fill="' + c[1] + '" stroke="' + c[2] + '" stroke-width="1.2" stroke-linejoin="round"/>' +
      folds +
      '<polygon points="0,' + (h[0][1] + 8) + ' 7,' + sh.keel + ' -7,' + sh.keel + '" fill="' + c[2] + '" opacity=".85"/>' +
      (sh.tip ? '<polygon points="' + pts(sh.tip, 1) + '" fill="' + c[2] + '"/><polygon points="' + pts(sh.tip, -1) + '" fill="' + c[2] + '"/>' : '') +
      '<path d="M0,' + h[0][1] + 'V' + sh.keel + '" stroke="' + c[2] + '" stroke-width="1.4"/></g></svg>';
  }

  // ----- state -----
  var live = false, filter = 'all', list = ALL.slice(), cur = 0, target = 0, sel = -1, pinned = null, shown = {};
  var arc = document.getElementById('arc'), names = [];
  var $ = function (id) { return document.getElementById(id); };

  // filter chips
  var FILT = [['all', 'All', ALL.length], ['D', 'Darts', NAMES.D.length], ['G', 'Gliders', NAMES.G.length], ['S', 'Stunt', NAMES.S.length]];
  FILT.forEach(function (f) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.innerHTML = f[1] + ' <small>' + f[2] + '</small>';
    b.addEventListener('click', function () { live = true; setFilter(f[0]); });
    $('filters').appendChild(b); f.el = b;
  });
  function setFilter(k) {
    var keep = list[sel] || ALL[0];
    filter = k; list = ALL.filter(function (p) { return k === 'all' || p.k === k; });
    FILT.forEach(function (f) { f.el.classList.toggle('on', f[0] === k); f.el.setAttribute('aria-selected', f[0] === k); });
    buildArc();
    var i = list.indexOf(keep); if (i < 0) i = 0;
    cur = target = i; sel = -1; layoutArc(); render(true);
  }
  function buildArc() {
    names.forEach(function (n) { n.remove(); }); names = [];
    arc._fw = 0;
    list.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nm';
      b.innerHTML = '<small>' + ('0' + p.no).slice(-2) + '</small><b>' + p.n + '</b>';
      b.addEventListener('click', function (e) { if (moved > 6) return; target = i; kick(); });
      arc.appendChild(b); names.push(b);
    });
  }
  function layoutArc() {
    var H = arc.clientHeight, cy = H / 2, R = Math.max(260, H * .95), step = .145, x0 = 22;
    names.forEach(function (el, i) {
      var d = i - cur, a = d * step, ad = Math.abs(d);
      var x = x0 - R * (1 - Math.cos(a)), y = cy + R * Math.sin(a);
      var s = Math.max(.38, 1 - ad * .17), o = Math.max(0, 1 - ad / 6.2);
      if (!el._w) el._w = el.offsetWidth;
      s = Math.min(s, (arc.clientWidth - x0 - 14) / (el._w || 1));
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 19).toFixed(1) + 'px) rotate(' + (a * 180 / Math.PI).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < .02 ? 'hidden' : 'visible';
      el.style.color = ad < .5 ? 'var(--fg)' : 'color-mix(in srgb,var(--fg) ' + Math.round(70 - Math.min(ad, 5) * 8) + '%,transparent)';
      el.classList.toggle('on', ad < .5);
    });
  }

  // ----- the card -----
  function tweenNum(el, key, to, dec) {
    var from = shown[key] == null ? to : shown[key]; shown[key] = to;
    if (reduce || from === to) { el.textContent = to.toFixed(dec || 0); return; }
    var t0 = performance.now();
    (function f(t) { var k = Math.min(1, (t - t0) / 520); k = 1 - Math.pow(1 - k, 3); el.textContent = (from + (to - from) * k).toFixed(dec || 0); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  var statEls = {};
  STATS.forEach(function (s) {
    var d = document.createElement('div'); d.className = 'st';
    d.innerHTML = '<span>' + s.n + '</span><b><span class="v"></span>' + s.u + '<em class="pv"></em></b><div class="bars"><i class="cur"></i><i class="pin"></i></div>';
    $('stats').appendChild(d); statEls[s.id] = d;
  });
  var rule = document.createElement('p'); rule.className = 'rule'; rule.textContent = 'Lit bar wins · wider, further, fewer folds, easier'; $('stats').appendChild(rule);
  function render(force) {
    var i = Math.max(0, Math.min(list.length - 1, Math.round(cur)));
    if (i === sel && !force) return;
    var changed = i !== sel; sel = i; var p = list[i];
    $('cno').textContent = 'No. ' + ('0' + p.no).slice(-2) + ' / ' + ALL.length;
    $('ccls').textContent = KIND[p.k];
    $('cname').textContent = p.n;
    $('cmeta').innerHTML = 'First folded ' + p.year + '<br>' + p.folds + ' folds · ' + (p.diff < 3 ? 'easy' : p.diff < 4 ? 'steady hands' : 'tricky');
    if (changed) { $('art').innerHTML = plane(p, { cls: reduce || !live ? '' : 'in' }); }
    STATS.forEach(function (s) {
      var d = statEls[s.id], bars = d.querySelectorAll('.bars i');
      tweenNum(d.querySelector('.v'), s.id, p[s.id]);
      bars[0].style.setProperty('--w', (p[s.id] / s.max * 100).toFixed(1) + '%');
      if (pinned) {
        bars[1].style.setProperty('--w', (pinned[s.id] / s.max * 100).toFixed(1) + '%');
        var c = (p[s.id] - pinned[s.id]) * s.better;
        bars[0].classList.toggle('win', c > 0); bars[1].classList.toggle('win', c < 0);
        d.querySelector('.pv').textContent = '  vs ' + pinned[s.id];
      } else { bars[0].classList.remove('win'); bars[1].classList.remove('win'); d.querySelector('.pv').textContent = ''; }
    });
    $('card').classList.toggle('cmp', !!pinned);
    names.forEach(function (n, k) { n.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    drawGlide();
  }

  // ----- the glide strip: one path per plane; a loop for stunt planes -----
  var gsv = $('gsv'), lastKey = '';
  function flight(p, W, H) {
    var x0 = 34, x1 = W - 26, y0 = 44, g = H - 24, D = x0 + (x1 - x0) * p.glide / 30, out = [], t, x, y;
    for (t = 0; t <= 1.0001; t += .02) {
      x = x0 + (D - x0) * t;
      if (p.k === 'D') y = y0 + (g - y0) * Math.pow(t, 1.7);
      else if (p.k === 'G') y = y0 + (g - y0) * t + Math.sin(t * Math.PI * 3) * 7 * (1 - t);
      else y = y0 + (g - y0) * Math.pow(t, 1.25);
      out.push([x, y]);
      if (p.k === 'S' && Math.abs(t - .3) < .011) { var r = Math.min(13, (g - y0) * .28); for (var a = 0; a <= Math.PI * 2; a += Math.PI / 12) out.push([x + Math.sin(a) * r, y - r + Math.cos(a) * r]); }
    }
    return { d: 'M' + out.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'), end: [D, g] };
  }
  function drawGlide() {
    var W = gsv.clientWidth, H = gsv.clientHeight; if (!W) return;
    var p = list[sel], key = p.n + '|' + (pinned ? pinned.n : '') + '|' + W + 'x' + H;
    if (key === lastKey) return; lastKey = key;
    gsv.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var x0 = 34, x1 = W - 26, g = H - 24, ticks = '';
    for (var m = 0; m <= 30; m += 5) { var x = x0 + (x1 - x0) * m / 30; ticks += '<path d="M' + x + ',' + g + 'v6" stroke="var(--fg)" opacity=".4"/><text x="' + x + '" y="' + (g + 17) + '" text-anchor="middle" font-size="9" font-family="Space Grotesk" fill="var(--fg)" opacity=".55">' + m + '</text>'; }
    var a = flight(p, W, H), html = '<path d="M' + x0 + ',' + g + 'H' + x1 + '" stroke="var(--fg)" opacity=".25"/>' + ticks +
      '<path d="M' + (x0 - 12) + ',' + g + 'V30" stroke="var(--fg)" stroke-width="3" opacity=".2"/>';
    if (pinned) { var b = flight(pinned, W, H); html += '<path d="' + b.d + '" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="5 5" opacity=".55"/><circle cx="' + b.end[0] + '" cy="' + b.end[1] + '" r="4" fill="var(--fg)"/><text x="' + b.end[0] + '" y="' + (b.end[1] - 9) + '" text-anchor="middle" font-size="10" font-family="Space Grotesk" fill="var(--fg)">' + pinned.n + '</text>'; }
    html += '<path id="gp" d="' + a.d + '" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linecap="round"/><circle id="ge" cx="' + a.end[0] + '" cy="' + a.end[1] + '" r="5" fill="var(--acc)"/><text x="' + a.end[0] + '" y="' + (a.end[1] - (pinned && Math.abs(a.end[0] - flight(pinned, W, H).end[0]) < 50 ? 22 : 10)) + '" text-anchor="middle" font-size="10.5" font-weight="700" font-family="Space Grotesk" fill="var(--acc)">' + p.n + ' ' + p.glide + ' m</text>';
    gsv.innerHTML = html;
    var gp = gsv.querySelector('#gp'), L = gp.getTotalLength();
    if (!reduce && live) {
      gp.style.strokeDasharray = L; gp.style.strokeDashoffset = L; gp.getBoundingClientRect();
      gp.style.transition = 'stroke-dashoffset .9s cubic-bezier(.4,.1,.2,1)'; gp.style.strokeDashoffset = 0;
    }
    var v = $('verdict');
    if (pinned && pinned !== p) { var dlt = p.glide - pinned.glide; v.innerHTML = dlt === 0 ? 'Dead heat' : '<em>' + (dlt > 0 ? p.n : pinned.n) + '</em> flies ' + Math.abs(dlt) + ' m further'; }
    else v.innerHTML = pinned ? 'Roll to another plane to compare' : '';
  }

  // ----- compare -----
  function pin() {
    live = true; pinned = list[sel];
    $('part').innerHTML = plane(pinned, { path: false });
    $('pname').textContent = pinned.n;
    $('pno').textContent = 'Pinned · No. ' + ('0' + pinned.no).slice(-2) + ' · ' + KIND[pinned.k];
    $('pnums').innerHTML = STATS.map(function (s) { return '<span>' + s.n + ' <b>' + pinned[s.id] + s.u + '</b></span>'; }).join('');
    $('slot').classList.add('has');
    render(true);
  }
  function unpin() { live = true; pinned = null; $('slot').classList.remove('has'); render(true); }
  $('add').addEventListener('click', pin); $('cmpb').addEventListener('click', pin); $('unpin').addEventListener('click', unpin);
  $('dice').addEventListener('click', function () {
    var i; do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === sel);
    target = i; kick();
  });

  // ----- input: wheel, drag with a fling, arrow keys -----
  var running = false, wheelT = 0, dragY = null, dragStart = 0, moved = 0, vel = 0, lastY = 0, lastT = 0;
  function clampT() { target = Math.max(0, Math.min(list.length - 1, target)); }
  function kick() { live = true; clampT(); if (!running) { running = true; requestAnimationFrame(loop); } }
  function loop() {
    var k = reduce ? 1 : .14;
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < .002) { cur = target; running = false; }
    layoutArc(); render();
    if (running) requestAnimationFrame(loop);
  }
  addEventListener('wheel', function (e) {
    target += e.deltaY * .0055; clampT(); kick();
    clearTimeout(wheelT); wheelT = setTimeout(function () { target = Math.round(target); kick(); }, 140);
  }, { passive: true });
  arc.addEventListener('pointerdown', function (e) { dragY = e.clientY; dragStart = target; moved = 0; vel = 0; lastY = e.clientY; lastT = performance.now(); arc.setPointerCapture(e.pointerId); });
  arc.addEventListener('pointermove', function (e) {
    if (dragY == null) return;
    var sp = arc.clientHeight * .95 * .145, now = performance.now();
    moved = Math.max(moved, Math.abs(e.clientY - dragY));
    vel = (lastY - e.clientY) / Math.max(1, now - lastT) / sp * 16; lastY = e.clientY; lastT = now;
    target = dragStart + (dragY - e.clientY) / sp; clampT(); kick();
  });
  function endDrag() { if (dragY == null) return; dragY = null; if (moved > 6) { target = Math.round(target + vel * 6); kick(); } }
  arc.addEventListener('pointerup', endDrag); arc.addEventListener('pointercancel', endDrag);
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { target = Math.round(target) + 1; kick(); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { target = Math.round(target) - 1; kick(); e.preventDefault(); }
    else if (e.key === 'c' || e.key === 'C') pin();
    else if (e.key === 'Escape') unpin();
  });
  addEventListener('resize', function () { names.forEach(function (n) { n._w = 0; }); layoutArc(); lastKey = ''; drawGlide(); });

  // start on the first plane, all of them in the arc; nothing moves until the visitor does
  setFilter('all');
  cur = target = 10; layoutArc(); render(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { names.forEach(function (n) { n._w = 0; }); layoutArc(); });
})();
