// Pocket demo: the hero is a working miniature of a made-up meal planner (a dish tray, a week grid, what is at home
// and a shopping list that writes itself). Under it, three chapters (Plan, Swap, Shop) each hold three steps;
// pressing a step plays it inside the window with a visible pointer: a dish is dragged into Tuesday, Wednesday is
// swapped for something quicker, the list is sorted by aisle and its total rolls. Every control in the window also
// works for the visitor: drag or click dishes, tick what is at home, sort, switch shop, send. Reset puts it back.
// Our own code, layout and words; nothing moves until you press, drag, point or click.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce, R = document.documentElement.style;
  if (T && T.mode === 'dark') { R.setProperty('--surf', 'color-mix(in srgb, ' + T.bg + ' 88%, ' + T.fg + ')'); R.setProperty('--card', 'color-mix(in srgb, ' + T.bg + ' 80%, ' + T.fg + ')'); }
  function $(id) { return document.getElementById(id); }
  var win = $('win'), stage = $('stage'), tour = $('tour'), grid = $('grid'), tray = $('tray'), pantryEl = $('pantry'), rowsEl = $('rows');
  var ptr = $('ptr'), ring = ptr.querySelector('.ring'), totalEl = $('total'), totN = $('totN'), toast = $('toast'), mealsN = $('mealsN');

  var DISH = {
    orzo: { n: 'Tomato orzo', t: 25, a: '#e2563a', b: '#f3a35c', ing: ['Orzo', 'Cherry tomatoes', 'Basil'] },
    curry: { n: 'Green curry', t: 30, a: '#6f9a3c', b: '#ece2b0', ing: ['Coconut milk', 'Curry paste', 'Green beans'] },
    salmon: { n: 'Miso salmon', t: 20, a: '#f08a5d', b: '#f4efe4', ing: ['Salmon fillets', 'Miso paste', 'Rice'] },
    beef: { n: 'Beef ragu', t: 50, a: '#8e3524', b: '#e7c37a', ing: ['Beef mince', 'Tinned tomatoes', 'Pappardelle'] },
    lentil: { n: 'Lentil ragu', t: 35, a: '#c0602f', b: '#e7c37a', ing: ['Red lentils', 'Tinned tomatoes', 'Pappardelle'], veg: true },
    lemon: { n: 'Lemon pasta', t: 15, a: '#f2d35b', b: '#f7ecc4', ing: ['Spaghetti', 'Lemons', 'Parmesan'], veg: true },
    tacos: { n: 'Veg tacos', t: 20, a: '#e9b44c', b: '#7fae4e', ing: ['Tortillas', 'Peppers', 'Black beans'], veg: true },
    risotto: { n: 'Mushroom risotto', t: 45, a: '#a88763', b: '#efe3c8', ing: ['Arborio rice', 'Mushrooms', 'Parmesan'], veg: true },
    noodles: { n: 'Sesame noodles', t: 15, a: '#c98f45', b: '#f1d9a6', ing: ['Egg noodles', 'Spring onions', 'Sesame oil'], veg: true },
    shak: { n: 'Shakshuka', t: 25, a: '#d9452f', b: '#fbe7a1', ing: ['Eggs', 'Peppers', 'Tinned tomatoes'], veg: true },
    squash: { n: 'Roast squash', t: 40, a: '#ef8f2f', b: '#f4f0e6', ing: ['Squash', 'Feta', 'Spinach'], veg: true },
    stew: { n: 'Chickpea stew', t: 30, a: '#d29a3a', b: '#6b9a4a', ing: ['Chickpeas', 'Spinach', 'Rice'], veg: true },
  };
  var VEG_OF = { beef: 'lentil', salmon: 'stew' };
  var TRAY = ['orzo', 'curry', 'tacos', 'noodles', 'stew', 'lemon', 'squash', 'shak'];
  var A = ['Fruit and veg', 'Chilled', 'Dry goods', 'Bakery'];
  var ING = {
    'Orzo': [2, 1.4], 'Cherry tomatoes': [0, 2.1], 'Basil': [0, .9], 'Coconut milk': [2, 1.2], 'Curry paste': [2, 2.3], 'Green beans': [0, 1.5],
    'Salmon fillets': [1, 5.8], 'Miso paste': [2, 2.6], 'Rice': [2, 1.6], 'Beef mince': [1, 4.5], 'Tinned tomatoes': [2, .8], 'Pappardelle': [2, 1.9],
    'Red lentils': [2, 1.3], 'Spaghetti': [2, 1.1], 'Lemons': [0, 1.2], 'Parmesan': [1, 3.2], 'Tortillas': [3, 1.8], 'Peppers': [0, 1.7],
    'Black beans': [2, .9], 'Arborio rice': [2, 2.2], 'Mushrooms': [0, 2.4], 'Egg noodles': [2, 1.5], 'Spring onions': [0, .7], 'Sesame oil': [2, 2.8],
    'Eggs': [1, 2.4], 'Squash': [0, 1.9], 'Feta': [1, 2.2], 'Spinach': [0, 1.6], 'Chickpeas': [2, .85],
  };
  var PANTRY = ['Rice', 'Tinned tomatoes', 'Olive oil', 'Sesame oil', 'Spaghetti', 'Flour'];
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], MEALS = [['l', 'Lunch'], ['d', 'Dinner']];
  function key(d, m) { return d.toLowerCase() + '-' + m; }
  function initial() { return { cells: { 'mon-d': 'beef', 'wed-d': 'risotto', 'fri-d': 'salmon', 'tue-l': 'lemon' }, lo: {}, veg: {}, have: {}, sorted: false, shop: 'A', sent: false }; }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  var S = initial(), prev = clone(S);

  function price(n, shop) { var p = ING[n][1]; return shop === 'B' ? Math.round(p * (n.length % 3 ? .82 : .9) * 20) / 20 : p; }
  function items(s) {
    var map = {}, order = [];
    DAYS.forEach(function (d) { MEALS.forEach(function (m) {
      var k = key(d, m[0]), id = s.cells[k]; if (!id || s.lo[k]) return;
      DISH[id].ing.forEach(function (n) { if (!map[n]) { map[n] = { n: n, q: 0, a: ING[n][0] }; order.push(n); } map[n].q++; });
    }); });
    return order.map(function (n) { return map[n]; });
  }
  function plate(id, cls) { var d = DISH[id]; return '<i class="plate' + (cls ? ' ' + cls : '') + '" style="--a:' + d.a + ';--b:' + d.b + '"></i>'; }

  // ---- drawing the window from the state
  TRAY.forEach(function (id) {
    var el = document.createElement('div'); el.className = 'dish'; el.dataset.id = id;
    el.innerHTML = plate(id) + '<div><b>' + DISH[id].n + '</b><small>' + DISH[id].t + ' MIN</small></div>';
    tray.appendChild(el);
  });
  var CHECK = '<span class="box"><svg viewBox="0 0 10 10"><path d="M1.5 5.3l2.2 2.2L8.6 2.4" stroke="#fff" stroke-width="1.8" fill="none"/></svg></span>';
  var LEAF = '<svg viewBox="0 0 12 12"><path d="M2 10C2 5 5 2 10.5 1.5 10.5 7 7.5 10 3 10M2 10l5-5" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';
  var rowEls = {}, total = { v: 0 }, firstRender = true;
  function render(opt) {
    opt = opt || {};
    var stagger = 0;
    grid.innerHTML = '';
    DAYS.forEach(function (d) {
      var h = document.createElement('div'); h.className = 'day';
      h.innerHTML = '<span>' + d + '</span><button type="button" class="leaf' + (S.veg[d] ? ' on' : '') + '" data-day="' + d + '" aria-label="Meat-free ' + d + '">' + LEAF + '</button>';
      grid.appendChild(h);
    });
    MEALS.forEach(function (m) {
      DAYS.forEach(function (d) {
        var k = key(d, m[0]), id = S.cells[k], c = document.createElement('div');
        c.className = 'cell' + (id ? ' full' : ''); c.dataset.k = k; c.dataset.meal = m[1];
        if (id) {
          var dd = DISH[id], tag = S.lo[k] ? '<span class="tag">Leftovers</span>' : (S.veg[d] && dd.veg ? '<span class="tag veg">Veg</span>' : '<small>' + dd.t + ' min</small>');
          c.innerHTML = '<div class="chip" data-id="' + id + '">' + plate(id) + '<b>' + dd.n + '</b>' + tag + '</div><button type="button" class="x" aria-label="Clear">×</button>';
          if (!opt.instant && prev.cells[k] !== id || (!opt.instant && !!prev.lo[k] !== !!S.lo[k])) { var ch = c.firstChild; ch.classList.add('pop'); ch.style.animationDelay = (stagger++ * 120) + 'ms'; }
        }
        grid.appendChild(c);
      });
    });
    // grid order is row by row, so lunch cells come first: place them in two rows
    mealsN.textContent = Object.keys(S.cells).length + ' OF 14 MEALS';
    pantryEl.innerHTML = '';
    PANTRY.forEach(function (n, i) {
      var li = document.createElement('li'); li.dataset.n = n; li.className = S.have[n] ? 'on' : '';
      li.innerHTML = CHECK + '<span>' + n + '</span>';
      if (S.have[n] && !prev.have[n] && !opt.instant) li.querySelector('.box').style.transitionDelay = (i * 90) + 'ms';
      pantryEl.appendChild(li);
    });
    $('sortBtn').classList.toggle('red', S.sorted); $('shopA').classList.toggle('on', S.shop === 'A'); $('shopB').classList.toggle('on', S.shop === 'B');
    renderRows(opt);
    var list = items(S).filter(function (it) { return !S.have[it.n]; });
    var sum = list.reduce(function (a, it) { return a + price(it.n, S.shop) * it.q; }, 0);
    totN.textContent = list.length + ' items · Shop ' + S.shop;
    if (opt.instant || reduce) { total.v = sum; totalEl.textContent = '£' + sum.toFixed(2); }
    else gsap.to(total, { v: sum, duration: 1.1, ease: 'power3.out', onUpdate: function () { totalEl.textContent = '£' + total.v.toFixed(2); } });
    $('toastS').textContent = list.length + ' items · £' + sum.toFixed(2);
    toast.classList.toggle('on', S.sent);
    firstRender = false;
  }
  function renderRows(opt) {
    var all = items(S), gone = opt.gone || {}, list = all.filter(function (it) { return !S.have[it.n] || gone[it.n]; });
    var lines = [];
    if (S.sorted) {
      A.forEach(function (a, ai) {
        var grp = list.filter(function (it) { return it.a === ai; }); if (!grp.length) return;
        lines.push({ k: 'aisle:' + a, aisle: a }); grp.forEach(function (it) { lines.push({ k: it.n, it: it }); });
      });
    } else list.forEach(function (it) { lines.push({ k: it.n, it: it }); });
    var fit = Math.max(3, Math.floor(rowsEl.clientHeight / 19));
    if (lines.length > fit) { var more = lines.length - (fit - 1); lines = lines.slice(0, fit - 1); lines.push({ k: 'more', more: more }); }
    var seen = {};
    lines.forEach(function (ln, i) {
      seen[ln.k] = 1;
      var el = rowEls[ln.k], fresh = !el;
      if (fresh) { el = document.createElement('div'); rowEls[ln.k] = el; el.style.top = (i * 19) + 'px'; el.style.opacity = 0; rowsEl.appendChild(el); }
      if (ln.aisle) { el.className = 'lr aisle'; el.textContent = ln.aisle; }
      else if (ln.more) { el.className = 'lr more'; el.textContent = '+ ' + ln.more + ' more'; }
      else {
        var p = price(ln.it.n, S.shop) * ln.it.q;
        el.className = 'lr' + (gone[ln.it.n] ? ' gone' : '') + (fresh && !firstRender && !opt.instant ? ' new' : '');
        el.innerHTML = '<span>' + ln.it.n + '</span>' + (ln.it.q > 1 ? '<span class="q">×' + ln.it.q + '</span>' : '') + '<span class="pr">£' + p.toFixed(2) + '</span>';
      }
      el.style.transition = opt.instant || reduce ? 'none' : 'top .6s cubic-bezier(.6,0,.2,1) ' + (i * 18) + 'ms, opacity .35s, background 1.2s';
      void el.offsetWidth; el.style.top = (i * 19) + 'px'; el.style.opacity = 1;
      if (el.classList.contains('new')) gsap.delayedCall(1.4, function () { el.classList.remove('new'); });
    });
    Object.keys(rowEls).forEach(function (k) {
      if (seen[k]) return; var el = rowEls[k]; delete rowEls[k];
      el.style.opacity = 0; gsap.delayedCall(opt.instant ? 0 : .4, function () { el.remove(); });
    });
  }
  function commit(fn, opt) { prev = clone(S); var was = S.sent; fn(S); S.sent = !!(opt && opt.sent) || (S.sent && !was); render(opt); }

  // ---- what each control does (the same for the visitor and for the steps)
  var ACT = {
    place: function (id, k, from, copy) { return function (s) { s.cells[k] = id; delete s.lo[k]; if (from && from !== k) { if (copy) s.lo[k] = true; else { delete s.cells[from]; delete s.lo[from]; } } }; },
    fill: function (s) { var w = { 'sat-l': 'tacos', 'sat-d': 'curry', 'sun-l': 'shak', 'sun-d': 'squash' }; Object.keys(w).forEach(function (k) { if (!s.cells[k]) s.cells[k] = w[k]; }); },
    veg: function (d) { return function (s) { s.veg[d] = !s.veg[d]; if (s.veg[d]) MEALS.forEach(function (m) { var k = key(d, m[0]); if (VEG_OF[s.cells[k]]) s.cells[k] = VEG_OF[s.cells[k]]; }); }; },
    pantry: function (s) { var need = {}; items(s).forEach(function (it) { need[it.n] = 1; }); PANTRY.forEach(function (n) { if (need[n]) s.have[n] = true; }); },
    sort: function (s) { s.sorted = !s.sorted; },
    shop: function (x) { return function (s) { s.shop = x; }; },
  };
  function usePantry() { var before = clone(S); ACT.pantry(S); var gone = {}; PANTRY.forEach(function (n) { if (S.have[n] && !before.have[n]) gone[n] = 1; }); S = before; commit(ACT.pantry, { gone: gone }); gsap.delayedCall(1.1, function () { prev = clone(S); renderRows({}); }); }

  // ---- the visitor's own hands: drag a dish, click to add, tick, sort, switch, send
  var drag = null, scale = 1;
  function ghostChip(id) { return '<div class="chip">' + plate(id) + '<b>' + DISH[id].n + '</b></div>'; }
  function cellAt(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.cell') : null; }
  win.addEventListener('pointerdown', function (e) {
    if (running) return;
    var src = e.target.closest('.dish, .chip'); if (!src || e.target.closest('.x')) return;
    var cell = src.closest('.cell');
    drag = { id: src.dataset.id, from: cell ? cell.dataset.k : null, x0: e.clientX, y0: e.clientY, ghost: null, hot: null };
    e.preventDefault();
  });
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) {
      var gh = document.createElement('div'); gh.className = 'ghost'; gh.innerHTML = ghostChip(drag.id); document.body.appendChild(gh); drag.ghost = gh;
    }
    if (drag.ghost) {
      drag.ghost.style.left = (e.clientX - 32 * scale) + 'px'; drag.ghost.style.top = (e.clientY - 24 * scale) + 'px'; drag.ghost.style.transform = 'scale(' + scale + ')';
      var c = cellAt(e.clientX, e.clientY); if (drag.hot && drag.hot !== c) drag.hot.classList.remove('hot'); if (c) c.classList.add('hot'); drag.hot = c;
    }
  }, { passive: true });
  addEventListener('pointerup', function (e) {
    if (!drag) return; var d = drag; drag = null;
    if (d.ghost) {
      d.ghost.remove(); if (d.hot) d.hot.classList.remove('hot');
      var c = cellAt(e.clientX, e.clientY); if (c) commit(ACT.place(d.id, c.dataset.k, d.from, false));
      noClick = true;
    }
  });
  var noClick = false;
  win.addEventListener('click', function (e) {
    if (running) return;
    var x = e.target.closest('.x'); if (x) { var k = x.parentNode.dataset.k; commit(function (s) { delete s.cells[k]; delete s.lo[k]; }); return; }
    var leaf = e.target.closest('.leaf'); if (leaf) { commit(ACT.veg(leaf.dataset.day)); return; }
    var li = e.target.closest('#pantry li'); if (li) { var n = li.dataset.n; commit(function (s) { s.have[n] = !s.have[n]; }); return; }
    var opt = e.target.closest('.opt'); if (opt) { var m = opt.parentNode; commit(ACT.place(opt.dataset.id, m.dataset.k)); m.remove(); return; }
    if (noClick) { noClick = false; return; }
    if (!e.target.closest('.pop-menu')) closeMenus();
    var dish = e.target.closest('.dish');
    if (dish) { var free = null; MEALS.slice().reverse().forEach(function (m) { DAYS.forEach(function (dd) { var k = key(dd, m[0]); if (!free && !S.cells[k]) free = k; }); }); if (free) commit(ACT.place(dish.dataset.id, free)); return; }
    var chip = e.target.closest('.cell .chip'); if (chip) { var ck = chip.parentNode.dataset.k; openMenu(ck, quicker(ck)); return; }
    if (e.target.id === 'autofill') commit(ACT.fill);
    if (e.target.id === 'usePantry') usePantry();
    if (e.target.id === 'sortBtn') commit(ACT.sort);
    if (e.target.id === 'shopA' || e.target.id === 'shopB') commit(ACT.shop(e.target.id === 'shopA' ? 'A' : 'B'));
    if (e.target.id === 'sendBtn') commit(function () {}, { sent: true });
    if (e.target.id === 'reset') resetAll();
  });
  function quicker(k) { var cur = S.cells[k]; return Object.keys(DISH).filter(function (id) { return id !== cur && TRAY.indexOf(id) >= 0; }).sort(function (a, b) { return DISH[a].t - DISH[b].t; }).slice(0, 3); }
  function closeMenus() { [].forEach.call(win.querySelectorAll('.pop-menu'), function (m) { m.remove(); }); }
  function pos(el) { var x = el.offsetWidth / 2, y = el.offsetHeight / 2; while (el && el !== win) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; }
  function openMenu(k, ids) {
    closeMenus();
    var cell = grid.querySelector('[data-k="' + k + '"]'), p = pos(cell), m = document.createElement('div');
    m.className = 'pop-menu'; m.dataset.k = k;
    m.innerHTML = '<div class="ph">Swap for <small>quickest first</small></div>' + ids.map(function (id) { return '<div class="opt" data-id="' + id + '">' + plate(id) + '<b>' + DISH[id].n + '</b><small>' + DISH[id].t + ' min</small></div>'; }).join('');
    m.style.left = Math.min(920 - 160, p[0] - 30) + 'px';
    win.appendChild(m); var mh = m.offsetHeight; m.style.top = (p[1] + 18 + mh > 440 ? p[1] - mh - 14 : p[1] + 18) + 'px'; if (p[1] + 18 + mh > 440) m.style.transformOrigin = 'bottom left'; return m;
  }
  function resetAll() { closeMenus(); prev = clone(S); S = initial(); done = -1; marks(); render({}); }

  // ---- the guided steps: a visible pointer does each one inside the window
  function at(el, dx, dy) { var p = pos(el); return [p[0] + (dx || 0), p[1] + (dy || 0)]; }
  function wait(s) { return new Promise(function (r) { gsap.delayedCall(s, r); }); }
  function move(p, d) { return gsap.to(ptr, { x: p[0], y: p[1], duration: d || .7, ease: 'power2.inOut' }).then(function () {}); }
  function tap() { gsap.fromTo(ring, { scale: .3, opacity: 1 }, { scale: 1.6, opacity: 0, duration: .5, ease: 'power2.out' }); return gsap.to(ptr, { scale: .82, duration: .1, yoyo: true, repeat: 1 }).then(function () {}); }
  function fakeDrag(fromEl, toK, id) {
    var to = grid.querySelector('[data-k="' + toK + '"]');
    return move(at(fromEl, 0, 0), .75).then(tap).then(function () {
      var gh = document.createElement('div'); gh.className = 'ghost'; gh.style.position = 'absolute'; gh.style.zIndex = 8; gh.innerHTML = ghostChip(id); win.appendChild(gh);
      function follow() { gh.style.left = (gsap.getProperty(ptr, 'x') - 32) + 'px'; gh.style.top = (gsap.getProperty(ptr, 'y') - 24) + 'px'; }
      follow(); to.classList.add('hot');
      return gsap.to(ptr, { x: at(to)[0], y: at(to)[1] - 10, duration: 1.05, ease: 'power2.inOut', onUpdate: follow }).then(function () { gh.remove(); to.classList.remove('hot'); });
    });
  }
  var STEPS = [
    { c: 0, t: 'Drag a dish to Tuesday', apply: ACT.place('orzo', 'tue-d'), run: function () { return fakeDrag(tray.querySelector('[data-id="orzo"]'), 'tue-d', 'orzo').then(function () { commit(ACT.place('orzo', 'tue-d')); }); } },
    { c: 0, t: 'Keep leftovers for Thursday', apply: ACT.place('orzo', 'thu-l', 'tue-d', true), run: function () { return fakeDrag(grid.querySelector('[data-k="tue-d"] .chip'), 'thu-l', 'orzo').then(function () { commit(ACT.place('orzo', 'thu-l', 'tue-d', true)); }); } },
    { c: 0, t: 'Fill the weekend', apply: ACT.fill, run: function () { return move(at($('autofill')), .8).then(tap).then(function () { commit(ACT.fill); return wait(.6); }); } },
    { c: 1, t: 'Swap Wednesday for a quick one', apply: ACT.place('noodles', 'wed-d'), run: function () {
      return move(at(grid.querySelector('[data-k="wed-d"] .chip')), .8).then(tap).then(function () {
        var m = openMenu('wed-d', ['noodles', 'lemon', 'tacos']); return wait(.45).then(function () { var o = m.querySelector('[data-id="noodles"]'); return move(at(o), .55).then(function () { o.classList.add('hot'); return tap(); }).then(function () { m.remove(); commit(ACT.place('noodles', 'wed-d')); }); });
      }); } },
    { c: 1, t: 'Make Monday meat-free', apply: ACT.veg('Mon'), run: function () { return move(at(grid.querySelector('[data-day="Mon"]')), .8).then(tap).then(function () { commit(ACT.veg('Mon')); return wait(.5); }); } },
    { c: 1, t: 'Use what is at home', apply: ACT.pantry, run: function () { return move(at($('usePantry')), .8).then(tap).then(function () { usePantry(); return wait(1.3); }); } },
    { c: 2, t: 'Sort the list by aisle', apply: function (s) { s.sorted = true; }, run: function () { return move(at($('sortBtn')), .8).then(tap).then(function () { commit(function (s) { s.sorted = true; }); return wait(.8); }); } },
    { c: 2, t: 'Compare two shops', apply: ACT.shop('B'), run: function () { return move(at($('shopB')), .8).then(tap).then(function () { commit(ACT.shop('B')); return wait(1); }); } },
    { c: 2, t: 'Send it to your phone', apply: function (s) { s.sent = true; }, run: function () { return move(at($('sendBtn')), .8).then(tap).then(function () { commit(function () {}, { sent: true }); return wait(.6); }); } },
  ];
  var CH = ['Plan', 'Swap', 'Shop'], chapter = 0, done = -1, running = false;
  var chaps = $('chaps'), stepsEl = $('steps');
  CH.forEach(function (c, i) {
    var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<small>0' + (i + 1) + '</small>' + c; b.className = i === 0 ? 'on' : '';
    b.addEventListener('click', function () { if (chapter !== i) { chapter = i; drawSteps(true); } });
    chaps.appendChild(b);
  });
  function drawSteps(anim) {
    [].forEach.call(chaps.children, function (b, i) { b.className = i === chapter ? 'on' : ''; });
    stepsEl.innerHTML = ''; stepsEl.classList.remove('swap');
    STEPS.forEach(function (s, k) {
      if (s.c !== chapter) return;
      var b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = '<i>' + (k % 3 + 1) + '</i>' + s.t + '<span class="bar"></span>';
      b.addEventListener('click', function () { runStep(k); });
      stepsEl.appendChild(b);
    });
    if (anim) { void stepsEl.offsetWidth; stepsEl.classList.add('swap'); }
    marks();
  }
  function marks() { [].forEach.call(stepsEl.children, function (b) { b.classList.toggle('done', +b.dataset.k <= done); }); }
  function runStep(k) {
    if (running) return; running = true; win.classList.add('running'); closeMenus();
    if (k !== done + 1) { var s = initial(); for (var i = 0; i < k; i++) STEPS[i].apply(s); prev = clone(s); S = s; render({ instant: true }); done = k - 1; marks(); }
    var b = stepsEl.querySelector('[data-k="' + k + '"]'), bar = b && b.querySelector('.bar');
    if (b) b.classList.add('run');
    var finish = function () { running = false; win.classList.remove('running'); done = Math.max(done, k); if (b) { b.classList.remove('run'); gsap.to(bar, { opacity: 0, duration: .3 }); } marks(); gsap.to(ptr, { opacity: 0, duration: .4, delay: .5 }); };
    if (reduce) { commit(STEPS[k].apply, { instant: true, sent: k === 8 }); finish(); return; }
    if (bar) gsap.fromTo(bar, { width: '0%', opacity: 1 }, { width: '100%', duration: 2.2, ease: 'none' });
    if (+gsap.getProperty(ptr, 'opacity') < .5) gsap.set(ptr, { x: 470, y: 470 });
    gsap.to(ptr, { opacity: 1, duration: .25 });
    STEPS[k].run().then(finish, finish);
  }

  // ---- size and a slight tilt toward the pointer
  function layout() {
    var top = document.querySelector('.top').getBoundingClientRect().bottom + 18;
    var avail = innerHeight - top - tour.offsetHeight - 66;
    scale = Math.max(.3, Math.min(1.2, (innerWidth - 36) / 920, avail / 450));
    stage.style.top = top + 'px'; gsap.set(win, { scale: scale });
    tour.style.top = (top + 450 * scale + 16) + 'px';
  }
  addEventListener('pointermove', function (e) {
    if (reduce || running || drag) return;
    gsap.to(win, { rotationX: (e.clientY / innerHeight - .5) * -5, rotationY: (e.clientX / innerWidth - .5) * 6, duration: .9, ease: 'power3.out', overwrite: 'auto' });
  }, { passive: true });
  addEventListener('resize', function () { layout(); prev = clone(S); render({ instant: true }); });
  drawSteps(false);
  DEMO.fonts(['500 12px "Inter Tight"', '700 40px "Inter Tight"', 'italic 400 40px Fraunces']).then(function () { layout(); render({ instant: true }); });
  layout(); render({ instant: true });
})();
