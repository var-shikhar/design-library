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

  // ---- book: the summary answers as the form is filled in
  var form = $('#book');
  if (form) {
    var withSel = $('#with'), insFields = $('#ins-fields'), msg = $('#msg');
    var val = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; };
    var fillWith = function (clinic, keep) {
      var prev = keep != null ? String(keep) : withSel.value;
      withSel.length = 1;
      PEOPLE.forEach(function (p, i) { if (p[1] === clinic) { var o = document.createElement('option'); o.value = i; o.textContent = p[0]; withSel.appendChild(o); } });
      withSel.value = $('option[value="' + prev + '"]', withSel) ? prev : '';
    };
    var sum = function () {
      var c = CLINICS[val('clinic')] || CLINICS.gp;
      var dd = $('#s-clinic'); dd.innerHTML = '';
      var badge = document.createElement('span'); badge.className = 'fl fl-' + c.floor; badge.setAttribute('aria-hidden', 'true'); badge.textContent = c.floor === 'g' ? 'G' : c.floor;
      dd.appendChild(badge); dd.appendChild(document.createTextNode(c.name));
      $('#s-with').textContent = withSel.value ? PEOPLE[+withSel.value][0] : 'Whoever is free first';
      var tod = val('tod');
      $('#s-when').textContent = val('when') + ', ' + (tod === 'Any time' ? 'any time' : tod.toLowerCase());
      var insured = val('pay') === 'Insurance', isNew = $('#new').checked;
      insFields.hidden = !insured;
      var fee = isNew && c.feeNew ? c.feeNew : c.fee, note = isNew && c.feeNew ? c.feeNewNote : c.feeNote;
      var fd = $('#s-fee'); fd.textContent = insured ? 'Billed to your insurer' : fee;
      $('#s-feelabel').textContent = insured ? 'Fee' : 'Typical fee, ' + note;
      fd.style.fontSize = insured ? '17px' : '';
      fd.title = note;
      $('#s-bring').textContent = isNew ? 'Come ten minutes early with photo ID' + (insured ? ' and your insurance card.' : '.') : 'Come five minutes early.';
    };
    var pc = params.get('clinic'), pw = params.get('with');
    if (CLINICS[pc]) { var r = form.querySelector('input[name="clinic"][value="' + pc + '"]'); if (r) r.checked = true; }
    fillWith(val('clinic'), pw);
    form.addEventListener('change', function (e) {
      if (e.target.name === 'clinic') fillWith(e.target.value);
      sum();
      msg.classList.remove('done');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var missing = ['name', 'tel'].map(function (id) { return $('#' + id); }).filter(function (el) { return !el.value.trim(); });
      missing.forEach(function (el) { el.setAttribute('aria-invalid', 'true'); });
      if (missing.length) { msg.textContent = 'Please add your ' + (missing.length === 2 ? 'name and mobile number' : missing[0].id === 'name' ? 'name' : 'mobile number') + ', so we can text you a time.'; missing[0].focus(); return; }
      ['name', 'tel'].forEach(function (id) { $('#' + id).removeAttribute('aria-invalid'); });
      msg.textContent = 'Thank you. This is a sample, so nothing was sent; a real centre would text you a time within 30 minutes.';
      msg.classList.add('done');
    });
    sum();
  }
})();
