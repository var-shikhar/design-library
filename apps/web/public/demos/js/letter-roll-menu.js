// Letter-roll menu: a full-screen menu of big words. Point at a word and its letters roll up one after another
// into an outlined second version in the accent colour, the other words dim, and a preview plate opens beside it
// and follows the pointer up and down. Leave and the letters roll back in reverse order. Nothing moves until you
// point (or tap, or tab to a word). Our own code; the plate pictures are drawn here.
(function () {
  var ITEMS = [
    ['Work', 'Selected projects · 24'],
    ['Studio', 'People and process'],
    ['Journal', 'Notes · weekly'],
    ['Shop', 'Prints and objects'],
    ['Contact', 'Say hello'],
  ];
  var menu = document.getElementById('menu'), plate = document.getElementById('plate'), pc = document.getElementById('pc'),
    cap = document.getElementById('cap'), count = document.getElementById('count');
  var ACC = DEMO.col('acc', '#ff6a3d'), BG = DEMO.col('bg', '#111110'), FG = DEMO.col('fg', '#efe9df');
  var rows = [];

  ITEMS.forEach(function (it, i) {
    var li = document.createElement('li'), n = document.createElement('span'), a = document.createElement('a');
    n.className = 'n'; n.textContent = '0' + (i + 1);
    a.href = '#'; a.className = 'w'; a.setAttribute('aria-label', it[0]);
    var letters = [];
    it[0].split('').forEach(function (ch) {
      if (ch === ' ') { var sp = document.createElement('span'); sp.className = 'sp'; a.appendChild(sp); return; }
      var l = document.createElement('span'); l.className = 'l'; l.setAttribute('aria-hidden', 'true');
      var r = document.createElement('span'); r.className = 'r';
      var top = document.createElement('span'); top.textContent = ch;
      var bot = document.createElement('span'); bot.className = 'b'; bot.textContent = ch;
      r.appendChild(top); r.appendChild(bot); l.appendChild(r); a.appendChild(l); letters.push(r);
    });
    li.appendChild(n); li.appendChild(a); menu.appendChild(li);
    rows.push({ li: li, a: a, letters: letters });
    a.addEventListener('click', function (e) { e.preventDefault(); });
  });

  // a two-digit counter whose digits roll like the letters
  function digit() { var d = document.createElement('span'); d.className = 'd'; var col = document.createElement('i');
    col.style.display = 'block'; for (var k = 0; k < 10; k++) { var s = document.createElement('i'); s.textContent = k; col.appendChild(s); }
    d.appendChild(col); return col; }
  count.appendChild(document.createTextNode('('));
  var c1 = digit(), c2 = digit(); count.appendChild(c1.parentNode); count.appendChild(c2.parentNode);
  count.appendChild(document.createTextNode('/0' + ITEMS.length + ')'));
  function setCount(n) { var s = ('0' + n).slice(-2); c1.style.transform = 'translateY(' + (-+s[0]) + 'em)'; c2.style.transform = 'translateY(' + (-+s[1]) + 'em)'; }
  [c1, c2].forEach(function (c) { c.style.transition = 'transform .5s cubic-bezier(.7,0,.18,1)'; });
  setCount(0);

  // plate pictures: one drawn composition per item, in the page's own colours
  var pics = [];
  function paint(i) {
    var w = 720, h = 900, cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d');
    function rnd(k) { var x = Math.sin(k * 91.7 + i * 13.1) * 43758.5453; return x - Math.floor(x); }
    var base = ['#1d2b3a', '#3a2a1f', '#22301f', '#3a1f2b', '#262033'][i];
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    var grd = g.createRadialGradient(w * .3, h * .25, 10, w * .3, h * .25, w * .9); grd.addColorStop(0, ACC); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = .55; g.fillStyle = grd; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    if (i === 0) { for (var k = 0; k < 9; k++) { g.fillStyle = k % 3 ? 'rgba(255,255,255,.12)' : ACC; var x = 60 + (k % 3) * 210, y = 120 + Math.floor(k / 3) * 230; g.fillRect(x, y, 180, 200); } }
    if (i === 1) { for (var k = 0; k < 5; k++) { g.strokeStyle = k === 2 ? ACC : 'rgba(255,255,255,.35)'; g.lineWidth = k === 2 ? 10 : 3; g.beginPath(); g.arc(w / 2, h * .52, 70 + k * 55, 0, Math.PI * 2); g.stroke(); } }
    if (i === 2) { g.fillStyle = 'rgba(255,255,255,.85)'; for (var k = 0; k < 14; k++) { g.globalAlpha = k === 5 ? 1 : .25; g.fillStyle = k === 5 ? ACC : '#fff'; g.fillRect(80, 120 + k * 50, 200 + rnd(k) * 360, 14); } g.globalAlpha = 1; }
    if (i === 3) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(140, 640, 440, 40); g.fillStyle = ACC; g.beginPath(); g.ellipse(w / 2, 500, 120, 150, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(w / 2 - 40, 450, 26, 50, -.4, 0, Math.PI * 2); g.fill(); }
    if (i === 4) { g.font = 'italic 400 300px "Instrument Serif", serif'; g.textAlign = 'center'; g.fillStyle = ACC; g.fillText('hi', w / 2, h * .62);
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.moveTo(90, h * .7); g.lineTo(w - 90, h * .7); g.stroke(); }
    var id = g.getImageData(0, 0, w, h), d = id.data; for (var p = 0; p < d.length; p += 4) { var n = (Math.random() - .5) * 18; d[p] += n; d[p + 1] += n; d[p + 2] += n; } g.putImageData(id, 0, 0);
    return cv;
  }
  var ctx = pc.getContext('2d'); pc.width = 720; pc.height = 900;

  var on = -1, py = innerHeight / 2, toY = gsap.quickTo(plate, 'y', { duration: DEMO.reduce ? .01 : .7, ease: 'power3.out' }),
    toR = gsap.quickTo(plate, 'rotation', { duration: .6, ease: 'power3.out' });
  var ph = function () { return plate.getBoundingClientRect().height || 400; };
  gsap.set(plate, { y: innerHeight / 2 - ph() / 2 });

  function roll(row, up) {
    var n = row.letters.length;
    row.letters.forEach(function (r, i) { r.style.setProperty('--d', (DEMO.reduce ? 0 : (up ? i * 32 : (n - 1 - i) * 22)) + 'ms'); });
  }
  function enter(i) {
    if (i === on) return;
    if (on >= 0) { roll(rows[on], false); rows[on].li.classList.remove('on'); }
    on = i; roll(rows[i], true); rows[i].li.classList.add('on'); menu.classList.add('has-on');
    if (!pics[i]) pics[i] = paint(i);
    ctx.clearRect(0, 0, 720, 900); ctx.drawImage(pics[i], 0, 0);
    cap.textContent = ITEMS[i][1]; plate.classList.add('show'); setCount(i + 1);
    var r = rows[i].a.getBoundingClientRect(); place(r.top + r.height / 2);
  }
  function leave() {
    if (on < 0) return; roll(rows[on], false); rows[on].li.classList.remove('on'); menu.classList.remove('has-on');
    on = -1; plate.classList.remove('show'); setCount(0); toR(0);
  }
  function place(y) { var h = ph(); y = Math.max(h / 2 + 20, Math.min(innerHeight - h / 2 - 20, y)); toY(y - h / 2); }

  var lastY = null;
  rows.forEach(function (row, i) {
    row.li.addEventListener('pointerenter', function () { enter(i); });
    row.a.addEventListener('focus', function () { enter(i); });
    row.a.addEventListener('blur', function () { if (on === i) leave(); });
    row.li.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { if (on === i) leave(); else enter(i); } });
  });
  menu.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') leave(); });
  addEventListener('pointermove', function (e) {
    if (on < 0) { lastY = e.clientY; return; }
    place(e.clientY);
    if (lastY !== null && !DEMO.reduce) toR(Math.max(-8, Math.min(8, (e.clientY - lastY) * .4)));
    lastY = e.clientY;
    clearTimeout(window.__lrm); window.__lrm = setTimeout(function () { toR(0); }, 120);
  });
  addEventListener('resize', function () { if (on >= 0) { var r = rows[on].a.getBoundingClientRect(); place(r.top + r.height / 2); } });
})();
