// Three make one: a made-up shared-allotment app, "Plot", whose hero is a small working plot that teaches the app's
// one rule by doing it. A 5 x 4 board of tilled soil squares sits on an oat tray with a few things already growing.
// Click a square (or move with the arrow keys and press Enter) to plant the next seed packet there. When three or
// more of the same stage touch, they slide together into the square you just planted and grow one stage: seed,
// sprout, herb pot, raised bed, greenhouse. Merges chain, so one well-placed seed can grow all the way up. Pointing
// at an empty square answers first: a faint copy of the packet appears and the pieces that would join lean toward it,
// with a tag naming what it would grow into. A harvest counter, a score and a five-rung ladder follow progress; the
// tool strips at the edges slide with the scroll wheel. Sound is off until the visitor turns it on (a soft pluck
// made in code). Our own code, drawings and words; nothing moves until you point, click, scroll or press a key.
(function () {
  var reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  var COLS = 5, ROWS = 4, N = COLS * ROWS;
  var NAMES = ['Seed', 'Sprout', 'Herb pot', 'Raised bed', 'Greenhouse'];
  var START = [ // -1 empty; 0 seed, 1 sprout, 2 herb pot, 3 raised bed
    -1, -1, 1, 1, -1,
    0, 0, -1, 3, 1,
    -1, 2, 2, -1, 1,
    0, -1, -1, 2, 2,
  ];
  var TRY = 7; // the square the "try here" note points at
  var CYCLE = [0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 2, 0, 3, 0, 1];
  var boardEl = document.getElementById('board'), piecesEl = document.getElementById('pieces'), burst = document.getElementById('burst');
  var tag = document.getElementById('tag'), tryNote = document.getElementById('tryNote'), packet = document.getElementById('packet');
  var nextName = document.getElementById('nextName'), thenName = document.getElementById('thenName');
  var harvEl = document.getElementById('harv'), scoreEl = document.getElementById('score'), ladder = document.getElementById('ladder');
  var resetBtn = document.getElementById('reset'), sndBtn = document.getElementById('snd');

  // ---- drawings: five stages, flat shapes, our own
  function art(stage) {
    var sh = '<ellipse cx="50" cy="86" rx="30" ry="7" fill="rgba(70,36,16,.28)"/>';
    if (stage === 0) return sh +
      '<path d="M22 84C26 66 38 60 50 60s24 6 28 24Z" fill="#8f5233"/><path d="M30 76c6-4 12-5 18-4" stroke="#6e3c22" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="52" cy="60" rx="9" ry="6" transform="rotate(-24 52 60)" fill="#f6e6c4"/><path d="M47 62c3-2 6-3 10-3" stroke="#d8c095" stroke-width="1.6" fill="none"/>';
    if (stage === 1) return sh +
      '<path d="M24 86C28 72 38 68 50 68s22 4 26 18Z" fill="#8f5233"/>' +
      '<path d="M50 70C50 56 49 46 52 36" stroke="#4f7a47" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M51 44C40 44 30 38 28 26c12-1 22 5 23 18Z" fill="#7fae6c"/><path d="M52 40c6-10 16-14 26-12-2 12-12 17-26 12Z" fill="#5f8f54"/>' +
      '<path d="M31 29c7 3 13 8 19 14" stroke="#4f7a47" stroke-width="1.6" fill="none"/>';
    if (stage === 2) return sh +
      '<circle cx="36" cy="36" r="14" fill="#5f8f54"/><circle cx="62" cy="32" r="16" fill="#6f9e60"/><circle cx="50" cy="22" r="13" fill="#86b873"/><circle cx="48" cy="42" r="13" fill="#7aa96a"/>' +
      '<circle cx="42" cy="24" r="2.4" fill="#4f7a47"/><circle cx="64" cy="26" r="2.4" fill="#4f7a47"/><circle cx="56" cy="40" r="2.4" fill="#4f7a47"/>' +
      '<path d="M26 50h48l-6 36H32Z" fill="#d0663f"/><rect x="22" y="46" width="56" height="11" rx="3" fill="#e07b52"/><path d="M33 66h34" stroke="#b5502d" stroke-width="2.4" stroke-linecap="round"/>';
    if (stage === 3) return '<ellipse cx="50" cy="88" rx="40" ry="7" fill="rgba(70,36,16,.28)"/>' +
      '<path d="M10 40h80v42H10Z" fill="#c99a5e"/><path d="M10 54h80M10 68h80" stroke="#a7783f" stroke-width="2"/><path d="M10 82h80" stroke="#8f6331" stroke-width="3"/>' +
      '<path d="M14 30h72l4 10H10Z" fill="#e2c48f"/><path d="M16 32h68v8H16Z" fill="#7a4428"/>' +
      '<circle cx="24" cy="30" r="8" fill="#6f9e60"/><circle cx="38" cy="27" r="9" fill="#86b873"/><circle cx="54" cy="29" r="8" fill="#5f8f54"/><circle cx="68" cy="26" r="9" fill="#7aa96a"/><circle cx="80" cy="30" r="7" fill="#6f9e60"/>' +
      '<circle cx="45" cy="33" r="5" fill="#d9462b"/><circle cx="73" cy="34" r="4.6" fill="#d9462b"/><path d="M44 28l1 3M72 30l1 3" stroke="#3f6a38" stroke-width="1.6"/>';
    return '<ellipse cx="50" cy="90" rx="44" ry="6" fill="rgba(70,36,16,.3)"/>' +
      '<path d="M8 50L50 14l42 36v38H8Z" fill="rgba(214,236,226,.92)"/>' +
      '<circle cx="28" cy="74" r="9" fill="#6f9e60"/><circle cx="44" cy="70" r="10" fill="#86b873"/><circle cx="62" cy="72" r="9" fill="#5f8f54"/><circle cx="76" cy="75" r="8" fill="#7aa96a"/>' +
      '<circle cx="50" cy="76" r="4.5" fill="#d9462b"/><circle cx="34" cy="80" r="4" fill="#d9462b"/>' +
      '<path d="M8 50L50 14l42 36v38H8Z" fill="none" stroke="#3d5b4a" stroke-width="3.6" stroke-linejoin="round"/><path d="M8 50h84M29 32v56M50 14v74M71 32v56M8 68h84" stroke="#3d5b4a" stroke-width="2"/>' +
      '<path d="M20 44l14-12M56 22l10 8" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="42" y="72" width="16" height="16" fill="#3d5b4a"/><rect x="5" y="86" width="90" height="5" rx="2" fill="#8f6331"/>';
  }
  function svgOf(stage) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + art(stage) + '</svg>'; }

  // ---- the tool strips
  var TOOLS = [
    '<path d="M17 4c5 0 8 4 8 10s-4 9-8 9-8-3-8-9 3-10 8-10Z"/><path d="M17 23v9"/><rect class="f" x="14" y="30" width="6" height="3" rx="1.5"/>',
    '<path d="M6 14h18v14H6Z"/><path d="M24 17l7-6"/><path d="M29 8l4 4"/><path d="M10 14c0-5 3-8 5-8s5 3 5 8"/>',
    '<path d="M17 3v14"/><path d="M10 17h14v6c0 4-3 7-7 7s-7-3-7-7Z"/><path d="M13 23v6M17 23v8M21 23v6"/>',
    '<path d="M9 30V14c0-2 1-3 2.5-3S14 12 14 14V8c0-2 1-3 2.5-3S19 6 19 8v5c0-2 1-3 2.5-3S24 11 24 13v9c0 5-3 8-8 8Z"/>',
    '<path d="M8 6h18v24H8Z"/><path d="M8 12h18"/><circle class="f" cx="17" cy="21" r="3.4"/>',
    '<circle cx="17" cy="17" r="10"/><circle cx="17" cy="17" r="3"/><path d="M27 17h6"/>',
  ];
  ['runL', 'runR'].forEach(function (id, s) {
    var html = ''; for (var r = 0; r < 6; r++) TOOLS.forEach(function (t, i) { html += '<svg viewBox="0 0 34 34">' + TOOLS[(i + s * 3) % TOOLS.length] + '</svg>'; });
    document.getElementById(id).innerHTML = html;
  });
  var runL = document.getElementById('runL'), runR = document.getElementById('runR');
  var stripT = 0, stripC = 0;
  addEventListener('wheel', function (e) { stripT += e.deltaY * .35; }, { passive: true });

  // ---- the ladder of stages
  ladder.innerHTML = NAMES.map(function (n, i) { return (i ? '<span class="x3">×3→</span>' : '') + '<div class="rung" data-i="' + i + '">' + svgOf(i) + '<span>' + n + '</span></div>'; }).join('');
  var rungs = [].slice.call(ladder.querySelectorAll('.rung'));

  // ---- board
  var cells = [], grid = [], els = [], step = 0, score = 0, harvest = 0, best = 0, busy = false, kb = -1, hover = -1;
  for (var i = 0; i < N; i++) { var c = document.createElement('div'); c.className = 'cell'; c.setAttribute('role', 'gridcell'); c.dataset.i = i; boardEl.appendChild(c); cells.push(c); }
  var CELL = 96, GAP = 8;
  function layout() {
    var wrap = document.querySelector('.wrap'), H = wrap.clientHeight, W = innerWidth;
    var avH = H - 36 - 90 - 40 - 24, avW = Math.min(W * (W < 860 ? .86 : .5), 640) - 24;
    GAP = Math.max(5, Math.min(9, Math.round(avW / 70)));
    CELL = Math.max(52, Math.floor(Math.min((avH - GAP * 3) / ROWS, (avW - GAP * 4) / COLS, 124)));
    document.documentElement.style.setProperty('--cell', CELL + 'px');
    document.documentElement.style.setProperty('--gap', GAP + 'px');
    els.forEach(function (e, k) { if (e) place(e, k, 1, true); });
    var tr = cellXY(TRY); tryNote.style.left = (12 + tr[0] + CELL * .5) + 'px'; tryNote.style.top = (12 + tr[1] + CELL * .92) + 'px';
  }
  function cellXY(k) { return [(k % COLS) * (CELL + GAP), Math.floor(k / COLS) * (CELL + GAP)]; }
  function place(e, k, s, now) {
    var p = cellXY(k);
    if (now) e.style.transition = 'none';
    e.style.transform = 'translate(' + (12 + p[0]) + 'px,' + (12 + p[1]) + 'px) scale(' + (s == null ? 1 : s) + ')';
    if (now) { e.offsetWidth; e.style.transition = ''; }
  }
  function makePiece(stage, k, cls) {
    var e = document.createElement('div'); e.className = 'pc' + (cls ? ' ' + cls : ''); e.innerHTML = svgOf(stage);
    piecesEl.appendChild(e); place(e, k, 1, true); return e;
  }
  function neighbours(k) {
    var r = Math.floor(k / COLS), c = k % COLS, out = [];
    if (r > 0) out.push(k - COLS); if (r < ROWS - 1) out.push(k + COLS); if (c > 0) out.push(k - 1); if (c < COLS - 1) out.push(k + 1);
    return out;
  }
  function group(g, k, stage) { // the touching pieces of one stage, from square k (which counts as that stage)
    var seen = {}, out = [], q = [k]; seen[k] = 1;
    while (q.length) { var a = q.shift(); out.push(a); neighbours(a).forEach(function (b) { if (!seen[b] && g[b] === stage) { seen[b] = 1; q.push(b); } }); }
    return out;
  }
  // What planting `stage` at k would do, without doing it: the chain of merges and the final stage.
  function simulate(k, stage) {
    var g = grid.slice(), chain = [];
    g[k] = stage;
    while (stage < 4) {
      var grp = group(g, k, stage);
      if (grp.length < 3) break;
      chain.push({ stage: stage, from: grp.filter(function (x) { return x !== k; }) });
      grp.forEach(function (x) { g[x] = -1; }); stage++; g[k] = stage;
    }
    return { chain: chain, final: stage };
  }

  function packetStage(o) { return CYCLE[(step + (o || 0)) % CYCLE.length]; }
  function showPacket(flip) {
    packet.innerHTML = svgOf(packetStage());
    nextName.textContent = NAMES[packetStage()]; thenName.textContent = NAMES[packetStage(1)];
    if (flip && !reduce) { packet.classList.add('flip'); setTimeout(function () { packet.classList.remove('flip'); }, 260); }
  }
  function updateHud() {
    harvEl.textContent = Math.min(harvest, 1); scoreEl.textContent = score;
    document.body.classList.toggle('won', harvest > 0);
    best = Math.max(best, grid.reduce(function (m, s) { return Math.max(m, s); }, -1));
    rungs.forEach(function (r, i) { r.classList.toggle('on', i <= best); r.classList.toggle('now', i === best); });
    var full = grid.every(function (s) { return s >= 0; });
    resetBtn.classList.toggle('nudge', full);
    cells.forEach(function (c, k) { c.classList.toggle('full', grid[k] >= 0); });
  }

  // ---- preview: point at an empty square and the board answers first
  var ghost = null, leaning = [];
  function clearPreview() {
    if (ghost) { ghost.remove(); ghost = null; }
    leaning.forEach(function (k) { if (els[k]) place(els[k], k, 1); }); leaning = [];
    tag.classList.remove('on');
  }
  function preview(k) {
    clearPreview();
    if (k < 0 || busy || grid[k] >= 0) return;
    var st = packetStage(), sim = simulate(k, st);
    ghost = makePiece(st, k, 'ghost');
    var p = cellXY(k);
    if (sim.chain.length) {
      sim.chain.forEach(function (link) {
        link.from.forEach(function (x) {
          if (!els[x]) return; leaning.push(x);
          var q = cellXY(x), dx = (p[0] - q[0]) * .14, dy = (p[1] - q[1]) * .14;
          els[x].style.transform = 'translate(' + (12 + q[0] + dx) + 'px,' + (12 + q[1] + dy) + 'px) scale(.96)';
        });
      });
      tag.textContent = (sim.chain.length > 1 ? 'Chain ×' + sim.chain.length + ' → ' : '3 → ') + NAMES[sim.final];
    } else tag.textContent = 'Plant ' + NAMES[st].toLowerCase();
    tag.style.left = (12 + p[0] + CELL / 2) + 'px'; tag.style.top = (12 + p[1] - 6) + 'px';
    tag.classList.add('on');
  }
  boardEl.addEventListener('pointermove', function (e) {
    var c = e.target.closest('.cell'), k = c ? +c.dataset.i : -1;
    if (k !== hover) { hover = k; preview(k); }
  });
  boardEl.addEventListener('pointerleave', function () { hover = -1; clearPreview(); });

  // ---- planting and merging
  function sparkle(k, stage) {
    if (reduce) return;
    var p = cellXY(k), cx = 12 + p[0] + CELL / 2, cy = 12 + p[1] + CELL / 2, cols = ['#7fae6c', '#d9462b', '#f2c14e', '#fbf3e3'];
    for (var j = 0; j < 9; j++) {
      var a = j / 9 * Math.PI * 2 + stage, r = CELL * (.42 + (j % 3) * .08);
      var leaf = document.createElementNS(NS, 'ellipse');
      leaf.setAttribute('rx', 5); leaf.setAttribute('ry', 2.6); leaf.setAttribute('fill', cols[j % 4]);
      burst.appendChild(leaf);
      leaf.animate([
        { transform: 'translate(' + cx + 'px,' + cy + 'px) rotate(' + (a * 57) + 'deg) scale(.3)', opacity: 1 },
        { transform: 'translate(' + (cx + Math.cos(a) * r) + 'px,' + (cy + Math.sin(a) * r) + 'px) rotate(' + (a * 57 + 120) + 'deg) scale(1)', opacity: 0 },
      ], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (l) { return function () { l.remove(); }; })(leaf);
    }
  }
  function plant(k) {
    if (busy || k < 0 || grid[k] >= 0) return;
    tryNote.classList.add('gone'); cells[TRY].classList.remove('try');
    clearPreview();
    var st = packetStage(); step++; showPacket(true);
    grid[k] = st; els[k] = makePiece(st, k, reduce ? '' : 'land');
    blip(st, .5);
    var sim = simulate(k, st);
    if (!sim.chain.length) { updateHud(); return; }
    busy = true;
    var i2 = 0;
    (function next() {
      var link = sim.chain[i2++];
      if (!link) { busy = false; updateHud(); if (hover >= 0) preview(hover); return; }
      link.from.forEach(function (x) { var e = els[x]; els[x] = null; grid[x] = -1; place(e, k, .35); e.style.opacity = 0; setTimeout(function () { e.remove(); }, 300); });
      setTimeout(function () {
        var ns = link.stage + 1; grid[k] = ns;
        var e = els[k]; e.innerHTML = svgOf(ns); e.classList.remove('land', 'pop'); e.offsetWidth; if (!reduce) e.classList.add('pop');
        score += Math.pow(3, ns) * 10; if (ns === 4) harvest++;
        sparkle(k, ns); blip(ns, 1); updateHud();
        setTimeout(next, reduce ? 0 : 420);
      }, reduce ? 0 : 270);
    })();
  }
  boardEl.addEventListener('click', function (e) { var c = e.target.closest('.cell'); if (c) plant(+c.dataset.i); });

  function setKb(k) { if (kb >= 0) cells[kb].classList.remove('kb'); kb = k; cells[kb].classList.add('kb'); hover = k; preview(k); }
  addEventListener('keydown', function (e) {
    var map = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS };
    if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (map[e.key] != null) {
      e.preventDefault();
      if (kb < 0) { setKb(TRY); return; }
      var k = kb + map[e.key], c = kb % COLS;
      if ((e.key === 'ArrowLeft' && c === 0) || (e.key === 'ArrowRight' && c === COLS - 1) || k < 0 || k >= N) return;
      setKb(k);
    } else if ((e.key === 'Enter' || e.key === ' ') && kb >= 0) { e.preventDefault(); plant(kb); }
  });

  function reset() {
    if (busy) return;
    clearPreview();
    els.forEach(function (e) { if (e) e.remove(); });
    grid = START.slice(); els = grid.map(function (s, k) { return s >= 0 ? makePiece(s, k) : null; });
    step = 0; score = 0; harvest = 0; best = 0;
    cells[TRY].classList.add('try'); tryNote.classList.remove('gone');
    showPacket(false); updateHud();
  }
  resetBtn.addEventListener('click', reset);

  // ---- sound: off until the visitor turns it on; a soft pluck made in code
  var audio = null, soundOn = false, SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99];
  sndBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    if (soundOn && !audio) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
    if (audio && audio.state === 'suspended') audio.resume();
    sndBtn.classList.toggle('on', soundOn); sndBtn.setAttribute('aria-pressed', soundOn);
    sndBtn.innerHTML = '<i></i>Sound ' + (soundOn ? 'on' : 'off');
  });
  function blip(stage, level) {
    if (!soundOn || !audio) return;
    var t = audio.currentTime, o = audio.createOscillator(), o2 = audio.createOscillator(), g = audio.createGain();
    var f = SCALE[Math.min(stage + (level > .8 ? 1 : 0), SCALE.length - 1)];
    o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.02, t); o.frequency.exponentialRampToValueAtTime(f, t + .05);
    o2.type = 'sine'; o2.frequency.value = f * 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * level, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + .45 + stage * .08);
    o.connect(g); o2.connect(g); g.connect(audio.destination);
    o.start(t); o2.start(t); o.stop(t + .8); o2.stop(t + .8);
  }

  // ---- strips glide toward the wheel's target; nothing else runs on a clock
  function tick() {
    stripC += (stripT - stripC) * (reduce ? 1 : .09);
    var span = runL.scrollHeight / 6 || 360, y = ((stripC % span) + span) % span;
    runL.style.transform = 'translateY(' + (-y) + 'px)'; runR.style.transform = 'translateY(' + (y - span) + 'px)';
    requestAnimationFrame(tick);
  }
  addEventListener('resize', layout);
  reset(); layout();
  DEMO.fonts(['600 40px Fraunces', 'italic 500 40px Fraunces']).then(layout);
  requestAnimationFrame(tick);
})();
