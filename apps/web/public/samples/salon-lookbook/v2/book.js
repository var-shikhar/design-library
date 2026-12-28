/* Booking (sample): service, stylist, day, time, details, summary, confirmation. Nothing is sent. */
(function () {
  'use strict';
  var f = document.getElementById('bookf'); if (!f) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  /* opening hours by day of the week (24 h, decimal); Tuesday (2) closed */
  var OPEN = { 0: [10, 21], 1: [10.5, 20.5], 3: [10.5, 20.5], 4: [10.5, 20.5], 5: [10.5, 20.5], 6: [10, 21] };
  var COLOUR = /^(root|global|highlights|balayage|grey|correction|men-grey)$/;
  var state = { day: null, time: null };
  var params = new URLSearchParams(location.search);
  var rs = function (n) { return '\u20b9' + Number(n).toLocaleString('en-IN'); };
  var clock = function (t) { var h = Math.floor(t), m = t % 1 ? '30' : '00', ap = h >= 12 ? 'pm' : 'am'; var hh = h % 12 || 12; return hh + ':' + m + ' ' + ap; };

  function svc() { return $('input[name=service]:checked', f); }
  function sty() { return $('input[name=stylist]:checked', f); }
  function durMin(d) { var h = /(\d+)\s*h/.exec(d), m = /(\d+)\s*min/.exec(d); var n = (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); return n || 120; }
  function worksOn(st, dow) {
    if (!st || st.value === 'any') return true;
    return st.getAttribute('data-days').split(',').indexOf(String(dow)) > -1;
  }

  /* only people who do the chosen service stay offered */
  function filterStylists() {
    var s = svc(), need = s ? s.getAttribute('data-need') : null;
    $$('.sopts .opt', f).forEach(function (l) {
      var tags = l.getAttribute('data-tags'); if (!tags) return;
      var hide = !!need && tags.split(',').indexOf(need) < 0;
      l.classList.toggle('off', hide);
      if (hide && l.querySelector('input').checked) $('input[value=any]', f).checked = true;
    });
  }

  function longDate(d) { return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }); }

  function renderDays() {
    var box = $('#days'); box.innerHTML = '';
    var st = sty(), today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = 1; i <= 14; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i), dow = d.getDay();
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio');
      var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      b.dataset.iso = iso; b.dataset.dow = dow;
      b.textContent = DAYN[dow] + ' ' + d.getDate();
      var closed = !OPEN[dow] || !worksOn(st, dow);
      b.disabled = closed;
      if (closed) { var why = document.createElement('small'); why.textContent = !OPEN[dow] ? 'closed' : 'not in'; b.appendChild(why); }
      b.dataset.long = longDate(d);
      b.setAttribute('aria-label', longDate(d) + (closed ? (!OPEN[dow] ? ', salon closed' : ', stylist not in') : ''));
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
    if (s && s.value === 'bridal') len = 150;
    var o = OPEN[dow], seed = +state.day.slice(8, 10);
    for (var t = o[0]; t + len / 60 <= o[1]; t += 0.5) {
      if ((Math.round(t * 2) + seed) % 3 === 0) continue; /* booked slots, made up */
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio');
      b.textContent = clock(t); b.dataset.t = b.textContent;
      b.setAttribute('aria-checked', String(state.time === b.textContent));
      box.appendChild(b);
    }
    if (state.time && !$('#times button[aria-checked=true]')) state.time = null;
  }

  function price() {
    var s = svc(); if (!s) return null;
    var p = s.getAttribute('data-p').split(',').map(Number);
    var st = sty(); var lv = st ? +st.getAttribute('data-lvl') : 0;
    return p[lv];
  }
  function update() {
    var s = svc(), st = sty(), pb = $('#sum-p');
    $('[data-k=service]').textContent = s ? s.getAttribute('data-name') : 'Not chosen';
    $('[data-k=stylist]').textContent = st && st.value !== 'any' ? st.getAttribute('data-name') : 'Anyone free (stylist level)';
    var db = $('#days button[aria-checked=true]');
    $('[data-k=when]').textContent = state.day && db ? db.dataset.long + (state.time ? ', ' + state.time : ', time not chosen') : 'Not chosen';
    $('[data-k=dur]').textContent = s ? s.getAttribute('data-dur') : '–';
    var p = price(), txt = p == null ? '–' : rs(p);
    if (pb.textContent !== txt) {
      var from = +(pb.getAttribute('data-n') || 0);
      pb.setAttribute('data-n', p == null ? 0 : p);
      if (window.KKtick && p != null && from) window.KKtick(pb, from, p); else pb.textContent = txt;
      pb.classList.remove('tick'); void pb.offsetWidth; pb.classList.add('tick');
    }
    var mb = $('#mbar'); if (mb) { mb.querySelector('b').textContent = txt; mb.querySelector('span').textContent = (s ? s.getAttribute('data-name') : 'Choose a service') + (state.day && db ? ' · ' + db.firstChild.textContent + (state.time ? ', ' + state.time : '') : ''); }
    $('#sum-n').classList.toggle('show', !!s && COLOUR.test(s.value));
    $('#sum-adv').classList.toggle('show', p != null && p > 5000);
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
  /* a 10-digit Indian mobile: may start with +91, 91 or 0; must start with 6, 7, 8 or 9 */
  function mobileOk(v) { var d = v.replace(/[\s\-()]/g, '').replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ''); return /^[6-9]\d{9}$/.test(d) ? d : null; }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null, v = function (k, bad, msg, focusEl) { setErr(k, bad ? msg : ''); if (bad && !first) first = focusEl; };
    v('service', !svc(), 'Choose a service.', $('#s1 input'));
    v('day', !state.day, 'Choose a day.', $('#days button:not(:disabled)'));
    v('time', state.day && !state.time, 'Choose a time.', $('#times button'));
    var name = f.name.value.trim(), mob = mobileOk(f.mobile.value), em = f.email.value.trim();
    v('name', name.length < 2, 'Tell us your name.', f.name);
    v('mobile', !mob, f.mobile.value.trim() ? 'That does not look like a 10-digit Indian mobile number. It should start with 6, 7, 8 or 9.' : 'Enter your 10-digit mobile number, so we can confirm on WhatsApp or by text.', f.mobile);
    v('email', em && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em), 'This email looks incomplete, for example name@example.com.', f.email);
    v('terms', !f.terms.checked, 'Please tick to say you have read the cancellation rule.', f.terms);
    if (first) { first.focus(); return; }
    var ref = 'KK-' + state.day.replace(/-/g, '').slice(2) + '-' + (100 + Math.floor(Math.random() * 900));
    $('#cf-ref').textContent = ref;
    var dl = $('#cf-dl'); dl.innerHTML = '';
    var p = price();
    [['Service', $('[data-k=service]').textContent], ['With', $('[data-k=stylist]').textContent], ['When', $('[data-k=when]').textContent], ['Length', $('[data-k=dur]').textContent], ['Price', rs(p) + ' including GST, paid at the salon' + (p > 5000 ? ' (a \u20b91,000 UPI advance comes off it)' : '')], ['Name', name], ['Mobile', '+91 ' + mob.slice(0, 5) + ' ' + mob.slice(5)]].forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd);
    });
    $('#cf-patch').hidden = !COLOUR.test(svc().value);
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
