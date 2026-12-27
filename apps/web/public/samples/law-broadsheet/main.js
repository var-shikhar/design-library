// Ashcombe & Rye (sample). One script for every page; each part runs only where its markup exists.
// Nothing moves by itself: every change answers a scroll, a click, a key or the pointer. Reduced motion shows end
// states at once. No storage, no cookies, no network: forms end in a confirmation on the page.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return Math.round(n).toLocaleString('en-GB'); };

  // ---------------------------------------------------------------- header: the Sections menu on phones
  var menuBtn = $('.menu-btn'), navList = $('#nav-list');
  if (menuBtn && navList) {
    var setMenu = function (open) {
      navList.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    };
    menuBtn.addEventListener('click', function () { setMenu(!navList.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navList.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  // ---------------------------------------------------------------- front page: plain English (Declassified, re-set)
  // As the sheet scrolls through the view, each legal phrase is struck through in blue-black ink and its plain
  // version inks in after it, one phrase at a time. Scrolling back un-does them. A tap or Enter does it at once.
  var sheet = $('.plain-sheet');
  if (sheet) {
    var phrases = $$('.pp', sheet), countEl = $('#plain-n'), forced = {};
    var paint = function (n) {
      var done = 0;
      phrases.forEach(function (p, i) {
        var on = i < n || forced[i];
        p.classList.toggle('is-done', !!on);
        if (on) done++;
      });
      if (countEl) countEl.textContent = String(done);
    };
    phrases.forEach(function (p, i) {
      var old = $('.pp-old', p);
      old.addEventListener('click', function () { forced[i] = true; measure(); });
      old.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); forced[i] = true; measure(); } });
    });
    var ticking = false;
    var measure = function () {
      ticking = false;
      if (reduce) { paint(phrases.length); return; }
      var r = sheet.getBoundingClientRect(), vh = window.innerHeight;
      // progress 0 when the sheet's top reaches 85% of the view, 1 when its bottom reaches 55%.
      var start = vh * 0.85, end = vh * 0.55 - r.height;
      var p = (start - r.top) / (start - end);
      p = Math.max(0, Math.min(1, p));
      paint(Math.floor(p * (phrases.length + 0.999)));
    };
    var tick = function () { if (!ticking) { ticking = true; requestAnimationFrame(measure); } };
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
    // first paint: set the state for where the page already is, with no transition, so nothing animates on load
    sheet.classList.add('no-anim');
    measure();
    requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.remove('no-anim'); }); });
  }

  // ---------------------------------------------------------------- odometer digits (used by the fee calculator)
  function rollTo(el, value, animate) {
    var text = '£' + money(value);
    var cols = $$('.d', el);
    if (cols.length !== text.length || el.getAttribute('data-shape') !== text.replace(/\d/g, '9')) {
      el.innerHTML = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (/\d/.test(ch)) {
          var d = document.createElement('span'); d.className = 'd';
          var strip = document.createElement('span');
          for (var k = 0; k <= 9; k++) { var b = document.createElement('b'); b.textContent = String(k); strip.appendChild(b); }
          d.appendChild(strip); el.appendChild(d);
        } else {
          var s = document.createElement('span'); s.className = 'sep'; s.textContent = ch; el.appendChild(s);
        }
      }
      el.setAttribute('data-shape', text.replace(/\d/g, '9'));
      el.setAttribute('aria-label', text);
      animate = false;
    }
    var di = 0;
    $$('.d', el).forEach(function (d) {
      while (!/\d/.test(text[di])) di++;
      var strip = d.firstChild;
      if (!animate) { strip.style.transition = 'none'; }
      strip.style.transform = 'translateY(' + (-Number(text[di]) * 10) + '%)';
      if (!animate) { void strip.offsetHeight; strip.style.transition = ''; }
      di++;
    });
    el.setAttribute('aria-label', text);
  }

  // ---------------------------------------------------------------- fees: the moving-home calculator (Price ladder, re-set)
  var calc = $('#calc-form');
  if (calc) {
    var price = $('#price'), priceOut = $('#price-out'), lrOut = $('#lr-fee'), say = $('#calc-say');
    var bands = function (p) { return Math.max(0, Math.ceil((p - 200000) / 100000)); };
    var landReg = function (p) { return p <= 80000 ? 20 : p <= 100000 ? 40 : p <= 200000 ? 100 : p <= 500000 ? 150 : p <= 1000000 ? 295 : 500; };
    var rolls = {}; $$('.roll', document).forEach(function (r) { rolls[r.getAttribute('data-k')] = r; });
    var figures = function () {
      var p = Number(price.value);
      var mort = calc.mortgage.checked, lease = calc.leasehold.checked;
      var sell = 750 + 75 * bands(p);
      var buy = 850 + 85 * bands(p) + (mort ? 150 : 0) + (lease ? 250 : 0);
      var both = sell + buy - 150;
      var transfer = 48, ids = 24;
      var disSell = 24 + ids + transfer;
      var disBuy = 325 + landReg(p) + ids + transfer;
      return {
        p: p, lr: landReg(p),
        sell: { fee: sell, vat: sell * 0.2, dis: disSell },
        buy: { fee: buy, vat: buy * 0.2, dis: disBuy },
        both: { fee: both, vat: both * 0.2, dis: disSell + disBuy }
      };
    };
    var update = function (animate) {
      var f = figures(), who = calc.who.value;
      priceOut.textContent = money(f.p);
      price.setAttribute('aria-valuetext', money(f.p) + ' pounds');
      if (lrOut) lrOut.textContent = String(f.lr);
      ['sell', 'buy', 'both'].forEach(function (k) {
        var o = f[k], tot = o.fee + o.vat + o.dis;
        rollTo(rolls[k + '-fee'], o.fee, animate);
        rollTo(rolls[k + '-fee2'], o.fee, animate);
        rollTo(rolls[k + '-vat'], o.vat, animate);
        rollTo(rolls[k + '-dis'], o.dis, animate);
        rollTo(rolls[k + '-tot'], tot, animate);
      });
      $$('.rung').forEach(function (r) { r.classList.toggle('is-fit', r.getAttribute('data-who') === who); });
      var o = f[who], label = { sell: 'Selling', buy: 'Buying', both: 'Selling and buying' }[who];
      var live = $('#calc-live'); if (live) live.textContent = money(o.fee + o.vat + o.dis);
      if (say && animate) say.textContent = label + ' at ' + money(f.p) + ' pounds: legal fee ' + money(o.fee) + ' plus VAT, total ' + money(o.fee + o.vat + o.dis) + ' pounds including costs we pay for you.';
    };
    calc.addEventListener('input', function () { update(!reduce); });
    calc.addEventListener('change', function () { update(!reduce); });
    calc.addEventListener('submit', function (e) { e.preventDefault(); });
    update(false);
  }

  // ---------------------------------------------------------------- people: the A to Z (Strands, re-set)
  var dir = $('.dir-list');
  if (dir) {
    var people = $$('.person', dir), keys = $$('.key-btn'), countN = $('#dir-n'), empty = $('#dir-empty');
    var resetBtns = [$('#dir-reset'), $('#dir-reset-2')];
    var state = { area: null, office: 'all', preview: null };
    var apply = function () {
      var shown = 0, seen = {};
      people.forEach(function (p) {
        var areas = (p.getAttribute('data-areas') || '').split(' ');
        var okArea = !state.area || areas.indexOf(state.area) > -1;
        var okOff = state.office === 'all' || p.getAttribute('data-office') === state.office;
        var vis = okArea && okOff;
        p.classList.toggle('is-out', !vis);
        p.classList.toggle('is-dim', vis && !!state.preview && areas.indexOf(state.preview) === -1);
        var ini = $('.initial', p);
        if (vis) {
          shown++;
          var L = p.getAttribute('data-letter');
          if (!ini && !seen[L]) { ini = document.createElement('span'); ini.className = 'initial'; ini.setAttribute('aria-hidden', 'true'); ini.textContent = L; p.insertBefore(ini, p.firstChild); }
          if (ini) ini.hidden = !!seen[L];
          seen[L] = true;
        }
      });
      countN.textContent = String(shown);
      empty.hidden = shown !== 0;
      var filtered = !!state.area || state.office !== 'all';
      resetBtns[0].hidden = !filtered;
      // the counts in the key follow the office choice
      $$('.key-n').forEach(function (n) {
        var a = n.getAttribute('data-n');
        n.textContent = String(people.filter(function (p) { return (p.getAttribute('data-areas') || '').split(' ').indexOf(a) > -1 && (state.office === 'all' || p.getAttribute('data-office') === state.office); }).length);
      });
    };
    keys.forEach(function (k) {
      var a = k.getAttribute('data-area');
      k.addEventListener('click', function () {
        state.area = state.area === a ? null : a;
        state.preview = null;
        keys.forEach(function (o) { o.setAttribute('aria-pressed', String(o.getAttribute('data-area') === state.area)); });
        apply();
      });
      k.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !state.area) { state.preview = a; apply(); } });
      k.addEventListener('pointerleave', function () { if (state.preview) { state.preview = null; apply(); } });
    });
    $$('input[name="office"]').forEach(function (r) { r.addEventListener('change', function () { state.office = r.value; apply(); }); });
    var resetAll = function () {
      state.area = null; state.office = 'all'; state.preview = null;
      keys.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
      $('input[name="office"][value="all"]').checked = true;
      apply();
      keys[0].focus();
    };
    resetBtns.forEach(function (b) { if (b) b.addEventListener('click', resetAll); });
    people.forEach(function (p) {
      var btn = $('.person-row', p);
      btn.addEventListener('click', function () {
        var open = !p.classList.contains('is-open');
        p.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
    apply();
  }

  // ---------------------------------------------------------------- shared form helpers
  var setErr = function (input, errEl, msg) {
    if (!errEl) return;
    errEl.textContent = msg || '';
    if (input) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      if (input.classList && input.classList.contains('choices')) input.classList.toggle('is-invalid', !!msg);
    }
  };
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };
  var phoneOk = function (v) { return v.replace(/[^\d]/g, '').length >= 10; };
  var ref = function (prefix) { var n = 0; var s = String(Date.now()); for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 9000; return prefix + (1000 + n); };

  // ---------------------------------------------------------------- book: the free first call (What happens next, re-set)
  var book = $('#book-form');
  if (book) {
    var STAFF = {
      family: ['Priya Achari (partner)', 'Siân Llewellyn (Elmstow)', 'Amara Bello (trainee, supervised)'],
      homes: ['Helen Rye (partner)', 'James Whitlock', 'Marek Nowak (Elmstow)'],
      wills: ['Tom Ashcombe (senior partner, Elmstow)', 'Ruth Hollis', 'Oliver Fenn (Elmstow)'],
      employment: ['Farah Qureshi (partner)', 'Daniel Brennan'],
      business: ['Grace Okafor', 'Farah Qureshi (partner)'],
      unsure: []
    };
    var AREA = { family: 'Family or divorce', homes: 'Buying or selling a home', wills: 'A will or an estate', employment: 'Work or employment', business: 'A business contract', unsure: 'Not sure yet' };
    var HOW = { phone: 'By phone', video: 'By video', sallowfield: 'In person, 14 Chantry Street, Sallowfield', elmstow: 'In person, 3 Market Place, Elmstow' };
    var NAMES = ['Your matter', 'Your call', 'Your details', 'Check and book'];
    var stages = $$('.stage', book), stage = 1;
    var next = $('#next'), back = $('#back'), stageN = $('#stage-n'), stageName = $('#stage-name');
    var steps = $$('#steps .step'), bars = $$('.step-bar i');
    var whoSel = $('#who'), daysEl = $('#days'), timesEl = $('#times');

    var light = function (n, doneUpTo) {
      steps.forEach(function (s) {
        var k = Number(s.getAttribute('data-step'));
        s.classList.toggle('is-lit', k === n);
        s.classList.toggle('is-done', !!doneUpTo && k <= doneUpTo);
      });
      bars.forEach(function (b) { b.classList.toggle('on', Number(b.getAttribute('data-step')) <= n); });
    };
    // each field lights the step its answer feeds
    $$('.field[data-feeds]', book).forEach(function (f) {
      f.addEventListener('focusin', function () { f.classList.add('is-focus'); light(Number(f.getAttribute('data-feeds'))); });
      f.addEventListener('focusout', function () { f.classList.remove('is-focus'); });
    });

    // people for the chosen area
    var fillWho = function () {
      var a = (book.area.value || 'unsure');
      whoSel.innerHTML = '<option value="">Whoever in the team is free first</option>' + (STAFF[a] || []).map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('');
    };
    book.addEventListener('change', function (e) { if (e.target.name === 'area') fillWho(); });

    // the next eight working days (bank holidays skipped); Elmstow is closed on Mondays
    var HOL = ['05-04', '05-25', '08-31', '04-03', '04-06']; // the spring and summer bank holidays (2026), plus the Christmas closure below
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var dayList = [];
    (function () {
      var d = new Date(); d.setHours(12, 0, 0, 0);
      while (dayList.length < 8) {
        d.setDate(d.getDate() + 1);
        var wd = d.getDay(), key = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        if (wd === 0 || wd === 6) continue;
        if (HOL.indexOf(key) > -1 || key >= '12-25' || key === '01-01') continue; // both offices close 25 Dec to 1 Jan
        dayList.push(new Date(d.getTime()));
      }
    })();
    var dayLabel = function (d) { return DAYN[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
    var longDay = function (d) { return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] + ' ' + d.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()]; };
    var renderDays = function () {
      var how = book.how.value, cur = book.day ? book.day.value : '';
      daysEl.innerHTML = dayList.map(function (d, i) {
        var closed = how === 'elmstow' && d.getDay() === 1;
        return '<label class="slot"><input type="radio" name="day" value="' + i + '"' + (closed ? ' disabled' : '') + (String(i) === cur && !closed ? ' checked' : '') + '><span><b>' + d.getDate() + '</b>' + DAYN[d.getDay()] + ' ' + MON[d.getMonth()] + (closed ? '<br>closed' : '') + '</span></label>';
      }).join('');
    };
    var TIMES = ['09.30', '11.00', '12.30', '14.00', '15.30'];
    var renderTimes = function () {
      var i = book.day && book.day.value;
      if (i === '' || i == null) { timesEl.innerHTML = '<p class="small hint">Choose a day first.</p>'; return; }
      var d = dayList[Number(i)], list = TIMES.slice();
      if (d.getDay() === 4 && book.how.value !== 'elmstow') list.push('17.30', '18.30');
      var cur = book.time ? book.time.value : '';
      timesEl.innerHTML = list.map(function (t, k) {
        var taken = ((d.getDate() * 7 + k * 3) % 5) === 0; // a few slots are already booked
        return '<label class="slot"><input type="radio" name="time" value="' + t + '"' + (taken ? ' disabled' : '') + (t === cur && !taken ? ' checked' : '') + '><span><b>' + t + '</b>' + (taken ? 'booked' : 'free') + '</span></label>';
      }).join('');
    };
    renderDays();
    book.addEventListener('change', function (e) {
      if (e.target.name === 'how') { renderDays(); renderTimes(); setErr($('#days'), $('#day-err'), ''); }
      if (e.target.name === 'day') { renderTimes(); setErr($('#days'), $('#day-err'), ''); }
      if (e.target.name === 'letter') { $('#addr-field').hidden = book.letter.value !== 'post'; }
      if (e.target.name === 'area') setErr($('#area-err').previousElementSibling, $('#area-err'), '');
      if (e.target.name === 'how') setErr($('#how-err').previousElementSibling, $('#how-err'), '');
      if (e.target.name === 'time') setErr($('#times'), $('#time-err'), '');
    });

    // preselect the area from ?area=
    var m = /[?&]area=([a-z]+)/.exec(location.search);
    if (m && book.querySelector('input[name="area"][value="' + m[1] + '"]')) { book.querySelector('input[name="area"][value="' + m[1] + '"]').checked = true; fillWho(); }

    var radioVal = function (name) { var c = book.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : ''; };
    var check = function (n) {
      var bad = [];
      var need = function (cond, field, err, msg) { setErr(field, err, cond ? '' : msg); if (!cond) bad.push(field); };
      if (n === 1) {
        need(!!radioVal('area'), $('#area-err').previousElementSibling, $('#area-err'), 'Choose what it is about, or "I\'m not sure".');
      } else if (n === 2) {
        need(!!radioVal('how'), $('#how-err').previousElementSibling, $('#how-err'), 'Choose how you would like to talk.');
        need(!!radioVal('day'), $('#days'), $('#day-err'), 'Choose a day.');
        need(!!radioVal('time'), $('#times'), $('#time-err'), radioVal('day') ? 'Choose a time.' : 'Choose a day, then a time.');
      } else if (n === 3) {
        var nm = $('#name').value.trim(), ph = $('#phone').value.trim(), em = $('#email').value.trim();
        need(nm.length > 1, $('#name'), $('#name-err'), 'Enter your name, so the solicitor knows who to ask for.');
        need(phoneOk(ph), $('#phone'), $('#phone-err'), ph ? 'This number looks too short. Include the area code.' : 'Enter a phone number we can call.');
        need(emailOk(em), $('#email'), $('#email-err'), em ? 'Check the email address, for example name@example.com.' : 'Enter your email for the confirmation.');
        if (radioVal('letter') === 'post') need($('#addr').value.trim().length > 6, $('#addr'), $('#addr-err'), 'Enter the address for the fee letter.');
        need($('#consent').checked, $('#consent'), $('#consent-err'), 'Tick the box so we can use your details to arrange the call.');
      }
      if (bad.length) {
        var f = bad[0];
        var focusable = f.matches && f.matches('input,textarea,select') ? f : f.querySelector('input:not([disabled])');
        if (focusable) focusable.focus();
        return false;
      }
      return true;
    };

    var data = function () {
      var d = dayList[Number(radioVal('day'))];
      return {
        area: AREA[radioVal('area')] || '', note: $('#note').value.trim(), other: $('#other').value.trim(),
        how: HOW[radioVal('how')] || '', who: whoSel.value || 'Whoever in the team is free first',
        day: d, time: radioVal('time'), name: $('#name').value.trim(), phone: $('#phone').value.trim(),
        email: $('#email').value.trim(), letter: radioVal('letter') === 'post' ? 'By post to: ' + $('#addr').value.trim() : 'By email'
      };
    };
    var sumRows = function (d, withChange) {
      var rows = [
        ['Matter', d.area + (d.note ? ' — “' + d.note + '”' : ''), 1],
        ['Other party', d.other || 'None given', 1],
        ['How', d.how, 2], ['With', d.who, 2],
        ['When', (d.day ? longDay(d.day) : '') + ', ' + d.time + ' (30 minutes)', 2],
        ['You', d.name + ', ' + d.phone + ', ' + d.email, 3], ['Fee letter', d.letter, 3]
      ];
      return rows.map(function (r) {
        return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>' + (withChange ? '<button type="button" class="link-btn" data-go="' + r[2] + '">Change<span class="vh"> ' + r[0].toLowerCase() + '</span></button>' : '') + '</div>';
      }).join('');
    };

    var show = function (n, focusStage) {
      stage = n;
      stages.forEach(function (s) { s.hidden = Number(s.getAttribute('data-stage')) !== n; });
      stageN.textContent = 'Part ' + n + ' of 4';
      stageName.textContent = NAMES[n - 1];
      back.hidden = n === 1;
      next.textContent = n === 4 ? 'Book my free call' : 'Continue';
      if (n === 2) { renderDays(); renderTimes(); }
      if (n === 4) $('#summary').innerHTML = sumRows(data(), true);
      light(n === 1 ? 1 : n === 2 ? 3 : n === 3 ? 3 : 3);
      if (focusStage) {
        var lg = $('.stage[data-stage="' + n + '"] .stage-legend', book);
        var first = $('.stage[data-stage="' + n + '"] input:not([disabled]), .stage[data-stage="' + n + '"] textarea', book);
        (n === 4 ? next : first || lg).focus();
        var top = book.getBoundingClientRect().top + window.scrollY - 16;
        if (book.getBoundingClientRect().top < 0) window.scrollTo(0, top);
      }
    };
    book.addEventListener('click', function (e) {
      var go = e.target.closest && e.target.closest('[data-go]');
      if (go) show(Number(go.getAttribute('data-go')), true);
    });
    back.addEventListener('click', function () { show(stage - 1, true); });
    book.addEventListener('submit', function (e) {
      e.preventDefault();
      if (stage < 4) { if (check(stage)) show(stage + 1, true); return; }
      // confirm
      var d = data(), r = ref('AR-');
      $('#conf-ref').textContent = r;
      $('#conf-sum').innerHTML = sumRows(d, false);
      $('#conf-when-b').textContent = longDay(d.day) + ', ' + d.time + ':';
      $('#conf-when').textContent = /person/.test(d.how) ? 'we see you at the office (' + d.how.replace('In person, ', '') + ')' : (d.how === 'By video' ? 'we email a video link an hour before, and the call starts on time' : 'your solicitor rings ' + d.phone);
      var dt = d.day, hh = d.time.split('.');
      var stamp = function (h, mi) { return dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()) + 'T' + pad(h) + pad(mi) + '00'; };
      var h0 = Number(hh[0]), m0 = Number(hh[1]), m1 = m0 + 30, h1 = h0 + Math.floor(m1 / 60); m1 = m1 % 60;
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ashcombe and Rye sample//EN', 'BEGIN:VEVENT', 'UID:' + r + '@ashcombe-rye.example',
        'DTSTART:' + stamp(h0, m0), 'DTEND:' + stamp(h1, m1), 'SUMMARY:Free first call with Ashcombe & Rye (sample)',
        'DESCRIPTION:Reference ' + r + '. ' + d.how + '. Move or cancel up to one hour before on 01632 960 214.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      try { $('#ics').href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); } catch (err) { /* keep the fallback link */ }
      book.hidden = true;
      var conf = $('#confirm'); conf.hidden = false;
      light(2, 1);
      conf.focus();
      if (conf.getBoundingClientRect().top < 0) window.scrollTo(0, conf.getBoundingClientRect().top + window.scrollY - 16);
    });
    show(1, false);
  }

  // ---------------------------------------------------------------- contact: a short message
  var msg = $('#msg-form');
  if (msg) {
    msg.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = [];
      var need = function (cond, f, err, text) { setErr(f, err, cond ? '' : text); if (!cond) bad.push(f); };
      var nm = $('#m-name').value.trim(), em = $('#m-email').value.trim(), tx = $('#m-text').value.trim();
      need(nm.length > 1, $('#m-name'), $('#m-name-err'), 'Enter your name.');
      need(emailOk(em), $('#m-email'), $('#m-email-err'), em ? 'Check the email address, for example name@example.com.' : 'Enter an email address for our reply.');
      need(tx.length > 4, $('#m-text'), $('#m-text-err'), 'Write a few words so we know who should reply.');
      if (bad.length) { bad[0].focus(); return; }
      var office = $('#m-office').value;
      $('#mc-ref').textContent = ref('AR-M');
      $('#mc-email').textContent = em;
      $('#mc-office').textContent = office === 'Not sure' ? 'Sallowfield' : office;
      $('#mc-sum').innerHTML = [['Name', nm], ['Email', em], ['Office', office], ['Message', tx]].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
      msg.hidden = true;
      var c = $('#msg-confirm'); c.hidden = false; c.focus();
    });
  }
  // ---------------------------------------------------------------- every page: the editor's pen (quiet, scroll-led)
  // Three small things that answer the scroll and nothing else, set for where the page already is on load so nothing
  // moves until the reader does:
  //  1. As you finish reading a section, a blue-black rule is drawn along its closing line, left to right, as an
  //     editor rules off a column. Scroll back and it lifts again.
  //  2. Contents lists (What we do, Complaints, Privacy, Terms) mark the section you are reading, and its dotted
  //     leader fills in solid as you read through it.
  //  3. Single moments: the front page's "30 min" counts up as it comes into view; the walking routes on the
  //     Contact plans are drawn from the station or bus stop to the door as you scroll past them.
  // Reduced motion: every rule drawn, every count final, every route complete; the contents mark still follows.
  var root = document.documentElement;
  root.classList.add('pen-init');
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var jobs = [];

  // 1. closing rules
  $$('main .sec, main .band, main .chapter, main .feature, main .guide-grid, main .figures, main .prose > section, main .calc').forEach(function (host) {
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    var pen = document.createElement('span');
    pen.className = 'pen';
    pen.setAttribute('aria-hidden', 'true');
    host.appendChild(pen);
    jobs.push(function (vh) {
      if (reduce) { pen.style.transform = 'scaleX(1)'; return; }
      var b = host.getBoundingClientRect().bottom;
      // 0 when the closing line enters at the foot of the view, 1 when it reaches 55% of the way up
      pen.style.transform = 'scaleX(' + clamp((vh - b) / (vh * 0.45)).toFixed(4) + ')';
    });
  });

  // 2. contents: where you are, and how far through
  $$('nav.toc').forEach(function (toc) {
    var links = $$('a[href^="#"]', toc).map(function (a) {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      return t ? { a: a, t: t, lead: $('i', a) } : null;
    }).filter(Boolean);
    if (!links.length) return;
    jobs.push(function (vh) {
      var line = vh * 0.3, cur = -1;
      links.forEach(function (l, i) { if (l.t.getBoundingClientRect().top <= line) cur = i; });
      links.forEach(function (l, i) {
        var r = l.t.getBoundingClientRect();
        var f = i < cur ? 1 : i > cur ? 0 : clamp((line - r.top) / Math.max(1, r.height));
        if (l.lead) l.lead.style.setProperty('--fill', f.toFixed(4));
        if (i === cur) l.a.setAttribute('aria-current', 'location'); else l.a.removeAttribute('aria-current');
      });
    });
  });

  // 3a. a number that counts up as it arrives
  $$('[data-count]').forEach(function (el) {
    var to = Number(el.getAttribute('data-count'));
    jobs.push(function (vh) {
      if (reduce) { el.textContent = String(to); return; }
      var t = el.getBoundingClientRect().top;
      el.textContent = String(Math.round(to * clamp((vh * 0.98 - t) / (vh * 0.3))));
    });
  });

  // 3b. walking routes drawn from the stop to the door
  var mid = 0;
  $$('.office-plan .walk').forEach(function (walk) {
    var svg = walk.ownerSVGElement, ns = 'http://www.w3.org/2000/svg', id = 'walk-m' + (mid++);
    var defs = document.createElementNS(ns, 'defs'), mask = document.createElementNS(ns, 'mask'), m = document.createElementNS(ns, 'path');
    mask.setAttribute('id', id); mask.setAttribute('maskUnits', 'userSpaceOnUse');
    mask.setAttribute('x', '0'); mask.setAttribute('y', '0'); mask.setAttribute('width', '360'); mask.setAttribute('height', '160');
    m.setAttribute('d', walk.getAttribute('d')); m.setAttribute('fill', 'none'); m.setAttribute('stroke', '#fff'); m.setAttribute('stroke-width', '6');
    m.setAttribute('pathLength', '1'); m.setAttribute('stroke-dasharray', '1 1');
    mask.appendChild(m); defs.appendChild(mask); svg.insertBefore(defs, svg.firstChild);
    walk.setAttribute('mask', 'url(#' + id + ')');
    var dest = $('.dot', svg);
    jobs.push(function (vh) {
      var p = 1;
      if (!reduce) { var r = svg.getBoundingClientRect(); p = clamp((vh * 0.95 - r.top) / (vh * 0.5)); }
      m.setAttribute('stroke-dashoffset', String(1 - p));
      if (dest) dest.classList.toggle('is-reached', p >= 0.999);
    });
  });

  if (jobs.length) {
    var penTick = false;
    var runJobs = function () { penTick = false; var vh = window.innerHeight; jobs.forEach(function (j) { j(vh); }); };
    var schedule = function () { if (!penTick) { penTick = true; requestAnimationFrame(runJobs); } };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    runJobs();
  }
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('pen-init'); }); });
})();
