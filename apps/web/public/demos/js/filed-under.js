// Filed under: a made-up seed library shows its five collections as coloured file folders. Scrolling makes each
// folder rise, lay flat and stick a few pixels below the one before, so the folders pile up like a drawer and their
// tabs, set at different places along the top, stay in view as a growing index. Clicking any tab scrolls back to that
// folder and the folders filed after it slide away again. Each folder draws its line doodles as it arrives and is
// stamped when it lands; pointing at the top folder tips its front flap forward to show the packet list inside.
// Our own code, drawings and words; the collections and counts are placeholders.
(function () {
  var reduce = DEMO.reduce, t = DEMO.v;
  var sc = document.getElementById('sc'), stack = document.getElementById('stack'), nowEl = document.getElementById('now'), nowT = document.getElementById('nowt');

  function hex(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, k) { a = hex(a); b = hex(b); return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(a[i] + (b[i] - a[i]) * k).toString(16)).slice(-2); }).join(''); }

  // ----- line doodles, our own, each one stroke family in a 100 x 100 box -----
  var D = {
    pod: 'M14 72C26 42 54 22 86 22 72 38 56 62 20 80zM86 22q7-6 4-15M34 62a5 5 0 1 0 .1 0M50 50a5 5 0 1 0 .1 0M66 38a5 5 0 1 0 .1 0',
    pole: 'M50 4V96M50 14c16 5 16 15 0 20s-16 15 0 20 16 15 0 20-16 15 0 20M64 30q10-9 19-2-8 8-19 2M36 52q-10-9-19-2 8 8 19 2',
    bean: 'M28 42c0-18 32-24 42-8 6 9-3 15 6 23 8 11-6 27-25 20-18-6-23-20-23-35zM50 38q6 8 0 16',
    squash: 'M50 30c-22 0-35 18-31 38 4 18 22 25 31 25s27-7 31-25c4-20-9-38-31-38zM50 30c-8 20-8 44 0 63M50 30c8 20 8 44 0 63M50 30c0-9 4-15 11-17',
    leaf: 'M50 86C20 80 10 50 25 30c10 10 15-5 25-15 10 10 15 25 25 15 15 20 5 50-25 56zM50 86V35M50 62L32 46M50 62l18-16',
    tendril: 'M6 50c10 0 15-15 25-15s10 20 20 10 0-20 10-20c10 0 10 15 2 18-6 2-8-6-3-8M58 38c8 4 22 2 30 14',
    ear: 'M50 96V22M50 34q-11-4-11-15 11 4 11 15zM50 34q11-4 11-15-11 4-11 15zM50 48q-11-4-11-15 11 4 11 15zM50 48q11-4 11-15-11 4-11 15zM50 62q-11-4-11-15 11 4 11 15zM50 62q11-4 11-15-11 4-11 15zM50 22l-3-16M39 19l-8-12M61 19l8-12',
    sack: 'M24 42q0-10 26-10t26 10l5 44q-31 9-62 0zM34 32q16-16 32 0M36 62h28M40 70h20',
    grain: 'M22 50c0-12 12-16 16-6s-6 18-12 14-4-4-4-8zM48 36c0-12 12-16 16-6s-6 18-12 14-4-4-4-8zM56 70c0-12 12-16 16-6s-6 18-12 14-4-4-4-8z',
    sprig: 'M50 96C48 70 52 40 50 8M50 30C38 26 30 32 30 40c10 2 18-2 20-10zM50 30c12-4 20 2 20 10-10 2-18-2-20-10zM50 56C36 52 26 60 27 70c12 2 21-3 23-14zM50 56c14-4 24 4 23 14-12 2-21-3-23-14z',
    mortar: 'M16 50h68c0 22-15 35-34 35S16 72 16 50zM60 46l24-34a5 5 0 0 1 8 6L66 50M30 85l-6 8h52l-6-8',
    mint: 'M50 92V40M50 50c-14-14-30-6-28 8 14 4 24 2 28-8zM50 50c14-14 30-6 28 8-14 4-24 2-28-8zM50 40c-6-14 0-26 0-26s6 12 0 26z',
    poppy: 'M50 50c-20-6-26-26-10-34 8-4 14 2 10 10 12-14 30-4 22 10 14 2 12 22-2 20 4 14-16 18-20 6-10 10-26 0-16-12zM50 52c2 18-4 32 0 46M50 44a6 6 0 1 0 .1 0',
    bee: 'M40 50c0-10 24-10 24 0s-24 10-24 0zM48 43v14M56 43v14M46 44c-6-14 10-18 8-2M56 44c2-14 16-10 6 2M64 50l8 0M4 82q14-22 24-6t22-12',
    daisy: 'M50 50a7 7 0 1 0 .1 0M50 42c-4-16 4-22 0-30M58 46c12-10 20-6 26-12M58 54c14 4 18 12 26 14M50 58c2 14-4 22 0 32M42 54c-12 6-20 2-28 8M42 46c-12-8-14-16-22-20M50 58c0 12-6 20-4 38',
  };
  var F = [
    { k: 'beans', n: 'Beans', bg: '#dccdf0', ink: '#45297a', tags: ['Collection 01', '38 varieties · climbing and dwarf'], line: 'Runners, borlottis and a purple pod that turns green in the pan, kept going by forty growers on our street.', stamp: ['Received', '14 · III'], d: ['pod', 'pole', 'bean'], list: ['Moth-wing runner', 'Granny Pell\'s climber', 'Blue ditch dwarf'] },
    { k: 'squash', n: 'Squash', bg: '#f8caa2', ink: '#923510', tags: ['Collection 02', '27 varieties · winter and summer'], line: 'Pale ghosts, warty greens and one striped thing that nobody can name. Plant after the last frost.', stamp: ['Checked', '02 · IV'], d: ['squash', 'leaf', 'tendril'], list: ['Lantern pale', 'Coachman\'s warty', 'Unknown, striped'] },
    { k: 'grains', n: 'Grains', bg: '#eee0a2', ink: '#634b0c', tags: ['Collection 03', '19 varieties · wheat, oats, rye'], line: 'Old wheats as tall as a child and a black oat that the sparrows find first. Sown in rows, saved by the sack.', stamp: ['Dried', '21 · IX'], d: ['ear', 'sack', 'grain'], list: ['Tall red chaff', 'Black sparrow oat', 'Hillside rye'] },
    { k: 'herbs', n: 'Herbs', bg: '#c8ddbf', ink: '#2a5729', tags: ['Collection 04', '64 varieties · kitchen and tea'], line: 'Six basils, a mint that wanders, and a lemon thyme we were given in a matchbox. Small packets, big smells.', stamp: ['Sorted', '30 · V'], d: ['sprig', 'mortar', 'mint'], list: ['Matchbox thyme', 'Wandering mint', 'Purple ruffle basil'] },
    { k: 'wildflowers', n: 'Wild­flowers', bg: '#f5c6c0', ink: '#9b1d2d', tags: ['Collection 05', '64 varieties · meadow mixes'], line: 'Mixes for a verge, a roof or a window box: poppies, cornflowers and whatever the bees like best this year.', stamp: ['Bagged', '08 · VIII'], d: ['poppy', 'bee', 'daisy'], list: ['Verge mix', 'Roof meadow', 'Bee table'] },
  ];
  var TABX = ['0%', '78%', '39%', '19.5%', '58.5%'];
  var SPOTS = [
    [{ l: 64, t: 9, w: 14, r: -10 }, { l: 46, t: 50, w: 11, r: 8 }, { l: 83, t: 36, w: 11, r: 12 }],
    [{ l: 66, t: 12, w: 15, r: 6 }, { l: 85, t: 44, w: 10, r: -8 }, { l: 44, t: 52, w: 12, r: 0 }],
    [{ l: 60, t: 8, w: 12, r: -4 }, { l: 80, t: 30, w: 13, r: 8 }, { l: 48, t: 54, w: 11, r: -12 }],
    [{ l: 58, t: 10, w: 11, r: 6 }, { l: 78, t: 40, w: 14, r: -6 }, { l: 42, t: 56, w: 11, r: 10 }],
    [{ l: 82, t: 46, w: 11, r: -8 }, { l: 62, t: 58, w: 9, r: 6 }, { l: 42, t: 60, w: 10, r: 14 }]];
  // colours per look: a dark look gets deep folders with pale ink, a light look keeps pastels near its own paper
  F.forEach(function (f) {
    if (t) {
      if (t.mode === 'dark') { f.fbg = mix(t.bg, f.ink, .5); f.ink2 = mix(f.bg, '#ffffff', .25); }
      else { f.fbg = mix(t.bg, f.bg, .72); f.ink2 = mix(t.fg, f.ink, .55); }
    } else { f.fbg = f.bg; f.ink2 = f.ink; }
    f.back = mix(f.fbg, f.ink2, .1);
  });

  var folds = F.map(function (f, i) {
    var s = document.createElement('section'); s.className = 'fold';
    s.style.setProperty('--tx', TABX[i]); s.style.setProperty('--fbg', f.fbg); s.style.setProperty('--ink', f.ink2); s.style.setProperty('--back', f.back);
    var dd = SPOTS[i].map(function (p, k) { return '<svg class="dood" viewBox="0 0 100 100" style="left:' + p.l + '%;top:' + p.t + '%;width:' + p.w + '%;transform:rotate(' + p.r + 'deg)" aria-hidden="true"><path pathLength="1" d="' + D[f.d[k]] + '"/></svg>'; }).join('');
    s.innerHTML = '<button class="tab" type="button"><span class="tn">0' + (i + 1) + '</span><span class="tl">Filed under:</span><b>' + f.k + '</b></button>' +
      '<div class="body"><div class="sheet" aria-hidden="true"><span class="mono">Packet list · ' + f.k + '</span><ol>' + f.list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>' +
      '<div class="flap">' + dd + '<div class="top"><span>' + f.tags[0] + '</span><span>' + f.tags[1] + '</span></div>' +
      '<span class="stamp" aria-hidden="true"><small>' + f.stamp[0] + '</small>' + f.stamp[1] + '</span>' +
      '<h2>' + f.n + '</h2><div class="low"><p>' + f.line + '</p><span class="req">Borrow a packet</span></div><div class="shade"></div></div></div>';
    s.querySelector('.tab').setAttribute('aria-label', 'Go to ' + f.k);
    stack.appendChild(s);
    var flap = s.querySelector('.flap');
    flap.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') s.classList.add('peek'); });
    flap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') s.classList.remove('peek'); });
    flap.addEventListener('click', function () { s.classList.toggle('peek'); });
    s.querySelector('.tab').addEventListener('click', function () { goTo(i); });
    return { el: s, body: s.querySelector('.body'), flap: flap, f: f };
  });

  // ----- sizes: each folder sticks a little lower than the one before -----
  var TAB = 42, STEP = 13, GAP = 22, HEAD = 58, vh = 0, tops = [], nat = [];
  function layout() {
    vh = sc.clientHeight;
    var y = stack.offsetTop;
    folds.forEach(function (o, i) {
      tops[i] = HEAD + 14 + i * STEP;
      var h = Math.max(400, vh - tops[i] - 18);
      o.el.style.top = tops[i] + 'px'; o.el.style.height = h + 'px';
      nat[i] = y; y += h + GAP;
    });
    update();
  }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  var cur = -1;
  function update() {
    var st = sc.scrollTop, a = folds.map(function (o, i) { return clamp(1 - (nat[i] - st - tops[i]) / (vh - tops[i])); });
    var top = -1;
    folds.forEach(function (o, i) {
      var ai = a[i], ci = i < folds.length - 1 ? a[i + 1] : 0;
      o.el.style.setProperty('--a', ai.toFixed(3));
      o.el.style.setProperty('--d', clamp((ai - .3) / .62).toFixed(3));
      o.el.style.setProperty('--c', (ci * .2).toFixed(3));
      o.body.style.transform = reduce ? '' : 'perspective(1400px) rotateX(' + ((1 - ai) * 8).toFixed(2) + 'deg) scale(' + (1 - ci * .012).toFixed(4) + ')';
      o.el.classList.toggle('stamped', ai > .985);
      if (ai > .985) top = i;
      if (ci > .2) o.el.classList.remove('peek');
    });
    if (top !== cur) {
      cur = top;
      nowT.innerHTML = top < 0 ? 'Five drawers' : '<b>Drawer 0' + (top + 1) + ' / 05 ·</b> ' + F[top].k;
      nowEl.style.setProperty('--now', top < 0 ? '' : F[top].ink2);
    }
  }
  function goTo(i) {
    var target = nat[i] - tops[i] + 1;
    folds.forEach(function (o) { o.el.classList.remove('peek'); });
    sc.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
  }
  sc.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', layout);
  layout();
  (DEMO.fonts ? DEMO.fonts(['500 40px Fraunces', '600 40px Fraunces', 'italic 500 16px Fraunces']) : Promise.resolve()).then(layout);
})();
