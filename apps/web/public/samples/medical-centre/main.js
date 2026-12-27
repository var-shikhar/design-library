// Ferrow Street Health (sample). One script for every page; each part runs only where its elements exist.
// Calm: nothing moves by itself. Motion answers scroll, pointer, click or keys, and prefers-reduced-motion
// shows end states. Our own code; ideas credited in the footer.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);

  var CLINICS = {
    gp: { name: 'Family doctors', floor: 'g', fee: '£65', feeNote: '15-minute appointment' },
    kids: { name: "Children's clinic", floor: 'g', fee: '£55', feeNote: 'child appointment' },
    dental: { name: 'Dental', floor: '1', fee: '£52', feeNote: 'check-up', feeNew: '£75', feeNewNote: 'new patient exam with x-rays' },
    physio: { name: 'Physiotherapy', floor: '2', fee: '£78', feeNote: 'first assessment' },
    women: { name: "Women's health", floor: '2', fee: '£110', feeNote: '30-minute consultation' },
    skin: { name: 'Skin clinic', floor: '2', fee: '£140', feeNote: 'mole check' }
  };
  // Same order as the doctors page (A to Z by surname); the index is used in book.html?with=
  var PEOPLE = [
    ['Dr Helen Achterberg', 'gp'], ['Kofi Adjei', 'physio'], ['Clara Benedetti', 'women'], ['Dr Priya Castellano', 'kids'],
    ['Dr Ruth Ellery', 'kids'], ['Dr Ewan Fairlie', 'skin'], ['Dr Noor Haddad', 'women'], ['Joel Hartigan', 'gp'],
    ['Bea Lindqvist', 'gp'], ['Dr Felix Moreau', 'dental'], ['Dr Amara Okonkwo', 'gp'], ['Dr Idris Penhallow', 'dental'],
    ['Dr Owen Prys', 'dental'], ['Maya Quint', 'dental'], ['Dr Sunil Raman', 'gp'], ['Dr Hana Sato', 'dental'],
    ['Lena Vasquez', 'physio'], ['Dr Tomasz Wierzbicki', 'gp']
  ];

  // ---- header: menu on small screens
  var menuBtn = $('.menu-btn'), nav = $('#nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; menuBtn.focus(); }
    });
  }

  // ---- today's hours, in the strip and in the hours table (Monday = 0)
  var HOURS = ['7:30–20:00', '7:30–20:00', '7:30–20:00', '7:30–20:00', '7:30–20:00', '8:30–14:00', '10:00–13:00, urgent only'];
  var day = (new Date().getDay() + 6) % 7;
  var today = $('#today');
  if (today) { today.textContent = 'Open today '; var b = document.createElement('b'); b.textContent = HOURS[day]; today.appendChild(b); }
  var row = $('#hours tr[data-day="' + day + '"]');
  if (row) row.classList.add('today');

  // ---- home: the directory board lights its floor in the building drawing
  var board = $('.board');
  if (board) {
    var bands = $$('.bldg .fb', board);
    var light = function (f) { bands.forEach(function (r) { r.classList.remove('lit-g', 'lit-1', 'lit-2'); if (f && r.getAttribute('data-f') === f) r.classList.add('lit-' + f); }); };
    $$('a[data-floor]', board).forEach(function (a) {
      var f = a.getAttribute('data-floor');
      a.addEventListener('pointerenter', function () { light(f); });
      a.addEventListener('focus', function () { light(f); });
      a.addEventListener('pointerleave', function () { light(null); });
      a.addEventListener('blur', function () { light(null); });
    });
  }

  // ---- treatments: mark the clinic being read in the side index
  var idxLinks = $$('.dept-index a');
  if (idxLinks.length && 'IntersectionObserver' in window) {
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
      var first = $$('.dept').filter(function (d) { return seen[d.id]; })[0];
      if (first) idxLinks.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + first.id ? 'true' : 'false'); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.dept').forEach(function (d) { io.observe(d); });
  }

  // ---- doctors: one A to Z list; a clinic key and day buttons filter it in place (idea altered from Strands)
  var roll = $('#roll');
  if (roll) {
    var people = $$('.person', roll), keyBtns = $$('.key button[data-clinic]'), dayBtns = $$('.days button'), reset = $('#reset'), count = $('#count');
    var state = { clinic: CLINICS[params.get('clinic')] ? params.get('clinic') : null, day: null };
    var match = function (p, clinic, d) {
      return (!clinic || p.getAttribute('data-clinic') === clinic) && (d === null || p.getAttribute('data-days').indexOf(String(d)) >= 0);
    };
    var apply = function () {
      var shown = 0, letters = {};
      people.forEach(function (p) {
        var ok = match(p, state.clinic, state.day);
        p.classList.toggle('gone', !ok);
        p.inert = !ok;
        if (!ok && p.classList.contains('open')) toggle(p, false);
        if (ok) shown++;
        var l = $('.letter', p);
        if (l) { var k = l.textContent; l.classList.toggle('show', ok && !letters[k]); if (ok) letters[k] = 1; }
      });
      keyBtns.forEach(function (bt) {
        var c = bt.getAttribute('data-clinic');
        bt.setAttribute('aria-pressed', state.clinic === c ? 'true' : 'false');
        var n = people.filter(function (p) { return match(p, c, state.day); }).length;
        $('span', bt).textContent = n;
      });
      dayBtns.forEach(function (bt) { bt.setAttribute('aria-pressed', String(state.day) === bt.getAttribute('data-day') ? 'true' : 'false'); });
      count.innerHTML = '';
      var bb = document.createElement('b'); bb.textContent = shown; count.appendChild(bb);
      var DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      var tail = ' of ' + people.length + ' people' + (state.clinic ? ' in ' + CLINICS[state.clinic].name : '') + (state.day !== null ? ', in on ' + DAYN[state.day] : '');
      count.appendChild(document.createTextNode(tail));
      reset.hidden = !(state.clinic || state.day !== null);
    };
    var dim = function (c) { people.forEach(function (p) { p.classList.toggle('dim', !!c && p.getAttribute('data-clinic') !== c); }); };
    keyBtns.forEach(function (bt) {
      var c = bt.getAttribute('data-clinic');
      bt.addEventListener('click', function () { state.clinic = state.clinic === c ? null : c; dim(null); apply(); });
      bt.addEventListener('pointerenter', function () { if (!state.clinic) dim(c); });
      bt.addEventListener('pointerleave', function () { dim(null); });
      bt.addEventListener('focus', function () { if (!state.clinic) dim(c); });
      bt.addEventListener('blur', function () { dim(null); });
    });
    dayBtns.forEach(function (bt) {
      bt.addEventListener('click', function () { var d = +bt.getAttribute('data-day'); state.day = state.day === d ? null : d; apply(); });
    });
    reset.addEventListener('click', function () { state.clinic = null; state.day = null; apply(); });
    function toggle(p, open) {
      var btn = $('button', p), link = $('.pmore a', p);
      p.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      link.tabIndex = open ? 0 : -1;
    }
    people.forEach(function (p) {
      $('button', p).addEventListener('click', function () { toggle(p, !p.classList.contains('open')); });
    });
    apply();
  }

  // ---- prices: self-pay or insurance, the price column answers
  var payBox = $('.pay-switch');
  if (payBox) {
    payBox.hidden = false;
    var cells = $$('.ptable td[data-self]'), heads = $$('.ptable .pcol');
    $$('button', payBox).forEach(function (bt) {
      bt.addEventListener('click', function () {
        var ins = bt.getAttribute('data-pay') === 'ins';
        $$('button', payBox).forEach(function (o) { o.setAttribute('aria-pressed', o === bt ? 'true' : 'false'); });
        cells.forEach(function (td) {
          td.classList.toggle('ins', ins);
          if (ins) td.innerHTML = td.getAttribute('data-ins'); else td.textContent = td.getAttribute('data-self');
        });
        heads.forEach(function (h) { h.textContent = ins ? 'With insurance' : 'You pay'; });
      });
    });
  }

  // ---- your visit: the floor line draws with the steps as you scroll (idea altered from Pulse story)
  var walk = $('#walk');
  if (walk) {
    var line = $('#floor-line'), steps = $$('#walk-steps li'), stopEls = $$('.pl-stop'), stopNums = $$('.pl-stopn'), bar = $$('#walk-bar i'), num = $('#walk-n');
    var plan = $('.walk-plan');
    // where each stop sits along the line, as a fraction of its length
    var total = line.getTotalLength(), fr = [];
    stopEls.forEach(function (c) {
      var cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'), best = 0, bd = 1e9;
      for (var k = 0; k <= 600; k++) { var pt = line.getPointAtLength(total * k / 600), dd = (pt.x - cx) * (pt.x - cx) + (pt.y - cy) * (pt.y - cy); if (dd < bd) { bd = dd; best = k / 600; } }
      fr.push(best);
    });
    fr[fr.length - 1] = 1;
    line.style.strokeDasharray = '1 1';
    var cur = -1, lastT = -1;
    var update = function () {
      var vh = window.innerHeight, pr = plan.getBoundingClientRect();
      var narrow = window.innerWidth <= 900;
      var mid = narrow ? pr.bottom + (vh - pr.bottom) * 0.4 : vh * 0.55;
      var cs = steps.map(function (s) { var r = s.getBoundingClientRect(); return r.top + Math.min(r.height * 0.5, 160); });
      var t = 0;
      if (mid >= cs[cs.length - 1]) t = cs.length - 1;
      else for (var i = 0; i < cs.length - 1; i++) if (mid >= cs[i] && mid < cs[i + 1]) { t = i + (mid - cs[i]) / (cs[i + 1] - cs[i]); break; }
      if (Math.abs(t - lastT) < 0.001) return;
      lastT = t;
      var i0 = Math.floor(t), f = t - i0, i1 = Math.min(fr.length - 1, i0 + 1);
      var drawn = reduced ? 1 : fr[i0] + (fr[i1] - fr[i0]) * f;
      line.style.strokeDashoffset = String(1 - drawn);
      var on = Math.round(t);
      if (on !== cur) {
        cur = on;
        steps.forEach(function (s, j) { s.classList.toggle('on', j === on); });
        stopEls.forEach(function (c, j) { c.classList.toggle('on', j <= on); });
        stopNums.forEach(function (c, j) { c.classList.toggle('on', j <= on); });
        bar.forEach(function (b, j) { b.classList.toggle('on', j <= on); });
        num.textContent = on + 1;
      }
    };
    var ticking = false;
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; update(); }); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { lastT = -1; onScroll(); });
    update();
  }

  // ---- your visit: choose how you are coming and the route draws on the plan (idea altered from Distance card)
  var ways = $('#ways');
  if (ways) {
    var map = $('#map'), items = $$('.way', ways);
    var show = function (id, mode) { // mode: 'on' | 'peek' | 'off'
      var route = $('.m-route[data-way="' + id + '"]', map), mask = $('.m-mask[data-way="' + id + '"]', map), start = $('.m-start[data-way="' + id + '"]', map);
      route.classList.toggle('on', mode === 'on'); route.classList.toggle('peek', mode === 'peek');
      start.classList.toggle('on', mode === 'on');
      mask.style.strokeDashoffset = mode === 'off' ? '1' : '0';
    };
    var active = 'tram';
    var choose = function (id) {
      active = id;
      items.forEach(function (it) {
        var me = it.getAttribute('data-way') === id;
        it.setAttribute('aria-current', me ? 'true' : 'false');
        $('button', it).setAttribute('aria-expanded', me ? 'true' : 'false');
        show(it.getAttribute('data-way'), me ? 'on' : 'off');
      });
    };
    choose(active);
    map.getBoundingClientRect();
    requestAnimationFrame(function () { map.classList.add('ready'); });
    items.forEach(function (it) {
      var id = it.getAttribute('data-way'), btn = $('button', it);
      btn.addEventListener('click', function () { if (active !== id) choose(id); });
      btn.addEventListener('pointerenter', function () { if (active !== id) show(id, 'peek'); });
      btn.addEventListener('pointerleave', function () { if (active !== id) show(id, 'off'); });
    });
    var copy = $('#copy'), copied = $('#copied');
    if (copy) copy.addEventListener('click', function () {
      var text = copy.getAttribute('data-addr');
      var done = function () { copied.textContent = 'Copied'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { copied.textContent = text; });
      else copied.textContent = text;
    });
  }

  // ---- book: real days and times, a summary that answers as the form is filled in, checks, then a confirmation
  var form = $('#book');
  if (form) {
    var withSel = $('#with'), insFields = $('#ins-fields'), msg = $('#msg'), done = $('#done');
    var dayPick = $('#day-pick'), timePick = $('#time-pick'), timeHint = $('#time-hint'), timeLegend = $('#time-legend');
    var val = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; };
    var DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var WEEKDAY = ['07:45', '08:30', '09:15', '10:30', '11:45', '13:30', '14:15', '15:30', '17:15', '18:45'];
    var SATURDAY = ['08:45', '09:30', '10:15', '11:00', '12:15', '13:15'];
    var PARTS = ['Any time', 'Morning', 'Afternoon', 'Evening, after 17:00'];
    var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var days = {};
    var mkChoice = function (box, name, value, label, checked, disabled) {
      var l = document.createElement('label'); l.className = 'choice';
      var i = document.createElement('input'); i.type = 'radio'; i.name = name; i.value = value; i.checked = !!checked; i.disabled = !!disabled;
      var sp = document.createElement('span'); sp.textContent = label;
      l.appendChild(i); l.appendChild(sp); box.appendChild(l); return i;
    };
    var buildDays = function () {
      while (dayPick.children.length > 1) dayPick.removeChild(dayPick.lastChild);
      dayPick.querySelector('input').checked = true;
      var d = new Date(); d.setHours(12, 0, 0, 0);
      for (var n = 0, k = 0; n < 8 && k < 14; k++) {
        var dd = new Date(d.getTime() + k * 864e5);
        if (dd.getDay() === 0) continue;
        var label = k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : DN[dd.getDay()] + ' ' + dd.getDate() + ' ' + MN[dd.getMonth()];
        days[iso(dd)] = { date: dd, label: k < 2 ? label + ', ' + DN[dd.getDay()] + ' ' + dd.getDate() + ' ' + MN[dd.getMonth()] : label, today: k === 0 };
        mkChoice(dayPick, 'day', iso(dd), label);
        n++;
      }
    };
    // a made-up diary: the same day and clinic always show the same times as taken
    var taken = function (key, t) { var h = 0, str = key + t; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 997; return h % 10 < 3; };
    var buildTimes = function () {
      var day = val('day'), prev = val('time');
      timePick.innerHTML = '';
      if (day === 'first' || !days[day]) {
        timeLegend.textContent = 'Time of day';
        PARTS.forEach(function (p) { mkChoice(timePick, 'time', p, p, p === prev || (PARTS.indexOf(prev) < 0 && p === 'Any time')); });
        timeHint.textContent = 'We offer the first free time in the part of the day you choose.';
        return;
      }
      var info = days[day], list = info.date.getDay() === 6 ? SATURDAY : WEEKDAY, now = new Date(), free = 0;
      timeLegend.textContent = 'Time on ' + info.label;
      list.forEach(function (t) {
        var hm = t.split(':'), past = info.today && (+hm[0] * 60 + +hm[1]) < now.getHours() * 60 + now.getMinutes() + 60;
        var off = past || taken(day + val('clinic'), t);
        if (!off) free++;
        var inp = mkChoice(timePick, 'time', t, t, t === prev && !off, off);
        if (off) inp.parentNode.title = past ? 'Too soon to book online' : 'Already booked';
      });
      timeHint.textContent = free ? 'Greyed-out times are already booked. ' + free + ' times are free.' : 'Nothing free online that day: choose another day, or call the desk.';
    };
    var fillWith = function (clinic, keep) {
      var prev = keep != null ? String(keep) : withSel.value;
      withSel.length = 1;
      PEOPLE.forEach(function (p, i) { if (p[1] === clinic) { var o = document.createElement('option'); o.value = i; o.textContent = p[0]; withSel.appendChild(o); } });
      withSel.value = $('option[value="' + prev + '"]', withSel) ? prev : '';
    };
    var whenText = function () {
      var day = val('day'), t = val('time');
      if (day === 'first' || !days[day]) return 'First free appointment, ' + (t === 'Any time' || !t ? 'any time' : t.toLowerCase());
      return days[day].label + (t ? ' at ' + t : ', choose a time');
    };
    var feeInfo = function () {
      var c = CLINICS[val('clinic')] || CLINICS.gp, insured = val('pay') === 'Insurance', isNew = $('#new').checked;
      var fee = isNew && c.feeNew ? c.feeNew : c.fee, note = isNew && c.feeNew ? c.feeNewNote : c.feeNote;
      return { c: c, insured: insured, isNew: isNew, fee: insured ? 'Billed to your insurer' : fee, label: insured ? 'Fee' : 'Typical fee, ' + note };
    };
    var badgeInto = function (dd, c) {
      dd.innerHTML = '';
      var badge = document.createElement('span'); badge.className = 'fl fl-' + c.floor; badge.setAttribute('aria-hidden', 'true'); badge.textContent = c.floor === 'g' ? 'G' : c.floor;
      dd.appendChild(badge); dd.appendChild(document.createTextNode(c.name));
    };
    var sum = function () {
      var f = feeInfo();
      badgeInto($('#s-clinic'), f.c);
      $('#s-with').textContent = withSel.value ? PEOPLE[+withSel.value][0] : 'Whoever is free first';
      $('#s-when').textContent = whenText();
      insFields.hidden = !f.insured;
      var fd = $('#s-fee'); fd.textContent = f.fee;
      $('#s-feelabel').textContent = f.label;
      fd.style.fontSize = f.insured ? '17px' : '';
      $('#s-bring').textContent = f.isNew ? 'Come ten minutes early with photo ID' + (f.insured ? ' and your insurance card.' : '.') : 'Come five minutes early.';
    };
    var setErr = function (id, text) {
      var el = $('#' + id), e = $('#' + id + '-err');
      if (text) { el.setAttribute('aria-invalid', 'true'); e.textContent = text; e.hidden = false; }
      else { el.removeAttribute('aria-invalid'); e.textContent = ''; e.hidden = true; }
      return !text;
    };
    var check = function () {
      var bad = [];
      var name = $('#name').value.trim(), tel = $('#tel').value.replace(/[\s()-]/g, ''), dob = $('#dob').value.trim(), email = $('#email').value.trim();
      if (!setErr('name', name.length < 2 ? 'Add your full name, as it is on your ID.' : '')) bad.push('name');
      var dobBad = '';
      if (dob) {
        var m = dob.replace(/\s/g, '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        var dt = m && new Date(+m[3], +m[2] - 1, +m[1]);
        if (!m || !dt || dt.getDate() !== +m[1] || dt.getMonth() !== +m[2] - 1 || dt > new Date() || +m[3] < 1900) dobBad = 'Write your date of birth as DD / MM / YYYY, for example 04 / 09 / 1986.';
      }
      if (!setErr('dob', dobBad)) bad.push('dob');
      if (!setErr('tel', !/^\+?\d{10,13}$/.test(tel) ? 'Add a mobile number we can text, for example 07700 900 123.' : '')) bad.push('tel');
      if (!setErr('email', email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? 'Check the email address, or leave it empty.' : '')) bad.push('email');
      if (!setErr('agree', !$('#agree').checked ? 'Please tick to say you have read the cancellation rules and privacy notice.' : '')) bad.push('agree');
      var day = val('day');
      if (day !== 'first' && !val('time')) bad.unshift('time');
      return bad;
    };
    var LABEL = { name: 'your name', dob: 'your date of birth', tel: 'a mobile number', email: 'your email', agree: 'the tick box', time: 'a time' };
    var pc = params.get('clinic'), pw = params.get('with');
    if (CLINICS[pc]) { var r = form.querySelector('input[name="clinic"][value="' + pc + '"]'); if (r) r.checked = true; }
    buildDays(); buildTimes();
    fillWith(val('clinic'), pw);
    form.addEventListener('change', function (e) {
      if (e.target.name === 'clinic') { fillWith(e.target.value); if (val('day') !== 'first') buildTimes(); }
      if (e.target.name === 'day') buildTimes();
      if (e.target.type === 'checkbox' && $('#' + e.target.id + '-err') && !$('#' + e.target.id + '-err').hidden) setErr(e.target.id, '');
      sum();
    });
    // clear a field's message while it is being corrected, not on blur, so nothing jumps under the pointer
    form.addEventListener('input', function (e) { var er = e.target.id && $('#' + e.target.id + '-err'); if (er && !er.hidden) setErr(e.target.id, ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = check();
      if (bad.length) {
        msg.classList.remove('done');
        var ls = bad.map(function (b) { return LABEL[b]; });
        msg.textContent = 'Please check ' + (ls.length > 1 ? ls.slice(0, -1).join(', ') + ' and ' + ls[ls.length - 1] : ls[0]) + ' before sending.';
        var first = bad[0] === 'time' ? timePick.querySelector('input:not(:disabled)') : $('#' + bad[0]);
        if (first) first.focus();
        return;
      }
      var f = feeInfo();
      $('#d-ref').textContent = 'FSH-' + String(Date.now()).slice(-5);
      $('#d-name').textContent = $('#name').value.trim().split(/\s+/)[0];
      badgeInto($('#d-clinic'), f.c);
      $('#d-with').textContent = $('#s-with').textContent;
      $('#d-when').textContent = whenText();
      $('#d-feelabel').textContent = f.label;
      $('#d-fee').textContent = f.fee;
      $('#d-tel').textContent = $('#tel').value.trim();
      $('#d-bring').innerHTML = '<b>On the day,</b> ' + (f.isNew ? 'come ten minutes early with photo ID' + (f.insured ? ' and your insurance card' : '') : 'come five minutes early') + ', then follow your floor’s colour from reception.';
      form.hidden = true; done.hidden = false;
      done.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
      done.focus({ preventScroll: true });
    });
    $('#again').addEventListener('click', function () {
      form.reset(); msg.textContent = 'A sample: nothing is sent from this page.';
      ['name', 'dob', 'tel', 'email', 'agree'].forEach(function (id) { setErr(id, ''); });
      buildDays(); buildTimes(); fillWith(val('clinic')); sum();
      done.hidden = true; form.hidden = false;
      form.querySelector('input[name="clinic"]:checked').focus();
    });
    sum();
  }

  // ---- contact: an enquiry form that checks itself and ends in a clear confirmation
  var cform = $('#enquiry');
  if (cform) {
    var cdone = $('#c-done'), cmsg = $('#c-msg');
    var NEXT = {
      general: 'The desk replies within one working day, by email or phone as you asked.',
      prescription: 'Your doctor reviews the request within two working days and sends it to your pharmacy.',
      results: 'A clinician or the desk replies within two working days. Results that need action are always phoned through.',
      register: 'We send a short registration form and book a 15-minute new patient check with a nurse.',
      feedback: 'The practice manager replies within three working days, and within 20 working days with a full answer to a complaint.',
      records: 'We confirm who you are, then send your records within one month, free of charge.'
    };
    var cErr = function (id, text) {
      var el = $('#' + id), e = $('#' + id + '-err');
      if (text) { el.setAttribute('aria-invalid', 'true'); e.textContent = text; e.hidden = false; } else { el.removeAttribute('aria-invalid'); e.hidden = true; e.textContent = ''; }
      return !text;
    };
    $$('a[data-topic]').forEach(function (a) { a.addEventListener('click', function () { $('#c-topic').value = a.getAttribute('data-topic'); }); });
    var pt = params.get('topic'); if (pt && NEXT[pt]) $('#c-topic').value = pt;
    cform.addEventListener('input', function (e) { var er = e.target.id && $('#' + e.target.id + '-err'); if (er && !er.hidden) cErr(e.target.id, ''); });
    cform.addEventListener('change', function (e) { if (e.target.type === 'checkbox' && !$('#' + e.target.id + '-err').hidden) cErr(e.target.id, ''); });
    cform.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [], email = $('#c-email').value.trim(), tel = $('#c-tel').value.replace(/[\s()-]/g, '');
      if (!cErr('c-name', $('#c-name').value.trim().length < 2 ? 'Add your name.' : '')) bad.push('c-name');
      var emailBad = email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), telBad = tel && !/^\+?\d{10,13}$/.test(tel);
      if (!cErr('c-email', emailBad ? 'Check the email address.' : (!email && !tel ? 'Give an email or a phone number, so we can reply.' : ''))) bad.push('c-email');
      if (!cErr('c-tel', telBad ? 'Check the phone number, for example 07700 900 123.' : '')) bad.push('c-tel');
      if (!cErr('c-text', $('#c-text').value.trim().length < 10 ? 'Tell us a little more, at least a sentence.' : '')) bad.push('c-text');
      if (!cErr('c-agree', !$('#c-agree').checked ? 'Please tick to say you have read the privacy notice.' : '')) bad.push('c-agree');
      if (bad.length) { cmsg.textContent = 'Please check the highlighted fields.'; $('#' + bad[0]).focus(); return; }
      var topic = $('#c-topic');
      $('#cd-ref').textContent = 'FSH-M' + String(Date.now()).slice(-4);
      $('#cd-topic').textContent = topic.options[topic.selectedIndex].text;
      $('#cd-reply').textContent = email ? 'by email to ' + email : 'by phone on ' + $('#c-tel').value.trim();
      $('#cd-next').textContent = NEXT[topic.value];
      cform.hidden = true; cdone.hidden = false; cdone.focus();
    });
    $('#c-again').addEventListener('click', function () {
      cform.reset(); cmsg.textContent = 'A sample: nothing is sent from this page.';
      ['c-name', 'c-email', 'c-tel', 'c-text', 'c-agree'].forEach(function (id) { cErr(id, ''); });
      cdone.hidden = true; cform.hidden = false; $('#c-topic').focus();
    });
  }
})();
