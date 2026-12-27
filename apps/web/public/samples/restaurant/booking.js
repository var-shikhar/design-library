// book.html: three steps (when, your details, check) and a confirmation. It can start from the home page's choice,
// passed in the address (?g=2&d=2027-03-12&t=19:30). Every step checks its fields before moving on.
// A sample: the confirmation says so, and nothing is sent or stored.
(function () {
  var S = window.SORREL, $ = function (id) { return document.getElementById(id); };
  var form = $('bk'); if (!form) return;
  var steps = [].slice.call(document.querySelectorAll('#steps li')), panes = [$('s1'), $('s2'), $('s3')];
  var out = $('guests'), sum = $('summary'), date = $('date'), times = $('times'), guests = 2;
  date.min = S.iso(new Date());
  function time() { var t = document.querySelector('#times input:checked'); return t ? t.value : ''; }

  // start from the address, if the home page sent a choice
  var q = {}; location.search.replace(/^\?/, '').split('&').forEach(function (kv) { var p = kv.split('='); if (p[0]) q[p[0]] = decodeURIComponent(p[1] || ''); });
  if (+q.g >= 1 && +q.g <= 8) guests = +q.g;
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.d || '') && q.d >= date.min) date.value = q.d;
  out.textContent = guests;
  S.drawTimes(times, date.value, /^\d{2}:\d{2}$/.test(q.t || '') ? q.t : '19:30');

  function update() {
    var s = S.slots(date.value);
    sum.textContent = s.open ? 'A table for ' + guests + (date.value ? ' on ' + S.nice(date.value) : '') + (time() ? ' at ' + time() : '') + '.' : 'Closed on Mondays.';
  }
  function setG(n) { guests = Math.max(1, Math.min(8, n)); out.textContent = guests; $('g-hint').classList.toggle('show', n > 8); update(); }
  $('gMinus').addEventListener('click', function () { setG(guests - 1); });
  $('gPlus').addEventListener('click', function () { setG(guests + 1); });
  date.addEventListener('change', function () { S.drawTimes(times, date.value, time()); S.err('date-err', '', date); update(); });
  times.addEventListener('change', function () { S.err('time-err', ''); update(); });
  update();

  function show(i) {
    panes.forEach(function (p, k) { p.hidden = k !== i; });
    $('done').hidden = true;
    steps.forEach(function (li, k) { if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('past', k < i); });
    var first = panes[i].querySelector('input, select, textarea, button');
    form.scrollIntoView({ block: 'start' });
    if (first) first.focus({ preventScroll: true });
  }

  $('next1').addEventListener('click', function () {
    if (!date.value) { S.err('date-err', 'Please pick a date.', date); date.focus(); return; }
    if (!S.slots(date.value).open) { S.err('date-err', 'We are closed on Mondays; pick another day.', date); date.focus(); return; }
    if (!time()) { S.err('time-err', 'Please pick a time.'); return; }
    show(1);
  });
  $('back2').addEventListener('click', function () { show(0); });
  $('next2').addEventListener('click', function () {
    var nm = $('name'), em = $('email'), ph = $('phone'), ag = $('agree');
    var checks = [
      [nm, S.err('name-err', nm.value.trim() ? '' : 'Please add a name for the booking.', nm)],
      [em, S.err('email-err', S.EMAIL.test(em.value.trim()) ? '' : 'Please add an email for the confirmation.', em)],
      [ph, S.err('phone-err', (ph.value.replace(/\D/g, '').length >= 10) ? '' : 'Please add a mobile number (at least 10 digits).', ph)],
      [ag, S.err('agree-err', ag.checked ? '' : 'Please confirm you have read the terms.', ag)]
    ];
    var bad = checks.filter(function (c) { return !c[1]; });
    if (bad.length) { bad[0][0].focus(); return; }
    var rows = [['Table', 'For ' + guests + (guests === 1 ? ' guest' : ' guests')], ['When', S.nice(date.value) + ' at ' + time()], ['Name', nm.value.trim()], ['Email', em.value.trim()], ['Mobile', ph.value.trim()]];
    if ($('occasion').value) rows.push(['Occasion', $('occasion').value]);
    if ($('notes').value.trim()) rows.push(['Notes', $('notes').value.trim()]);
    var dl = $('review'); dl.textContent = '';
    rows.forEach(function (r) { var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1]; d.appendChild(t); d.appendChild(v); dl.appendChild(d); });
    show(2);
  });
  $('back3').addEventListener('click', function () { show(1); });
  $('confirm').addEventListener('click', function () {
    panes.forEach(function (p) { p.hidden = true; });
    steps.forEach(function (li) { li.removeAttribute('aria-current'); li.classList.add('past'); });
    var ref = 'SRL-' + String(1000 + Math.floor(Math.random() * 9000));
    $('ref').textContent = ref;
    $('done-sum').textContent = 'A table for ' + guests + ' on ' + S.nice(date.value) + ' at ' + time() + ', in the name of ' + $('name').value.trim() + '.';
    var d = $('done'); d.hidden = false; d.scrollIntoView({ block: 'start' }); d.focus({ preventScroll: true });
  });
})();
