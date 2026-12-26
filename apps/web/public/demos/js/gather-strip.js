// Gather to strip: a made-up neighbourhood tool library, "Borrow". The hero scatters thirty round badges of drawn
// tools (a drill, a ladder, a tent, a sewing machine, a pasta maker and more) at three depths, near ones large and
// sharp, far ones small and soft, round a centred headline. Scrolling pulls the crowd in: the headline blurs away,
// most badges fall out of the frame and fade, and five of them fly in along curves and land, at their true small
// size, in one strip on the lock screen of a drawn phone. Scroll back and they are thrown out again. Once landed,
// point at a badge to lift it and read where it is and how long it is free; click it to ask, and a small
// "Requested" chip drops under it. Our own drawings, words and code; nothing moves until you scroll or point.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cloud = document.getElementById('cloud'), copy = document.getElementById('copy'), phone = document.getElementById('phone');
  var slots = [].slice.call(document.querySelectorAll('#slots i')), sideL = document.getElementById('sideL'), sideR = document.getElementById('sideR');
  var tip = document.getElementById('tip'), asked = document.getElementById('asked'), wcount = document.getElementById('wcount');
  var INK = '#2a211b';
  var COLS = ['#c8613f', '#6f7a3a', '#d9a441', '#9fb08f', '#e6d3b3', '#7b4b5a', '#e8a07c', '#b9c6a4'];

  // ---------- the drawings (48 x 48), ink lines on a coloured disc
  var s = 'fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  var f = function (c) { return 'fill="' + c + '" stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"'; };
  var ICONS = {
    ladder: '<path ' + s + ' d="M16 6 12 43M32 6 36 43"/><path ' + s + ' d="M15.2 13h17.1M14.4 21h18.8M13.6 29h20.4M12.8 37h22"/>',
    drill: '<path ' + f('#fff8ee') + ' d="M8 14h22a4 4 0 0 1 4 4v3a4 4 0 0 1-4 4H8z"/><path ' + f('#2a211b') + ' d="M15 25h9l-2 16h-8z"/><path ' + s + ' d="M34 19.5h9M40 17v5"/><circle cx="13" cy="19.5" r="2" fill="' + INK + '"/>',
    tent: '<path ' + f('#fff8ee') + ' d="M4 40 24 9l20 31z"/><path ' + f('#2a211b') + ' d="M24 22 17 40h14z"/><path ' + s + ' d="M24 9 22 4M24 9l3-5M2 40h44"/>',
    sew: '<path ' + f('#fff8ee') + ' d="M8 38V14a5 5 0 0 1 5-5h20a5 5 0 0 1 5 5v8H18v16z"/><path ' + s + ' d="M4 38h40M28 22v8M26 30h4"/><circle cx="31" cy="15" r="2.6" fill="' + INK + '"/>',
    pasta: '<rect ' + f('#fff8ee') + ' x="10" y="12" width="22" height="18" rx="3"/><path ' + s + ' d="M32 18h6l3-6M14 30v10M20 30v12M26 30v9M14 21h12"/>',
    hammer: '<path ' + f('#fff8ee') + ' d="M10 12h20l4 4v4H24v-2h-8l-6 3z"/><path ' + s + ' d="M22 20v22"/>',
    saw: '<path ' + f('#fff8ee') + ' d="M8 30 34 12l6 8-28 16z"/><path ' + s + ' d="M12 36l2 3M16 34l2 3M20 31l2 3M24 29l2 3M28 26l2 3"/><path ' + f('#2a211b') + ' d="M34 12l6-4 4 6-4 6z"/>',
    barrow: '<path ' + f('#fff8ee') + ' d="M6 16h26l-4 14H12z"/><circle ' + f('#2a211b') + ' cx="16" cy="37" r="5"/><path ' + s + ' d="M28 30l14 6M32 16l6-6"/>',
    roller: '<rect ' + f('#fff8ee') + ' x="8" y="8" width="26" height="10" rx="5"/><path ' + s + ' d="M34 13h5v9H22v8M22 30v12"/>',
    lantern: '<path ' + f('#fff8ee') + ' d="M15 16h18v20a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z"/><path ' + s + ' d="M18 10h12M24 10V6M19 16v-6M29 16v-6"/><path ' + f('#d9a441') + ' d="M24 22c3 3 3 7 0 10-3-3-3-7 0-10z"/>',
    pump: '<path ' + f('#fff8ee') + ' d="M20 14h8v28h-8z"/><path ' + s + ' d="M16 8h16M24 8v6M14 42h20M28 30c8 0 10 6 14 6"/>',
    stool: '<rect ' + f('#fff8ee') + ' x="10" y="10" width="28" height="7" rx="3"/><path ' + s + ' d="M14 17 10 42M34 17l4 25M24 17v25M12 32h24"/>',
  };
  var PICKS = [
    { icon: 'ladder', col: '#d9a441', tip: '<b>Ladder</b> · 3 streets away · free till Sunday' },
    { icon: 'drill', col: '#c8613f', tip: '<b>Drill</b> · next door but one · free now' },
    { icon: 'tent', col: '#6f7a3a', tip: '<b>Tent for four</b> · Elm Row · free from Friday' },
    { icon: 'sew', col: '#e8a07c', tip: '<b>Sewing machine</b> · six minutes\' walk · free tonight' },
    { icon: 'pasta', col: '#9fb08f', tip: '<b>Pasta maker</b> · across the park · free all week' },
  ];
  var OTHERS = ['hammer', 'saw', 'barrow', 'roller', 'lantern', 'pump', 'stool', 'drill', 'tent', 'ladder', 'sew', 'pasta'];

  function rnd(seed) { var v = seed; return function () { v = (v * 16807) % 2147483647; return (v - 1) / 2147483646; }; }
  var R = rnd(42), B = [];
  function make(icon, col, pick) {
    var el = document.createElement('div'); el.className = 'b' + (pick ? ' pick' : ''); el.style.background = col;
    el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + ICONS[icon] + '</svg>';
    cloud.appendChild(el); return el;
  }
  // the five that land, at set places round the headline (fractions of the screen), near or mid depth
  var PICK_AT = [[.17, .27, 1], [.83, .25, 1], [.1, .7, .8], [.9, .72, .8], [.68, .86, .9]];
  PICKS.forEach(function (p, i) { B.push({ el: make(p.icon, p.col, true), pick: i, fx: PICK_AT[i][0], fy: PICK_AT[i][1], depth: PICK_AT[i][2], rot: (R() - .5) * 30 }); });
  // twenty-five more, scattered at three depths, kept clear of the headline and of each other
  var placed = PICK_AT.map(function (p) { return [p[0], p[1]]; }), tries = 0;
  while (B.length < 30 && tries < 4000) {
    tries++;
    var x = .03 + R() * .94, y = .1 + R() * .86;
    if (Math.abs(x - .5) < .3 && Math.abs(y - .5) < .24) continue;
    if (placed.some(function (q) { var dx = (q[0] - x) * 1.6, dy = q[1] - y; return dx * dx + dy * dy < .016; })) continue;
    placed.push([x, y]);
    var k = B.length, d = [.42, .62, .85][k % 3];
    B.push({ el: make(OTHERS[k % OTHERS.length], COLS[k % COLS.length], false), pick: -1, fx: x, fy: y, depth: d, rot: (R() - .5) * 40, fall: R(), dir: x < .5 ? -1 : 1 });
  }

  var S = DEMO.vscroll({ max: 1, wheel: .00052, touch: .0018, ease: reduce ? 1 : .08 });
  var W = 0, H = 0, unit = 0, slotPos = [], slotSize = 34;
  function layout() {
    W = innerWidth; H = innerHeight; unit = Math.min(W, H * 1.6);
    B.forEach(function (b) { b.size = Math.round(unit * (.035 + b.depth * .085)); b.el.style.width = b.el.style.height = b.size + 'px'; });
    var t = phone.style.transform; phone.style.transform = 'translate(-50%,-50%)';
    slotPos = slots.map(function (el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    slotSize = slots[0].getBoundingClientRect().width;
    phone.style.transform = t; sig = '';
  }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function sm(t) { t = cl(t); return t * t * (3 - 2 * t); }

  // ---------- once landed: point to lift, click to ask
  var hover = -1, req = [false, false, false, false, false], lift = [0, 0, 0, 0, 0], chips = PICKS.map(function () { var c = document.createElement('span'); c.className = 'chip'; c.textContent = 'Requested'; document.body.appendChild(c); return c; });
  var landed = false;
  B.forEach(function (b) {
    if (b.pick < 0) return;
    b.el.addEventListener('pointerenter', function () { if (landed) hover = b.pick; });
    b.el.addEventListener('pointerleave', function () { if (hover === b.pick) hover = -1; });
    b.el.addEventListener('click', function () {
      if (!landed) return; req[b.pick] = !req[b.pick];
      var n = req.filter(Boolean).length; wcount.textContent = n ? n + ' asked' : '5 free';
      asked.textContent = req[b.pick] ? 'Asked for the ' + PICKS[b.pick].tip.replace(/<[^>]+>/g, '').split(' · ')[0].toLowerCase() + '. The owner gets a note.' : 'Request taken back.';
      asked.classList.add('on'); clearTimeout(asked._t); asked._t = setTimeout(function () { asked.classList.remove('on'); }, 2200);
    });
  });

  var sig = '';
  function frame() {
    var P = reduce ? (S.target > .2 ? 1 : 0) : cl(S.cur);
    var px = (DEMO.pointer.sx / (W || 1) - .5), py = (DEMO.pointer.sy / (H || 1) - .5);
    landed = P > .94;
    if (!landed) hover = -1;
    for (var i = 0; i < 5; i++) { var tgt = hover === i ? 1 : 0; lift[i] += (tgt - lift[i]) * (reduce ? 1 : .2); if (Math.abs(lift[i] - tgt) < .002) lift[i] = tgt; }
    var s = P.toFixed(4) + '|' + px.toFixed(3) + py.toFixed(3) + '|' + lift.map(function (v) { return v.toFixed(3); }).join(',') + '|' + req.join('') + W + H;
    if (s !== sig) {
      sig = s;
      // headline: blurs and lifts away
      var hp = sm(P / .32);
      copy.style.opacity = (1 - hp).toFixed(3);
      copy.style.filter = hp > 0 ? 'blur(' + (hp * 14).toFixed(1) + 'px)' : '';
      copy.style.transform = 'translate(-50%,calc(-50% - ' + (hp * 40).toFixed(1) + 'px)) scale(' + (1 - hp * .06).toFixed(3) + ')';
      // phone: settles in as the five arrive
      var pp = sm((P - .3) / .32);
      phone.style.opacity = pp.toFixed(3);
      phone.style.transform = 'translate(-50%,-50%) scale(' + (1.14 - .14 * ease(pp)).toFixed(4) + ')';
      var sp = sm((P - .74) / .2);
      sideL.style.opacity = sideR.style.opacity = sp.toFixed(3);
      sideL.style.transform = 'translate(' + ((1 - sp) * -18).toFixed(1) + 'px,-50%)'; sideR.style.transform = 'translate(' + ((1 - sp) * 18).toFixed(1) + 'px,-50%)';
      B.forEach(function (b) {
        var x0 = b.fx * W, y0 = b.fy * H, par = b.depth * b.depth * 34;
        x0 += px * par * -1; y0 += py * par * -1;
        // a slow drift toward the centre before anything else happens
        var drift = sm(P / .3);
        x0 += (W / 2 - x0) * drift * .08; y0 += (H / 2 - y0) * drift * .08;
        var blur = (1 - b.depth) * 5, x, y, k = 1, op = 1, rot = b.rot * (1 - drift * .5);
        if (b.pick >= 0) {
          var t = ease(cl((P - .26 - b.pick * .035) / .5)), tx = slotPos[b.pick][0], ty = slotPos[b.pick][1];
          // a curved path: out and over, then down into its slot
          var cx = (x0 + tx) / 2 + (x0 < W / 2 ? -1 : 1) * W * .08, cy = Math.min(y0, ty) - H * .22;
          x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * tx;
          y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * ty;
          k = 1 + (slotSize / b.size - 1) * t; blur *= 1 - t; rot *= 1 - t;
          var L = lift[b.pick]; if (L > 0) { y -= L * slotSize * .45; k *= 1 + L * .3; }
          b.el.classList.toggle('live', landed);
          b.el.style.zIndex = 20 + b.pick;
          var ch = chips[b.pick];
          ch.classList.toggle('on', landed && req[b.pick]);
          ch.style.transform = 'translate(' + (tx - ch.offsetWidth / 2).toFixed(1) + 'px,' + (ty + slotSize * .62 + (req[b.pick] ? 0 : -6)).toFixed(1) + 'px)';
        } else {
          var tf = cl((P - .1 - b.fall * .14) / .42), e = tf * tf;
          x = x0 + b.dir * e * W * (.12 + b.fall * .2);
          y = y0 + e * H * (.6 + b.fall * .5) - Math.sin(tf * Math.PI) * H * .06;
          rot += b.dir * e * 160; op = 1 - sm(tf * 1.4); blur += e * 6; k = 1 - e * .25;
          b.el.style.zIndex = Math.round(b.depth * 10);
        }
        b.el.style.opacity = op.toFixed(3);
        b.el.style.visibility = op < .01 ? 'hidden' : '';
        b.el.style.filter = blur > .25 ? 'blur(' + blur.toFixed(1) + 'px)' : '';
        b.el.style.transform = 'translate(' + (x - b.size / 2).toFixed(1) + 'px,' + (y - b.size / 2).toFixed(1) + 'px) scale(' + k.toFixed(4) + ') rotate(' + rot.toFixed(1) + 'deg)';
      });
      // the tooltip over the lifted badge
      if (hover >= 0 && landed) {
        tip.innerHTML = PICKS[hover].tip;
        tip.style.left = slotPos[hover][0] + 'px'; tip.style.top = (slotPos[hover][1] - slotSize * 1.05 - 8) + 'px';
        tip.classList.add('on');
      } else tip.classList.remove('on');
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['600 40px Fraunces', 'italic 400 40px Fraunces']).then(function () { layout(); addEventListener('resize', layout); requestAnimationFrame(frame); });
})();
