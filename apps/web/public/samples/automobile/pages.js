// Orrin (sample): the inner pages. The phone menu, the build-and-price configurator, the charge-time calculator,
// the test-drive booking and the question form. Every form checks what it needs, says what is missing beside the
// field, and then shows what a real brand would do next. Nothing is sent, charged or stored. Nothing moves by itself.
(function () {
  function $(id) { return document.getElementById(id); }
  var T = window.TESSEL, EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/, q = new URLSearchParams(location.search);
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var uidN = 0; function uid(p) { return p + (++uidN) + '-'; }
  function gbp(v) { return '\u00a3' + v.toLocaleString('en-GB'); }
  function mark(boxId, ok, msg) {
    var box = $(boxId); if (!box) return ok;
    var inp = box.querySelector('input,textarea,select');
    box.classList.toggle('bad', !ok); box.querySelector('.err').textContent = ok ? '' : msg;
    if (inp) inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  function firstBad(ids) { for (var i = 0; i < ids.length; i++) { var b = $(ids[i]); if (b && !b.hidden && b.classList.contains('bad')) return b.querySelector('input,textarea,select'); } return null; }
  function show(doneId, textId, text) { var d = $(doneId); $(textId).textContent = text; d.classList.add('show'); d.focus(); }
  function radios(el, items, cur, pick) {
    el.innerHTML = '';
    items.forEach(function (it, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = it.cls || 'chip'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', it.id === cur ? 'true' : 'false'); b.disabled = !!it.disabled; b.innerHTML = it.html;
      if (it.label) b.setAttribute('aria-label', it.label);
      b.tabIndex = it.id === cur || (cur === null && k === 0) ? 0 : -1;
      b.addEventListener('click', function () { pick(it.id); var c = el.querySelector('[aria-checked="true"]'); if (c) c.focus(); });
      b.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
        var all = [].slice.call(el.querySelectorAll('[role=radio]:not(:disabled)')), i = all.indexOf(b); all[(i + step + all.length) % all.length].click();
      });
      el.appendChild(b);
    });
  }
  function paintById(k) { for (var i = 0; i < T.PAINTS.length; i++) if (T.PAINTS[i].k === k) return T.PAINTS[i]; return T.PAINTS[0]; }
  function paintName(p) { return p.m.split(',')[0]; }

  // ---------- header ----------
  var nav = $('nav'), btn = document.querySelector('.menu-btn');
  function close() { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }
  if (nav && btn) {
    btn.addEventListener('click', function () { var o = nav.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); btn.textContent = o ? 'Close' : 'Menu'; });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); btn.focus(); } });
  }

  // ---------- 404: the car, parked ----------
  if ($('nfCar')) $('nfCar').innerHTML = T.svg(uid('nf'), paintById('onyx'));

  // ---------- Build and price ----------
  if ($('bCar')) (function () {
    var TRIMS = [
      { id: 'gt', n: 'Tessel GT', p: 89400, d: '580 kW, 610 km range' },
      { id: 'touring', n: 'GT Touring', p: 94900, d: 'Adds air suspension, glass roof, heated rear seats' },
      { id: 'launch', n: 'Launch Edition', p: 104500, d: 'Forged wheels, every option pack, a numbered sill plate' }];
    var PAINT_P = { ember: 1200, glace: 1800, onyx: 2400, fjord: 1200, moss: 0 };
    var WHEELS = [{ id: 'aero', n: '21-inch Aero', p: 0 }, { id: 'forged', n: '21-inch Forged', p: 2200 }];
    var CABINS = [{ id: 'charcoal', n: 'Charcoal wool, cognac leather', p: 0 }, { id: 'stone', n: 'Stone wool, navy leather', p: 900 }, { id: 'wool', n: 'All wool, leather-free', p: 0 }];
    var PACKS = [{ id: 'assist', n: 'Driver assist plus', p: 1900, inLaunch: true }, { id: 'winter', n: 'Winter pack', p: 850, inLaunch: true }, { id: 'sound', n: 'Studio sound', p: 1400, inLaunch: true }, { id: 'tow', n: 'Tow bar, 1,600 kg', p: 950 }, { id: 'charger', n: 'Home charger, fitted', p: 999 }];
    var st = { trim: 'gt', paint: T.PAINTS.some(function (p) { return p.k === q.get('paint'); }) ? q.get('paint') : 'ember', wheel: 'aero', cabin: 'charcoal', packs: {} };
    function cost(base) { return base === 0 ? 'Included' : '+' + gbp(base); }
    function draw() {
      var launch = st.trim === 'launch';
      radios($('oTrim'), TRIMS.map(function (t) { return { id: t.id, cls: 'chip big', html: '<b>' + t.n + '</b><small>' + gbp(t.p) + ' \u00b7 ' + t.d + '</small>' }; }), st.trim, function (id) { st.trim = id; draw(); });
      radios($('oPaint'), T.PAINTS.map(function (p) { return { id: p.k, cls: 'chip', html: '<i class="sw-dot" style="background:' + p.sw + '"></i>' + paintName(p) + ' <small>' + cost(PAINT_P[p.k]) + '</small>', label: p.m + ', ' + cost(PAINT_P[p.k]) }; }), st.paint, function (id) { st.paint = id; draw(); });
      radios($('oWheel'), WHEELS.map(function (w) { return { id: w.id, cls: 'chip', html: w.n + ' <small>' + (launch ? 'Included' : cost(w.p)) + '</small>' }; }), launch ? 'forged' : st.wheel, function (id) { if (!launch) st.wheel = id; draw(); });
      radios($('oCabin'), CABINS.map(function (c) { return { id: c.id, cls: 'chip', html: c.n + ' <small>' + cost(c.p) + '</small>' }; }), st.cabin, function (id) { st.cabin = id; draw(); });
      var pk = $('oPacks'); pk.innerHTML = '';
      PACKS.forEach(function (p) {
        var inc = launch && p.inLaunch, b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
        b.setAttribute('aria-pressed', inc || st.packs[p.id] ? 'true' : 'false'); b.disabled = inc;
        b.innerHTML = p.n + ' <small>' + (inc ? 'Included' : '+' + gbp(p.p)) + '</small>';
        b.addEventListener('click', function () { st.packs[p.id] = !st.packs[p.id]; draw(); pk.querySelectorAll('button')[PACKS.indexOf(p)].focus(); });
        pk.appendChild(b);
      });
      var t = TRIMS.filter(function (x) { return x.id === st.trim; })[0], paint = paintById(st.paint), wheel = launch ? WHEELS[1] : WHEELS.filter(function (w) { return w.id === st.wheel; })[0];
      var cabin = CABINS.filter(function (c) { return c.id === st.cabin; })[0], lines = [[t.n, t.p], [paint.m, PAINT_P[paint.k]], [wheel.n, launch ? 0 : wheel.p], [cabin.n, cabin.p]];
      PACKS.forEach(function (p) { if (st.packs[p.id] && !(launch && p.inLaunch)) lines.push([p.n, p.p]); if (launch && p.inLaunch) lines.push([p.n, 0]); });
      var total = lines.reduce(function (a, l) { return a + l[1]; }, 0);
      $('bLines').innerHTML = lines.map(function (l, i) { return '<dt>' + l[0].replace(/&/g, '&amp;') + '</dt><dd>' + (i === 0 ? gbp(l[1]) : l[1] ? '+' + gbp(l[1]) : 'Included') + '</dd>'; }).join('');
      $('bTotal').textContent = gbp(total);
      $('bEta').textContent = launch ? 'March 2027' : 'May 2027';
      var code = 'TS-' + st.trim.slice(0, 2).toUpperCase() + paint.k.slice(0, 2).toUpperCase() + (launch ? 'F' : wheel.id[0].toUpperCase()) + st.cabin[0].toUpperCase() + '-' + PACKS.reduce(function (a, p, i) { return a + ((st.packs[p.id] || (launch && p.inLaunch)) ? 1 << i : 0); }, 0);
      $('bCode').textContent = code;
      $('bCar').innerHTML = T.svg(uid('b'), paint);
      $('bCap').textContent = t.n + ' \u00b7 ' + paint.m + ' \u00b7 ' + wheel.n;
      $('bDrive').href = 'test-drive.html?paint=' + paint.k;
      st.total = total; st.code = code;
    }
    var open = $('bReserveOpen');
    open.addEventListener('click', function () { var r = $('bReserve'); r.hidden = !r.hidden; open.setAttribute('aria-expanded', r.hidden ? 'false' : 'true'); if (!r.hidden) $('rName').focus(); });
    $('bReserveGo').addEventListener('click', function () {
      mark('frName', $('rName').value.trim().length > 2, 'Add your full name.');
      mark('frEmail', EMAIL.test($('rEmail').value.trim()), 'Add an email address for your receipt.');
      var bad = firstBad(['frName', 'frEmail']); if (bad) { $('bDone').classList.remove('show'); bad.focus(); return; }
      show('bDone', 'bDoneText', 'In a real launch, the next step would be paying the refundable \u00a31,000 on a secure payment page. Your build ' + st.code + ' (' + gbp(st.total) + ') would then be held for 60 days at ' + $('rStudio').value + ', and a product specialist would email ' + $('rEmail').value.trim() + '. This is a sample site: there is no payment step, nothing was charged and nothing was sent.');
    });
    draw();
  })();

  // ---------- Charge-time calculator ----------
  if ($('cPower')) (function () {
    var CH = [{ id: 7, n: 'Home, 7 kW' }, { id: 22, n: 'Home or work, 22 kW' }, { id: 150, n: 'Fast, 150 kW' }, { id: 350, n: 'Ultra-fast, 350 kW' }];
    var cur = 150, CAP = 104, KWH_KM = 104 / 610;
    function carMax(soc, dc) { if (!dc) return 22; if (soc < 50) return 350; if (soc < 80) return 350 - (soc - 50) / 30 * 250; if (soc < 95) return 100 - (soc - 80) / 15 * 60; return 40 - (soc - 95) / 5 * 32; }
    function calc() {
      var mins = +$('cMin').value, soc = +$('cStart').value, start = soc, dc = cur > 22;
      for (var m = 0; m < mins && soc < 100; m++) { var kw = Math.min(cur, carMax(soc, dc)) * 0.93; soc = Math.min(100, soc + kw / 60 / CAP * 100); }
      var addKm = Math.round((soc - start) / 100 * CAP / KWH_KM), leaveKm = Math.round(soc / 100 * CAP / KWH_KM);
      $('cMinOut').textContent = mins + ' minutes'; $('cStartOut').textContent = start + '%';
      $('cOut').innerHTML = '<b>+' + addKm + ' km</b><span>From ' + start + '% to ' + Math.round(soc) + '% in ' + mins + ' minutes on a ' + cur + ' kW charger: about ' + leaveKm + ' km of mixed driving when you leave.</span>';
    }
    function pick() { radios($('cPower'), CH.map(function (c) { return { id: c.id, html: c.n }; }), cur, function (id) { cur = id; pick(); calc(); }); }
    $('cMin').addEventListener('input', calc); $('cStart').addEventListener('input', calc);
    pick(); calc();
  })();

  // ---------- Test drive ----------
  if ($('dGo')) (function () {
    var WHERE = [
      { id: 'thames', n: 'Thames Wharf, London', note: 'Open every day 9:00 to 19:00. Six visitor charging bays.', closed: [], last: 17 },
      { id: 'millyard', n: 'Mill Yard, Manchester', note: 'Closed on Mondays. Two minutes from the tram stop.', closed: [1], last: 17 },
      { id: 'harbour', n: 'Harbourside, Bristol', note: 'Open every day 9:00 to 18:00.', closed: [], last: 16 },
      { id: 'home', n: 'My home or work', note: 'Within 25 miles of a studio. We bring the car to you and collect it afterwards.', closed: [0], last: 16 }];
    var st = { where: WHERE.some(function (w) { return w.id === q.get('studio'); }) ? q.get('studio') : 'thames', day: null, time: null, paint: T.PAINTS.some(function (p) { return p.k === q.get('paint'); }) ? q.get('paint') : 'ember' };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var dates = []; for (var i = 1; i <= 14; i++) { var d = new Date(today); d.setDate(today.getDate() + i); dates.push(d); }
    function W() { return WHERE.filter(function (w) { return w.id === st.where; })[0]; }
    function nice(d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
    function where() {
      radios($('dWhere'), WHERE.map(function (w) { return { id: w.id, html: w.n }; }), st.where, function (id) { st.where = id; where(); days(); refresh(); });
      $('whereNote').textContent = W().note; $('fdPost').hidden = st.where !== 'home';
    }
    function days() {
      var w = W(); if (st.day !== null && w.closed.indexOf(dates[st.day].getDay()) >= 0) { st.day = null; st.time = null; }
      radios($('dDays'), dates.map(function (d, k) { var off = w.closed.indexOf(d.getDay()) >= 0; return { id: k, cls: 'day', disabled: off, html: '<span>' + DAYS[d.getDay()].slice(0, 3) + '</span><b>' + d.getDate() + '</b><span>' + MON[d.getMonth()] + '</span>', label: nice(d) + (off ? ', closed' : '') }; }), st.day, function (k) { st.day = k; st.time = null; days(); refresh(); });
      times();
    }
    function times() {
      var el = $('dTimes'); if (st.day === null) { el.innerHTML = '<p class="empty">Choose a day first.</p>'; return; }
      var seed = dates[st.day].getDate() * 3 + st.where.length, slots = [];
      for (var h = 9; h <= W().last; h++) { seed = (seed * 29 + 5) % 89; slots.push({ id: h, cls: 'time', html: (h < 10 ? '0' : '') + h + ':00', disabled: seed % 4 === 0 }); }
      radios(el, slots, st.time, function (h) { st.time = h; times(); refresh(); });
    }
    function paints() { radios($('dPaint'), T.PAINTS.map(function (p) { return { id: p.k, html: '<i class="sw-dot" style="background:' + p.sw + '"></i>' + paintName(p), label: p.m }; }), st.paint, function (id) { st.paint = id; paints(); refresh(); }); }
    function refresh() {
      $('oWhere').textContent = W().n; $('oDay').textContent = st.day === null ? '\u2014' : nice(dates[st.day]);
      $('oTime').textContent = st.time === null ? '\u2014' : (st.time < 10 ? '0' : '') + st.time + ':00';
      $('oPaint').textContent = paintName(paintById(st.paint));
      $('dCar').innerHTML = T.svg(uid('d'), paintById(st.paint));
    }
    $('dGo').addEventListener('click', function () {
      mark('fdPost', st.where !== 'home' || /^[A-Za-z0-9 ]{5,8}$/.test($('dPost').value.trim()), 'Add your postcode so we can check the distance.');
      mark('fdName', $('dName').value.trim().length > 2, 'Add your full name, as on your licence.');
      mark('fdEmail', EMAIL.test($('dEmail').value.trim()), 'Add an email address for the confirmation.');
      mark('fdPhone', $('dPhone').value.replace(/\D/g, '').length >= 10, 'Add a mobile number (at least 10 digits) for the day.');
      if (st.day === null || st.time === null) { $('dNote').textContent = 'Choose a day and a time first.'; var t = st.day === null ? $('dDays') : $('dTimes'); (t.querySelector('[tabindex="0"]:not(:disabled)') || t.querySelector('button:not(:disabled)')).focus(); return; }
      $('dNote').textContent = 'Free, with no obligation. Move or cancel any time.';
      var bad = firstBad(['fdPost', 'fdName', 'fdEmail', 'fdPhone']); if (bad) { bad.focus(); return; }
      show('dDone', 'dDoneText', 'In a real launch, a product specialist would email ' + $('dEmail').value.trim() + ' within the hour to confirm a Tessel GT in ' + paintName(paintById(st.paint)) + ' on ' + nice(dates[st.day]) + ' at ' + $('oTime').textContent + ', starting from ' + (st.where === 'home' ? 'your address' : W().n) + '. This is a sample site: nothing was booked, sent or kept.');
    });
    where(); days(); paints(); refresh();
  })();

  // ---------- Question form on Studios ----------
  if ($('cGo')) $('cGo').addEventListener('click', function () {
    var ph = $('cPhone').value.trim();
    mark('fcName', $('cName').value.trim().length > 1, 'Add your name.');
    mark('fcEmail', EMAIL.test($('cEmail').value.trim()), 'Add an email address so we can reply.');
    mark('fcPhone', !ph || ph.replace(/\D/g, '').length >= 10, 'Check the number, or leave it empty.');
    mark('fcMsg', $('cMsg').value.trim().length >= 10, 'Write a few words so we can help.');
    var bad = firstBad(['fcName', 'fcEmail', 'fcPhone', 'fcMsg']); if (bad) { $('cDone').classList.remove('show'); bad.focus(); return; }
    show('cDone', 'cDoneText', 'In a real launch, a product specialist at ' + $('cStudio').value + ' would ' + (ph ? 'call ' + ph + ' or ' : '') + 'email ' + $('cEmail').value.trim() + ' within one working day about \u201c' + $('cTopic').value.toLowerCase() + '\u201d. This is a sample site: your question was not sent or kept.');
  });
})();
