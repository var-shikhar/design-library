// Search cloud: one promise in the middle, one search box under it, and a cloud of picture tiles around it at
// three depths. Moving the pointer tilts the cloud (near tiles move more than far ones). Typing changes the last
// words of the promise and pulls the matching tiles forward while the rest step back. Every picture is painted
// here in code; nothing moves until you point or type.
(function () {
  var TOPICS = [
    ['reading nook', ['#c9a27a', '#6e4b33', '#f3e2c4'], 'arch'],
    ['poster', ['#e8452c', '#1d1d1d', '#f2d64b'], 'sun'],
    ['ceramics', ['#d8cfc2', '#8f7d69', '#f4efe7'], 'pot'],
    ['sneakers', ['#3a5bff', '#f2f2f2', '#ff7a3d'], 'stripe'],
    ['kitchen', ['#b8c7b0', '#4d5c47', '#efe9dc'], 'grid'],
    ['typeface', ['#151515', '#f1f0ec', '#d4ff3a'], 'glyph'],
    ['garden', ['#5f8a4e', '#253a1f', '#e8d98a'], 'leaf'],
    ['lamp', ['#f0c36a', '#2b2622', '#fff3d6'], 'cone'],
  ];
  var cloud = document.getElementById('cloud'), word = document.getElementById('word'), q = document.getElementById('q'), sugs = document.getElementById('sugs');
  function rnd(i) { var x = Math.sin(i * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); }
  function paint(cv, t, seed) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d'), c = t[1];
    var bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, c[2]); bg.addColorStop(1, c[0]);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = c[1]; g.strokeStyle = c[1]; g.lineWidth = Math.max(2, w * .03);
    var s = Math.min(w, h), r = rnd(seed);
    switch (t[2]) {
      case 'arch': g.beginPath(); g.moveTo(w * .28, h); g.lineTo(w * .28, h * .45); g.arc(w * .5, h * .45, w * .22, Math.PI, 0); g.lineTo(w * .72, h); g.fill();
        g.fillStyle = c[2]; g.fillRect(w * .38, h * .62, w * .24, h * .1); break;
      case 'sun': g.beginPath(); g.arc(w * (.35 + r * .3), h * .42, s * .26, 0, 7); g.fill(); g.fillStyle = c[2]; g.fillRect(0, h * .72, w, h * .08); break;
      case 'pot': g.beginPath(); g.ellipse(w * .5, h * .6, w * .22, h * .26, 0, 0, 7); g.fill(); g.fillStyle = c[2]; g.fillRect(w * .42, h * .26, w * .16, h * .1); break;
      case 'stripe': for (var i = 0; i < 4; i++) { g.fillStyle = i % 2 ? c[2] : c[1]; g.save(); g.translate(w * .5, h * .5); g.rotate(-.5); g.fillRect(-w, -h * .5 + i * h * .22 + r * 10, w * 2, h * .1); g.restore(); } break;
      case 'grid': for (var x = 0; x < 4; x++) for (var y = 0; y < 3; y++) { g.globalAlpha = .25 + rnd(seed + x * 7 + y) * .6; g.fillRect(w * (.12 + x * .2), h * (.18 + y * .24), w * .16, h * .18); } g.globalAlpha = 1; break;
      case 'glyph': g.font = '800 ' + Math.round(s * .78) + 'px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c[2]; g.fillText(String.fromCharCode(65 + Math.floor(r * 26)), w * .5, h * .54); break;
      case 'leaf': for (var j = 0; j < 5; j++) { g.save(); g.translate(w * (.2 + j * .15), h * .95); g.rotate(-.4 + rnd(seed + j) * .8); g.beginPath(); g.ellipse(0, -h * .32, w * .07, h * .32, 0, 0, 7); g.fill(); g.restore(); } break;
      case 'cone': g.beginPath(); g.moveTo(w * .38, h * .2); g.lineTo(w * .62, h * .2); g.lineTo(w * .74, h * .46); g.lineTo(w * .26, h * .46); g.fill();
        var gl = g.createRadialGradient(w * .5, h * .5, 0, w * .5, h * .5, s * .6); gl.addColorStop(0, 'rgba(255,240,200,.85)'); gl.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gl; g.fillRect(0, h * .4, w, h * .6); break;
    }
  }
  // the tiles: three rings at three depths, kept out of the middle where the words sit
  var tiles = [], N = 30;
  for (var i = 0; i < N; i++) {
    var depth = i % 3, t = TOPICS[i % TOPICS.length];
    var el = document.createElement('div'); el.className = 'tile';
    var cv = document.createElement('canvas'); var tw = 150 + rnd(i + 1) * 70, th = tw * (0.7 + rnd(i + 2) * .6);
    cv.width = Math.round(tw * 1.5); cv.height = Math.round(th * 1.5); paint(cv, t, i);
    var lab = document.createElement('b'); lab.textContent = t[0];
    el.appendChild(cv); el.appendChild(lab); cloud.appendChild(el);
    tiles.push({ el: el, topic: t[0], depth: depth, w: tw, h: th, a: (i / N) * Math.PI * 2 + rnd(i + 5) * .5, rr: .78 + rnd(i + 7) * .5, rot: (rnd(i + 9) - .5) * 14, lift: 0, liftTo: 0 });
  }
  // the inline chip beside the changing words
  var chip = document.createElement('canvas'); chip.width = 120; chip.height = 80; document.getElementById('chip').appendChild(chip);
  function setChip(t) { paint(chip, t || TOPICS[0], 3); }
  setChip(TOPICS[0]);
  TOPICS.slice(0, 6).forEach(function (t) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = t[0]; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { q.value = t[0]; apply(t[0]); });
    sugs.appendChild(b);
  });
  var W, H, mx = 0, my = 0, tx = 0, ty = 0, dirty = true;
  function layout() { W = innerWidth; H = innerHeight; dirty = true; }
  layout(); addEventListener('resize', layout);
  addEventListener('pointermove', function (e) { tx = (e.clientX / W - .5) * 2; ty = (e.clientY / H - .5) * 2; dirty = true; }, { passive: true });
  function apply(text) {
    var v = text.trim().toLowerCase();
    var match = v ? TOPICS.filter(function (t) { return t[0].indexOf(v) === 0 || t[0].split(' ').some(function (p) { return p.indexOf(v) === 0; }); })[0] : null;
    word.textContent = v ? (match ? match[0] : v) : 'reading nook';
    setChip(match || (v ? null : TOPICS[0]));
    tiles.forEach(function (tl) { tl.liftTo = !v ? 0 : (match && tl.topic === match[0] ? 1 : -1); tl.el.classList.toggle('hit', tl.liftTo === 1); });
    [].forEach.call(sugs.children, function (b) { b.setAttribute('aria-pressed', match && b.textContent === match[0] ? 'true' : 'false'); });
    dirty = true;
  }
  q.addEventListener('input', function () { apply(q.value); });
  document.getElementById('form').addEventListener('submit', function (e) { e.preventDefault(); apply(q.value); });
  var reduce = DEMO.reduce;
  function frame() {
    var k = reduce ? 1 : .08, moving = false;
    mx += (tx - mx) * k; my += (ty - my) * k;
    if (Math.abs(tx - mx) > .001 || Math.abs(ty - my) > .001) moving = true;
    tiles.forEach(function (tl) { var d = tl.liftTo - tl.lift; if (Math.abs(d) > .002) { tl.lift += d * (reduce ? 1 : .12); moving = true; } else tl.lift = tl.liftTo; });
    if (dirty || moving) {
      dirty = false;
      var rx = Math.min(W * .48, 720), ry = Math.min(H * .44, 420);
      tiles.forEach(function (tl) {
        var z = [1, .78, .58][tl.depth], par = [38, 22, 10][tl.depth];
        var x = W / 2 + Math.cos(tl.a) * rx * tl.rr - tl.w / 2 - mx * par;
        var y = H / 2 + Math.sin(tl.a) * ry * tl.rr - tl.h / 2 - my * par;
        var s = z * (1 + tl.lift * .22);
        tl.el.style.width = tl.w + 'px'; tl.el.style.height = tl.h + 'px';
        tl.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (tl.rot + mx * 3 * z).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
        tl.el.style.zIndex = String(Math.round((3 - tl.depth) * 10 + tl.lift * 40));
        var blur = tl.depth * 1.4 + Math.max(0, -tl.lift) * 2.2, op = (1 - tl.depth * .18) * (tl.lift < 0 ? 1 + tl.lift * .65 : 1);
        tl.el.style.filter = blur > .05 ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
        tl.el.style.opacity = op.toFixed(3);
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
