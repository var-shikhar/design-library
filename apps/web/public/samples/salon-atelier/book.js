// Oriel (sample): the booking page. A plain stepped form on purpose (service, who, day, time, details) with a
// summary that keeps the price and length in view. It reads ?s=<service>, ?with=<stylist> and ?lvl=<level> from
// the links on other pages. This sample sends nothing: the button only shows what would happen.
(function () {
  var D = window.ORIEL; if (!D) return;
  var q = new URLSearchParams(location.search);
  var svcSel = document.getElementById('svc'), whoEl = document.getElementById('who'), daysEl = document.getElementById('days'), timesEl = document.getElementById('times');
  var patch = document.getElementById('patch');
  var o = { svc: document.getElementById('oSvc'), who: document.getElementById('oWho'), day: document.getElementById('oDay'), time: document.getElementById('oTime'), dur: document.getElementById('oDur'), price: document.getElementById('oPrice') };
  var state = { svc: null, who: null, day: null, time: null };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var OPEN = { 2: [9, 18], 3: [9, 18], 4: [10, 20], 5: [9, 18], 6: [8.5, 16] };

  // 01 the service list, grouped as on the price list
  D.SERVICES.forEach(function (sec) {
    var g = document.createElement('optgroup'); g.label = sec.name;
    sec.items.forEach(function (s) { var op = document.createElement('option'); op.value = s.id; op.textContent = s.n + ' (' + D.fmtMin(s.min) + ')'; g.appendChild(op); });
    svcSel.appendChild(g);
  });
  state.svc = D.service(q.get('s')) ? q.get('s') : 'cut-long';
  svcSel.value = state.svc;
  svcSel.addEventListener('change', function () { state.svc = svcSel.value; whoList(); refresh(); });

  // 02 who: anyone at a level, or a stylist by name (only those who offer the service)
  function radios(container, items, selected, onPick) {
    container.innerHTML = '';
    items.forEach(function (it, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = it.cls || 'chip'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', it.id === selected ? 'true' : 'false'); b.innerHTML = it.html; b.disabled = !!it.disabled;
      b.tabIndex = it.id === selected || (!selected && k === 0) ? 0 : -1;
      b.addEventListener('click', function () { onPick(it.id); });
      b.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
        var all = [].slice.call(container.querySelectorAll('[role=radio]:not(:disabled)')), i = all.indexOf(b), n = all[(i + step + all.length) % all.length];
        n.click(); var c = container.querySelector('[aria-checked="true"]'); (c || n).focus();
      });
      container.appendChild(b);
    });
  }
  function offered(s, level) { return D.priceAt(s, level) !== null && D.priceAt(s, level) !== undefined; }
  function whoList() {
    var s = D.service(state.svc), items = [];
    D.LEVELS.forEach(function (l) { if (offered(s, l.id)) items.push({ id: 'any-' + l.id, html: 'Any ' + l.name.toLowerCase() }); });
    D.STYLISTS.forEach(function (p) { if (offered(s, p.level)) items.push({ id: p.id, html: p.name.split(' ')[0] + ' <small>' + p.level.toUpperCase() + '</small>' }); });
    if (!items.some(function (it) { return it.id === state.who; })) state.who = items[0].id;
    radios(whoEl, items, state.who, function (id) { state.who = id; whoList(); dayList(); refresh(); });
  }
  var lvl = q.get('lvl'), w = q.get('with');
  state.who = D.stylist(w) ? w : (lvl && /^(stylist|senior|director)$/.test(lvl) ? 'any-' + lvl : 'any-stylist');

  // 03 the next fourteen days; closed days and a named stylist's days off are shown but can't be chosen
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var dates = []; for (var i = 1; i <= 14; i++) { var d = new Date(today); d.setDate(today.getDate() + i); dates.push(d); }
  function works(d) { var p = D.stylist(state.who); return !!OPEN[d.getDay()] && (!p || p.days.indexOf(d.getDay()) >= 0); }
  function dayList() {
    if (state.day !== null && !works(dates[state.day])) { state.day = null; state.time = null; }
    radios(daysEl, dates.map(function (d, k) {
      return { id: k, cls: 'day', disabled: !works(d), html: '<span>' + DAYS[d.getDay()].slice(0, 3) + '</span><b>' + d.getDate() + '</b><span>' + MON[d.getMonth()] + '</span>' };
    }), state.day, function (k) { state.day = k; state.time = null; dayList(); timeList(); refresh(); });
    [].forEach.call(daysEl.children, function (b, k) { b.setAttribute('aria-label', DAYS[dates[k].getDay()] + ' ' + dates[k].getDate() + ' ' + MON[dates[k].getMonth()] + (b.disabled ? ', not available' : '')); });
    var p = D.stylist(state.who);
    document.getElementById('dayHint').textContent = p ? p.name.split(' ')[0] + ' works ' + p.days.map(function (x) { return DAYS[x]; }).join(', ') + '.' : 'The next two weeks. We\u2019re closed on Sunday and Monday.';
    timeList();
  }
  // 04 times that fit before closing; some are already taken (made up, but the same every time)
  function fmt(h) { var hh = Math.floor(h), mm = h % 1 ? '30' : '00'; return (hh > 12 ? hh - 12 : hh) + '.' + mm + (hh >= 12 ? 'pm' : 'am'); }
  function timeList() {
    if (state.day === null) { timesEl.innerHTML = '<p class="empty">Choose a day first.</p>'; return; }
    var d = dates[state.day], oh = OPEN[d.getDay()], len = D.service(state.svc).min / 60, slots = [], seed = d.getDate() * 7 + state.who.length * 3;
    for (var h = oh[0]; h + len <= oh[1] + 0.001; h += 0.5) { seed = (seed * 31 + 7) % 97; if (seed % 3) slots.push(h); }
    if (!slots.length) { timesEl.innerHTML = '<p class="empty">No times left that day for this service. Try another day.</p>'; return; }
    radios(timesEl, slots.map(function (h) { return { id: h, cls: 'time', html: fmt(h) }; }), state.time, function (h) { state.time = h; timeList(); refresh(); });
  }

  function refresh() {
    var s = D.service(state.svc), p = D.stylist(state.who), level = p ? p.level : state.who.replace('any-', '');
    o.svc.textContent = s.n;
    o.who.textContent = p ? p.name : 'Any ' + level;
    o.day.textContent = state.day === null ? '\u2014' : DAYS[dates[state.day].getDay()] + ' ' + dates[state.day].getDate() + ' ' + MON[dates[state.day].getMonth()];
    o.time.textContent = state.time === null ? '\u2014' : fmt(state.time);
    o.dur.textContent = D.fmtMin(s.min);
    o.price.textContent = D.fmtPrice(D.priceAt(s, level));
    patch.hidden = !/^(gloss|roots|full|balayage|correction)$/.test(state.svc);
  }

  // the request: check what's missing and say so next to the field; otherwise show what would happen
  document.getElementById('send').addEventListener('click', function () {
    var bad = null;
    var checks = { name: function (v) { return v.length > 1; }, phone: function (v) { return v.replace(/\D/g, '').length >= 10; } };
    var em = document.getElementById('email'), emv = em.value.trim(), emOk = !emv || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emv);
    em.setAttribute('aria-invalid', emOk ? 'false' : 'true'); em.parentNode.classList.toggle('bad', !emOk);
    var emErr = em.parentNode.querySelector('.err'); if (emErr) emErr.textContent = emOk ? '' : 'Check the email, or leave it empty.';
    if (!emOk) bad = em;
    [['fPhone', 'phone', 'Add a mobile number (at least 10 digits) so we can confirm.'], ['fName', 'name', 'Add your name.']].forEach(function (f) {
      var box = document.getElementById(f[0]), inp = document.getElementById(f[1]), ok = checks[f[1]](inp.value.trim());
      box.classList.toggle('bad', !ok); box.querySelector('.err').textContent = ok ? '' : f[2];
      inp.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (!ok) bad = inp;
    });
    if (state.day === null || state.time === null) {
      document.getElementById('sendNote').textContent = 'Choose a day and a time first.';
      (daysEl.querySelector('[tabindex="0"]:not(:disabled)') || daysEl.querySelector('.day:not(:disabled)')).focus(); return;
    }
    document.getElementById('sendNote').textContent = 'Pay on the day. Move or cancel free up to 24 hours before.';
    if (bad) { bad.focus(); return; }
    var done = document.getElementById('done');
    document.getElementById('doneText').textContent = 'In a real salon, we would now text ' + document.getElementById('phone').value.trim() + ' to confirm ' + o.svc.textContent.toLowerCase() + ' on ' + o.day.textContent + ' at ' + o.time.textContent + '. We would only confirm once the time is free; until then nothing is booked. This is a sample site, so nothing was sent and nothing was stored.';
    done.classList.add('show'); done.focus();
  });

  whoList(); dayList(); refresh();
})();
