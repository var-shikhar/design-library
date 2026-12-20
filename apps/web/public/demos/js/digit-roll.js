// Digit roll: a studio's location as big coordinates. Point at a city and every digit rolls like an odometer to
// the new place, one column after another, while a marker slides across a dotted globe grid. Static until you
// point (or tap). Our own code; the coordinates are public facts, rounded.
(function () {
  var PLACES = [
    ['Lisbon', 38.7223, -9.1393, 'UTC+0'], ['Tokyo', 35.6762, 139.6503, 'UTC+9'], ['Nairobi', -1.2921, 36.8219, 'UTC+3'],
    ['Reykjavík', 64.1466, -21.9426, 'UTC+0'], ['Buenos Aires', -34.6037, -58.3816, 'UTC−3'],
  ];
  var coord = document.getElementById('coord'), meta = document.getElementById('meta'), list = document.getElementById('cities');
  // "38.7223°N, 009.1393°W": fixed width so each column always holds the same kind of character.
  function fmt(p) { var la = Math.abs(p[1]).toFixed(4).padStart(7, '0'), lo = Math.abs(p[2]).toFixed(4).padStart(8, '0'); return la + '°' + (p[1] >= 0 ? 'N' : 'S') + ', ' + lo + '°' + (p[2] >= 0 ? 'E' : 'W'); }
  var DIG = '0123456789', NS = 'NS', EW = 'EW', cols = [];
  function build(str) {
    coord.innerHTML = '';
    str.split('').forEach(function (ch, i) {
      var set = /\d/.test(ch) ? DIG : ch === 'N' || ch === 'S' ? NS : ch === 'E' || ch === 'W' ? EW : null;
      if (!set) { var f = document.createElement('span'); f.className = 'fix'; f.textContent = ch === ' ' ? '\u00a0' : ch; coord.appendChild(f); cols.push(null); return; }
      var col = document.createElement('span'); col.className = 'col'; var reel = document.createElement('span'); reel.className = 'reel';
      // four copies of the set, so a roll can travel up to two turns and still land on the right character
      for (var k = 0; k < 4; k++) set.split('').forEach(function (s) { var e = document.createElement('span'); e.textContent = s; reel.appendChild(e); });
      col.appendChild(reel); coord.appendChild(col);
      var idx = set.indexOf(ch) + set.length; reel.style.transform = 'translateY(' + (-idx) + 'em)';
      cols.push({ reel: reel, set: set, idx: idx });
    });
  }
  var current = 0;
  function go(n) {
    if (n === current) return; var str = fmt(PLACES[n]); current = n;
    str.split('').forEach(function (ch, i) {
      var c = cols[i]; if (!c) return;
      var target = c.set.indexOf(ch), len = c.set.length, base = c.idx % len;
      // always roll forward, at least one full turn for digits, so the motion reads as a real counter
      var steps = (target - base + len) % len + (len > 2 ? len : 0); if (steps === 0 && len > 2) steps = len;
      var to = c.idx + steps;
      animate(c, to, i);
    });
    var p = PLACES[n]; meta.textContent = 'Studio · ' + p[0] + ' · ' + p[3];
    [].forEach.call(list.children, function (b, j) { b.setAttribute('aria-current', j === n ? 'true' : 'false'); });
    gsap.to(marker, { lat: p[1], lon: p[2], duration: DEMO.reduce ? .01 : 1.1, ease: 'power3.inOut', onUpdate: drawMap });
  }
  function animate(c, to, i) {
    var from = c.idx, o = { v: from }; c.idx = to;
    gsap.to(o, { v: to, duration: DEMO.reduce ? .01 : .9 + i * .03, delay: DEMO.reduce ? 0 : i * .025, ease: 'power3.inOut', onUpdate: function () { c.reel.style.transform = 'translateY(' + (-o.v) + 'em)'; },
      onComplete: function () { var len = c.set.length; if (c.idx >= len * 2) { c.idx -= len; c.reel.style.transform = 'translateY(' + (-c.idx) + 'em)'; } } });
  }
  PLACES.forEach(function (p, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'city'; b.textContent = p[0]; b.setAttribute('aria-current', i === 0 ? 'true' : 'false');
    b.addEventListener('pointerenter', function () { go(i); }); b.addEventListener('focus', function () { go(i); }); b.addEventListener('click', function () { go(i); });
    list.appendChild(b);
  });
  // the dotted globe grid with a marker
  var cv = document.getElementById('map'), g = cv.getContext('2d'), W, H, dpr, marker = { lat: PLACES[0][1], lon: PLACES[0][2] };
  function drawMap() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var mw = Math.min(W * .9, H * 1.7), mh = mw / 2, mx = (W - mw) / 2, my = H * .4 - mh / 2;
    var ink = DEMO.col ? DEMO.col('fg', '#121212') : '#121212';
    g.fillStyle = ink; g.globalAlpha = .12;
    for (var la = -80; la <= 80; la += 5) for (var lo = -180; lo < 180; lo += 5) g.fillRect(mx + (lo + 180) / 360 * mw, my + (90 - la) / 180 * mh, 1.4, 1.4);
    g.globalAlpha = 1;
    var x = mx + (marker.lon + 180) / 360 * mw, y = my + (90 - marker.lat) / 180 * mh, acc = DEMO.col ? DEMO.col('acc', '#ff4d1c') : '#ff4d1c';
    g.strokeStyle = acc; g.lineWidth = 1; g.globalAlpha = .55; g.beginPath(); g.moveTo(mx, y); g.lineTo(mx + mw, y); g.moveTo(x, my); g.lineTo(x, my + mh); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = acc; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = acc; g.beginPath(); g.arc(x, y, 14, 0, 7); g.stroke();
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(cv); drawMap(); }
  build(fmt(PLACES[0]));
  addEventListener('resize', resize); DEMO.fonts().then(resize);
})();
