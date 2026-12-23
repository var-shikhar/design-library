// Fanned choice cards: two or three tilted, overlapping cards to choose between. Point at one and it turns
// upright and comes forward while the others lean away; it tilts a little toward the cursor. Click (or press
// Enter) and it opens to the full screen. Our own code and drawn pictures; nothing moves until you point.
(function () {
  var PLACES = [
    { name: 'Lisbon', sub: 'Lorem · 4 days by the sea', paint: sea },
    { name: 'Kyoto', sub: 'Ipsum · 6 days of temples', paint: hills },
    { name: 'Oaxaca', sub: 'Dolor · 5 days in the desert', paint: desert },
  ];
  function rnd(i) { var x = Math.sin(i * 51.3 + 7.7) * 43758.5453; return x - Math.floor(x); }
  function canvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; var a = c.getContext('2d'); f(a, w, h);
    var id = a.getImageData(0, 0, w, h), d = id.data; for (var p = 0; p < d.length; p += 4) { var n = (Math.random() - .5) * 22; d[p] += n; d[p + 1] += n; d[p + 2] += n; } a.putImageData(id, 0, 0); return c.toDataURL('image/jpeg', .86); }
  function sea(a, w, h) {
    var s = a.createLinearGradient(0, 0, 0, h * .6); s.addColorStop(0, '#f6b38a'); s.addColorStop(1, '#f9dcc0'); a.fillStyle = s; a.fillRect(0, 0, w, h);
    a.fillStyle = '#fff1df'; a.beginPath(); a.arc(w * .62, h * .44, w * .16, 0, 7); a.fill();
    var sea = a.createLinearGradient(0, h * .55, 0, h); sea.addColorStop(0, '#3e7fa6'); sea.addColorStop(1, '#0f2d44'); a.fillStyle = sea; a.fillRect(0, h * .55, w, h * .45);
    for (var i = 0; i < 40; i++) { a.fillStyle = 'rgba(255,236,214,' + (.15 + rnd(i) * .35) + ')'; a.fillRect(w * (.4 + rnd(i + 1) * .4), h * (.57 + rnd(i + 2) * .3), w * (.03 + rnd(i + 3) * .12), 2); }
    a.fillStyle = '#c55a3c'; for (var k = 0; k < 6; k++) { var x = w * k / 6, ht = h * (.1 + rnd(k + 9) * .12); a.fillRect(x, h * .55 - ht, w / 6 - 3, ht); a.fillStyle = k % 2 ? '#e7c9a4' : '#c55a3c'; }
  }
  function hills(a, w, h) {
    var s = a.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#e9dfd0'); s.addColorStop(1, '#b9a68d'); a.fillStyle = s; a.fillRect(0, 0, w, h);
    a.fillStyle = '#d64933'; a.beginPath(); a.arc(w * .3, h * .3, w * .13, 0, 7); a.fill();
    [['#8c9a7e', .55, .2], ['#5e6f55', .65, .16], ['#34422f', .78, .12]].forEach(function (r, j) { a.fillStyle = r[0]; a.beginPath(); a.moveTo(0, h); for (var x = 0; x <= w; x += 8) a.lineTo(x, h * r[1] - Math.sin(x / w * 5 + j * 2) * h * r[2] * .5 - Math.sin(x / w * 13 + j) * h * .02); a.lineTo(w, h); a.fill(); });
    a.fillStyle = '#c23b26'; var gx = w * .62, gy = h * .7; a.fillRect(gx - w * .12, gy - h * .17, w * .24, h * .018); a.fillRect(gx - w * .1, gy - h * .135, w * .2, h * .012); a.fillRect(gx - w * .085, gy - h * .17, w * .02, h * .17); a.fillRect(gx + w * .065, gy - h * .17, w * .02, h * .17);
  }
  function desert(a, w, h) {
    var s = a.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#2c3d7a'); s.addColorStop(.55, '#e27a4f'); s.addColorStop(1, '#f2c58a'); a.fillStyle = s; a.fillRect(0, 0, w, h);
    for (var i = 0; i < 50; i++) { a.fillStyle = 'rgba(255,255,255,' + rnd(i) * .7 + ')'; a.fillRect(rnd(i + 1) * w, rnd(i + 2) * h * .35, 1.5, 1.5); }
    a.fillStyle = '#a3482e'; a.beginPath(); a.moveTo(0, h * .72); a.quadraticCurveTo(w * .4, h * .6, w, h * .7); a.lineTo(w, h); a.lineTo(0, h); a.fill();
    function cactus(x, y, s) { a.fillStyle = '#2f5a3a'; a.beginPath(); a.roundRect(x - s * .1, y - s, s * .2, s, s * .1); a.fill(); a.beginPath(); a.roundRect(x - s * .38, y - s * .62, s * .14, s * .36, s * .07); a.fill(); a.beginPath(); a.roundRect(x - s * .38, y - s * .34, s * .3, s * .12, s * .06); a.fill(); a.beginPath(); a.roundRect(x + s * .22, y - s * .78, s * .14, s * .4, s * .07); a.fill(); a.beginPath(); a.roundRect(x + s * .05, y - s * .5, s * .3, s * .12, s * .06); a.fill(); }
    cactus(w * .3, h * .8, h * .3); cactus(w * .75, h * .78, h * .2);
  }
  var deck = document.getElementById('deck'), full = document.getElementById('full'), cards = [];
  var n = PLACES.length, BASE = function (i) { var k = i - (n - 1) / 2; return { r: k * 11, x: k * Math.min(170, innerWidth * .17), y: Math.abs(k) * 14 }; };
  PLACES.forEach(function (p, i) {
    var c = document.createElement('div'); c.className = 'card'; c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'Open ' + p.name);
    c.style.backgroundImage = 'url(' + canvas(420, 588, p.paint) + ')'; c.innerHTML = '<h2>' + p.name + '</h2><span>' + p.name + ' by lorem</span>';
    deck.appendChild(c); cards.push(c); p.img = c.style.backgroundImage;
    c.addEventListener('pointerenter', function () { focus(i); }); c.addEventListener('focus', function () { focus(i); });
    c.addEventListener('pointermove', function (e) { if (hot !== i) return; var r = c.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; gsap.to(c, { rotationY: dx * 14, rotationX: -dy * 12, duration: .4, overwrite: 'auto' }); });
    c.addEventListener('click', function () { open(i); }); c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
  });
  deck.addEventListener('pointerleave', function () { focus(-1); });
  var hot = -1;
  function place(i, j, d) {
    var b = BASE(i), w = cards[i].offsetWidth, h = cards[i].offsetHeight, on = j === i, away = j < 0 ? 0 : (i < j ? -1 : 1);
    gsap.to(cards[i], { x: b.x - w / 2 + away * 40 * (j >= 0 && !on ? 1 : 0), y: b.y - h / 2 + (on ? -24 : 0), rotation: on ? 0 : b.r + away * 6, scale: on ? 1.06 : (j >= 0 ? .96 : 1), rotationX: 0, rotationY: 0, zIndex: on ? 10 : n - Math.abs(i - (n - 1) / 2), duration: d == null ? .6 : d, ease: 'power3.out' });
  }
  function focus(j) { hot = j; cards.forEach(function (c, i) { place(i, j); }); }
  function open(i) {
    var c = cards[i], r = c.getBoundingClientRect(), p = PLACES[i];
    if (!p.big) { var bw = Math.min(innerWidth, 1600), bh = Math.min(innerHeight, 1000); p.big = 'url(' + canvas(bw, bh, p.paint) + ')'; }
    full.style.backgroundImage = p.big; document.getElementById('fullName').textContent = p.name; document.getElementById('fullSub').textContent = p.sub;
    full.style.display = 'block';
    gsap.fromTo(full, { clipPath: 'inset(' + r.top + 'px ' + (innerWidth - r.right) + 'px ' + (innerHeight - r.bottom) + 'px ' + r.left + 'px round 22px)' }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: DEMO.reduce ? .01 : .8, ease: 'expo.inOut' });
    gsap.fromTo('#fullName,#fullSub', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: .08, delay: .45, duration: .6, ease: 'expo.out' });
    document.getElementById('back').focus({ preventScroll: true });
  }
  document.getElementById('back').addEventListener('click', function () { gsap.to(full, { opacity: 0, duration: .35, onComplete: function () { full.style.display = 'none'; full.style.opacity = 1; } }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && full.style.display === 'block') document.getElementById('back').click(); });
  function layout() { cards.forEach(function (c, i) { place(i, hot, 0); }); }
  addEventListener('resize', layout);
  DEMO.fonts().then(layout);
})();
