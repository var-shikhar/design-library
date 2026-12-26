// Hyperspace tunnel: a feed of posts and ads lines the walls of a round tunnel. Scrolling flies forward, and the faster
// you go, the more the cards stretch into warp-speed streaks. Two patterns: Straight (cards come down straight lines)
// and Swirl (the tunnel turns like water in a drain as you move; going back turns it the other way).
// Our own code and our own generic artwork (no real logos, names or posts): rings of cards projected in 2D canvas.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr;
  var tiles = [], RINGS = 16, PER = 16, DEPTH = 1.6, z0 = 0;
  var S = 200, Q = 1.6; // card size in design units, and the pixel scale it is drawn at
  var SANS = '"Inter Tight", "Space Grotesk", system-ui, sans-serif';
  var PHOTO = [['#ff8a5c', '#ffd36e'], ['#4d5bff', '#a9c2ff'], ['#12a37b', '#c9ff7a'], ['#e8417c', '#ffc1d4'], ['#7c4dff', '#d2c4ff'], ['#ff9f1c', '#ff4d1c'], ['#1f6f8b', '#9fe3f0'], ['#2b2b2b', '#a3a3a3']];
  var WORDS = ['lorem.studio', 'ipsum.daily', 'dolor_sit', 'amet.lab', 'consect.co', 'tempor.club', 'magna.store', 'veniam.app'];

  function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function bar(x, X, Y, w, h, col) { x.fillStyle = col; rr(x, X, Y, w, h, h / 2); x.fill(); }
  function txt(x, s, X, Y, size, col, weight) { x.fillStyle = col; x.font = (weight || 500) + ' ' + size + 'px ' + SANS; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
  function heart(x, X, Y, s, col, fill) {
    x.beginPath(); x.moveTo(X, Y + s * .35);
    x.bezierCurveTo(X, Y - s * .1, X - s * .55, Y - s * .1, X - s * .55, Y + s * .3);
    x.bezierCurveTo(X - s * .55, Y + s * .6, X - s * .1, Y + s * .75, X, Y + s * .95);
    x.bezierCurveTo(X + s * .1, Y + s * .75, X + s * .55, Y + s * .6, X + s * .55, Y + s * .3);
    x.bezierCurveTo(X + s * .55, Y - s * .1, X, Y - s * .1, X, Y + s * .35);
    if (fill) { x.fillStyle = col; x.fill(); } else { x.strokeStyle = col; x.lineWidth = 1.8; x.stroke(); }
  }
  function bubbleIcon(x, X, Y, s, col) { x.strokeStyle = col; x.lineWidth = 1.8; x.beginPath(); x.arc(X, Y, s, .9, Math.PI * 2 + .3); x.lineTo(X + s * 1.05, Y + s * 1.05); x.closePath(); x.stroke(); }
  function plane(x, X, Y, s, col) { x.strokeStyle = col; x.lineWidth = 1.8; x.beginPath(); x.moveTo(X - s, Y); x.lineTo(X + s, Y - s * .8); x.lineTo(X + s * .2, Y + s); x.closePath(); x.stroke(); }
  function avatar(x, X, Y, r, p, ring) {
    if (ring) { var gr = x.createLinearGradient(X - r, Y + r, X + r, Y - r); gr.addColorStop(0, '#ffb347'); gr.addColorStop(.5, '#ff4f7b'); gr.addColorStop(1, '#8a5cff'); x.fillStyle = gr; x.beginPath(); x.arc(X, Y, r + 2.4, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, r + .8, 0, 7); x.fill(); }
    var a = x.createLinearGradient(X - r, Y - r, X + r, Y + r); a.addColorStop(0, p[1]); a.addColorStop(1, p[0]); x.fillStyle = a; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
  }
  // a made-up photo: a sky gradient, a sun and two hills, or a still life of shapes
  function photo(x, X, Y, w, h, p, k) {
    x.save(); rr(x, X, Y, w, h, 6); x.clip();
    var gr = x.createLinearGradient(X, Y, X, Y + h); gr.addColorStop(0, p[1]); gr.addColorStop(1, p[0]); x.fillStyle = gr; x.fillRect(X, Y, w, h);
    if (k % 2) {
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(X + w * .7, Y + h * .35, h * .16, 0, 7); x.fill();
      x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.moveTo(X, Y + h); x.lineTo(X + w * .35, Y + h * .45); x.lineTo(X + w * .7, Y + h); x.fill();
      x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.moveTo(X + w * .3, Y + h); x.lineTo(X + w * .72, Y + h * .58); x.lineTo(X + w * 1.1, Y + h); x.fill();
    } else {
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X, Y + h * .72, w, h * .28);
      x.fillStyle = 'rgba(255,255,255,.9)'; rr(x, X + w * .2, Y + h * .25, w * .22, h * .5, 8); x.fill();
      x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.arc(X + w * .62, Y + h * .55, h * .2, 0, 7); x.fill();
    }
    x.restore();
  }
  function card(x, bg) { x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = 8; x.shadowOffsetY = 2; x.fillStyle = bg; rr(x, 8, 8, S - 16, S - 16, 14); x.fill(); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }

  var DRAW = [
    // a search result with a sponsored label
    function (x, k) {
      card(x, '#ffffff');
      bar(x, 20, 20, 160, 22, '#f1f3f4'); x.strokeStyle = '#9aa0a6'; x.lineWidth = 1.6; x.beginPath(); x.arc(33, 30, 4.5, 0, 7); x.moveTo(36.5, 33.5); x.lineTo(40, 37); x.stroke();
      bar(x, 48, 28, 70, 5, '#c4c7cc');
      txt(x, 'Sponsored', 20, 64, 10, '#202124', 700);
      x.fillStyle = '#e8eaed'; x.beginPath(); x.arc(27, 78, 7, 0, 7); x.fill();
      txt(x, WORDS[k % 8] + '.example', 38, 81, 9.5, '#5f6368', 500);
      txt(x, 'Lorem ipsum dolor —', 20, 104, 15, '#1a46c8', 600); txt(x, 'sit amet consectetur', 20, 122, 15, '#1a46c8', 600);
      bar(x, 20, 134, 150, 5, '#bdc1c6'); bar(x, 20, 145, 132, 5, '#bdc1c6'); bar(x, 20, 156, 92, 5, '#bdc1c6');
      bar(x, 20, 170, 46, 9, '#e8f0fe'); bar(x, 72, 170, 52, 9, '#e8f0fe');
    },
    // a square photo post: avatar, photo, heart and caption
    function (x, k) {
      card(x, '#ffffff'); var p = PHOTO[k % PHOTO.length];
      avatar(x, 30, 30, 9, PHOTO[(k + 3) % PHOTO.length], true);
      txt(x, WORDS[k % 8], 46, 34, 11, '#111', 700);
      x.fillStyle = '#333'; [158, 165, 172].forEach(function (d) { x.beginPath(); x.arc(d, 30, 1.6, 0, 7); x.fill(); });
      photo(x, 16, 46, S - 32, 98, p, k);
      heart(x, 28, 150, 15, k % 3 ? '#111' : '#ff3b5c', !(k % 3)); bubbleIcon(x, 56, 158, 6.5, '#111'); plane(x, 80, 157, 7, '#111');
      txt(x, (1 + k * 37 % 9) + ',' + (100 + k * 71 % 899) + ' likes', 20, 182, 10, '#111', 700);
      bar(x, 96, 176, 70, 5, '#c9c9c9');
    },
    // a chat thread with green and white bubbles
    function (x, k) {
      card(x, '#efe7dc');
      x.save(); rr(x, 8, 8, S - 16, S - 16, 14); x.clip();
      x.fillStyle = 'rgba(120,100,70,.07)'; for (var i = 0; i < 40; i++) { x.beginPath(); x.arc((i * 47) % 190 + 10, (i * 83) % 190 + 40, 2.2, 0, 7); x.fill(); }
      x.fillStyle = '#1f5f55'; x.fillRect(8, 8, S - 16, 34);
      x.restore();
      avatar(x, 28, 25, 9, PHOTO[(k + 1) % PHOTO.length]);
      txt(x, ['Lorem', 'Ipsum crew', 'Dolor', 'Amet team'][k % 4], 44, 24, 11, '#fff', 700); txt(x, 'online', 44, 35, 8.5, 'rgba(255,255,255,.75)', 500);
      function bub(X, Y, w, s, mine) {
        x.fillStyle = mine ? '#d6f8c8' : '#ffffff'; x.shadowColor = 'rgba(0,0,0,.08)'; x.shadowBlur = 2; x.shadowOffsetY = 1;
        rr(x, X, Y, w, 24, 8); x.fill(); x.shadowColor = 'transparent';
        txt(x, s, X + 8, Y + 16, 10.5, '#1c1c1c', 500);
        if (mine) { x.strokeStyle = '#34b7f1'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(X + w - 20, Y + 15); x.lineTo(X + w - 17, Y + 18); x.lineTo(X + w - 12, Y + 12); x.moveTo(X + w - 15, Y + 15); x.lineTo(X + w - 12, Y + 18); x.lineTo(X + w - 7, Y + 12); x.stroke(); }
      }
      var L = [['Still on for 7?', 'Lorem ipsum?', 'Dolor sit amet?'], ['Yes! See you', 'On my way', 'Sit amet, yes']];
      bub(18, 54, 108, L[0][k % 3], false); bub(74, 86, 108, L[1][k % 3], true); bub(18, 118, 92, 'Perfect', false); bub(98, 150, 84, 'Lorem :)', true);
    },
    // a banner ad with a big offer and a button
    function (x, k) {
      var p = PHOTO[(k + 2) % PHOTO.length];
      x.save(); x.shadowColor = 'rgba(0,0,0,.14)'; x.shadowBlur = 8; x.shadowOffsetY = 2;
      var gr = x.createLinearGradient(0, 0, S, S); gr.addColorStop(0, p[0]); gr.addColorStop(1, p[1]); x.fillStyle = gr; rr(x, 8, 8, S - 16, S - 16, 14); x.fill(); x.restore();
      x.save(); rr(x, 8, 8, S - 16, S - 16, 14); x.clip(); x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(170, 40, 60, 0, 7); x.fill(); x.beginPath(); x.arc(40, 190, 44, 0, 7); x.fill(); x.restore();
      bar(x, 18, 18, 24, 13, 'rgba(0,0,0,.55)'); txt(x, 'Ad', 23.5, 28, 9, '#fff', 700);
      txt(x, ['-40%', 'NEW', '2 for 1', 'Free'][k % 4], 18, 92, 44, '#fff', 800);
      txt(x, ['Lorem sale', 'Ipsum drop', 'Dolor week', 'Amet trial'][k % 4], 20, 116, 15, '#fff', 600);
      txt(x, 'Ends soon · ipsum dolor', 20, 134, 9.5, 'rgba(255,255,255,.85)', 500);
      bar(x, 20, 150, 92, 28, '#111'); txt(x, 'Shop now', 36, 168, 11.5, '#fff', 700);
    },
    // a short text post with reply, repost and like counts
    function (x, k) {
      card(x, '#ffffff');
      avatar(x, 32, 34, 12, PHOTO[(k + 5) % PHOTO.length]);
      txt(x, ['Lorem Ipsum', 'Dolor Sit', 'Amet Lab', 'Tempor'][k % 4], 52, 32, 12, '#0f1419', 700); txt(x, '@' + WORDS[(k + 2) % 8].replace('.', '_') + ' · 2h', 52, 45, 9.5, '#71767b', 500);
      var lines = [['Lorem ipsum dolor sit amet,', 'consectetur adipiscing elit.', 'Sed do eiusmod tempor.'], ['Hot take: dolor sit amet', 'is the new lorem ipsum.', 'Magna aliqua, friends.'], ['Shipping the new ipsum', 'today. Dolor sit amet', 'to everyone who helped.']][k % 3];
      lines.forEach(function (l, i) { txt(x, l, 20, 76 + i * 18, 12.5, '#0f1419', 500); });
      photo(x, 20, 128, 160, 30, PHOTO[k % PHOTO.length], k + 1);
      bubbleIcon(x, 28, 177, 5, '#71767b'); txt(x, '' + (12 + k * 3), 38, 181, 9, '#71767b', 500);
      x.strokeStyle = '#71767b'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(68, 180); x.lineTo(68, 174); x.lineTo(78, 174); x.moveTo(74, 171); x.lineTo(78, 174); x.lineTo(74, 177); x.stroke(); txt(x, '' + (40 + k * 7), 84, 181, 9, '#71767b', 500);
      heart(x, 122, 172, 11, '#f91880', true); txt(x, '' + (200 + k * 31), 132, 181, 9, '#71767b', 500);
    },
    // a vertical video ad: progress bars, play button, call to action
    function (x, k) {
      var p = PHOTO[(k + 4) % PHOTO.length];
      x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 8; x.shadowOffsetY = 2; x.fillStyle = '#111'; rr(x, 8, 8, S - 16, S - 16, 14); x.fill(); x.restore();
      x.save(); rr(x, 8, 8, S - 16, S - 16, 14); x.clip(); photo(x, 8, 8, S - 16, S - 16, p, k); var sh = x.createLinearGradient(0, 100, 0, 192); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = sh; x.fillRect(8, 100, S - 16, 92); x.restore();
      [0, 1, 2].forEach(function (i) { bar(x, 18 + i * 56, 16, 50, 3, i ? 'rgba(255,255,255,.45)' : '#fff'); });
      avatar(x, 28, 34, 7, PHOTO[(k + 6) % PHOTO.length]); txt(x, WORDS[(k + 4) % 8], 40, 37, 9.5, '#fff', 700); txt(x, 'Sponsored', 40, 48, 8, 'rgba(255,255,255,.8)', 500);
      x.fillStyle = 'rgba(255,255,255,.88)'; x.beginPath(); x.arc(100, 100, 18, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.moveTo(94, 90); x.lineTo(110, 100); x.lineTo(94, 110); x.fill();
      bar(x, 18, 160, 164, 22, 'rgba(255,255,255,.95)'); txt(x, 'Learn more  ›', 70, 175, 10.5, '#111', 700);
    },
    // a product ad: item, rating, price and an add button
    function (x, k) {
      card(x, '#ffffff'); var p = PHOTO[(k + 1) % PHOTO.length];
      x.fillStyle = '#f4f2ee'; rr(x, 16, 16, S - 32, 92, 10); x.fill();
      var gr = x.createLinearGradient(80, 30, 120, 100); gr.addColorStop(0, p[1]); gr.addColorStop(1, p[0]); x.fillStyle = gr;
      if (k % 2) { rr(x, 84, 28, 32, 70, 10); x.fill(); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(92, 22, 16, 9); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(90, 54, 20, 14); }
      else { x.beginPath(); x.ellipse(100, 74, 46, 20, -.12, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(66, 70, 56, 4); x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.ellipse(100, 98, 40, 5, 0, 0, 7); x.fill(); }
      bar(x, 22, 22, 26, 13, '#111'); txt(x, 'Ad', 28.5, 32, 9, '#fff', 700);
      txt(x, ['Lorem bottle', 'Ipsum runner', 'Dolor flask', 'Amet sneaker'][k % 4], 20, 130, 13, '#111', 700);
      x.fillStyle = '#f5b400'; for (var i = 0; i < 5; i++) { var sx = 24 + i * 12, sy = 142; x.beginPath(); for (var j = 0; j < 10; j++) { var rad = j % 2 ? 2.2 : 5, an = -Math.PI / 2 + j * Math.PI / 5; x.lineTo(sx + Math.cos(an) * rad, sy + Math.sin(an) * rad); } x.fill(); }
      txt(x, '(' + (80 + k * 13) + ')', 86, 146, 9, '#777', 500);
      txt(x, '$' + (19 + k * 5 % 60), 20, 178, 20, '#111', 800);
      bar(x, 100, 160, 80, 26, p[0]); txt(x, 'Add to cart', 110, 177, 10.5, '#fff', 700);
    },
  ];

  function build() {
    tiles = [];
    for (var k = 0; k < 28; k++) {
      var src = document.createElement('canvas'); src.width = src.height = S * Q; var x = src.getContext('2d'); x.scale(Q, Q);
      // v*5 + type keeps the colours and words of each card type varied across its copies
      DRAW[k % DRAW.length](x, Math.floor(k / DRAW.length) * 5 + k % DRAW.length);
      // turn the card so its top faces the vanishing point: it lies flat along the wall, upright on the floor
      var t = document.createElement('canvas'); t.width = t.height = S * Q; var y = t.getContext('2d');
      y.translate(0, S * Q); y.rotate(-Math.PI / 2); y.drawImage(src, 0, 0);
      tiles.push(t);
    }
  }
  build(); DEMO.fonts().then(build);

  var sc = DEMO.vscroll({ max: 1, loop: true, speed: .05, wheel: .0004 });
  // mouse drag flies too (touch drag comes from vscroll)
  var dragY = null;
  c.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { dragY = e.clientY; try { c.setPointerCapture(e.pointerId); } catch (_) {} } });
  c.addEventListener('pointermove', function (e) { if (dragY == null) return; sc.target += (dragY - e.clientY) * .0007; dragY = e.clientY; });
  ['pointerup', 'pointercancel'].forEach(function (ev) { c.addEventListener(ev, function () { dragY = null; }); });

  // the pattern toggle: 0 = straight, 1 = swirl. A click eases between them over 0.6s; nothing else moves it.
  var mix = 0, mixFrom = 0, mixTo = 0, mixT0 = 0, btns = [].slice.call(document.querySelectorAll('[data-mode]'));
  function setMode(m) {
    mixFrom = mix; mixTo = m === 'swirl' ? 1 : 0; mixT0 = performance.now();
    if (DEMO.reduce) mix = mixFrom = mixTo;
    btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-mode') === m ? 'true' : 'false'); });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
    // keep Space/Enter on a button from also flying the tunnel
    b.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
  });

  var lastCur = 0, vel = 0, step = DEPTH / RINGS, zAbs = 0;
  function frame(t) {
    var v = sc.cur - lastCur; lastCur = sc.cur;
    // Signed: scroll down flies in, scroll up flies back out. With no scrolling it eases to a full stop.
    vel += (Math.max(-.6, Math.min(.6, v * 14)) - vel) * .08;
    if (Math.abs(vel) < .0004) vel = 0;
    var s = DEMO.reduce ? 0 : Math.abs(vel);
    if (mix !== mixTo) { var q = Math.min(1, (t - mixT0) / 600); q = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; mix = mixFrom + (mixTo - mixFrom) * q; if (q >= 1) mix = mixTo; }
    // zAbs is the distance travelled; off keeps each ring's cards and angle the same as it passes by.
    zAbs += vel * .5; z0 = ((zAbs % step) + step) % step; var off = Math.floor(zAbs / step);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Trails fade in smoothly with speed (no on/off switch, which read as a flicker).
    g.fillStyle = 'rgba(242,239,233,' + (1 - Math.min(.65, s * 3.2)) + ')'; g.fillRect(0, 0, W, H);
    var cx = W / 2 + (DEMO.pointer.sx - W / 2) * .06, cy = H / 2 + (DEMO.pointer.sy - H / 2) * .06, R0 = Math.max(W, H) * .16;
    // Swirl: every ring turns with the distance travelled (so flying back unwinds it), and deeper rings turn faster,
    // like water near a drain (a ring turns 1.4 + 2.3z radians per unit travelled), so each card spirals in toward
    // you; the same z*z term twists the walls into spiral arms. At rest nothing turns.
    var spin = zAbs * (DEMO.reduce ? .7 : 1.4);
    for (var r = RINGS - 1; r >= 0; r--) {
      var z = (r + 1) * step - z0; if (z <= .03) continue;
      var rad = R0 / z, rad2 = R0 / (z + step * .9);
      // At rest a card fills its ring (rad2 to rad); speed pulls its inner edge toward the centre into a streak.
      var stretch = 1 + s * 6, inner = rad2 / stretch;
      var alpha = Math.min(1, (DEPTH - z) / .5) * Math.min(1, z * 3);
      var w = r + off, swirl = mix * (spin - z * z * 1.15);
      for (var i = 0; i < PER; i++) {
        var a = (i / PER) * Math.PI * 2 + w * .37 + swirl, img = tiles[(((w * PER + i) % tiles.length) + tiles.length) % tiles.length];
        var arc = (Math.PI * 2 / PER) * inner * .96;
        g.save(); g.translate(cx, cy); g.rotate(a); g.globalAlpha = alpha;
        g.drawImage(img, inner, -arc / 2, Math.max(2, rad - inner), arc);
        g.restore();
      }
    }
    g.globalAlpha = 1;
    // a small badge at the vanishing point
    g.fillStyle = '#151515'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill();
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, g); }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
