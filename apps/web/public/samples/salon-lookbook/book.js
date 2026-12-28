/* Booking (sample): service, stylist, day, time, details, summary, confirmation. Nothing is sent. */
(function () {
  'use strict';
  var f = document.getElementById('bookf'); if (!f) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var LV = { stylist: 0, senior: 1, colour: 1, director: 2 };
  var LVN = ['stylist', 'senior', 'director'];
  var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var OPEN = { 2: [9, 18], 3: [9, 18], 4: [9, 20], 5: [9, 19], 6: [8.5, 17] };
  var state = { day: null, time: null };
  var params = new URLSearchParams(location.search);

  function svc() { return $('input[name=service]:checked', f); }
  function sty() { return $('input[name=stylist]:checked', f); }
  function durMin(d) { var m = /(\d+)\s*h/.exec(d), n = /(\d+)\s*min/.exec(d); if (m) return +m[1] * 60; if (n) return +n[1]; return 120; }
  function worksOn(st, dow) {
    if (!st || st.value === 'any') return true;
    var d = st.getAttribute('data-days'), names = { Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var ok = false;
    d.split(',').forEach(function (part) {
      part = part.trim();
      var m = part.split('–');
      if (m.length === 2) { if (dow >= names[m[0]] && dow <= names[m[1]]) ok = true; }
      else if (names[part] === dow) ok = true;
    });
    return ok;
  }
  function barberOnly() { var s = svc(); return s && (s.value === 'fade' || s.value === 'beard'); }

  function filterStylists() {
    var s = svc();
    var want = !s ? null : /^cut-men|fade|beard$/.test(s.value) ? 'men' : /balayage|highlights|grey|gloss|correction/.test(s.value) ? 'colour' : /bridal|occasion/.test(s.value) ? 'bridal' : /cut-kids/.test(s.value) ? 'kids' : null;
    $$('.sopts .opt', f).forEach(function (l) {
      var tags = l.getAttribute('data-tags');
      if (!tags) return;
      var hide = false;
      if (want === 'colour') hide = tags.indexOf('colour') < 0 && !/director/.test(l.textContent);
      else if (want === 'men') hide = tags.indexOf('men') < 0;
      else if (want === 'bridal') hide = tags.indexOf('bridal') < 0;
      else if (want) hide = false;
      else if (s) hide = tags.split(',')[0] === 'colour';
      if (barberOnly()) hide = l.querySelector('input').value !== 'olu';
      l.classList.toggle('off', hide);
      if (hide && l.querySelector('input').checked) $('input[value=any]', f).checked = true;
    });
  }

  function renderDays() {
    var box = $('#days'); box.innerHTML = '';
    var st = sty(), today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 1; i <= 14; i++) {
      var d = new Date(today.getTime() + i * 864e5), dow = d.getDay();
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio');
      var iso = d.toISOString().slice(0, 10);
      b.dataset.iso = iso; b.dataset.dow = dow;
      b.textContent = DAYN[dow] + ' ' + d.getDate();
      var closed = !OPEN[dow] || !worksOn(st, dow) || (barberOnly() && dow !== 4 && dow !== 6);
      b.disabled = closed;
      if (closed) { var why = document.createElement('small'); why.textContent = !OPEN[dow] ? 'closed' : 'not in'; b.appendChild(why); b.classList.add('shut'); }
      b.setAttribute('aria-label', d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + (closed ? ', not available' : ''));
      b.setAttribute('aria-checked', String(state.day === iso && !closed));
      box.appendChild(b);
    }
    if (state.day && !$('#days button[aria-checked=true]')) { state.day = null; state.time = null; }
    renderTimes();
  }
  function renderTimes() {
    var box = $('#times'); box.innerHTML = '';
    if (!state.day) return;
    var b0 = $('#days button[aria-checked=true]'); var dow = +b0.dataset.dow;
    var s = svc(), len = s ? durMin(s.getAttribute('data-dur')) : 60;
    var o = OPEN[dow], seed = +state.day.slice(8, 10);
    for (var t = o[0]; t + len / 60 <= o[1]; t += 0.5) {
      if ((Math.round(t * 2) + seed) % 3 === 0) continue; /* booked slots, made up */
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio');
      var hh = Math.floor(t), mm = t % 1 ? '30' : '00';
      b.textContent = hh + ':' + mm; b.dataset.t = b.textContent;
      b.setAttribute('aria-checked', String(state.time === b.textContent));
      box.appendChild(b);
    }
    if (state.time && !$('#times button[aria-checked=true]')) state.time = null;
  }

  function price() {
    var s = svc(); if (!s) return null;
    var p = s.getAttribute('data-p').split(',').map(Number);
    var st = sty(); var lv = st ? LV[st.getAttribute('data-lvl')] : 0;
    return p[lv];
  }
  function update() {
    var s = svc(), st = sty(), pb = $('#sum-p');
    $('[data-k=service]').textContent = s ? s.getAttribute('data-name') : 'Not chosen';
    $('[data-k=stylist]').textContent = st && st.value !== 'any' ? st.getAttribute('data-name') : 'Anyone free (stylist level)';
    $('[data-k=when]').textContent = state.day ? $('#days button[aria-checked=true]').getAttribute('aria-label') + (state.time ? ', ' + state.time : ', time not chosen') : 'Not chosen';
    $('[data-k=dur]').textContent = s ? s.getAttribute('data-dur') : '–';
    var p = price(), txt = p == null ? '–' : '£' + p;
    if (pb.textContent !== txt) { pb.textContent = txt; pb.classList.remove('tick'); void pb.offsetWidth; pb.classList.add('tick'); }
    var mb = $('#mbar'); if (mb) { mb.querySelector('b').textContent = txt; mb.querySelector('span').textContent = (s ? s.getAttribute('data-name') : 'Choose a service') + (state.day ? ' · ' + $('#days button[aria-checked=true]').textContent + (state.time ? ', ' + state.time : '') : ''); }
    $('#sum-n').classList.toggle('show', !!s && /balayage|highlights|grey|gloss|correction/.test(s.value));
    $('#s1').classList.toggle('done', !!s);
    $('#s2').classList.toggle('done', !!s);
    $('#s3').classList.toggle('done', !!(state.day && state.time));
  }

  f.addEventListener('change', function (e) {
    if (e.target.name === 'service') { filterStylists(); renderDays(); }
    if (e.target.name === 'stylist') renderDays();
    update();
  });
  $('#days').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    state.day = b.dataset.iso; state.time = null;
    $$('#days button').forEach(function (o) { o.setAttribute('aria-checked', String(o === b)); });
    renderTimes(); update(); setErr('day', '');
  });
  $('#times').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.time = b.dataset.t;
    $$('#times button').forEach(function (o) { o.setAttribute('aria-checked', String(o === b)); });
    update(); setErr('time', '');
  });

  function setErr(k, msg) {
    var el = document.getElementById('e-' + k); if (el) el.textContent = msg;
    var inp = f.querySelector('[name=' + k + ']');
    if (inp && inp.type !== 'radio') { if (msg) { inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'e-' + k); } else inp.removeAttribute('aria-invalid'); }
  }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null, v = function (k, bad, msg, focusEl) { setErr(k, bad ? msg : ''); if (bad && !first) first = focusEl; };
    v('service', !svc(), 'Choose a service.', $('#s1 input'));
    v('day', !state.day, 'Choose a day.', $('#days button:not(:disabled)'));
    v('time', state.day && !state.time, 'Choose a time.', $('#times button'));
    var name = f.name.value.trim(), mob = f.mobile.value.replace(/[^\d]/g, ''), em = f.email.value.trim();
    v('name', name.length < 2, 'Tell us your name.', f.name);
    v('mobile', mob.length < 10, 'Enter a mobile number with at least 10 digits, so we can text to confirm.', f.mobile);
    v('email', em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em), 'This email looks incomplete, for example name@example.com.', f.email);
    v('terms', !f.terms.checked, 'Please tick to say you have read the cancellation rule.', f.terms);
    if (first) { first.focus(); return; }
    var ref = 'MF-' + state.day.replace(/-/g, '').slice(2) + '-' + (100 + Math.floor(Math.random() * 900));
    $('#cf-ref').textContent = ref;
    var dl = $('#cf-dl'); dl.innerHTML = '';
    [['Service', $('[data-k=service]').textContent], ['With', $('[data-k=stylist]').textContent], ['When', $('[data-k=when]').textContent], ['Length', $('[data-k=dur]').textContent], ['Price', $('#sum-p').textContent + ' (paid in the salon)'], ['Name', name], ['Mobile', f.mobile.value.trim()]].forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd);
    });
    f.hidden = true; $('.summary').hidden = true;
    var c = $('#confirm'); c.hidden = false; c.focus(); c.scrollIntoView({ block: 'start' });
  });

  /* deep links: ?s=service&with=stylist */
  var ps = params.get('s'), pw = params.get('with');
  if (ps) { var si = $('input[name=service][value="' + ps.replace(/[^a-z-]/g, '') + '"]', f); if (si) si.checked = true; }
  filterStylists();
  if (pw) { var wi = $('input[name=stylist][value="' + pw.replace(/[^a-z]/g, '') + '"]', f); if (wi && !wi.closest('.opt').classList.contains('off')) wi.checked = true; }
  renderDays(); update();
})();
