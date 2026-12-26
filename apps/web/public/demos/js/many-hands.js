// Many hands: a ceramics studio's tenth birthday page where the proof is the people. A crowd of small round
// faces, all drawn by this code (flat illustrated heads with varied skin, hair, glasses and shirts), is packed in
// a honeycomb that grows outward from the founders in the middle. A row of year chips sits above it, each with a
// small bar for how many joined. Point at (or tap) a year and the people who joined that year lift and keep
// their colour while everyone else fades to a pencil outline; the big counter rolls to that year's number.
// Point at a face to meet that person: a tag gives a made-up name, role and years, and faint lines run to the
// rest of their team. Arrow keys and the wheel step through the years. Nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('wall'), g = cv.getContext('2d');
  var yearsEl = document.getElementById('years'), numEl = document.getElementById('num'), labEl = document.getElementById('lab');
  var tag = document.getElementById('tag');

  // ---- colours: our own clay-and-oat palette, or one built from the look's colours
  function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return '#' + x.map(function (v, i) { var c = Math.round(v + (y[i] - v) * t); return (c < 16 ? '0' : '') + c.toString(16); }).join(''); }
  var PAPER = T ? T.bg : '#efe6d6', INK = T ? T.fg : '#2a2420', CLAY = T ? T.acc : '#c45a35', GLAZE = T ? T.acc : '#2f5d8c';
  var DISCS = T ? [mix(T.acc, T.bg, .55), mix(T.muted, T.bg, .45), mix(T.acc, T.bg, .75), mix(T.fg, T.bg, .82), mix(T.muted, T.bg, .7), mix(mix(T.acc, T.muted, .5), T.bg, .5)]
    : ['#e8b48e', '#dc9470', '#f0d09c', '#cfae86', '#bccab3', '#ecc5b6', '#b3c6d4'];
  var SKIN = ['#f7d7b8', '#ecc29b', '#d9a47d', '#bd8059', '#91603f', '#66432d'];
  var HAIR = ['#2b1d16', '#4b2f21', '#7c4a2a', '#b5773d', '#dcb46c', '#a3a09b', '#ece6da', '#26212e', '#8e3b2a'];
  var SHIRT = T ? [T.acc, T.fg, T.muted, mix(T.acc, T.fg, .45), '#3f6b4f', '#e0a33a', mix(T.acc, T.bg, .35)]
    : ['#2f5d8c', '#c45a35', '#3f6b4f', '#e0a33a', '#6b4e7a', '#2a2420', '#d8cfbe', '#8a4b3c'];

  // ---- the people (all made up): who, which team, which year
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
  var PER = [6, 8, 9, 11, 10, 14, 15, 16, 17, 20]; // joined each year; 126 in all
  var TEAMS = [
    { n: 'Wheel room', r: ['Thrower', 'Wheel lead', 'Apprentice thrower', 'Handle maker'] },
    { n: 'Glaze bench', r: ['Glaze mixer', 'Glaze lead', 'Test-tile keeper'] },
    { n: 'Kiln yard', r: ['Kiln tech', 'Night firer', 'Wood stacker'] },
    { n: 'Teaching', r: ['Evening teacher', 'Kids class', 'Workshop host'] },
    { n: 'Shop & post', r: ['Shop and orders', 'Packer', 'Market stall'] },
    { n: 'Friends', r: ['Neighbour', 'Clay supplier', 'First customer', 'Photographer'] },
  ];
  var NAMES = ['Mira', 'Tobi', 'Ines', 'Kofi', 'Ana', 'Rui', 'Lena', 'Omar', 'Yuki', 'Bea', 'Sami', 'Noor', 'Jonas', 'Ada', 'Teo', 'Priya', 'Luca', 'Hana', 'Felix', 'Zoe', 'Arlo', 'Maya', 'Idris', 'Elif', 'Pim', 'Rosa', 'Dev', 'Ilse', 'Kai', 'Nell', 'Otto', 'Sana', 'Remy', 'Tara', 'Viggo', 'Wren', 'Asha', 'Bo', 'Cleo', 'Dara', 'Emil', 'Fern', 'Gus', 'Iris', 'Juno', 'Kit', 'Lior', 'Mae', 'Nico', 'Olu', 'Pia', 'Quin', 'Rafa', 'Suki', 'Timo', 'Uma', 'Vera', 'Wim', 'Yara', 'Zia'];
  var people = [];
  YEARS.forEach(function (y, yi) {
    for (var k = 0; k < PER[yi]; k++) {
      var team = (rnd() * TEAMS.length) | 0, left = rnd() < .28 && yi < 8 ? y + 1 + ((rnd() * (2025 - y)) | 0) : 0;
      people.push({
        year: y, yi: yi, team: team, role: TEAMS[team].r[(rnd() * TEAMS[team].r.length) | 0],
        name: NAMES[(rnd() * NAMES.length) | 0] + ' ' + 'ABCDEFGHJKLMNOPRSTVWZ'[(rnd() * 21) | 0] + '.',
        span: y + (left ? ' – ' + Math.min(left, 2025) : ' – now'),
        initials: rnd() < .08, skin: (rnd() * SKIN.length) | 0, hair: (rnd() * HAIR.length) | 0, style: (rnd() * 8) | 0,
        shirt: (rnd() * SHIRT.length) | 0, disc: (rnd() * DISCS.length) | 0, glasses: rnd() < .27, beard: rnd() < .16, ear: rnd() < .2,
        key: yi + rnd() * 3.2, k: 1, lift: 0, ring: 0, x: 0, y: 0,
      });
    }
  });
  people.forEach(function (p) { p.ini = p.name.charAt(0) + p.name.charAt(p.name.length - 2); });
  var N = people.length;

  // ---- one face, drawn in a unit circle; "line" mode is the faded pencil version
  function face(c, p, R, line) {
    var lw = Math.max(1, R * .055);
    function sh(fill) { if (line) { c.fillStyle = PAPER; c.fill(); c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } else { c.fillStyle = fill; c.fill(); } }
    function ell(x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
    c.save();
    ell(0, 0, R, R);
    if (line) { c.fillStyle = PAPER; c.fill(); c.strokeStyle = INK; c.globalAlpha = .45; c.lineWidth = lw; c.stroke(); c.globalAlpha = 1; }
    else { c.fillStyle = p.initials ? GLAZE : DISCS[p.disc]; c.fill(); }
    c.clip();
    if (p.initials) {
      c.fillStyle = line ? INK : PAPER; c.font = '700 ' + (R * .78) + 'px "Space Grotesk",monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(p.ini.toUpperCase(), 0, R * .04); c.restore(); return;
    }
    var hair = HAIR[p.hair], skin = SKIN[p.skin], s = p.style;
    // hair that falls behind the head
    if (s === 1) { c.beginPath(); c.moveTo(-R * .46, -R * .2); c.quadraticCurveTo(-R * .5, R * .62, -R * .3, R * .66); c.lineTo(R * .3, R * .66); c.quadraticCurveTo(R * .5, R * .62, R * .46, -R * .2); c.closePath(); sh(hair); }
    if (s === 6) { ell(0, -R * .42, R * .52, R * .42); sh(hair); }
    // shoulders and neck
    ell(0, R * 1.02, R * .78, R * .5); sh(SHIRT[p.shirt]);
    c.beginPath(); c.rect(-R * .13, R * .2, R * .26, R * .34); sh(skin);
    // ears and head
    ell(-R * .38, -R * .02, R * .08, R * .11); sh(skin); ell(R * .38, -R * .02, R * .08, R * .11); sh(skin);
    ell(0, -R * .06, R * .37, R * .43); sh(skin);
    if (p.beard) { c.beginPath(); c.ellipse(0, -R * .06, R * .37, R * .43, 0, .15, Math.PI - .15); c.closePath(); sh(hair); ell(0, R * .16, R * .12, R * .06); sh(skin); }
    // hair on top
    c.beginPath();
    if (s === 0 || s === 5) { c.ellipse(0, -R * .18, R * .4, R * .34, 0, Math.PI * 1.02, Math.PI * 1.98); if (s === 5) { c.lineTo(R * .38, -R * .2); c.quadraticCurveTo(0, -R * .3, -R * .3, -R * .1); } c.closePath(); sh(hair); }
    else if (s === 1) { c.ellipse(0, -R * .2, R * .42, R * .34, 0, Math.PI, Math.PI * 2); c.quadraticCurveTo(R * .1, -R * .26, -R * .42, -R * .12); c.closePath(); sh(hair); }
    else if (s === 2) { c.ellipse(0, -R * .2, R * .4, R * .32, 0, Math.PI, Math.PI * 2); c.closePath(); sh(hair); ell(0, -R * .6, R * .16, R * .15); sh(hair); }
    else if (s === 3) { for (var a = 0; a < 9; a++) { var an = Math.PI * (1.05 + a * .1); ell(Math.cos(an) * R * .36, -R * .14 + Math.sin(an) * R * .36, R * .12, R * .12); sh(hair); } }
    else if (s === 6) { c.ellipse(0, -R * .22, R * .38, R * .26, 0, Math.PI, Math.PI * 2); c.closePath(); sh(hair); }
    else if (s === 7) { c.ellipse(0, -R * .24, R * .42, R * .34, 0, Math.PI, Math.PI * 2); c.closePath(); sh(SHIRT[(p.shirt + 3) % SHIRT.length]); c.beginPath(); c.rect(-R * .44, -R * .3, R * .88, R * .12); sh(SHIRT[(p.shirt + 3) % SHIRT.length]); }
    // features
    c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = 'round';
    var ey = -R * .06; ell(-R * .14, ey, R * .035, R * .045); c.fill(); ell(R * .14, ey, R * .035, R * .045); c.fill();
    c.lineWidth = Math.max(1, R * .04);
    c.beginPath(); c.moveTo(-R * .2, ey - R * .1); c.lineTo(-R * .09, ey - R * .12); c.moveTo(R * .09, ey - R * .12); c.lineTo(R * .2, ey - R * .1); c.stroke();
    c.beginPath(); c.arc(0, R * .1, R * .1, .3, Math.PI - .3); c.stroke();
    if (!line) { c.fillStyle = 'rgba(214,94,80,.28)'; ell(-R * .22, R * .06, R * .07, R * .045); c.fill(); ell(R * .22, R * .06, R * .07, R * .045); c.fill(); }
    if (p.glasses) { c.lineWidth = Math.max(1, R * .035); c.beginPath(); c.arc(-R * .14, ey, R * .1, 0, 7); c.moveTo(R * .24, ey); c.arc(R * .14, ey, R * .1, 0, 7); c.moveTo(-R * .04, ey); c.lineTo(R * .04, ey); c.stroke(); }
    if (p.ear && !line) { c.fillStyle = CLAY; ell(-R * .39, R * .1, R * .04, R * .04); c.fill(); ell(R * .39, R * .1, R * .04, R * .04); c.fill(); }
    c.restore();
  }

  // ---- layout: a honeycomb shaped like a crowd, founders in the middle
  var W, H, R, dpr, area, sprites = [];
  function layout() {
    dpr = DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    var phone = W < 760;
    area = phone ? { x: 14, y: 176, w: W - 28, h: H - 176 - 120 } : { x: W * .38, y: H * .27, w: W * .62 - Math.max(18, W * .034), h: H - H * .27 - 70 };
    var cx = area.x + area.w / 2, cy = area.y + area.h / 2, ax = area.w / 2, ay = area.h / 2;
    var d = Math.sqrt(Math.PI * ax * ay / (N * .93 * .866)), cells = [];
    for (var tries = 0; tries < 30; tries++) {
      cells = []; seed = 5;
      var rowH = d * .866;
      for (var row = -Math.ceil(ay / rowH) - 1; row <= Math.ceil(ay / rowH) + 1; row++) {
        for (var col = -Math.ceil(ax / d) - 1; col <= Math.ceil(ax / d) + 1; col++) {
          var x = col * d + (row & 1 ? d / 2 : 0), y = row * rowH;
          var q = Math.hypot(x / ax, y / ay) + (rnd() - .5) * .1;
          if (Math.abs(x) + d * .5 < ax && Math.abs(y) + d * .5 < ay) cells.push({ x: cx + x, y: cy + y, q: q });
        }
      }
      if (cells.length >= N) break;
      d *= .97;
    }
    cells.sort(function (a, b) { return a.q - b.q; });
    var order = people.slice().sort(function (a, b) { return a.key - b.key; });
    order.forEach(function (p, i) { p.x = cells[i].x; p.y = cells[i].y; });
    R = d * .45;
    // pre-draw each face twice (colour and pencil) so frames stay cheap
    var S = Math.ceil(R * 2.3 * dpr);
    sprites = people.map(function (p) {
      var out = [];
      [false, true].forEach(function (line) {
        var c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d');
        x.translate(S / 2, S / 2); x.scale(dpr, dpr); face(x, p, R, line); out.push(c);
      });
      return out;
    });
    dirty = true;
  }

  // ---- the year chips, with a small bar for each year's count
  var chips = [], allChip;
  function chip(label, yi) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (yi < 0 ? ' all' : '');
    var bar = document.createElement('i'); bar.className = 'bar'; bar.style.height = (yi < 0 ? 0 : 6 + PER[yi] * 1.6) + 'px';
    var s = document.createElement('span'); s.textContent = label; b.appendChild(bar); b.appendChild(s);
    b.addEventListener('pointerenter', function () { preview(yi); });
    b.addEventListener('focus', function () { preview(yi); });
    b.addEventListener('click', function () { locked = locked === yi && yi >= 0 ? -1 : yi; preview(locked); });
    yearsEl.appendChild(b); return b;
  }
  allChip = chip('All', -1);
  YEARS.forEach(function (y, i) { chips.push(chip(String(y), i)); });
  yearsEl.addEventListener('pointerleave', function () { preview(locked); });

  // ---- the rolling counter
  var digits = [];
  for (var i = 0; i < 3; i++) {
    var d = document.createElement('span'); d.className = 'd'; var col = document.createElement('i');
    for (var n = 0; n < 10; n++) { var bb = document.createElement('b'); bb.textContent = n; col.appendChild(bb); }
    d.appendChild(col); numEl.appendChild(d); digits.push(d);
  }
  if (reduce) digits.forEach(function (d) { d.firstChild.style.transition = 'none'; d.style.transition = 'none'; });
  var widths = [];
  function measure() { var t = digits[0].firstChild.children; for (var n = 0; n < 10; n++) { t[n].style.display = 'inline-block'; widths[n] = t[n].offsetWidth; t[n].style.display = ''; } }
  function roll(v) {
    var s = String(v), pad = ('   ' + s).slice(-3);
    digits.forEach(function (d, k) {
      var ch = pad.charAt(k), blank = ch === ' ';
      d.style.width = blank ? '0px' : widths[+ch] + 'px';
      d.firstChild.style.transform = 'translateY(' + (-(blank ? 0 : +ch) * 10) + '%)';
    });
  }

  var sel = -1, locked = -1, hover = null;
  function preview(yi) {
    sel = yi;
    allChip.classList.toggle('on', yi < 0);
    chips.forEach(function (c, i) { c.classList.toggle('on', i === yi); c.classList.toggle('lock', i === locked); });
    roll(yi < 0 ? N : PER[yi]);
    if (yi < 0) labEl.innerHTML = '<b>pairs of hands</b>since 2016';
    else if (yi === 0) labEl.innerHTML = '<b>joined in 2016</b>the founders';
    else labEl.innerHTML = '<b>joined in ' + YEARS[yi] + '</b>' + (PER[yi] - PER[yi - 1] >= 0 ? '+' : '') + (PER[yi] - PER[yi - 1]) + ' on the year before';
    kick();
  }
  function step(dir) { locked = Math.max(-1, Math.min(YEARS.length - 1, (sel < 0 && dir < 0 ? YEARS.length : sel) + dir)); preview(locked); }
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    if (e.key === 'Escape') { locked = -1; preview(-1); }
  });
  var acc = 0;
  addEventListener('wheel', function (e) { acc += e.deltaY; if (Math.abs(acc) > 140) { step(acc > 0 ? 1 : -1); acc = 0; } }, { passive: true });

  // ---- pointing at a face
  function pick(x, y) {
    var best = null, bd = R * 1.05;
    for (var i = 0; i < N; i++) { var p = people[i], dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = p; } }
    return best;
  }
  function setHover(p) {
    if (p === hover) return; hover = p; kick();
    if (!p) { tag.classList.remove('on'); cv.style.cursor = ''; return; }
    cv.style.cursor = 'pointer';
    tag.querySelector('b').textContent = p.name;
    tag.querySelector('span').textContent = p.role;
    tag.querySelector('em').textContent = TEAMS[p.team].n + ' · ' + p.span;
    tag.classList.add('on');
    var tw = tag.offsetWidth, th = tag.offsetHeight;
    var tx = Math.max(8, Math.min(W - tw - 8, p.x - tw / 2)), ty = p.y - R * 1.5 - th - 8;
    if (ty < 8) ty = p.y + R * 1.6;
    tag.style.left = tx + 'px'; tag.style.top = ty + 'px';
  }
  cv.addEventListener('pointermove', function (e) { setHover(pick(e.clientX, e.clientY)); });
  cv.addEventListener('pointerleave', function () { setHover(null); });
  cv.addEventListener('pointerdown', function (e) { var p = pick(e.clientX, e.clientY); setHover(p); if (!p) { locked = -1; preview(-1); } });

  // ---- drawing
  var dirty = true, running = false;
  function kick() { dirty = true; if (!running) { running = true; requestAnimationFrame(frame); } }
  function frame() {
    var moving = false, ease = reduce ? 1 : .16;
    people.forEach(function (p) {
      var on = sel < 0 || p.yi === sel, mate = hover && hover !== p && p.team === hover.team;
      var tk = on ? 1 : 0, tl = (sel >= 0 && on ? 1 : 0) * .8 + (hover === p ? 1 : 0), tr = (sel >= 0 && on) || hover === p ? 1 : mate ? .6 : 0;
      if (hover && !on && (mate || hover === p)) tk = .55;
      tl = Math.min(1, tl);
      // faces near the founders move a moment sooner, so the change ripples outward
      var e2 = ease * (reduce ? 1 : (1.15 - Math.min(.6, p.key * .04)));
      p.k += (tk - p.k) * e2; p.lift += (tl - p.lift) * e2; p.ring += (tr - p.ring) * e2;
      if (Math.abs(tk - p.k) > .004 || Math.abs(tl - p.lift) > .004 || Math.abs(tr - p.ring) > .004) moving = true;
      else { p.k = tk; p.lift = tl; p.ring = tr; }
    });
    if (dirty || moving) draw();
    dirty = false;
    if (moving) requestAnimationFrame(frame); else running = false;
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    // a soft kiln-glow behind the crowd
    var cx = area.x + area.w / 2, cy = area.y + area.h / 2, rg = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(area.w, area.h) * .6);
    rg.addColorStop(0, mix(CLAY, PAPER, .84)); rg.addColorStop(1, PAPER); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // team lines from the face being pointed at
    if (hover) {
      g.strokeStyle = CLAY; g.lineWidth = 1.6; g.setLineDash([2, 4]);
      people.forEach(function (p) { if (p !== hover && p.team === hover.team) { g.globalAlpha = .9 * p.ring; g.beginPath(); g.moveTo(hover.x, hover.y); g.quadraticCurveTo((hover.x + p.x) / 2, Math.min(hover.y, p.y) - R * 1.4, p.x, p.y); g.stroke(); } });
      g.setLineDash([]); g.globalAlpha = 1;
    }
    var order = people.slice().sort(function (a, b) { return a.lift - b.lift; });
    var S = sprites[0][0].width / dpr;
    order.forEach(function (p) {
      var i = people.indexOf(p), sc = 1 + p.lift * .2, y = p.y - p.lift * R * .28, sz = S * sc;
      if (p.lift > .02) { g.fillStyle = 'rgba(40,24,12,' + (.18 * p.lift) + ')'; g.beginPath(); g.ellipse(p.x, p.y + R * .9, R * .8 * sc, R * .2, 0, 0, 7); g.fill(); }
      if (p.k < .995) { g.globalAlpha = (1 - p.k) * .8 + .1; g.drawImage(sprites[i][1], p.x - sz / 2, y - sz / 2, sz, sz); }
      if (p.k > .005) { g.globalAlpha = p.k; g.drawImage(sprites[i][0], p.x - sz / 2, y - sz / 2, sz, sz); }
      g.globalAlpha = 1;
      if (p.ring > .02) { g.strokeStyle = hover === p ? CLAY : GLAZE; g.lineWidth = 2.2 * p.ring; g.beginPath(); g.arc(p.x, y, R * sc * 1.08, 0, 7); g.stroke(); }
    });
  }

  addEventListener('resize', function () { measure(); layout(); preview(sel); });
  DEMO.fonts(['700 40px "Space Grotesk"', '800 40px "Inter Tight"']).then(function () { measure(); layout(); preview(-1); });
})();
