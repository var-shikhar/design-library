// Hollis Lane Family Clinic (sample). Our own code and words. Nothing moves by itself: every change below follows a
// click, a key, a field being filled in or the page's own scroll, and motion is dropped for reduced-motion users.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ---- header: phone menu and the current section
  var menuBtn = document.querySelector('.menu-btn'), nav = $('nav');
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  });
  var navLinks = [].slice.call(nav.querySelectorAll('a'));
  var secs = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function markNav() {
    var y = window.scrollY + window.innerHeight * 0.35, cur = -1;
    secs.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    navLinks.forEach(function (a, i) { a.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
  }

  // ---- radio-style chip groups (click, or arrow keys inside the group)
  function radioChips(group, onPick) {
    var chips = [].slice.call(group.querySelectorAll('.chip'));
    function pick(c, silent) {
      chips.forEach(function (x) { x.setAttribute('aria-checked', x === c ? 'true' : 'false'); x.tabIndex = x === c ? 0 : -1; });
      if (!silent && onPick) onPick(c, chips.indexOf(c));
    }
    chips.forEach(function (c, k) {
      c.tabIndex = c.getAttribute('aria-checked') === 'true' ? 0 : -1;
      c.addEventListener('click', function () { pick(c); });
      c.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = chips[(k + d + chips.length) % chips.length]; pick(n); n.focus();
      });
    });
    return { pick: pick, chips: chips };
  }

  // =====================================================================================================
  // Our team: "Who's in which room", changed for a clinic. Choosing a day (who is in) or a role re-flows the
  // grid in place: cards that leave fade, the rest glide to their new places, and the counter says how many.
  // The only colour on a card is its room tag. Opening a card slides in a side sheet with a Book button.
  // =====================================================================================================
  // name | role | group | room | days (Mon..Sat as 1/0) | often sees | speaks | bio
  var RAW = [
    'Dr Esther Quaye|GP and clinic lead|doctor|Room 1|110110|Children and whole families|English, Twi|Esther opened Hollis Lane in 2014 so that an appointment could last long enough to ask the second question. She still sees most of the youngest patients.',
    'Dr Owen Pryce|GP|doctor|Room 2|101011|Joint pain and sport injuries|English, Welsh|Owen played rugby until his knees said no, and now helps other people keep moving. He works closely with the physio team next door.',
    'Dr Farah Siddiqui|GP|doctor|Room 3|011100|Women’s health and menopause|English, Urdu, Punjabi|Farah runs our women’s health appointments and always leaves time at the end for the question people were nervous to ask.',
    'Dr Mateo Ruiz|GP, video appointments|doctor|On video|111110|Evening calls and repeat questions|English, Spanish|Mateo works on video from four in the afternoon until nine, for people who cannot leave work or the children.',
    'Hannah Byrne|Practice nurse|nurse|Nurses’ room|111100|Vaccinations and travel advice|English, Irish|Hannah gives most of our vaccinations, with a sticker for anyone who wants one, at any age.',
    'Joseph Adeyemi|Nurse|nurse|Nurses’ room|001111|Wound care and blood tests|English, Yoruba|Joseph is known for blood tests that people barely notice. He runs the Saturday nurse clinic.',
    'Grace Okafor|Health care assistant|nurse|Nurses’ room|110010|Blood pressure and heart traces|English, Igbo|Grace takes blood pressure, heart traces and measurements, and explains each number as she writes it down.',
    'Lin Zhao|Physiotherapist|physio|Garden room|101010|Backs, necks and pregnancy|English, Mandarin|Lin treats backs and necks, and leaves every patient with three exercises drawn on one card.',
    'Callum Reid|Physiotherapist|physio|Garden room|010101|Knees and running injuries|English|Callum gets runners and footballers back on their feet, with a plan that fits around training.',
    'Rosa Almeida|Front desk lead|desk|Front desk|111110|Bookings and insurers|English, Portuguese|Rosa knows every regular by name, sorts out insurers and finds the slot that fits the school run.',
    'Imran Patel|Front desk|desk|Front desk|011111|Saturday bookings|English, Gujarati|Imran opens the door on Saturdays and answers the phone from eight, with the kettle already on.',
  ];
  var PEOPLE = RAW.map(function (r, i) {
    var p = r.split('|');
    return { i: i, name: p[0], role: p[1], grp: p[2], room: p[3], days: p[4].split('').map(Number), best: p[5], lang: p[6], bio: p[7] };
  });
  var ROLES = [['', 'Everyone'], ['doctor', 'Doctors'], ['nurse', 'Nurses'], ['physio', 'Physio'], ['desk', 'Front desk']];
  var state = { day: -1, role: '' };
  var peopleEl = $('people'), countN = $('countN'), none = $('none');
  var initials = function (n) { return n.replace(/^Dr /, '').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2); };

  function chip(label, checked) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', checked ? 'true' : 'false'); b.textContent = label; return b;
  }
  var dayBox = $('days'), roleBox = $('roles');
  dayBox.appendChild(chip('Any day', true));
  DAYS.forEach(function (d) { dayBox.appendChild(chip(d, false)); });
  ROLES.forEach(function (r, k) { roleBox.appendChild(chip(r[1], k === 0)); });

  PEOPLE.forEach(function (p) {
    var li = document.createElement('li');
    var wk = DAYS.map(function (d, k) { return '<i class="' + (p.days[k] ? 'on' : '') + '" title="' + d + '">' + d[0] + '</i>'; }).join('');
    var inOn = DAYS.filter(function (d, k) { return p.days[k]; }).join(', ');
    li.innerHTML = '<button class="card" type="button" aria-haspopup="dialog">' +
      '<span class="c-top"><span class="room">' + p.room + '</span><span class="av" aria-hidden="true">' + initials(p.name) + '</span></span>' +
      '<h3>' + p.name + '</h3><span class="c-role">' + p.role + '</span>' +
      '<span class="wk" aria-label="In on ' + inOn + '">' + wk + '</span></button>';
    li.querySelector('.card').addEventListener('click', function () { openSheet(p, this); });
    p.li = li;
    peopleEl.appendChild(li);
  });

  function visible(p) { return (state.day < 0 || p.days[state.day]) && (!state.role || p.grp === state.role); }
  function apply() {
    var first = new Map();
    PEOPLE.forEach(function (p) { if (!p.li.hidden) first.set(p, p.li.getBoundingClientRect()); });
    var shown = PEOPLE.filter(visible), leaving = PEOPLE.filter(function (p) { return !visible(p) && !p.li.hidden; });
    countN.textContent = shown.length;
    none.hidden = shown.length > 0;
    PEOPLE.forEach(function (p) {
      [].forEach.call(p.li.querySelectorAll('.wk i'), function (el, k) { el.classList.toggle('today', k === state.day && !!p.days[k]); });
    });
    function settle() {
      leaving.forEach(function (p) { p.li.hidden = true; p.li.classList.remove('leave'); });
      shown.forEach(function (p) { p.li.hidden = false; });
      if (reduce) return;
      shown.forEach(function (p) {
        var a = first.get(p), b = p.li.getBoundingClientRect();
        if (!a) { p.li.style.transition = 'none'; p.li.style.opacity = '0'; p.li.style.transform = 'scale(.97)'; }
        else { var dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return; p.li.style.transition = 'none'; p.li.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
      });
      peopleEl.getBoundingClientRect();
      shown.forEach(function (p) { p.li.style.transition = ''; p.li.style.transform = ''; p.li.style.opacity = ''; });
    }
    if (reduce || !leaving.length) settle();
    else { leaving.forEach(function (p) { p.li.classList.add('leave'); }); setTimeout(settle, 220); }
  }
  radioChips(dayBox, function (c, k) { state.day = k - 1; apply(); });
  radioChips(roleBox, function (c, k) { state.role = ROLES[k][0]; apply(); });

  // side sheet
  var sheet = $('sheet'), opener = null, sheetPerson = null;
  function openSheet(p, btn) {
    opener = btn; sheetPerson = p;
    $('sheetRoom').innerHTML = '<span class="room">' + p.room + '</span>';
    $('sheetName').textContent = p.name;
    $('sheetRole').textContent = p.role;
    $('sheetBio').textContent = p.bio;
    $('sheetDays').textContent = DAYS.filter(function (d, k) { return p.days[k]; }).join(', ');
    $('sheetBest').textContent = p.best;
    $('sheetLang').textContent = p.lang;
    var parts = p.name.split(' '), short = parts[0] === 'Dr' ? 'Dr ' + parts[parts.length - 1] : parts[0];
    $('sheetBook').textContent = p.grp === 'desk' ? 'Ask ' + short + ' to help you book' : 'Book with ' + short;
    sheet.hidden = false;
    if (!reduce) { sheet.classList.add('off'); sheet.getBoundingClientRect(); }
    sheet.classList.remove('off');
    $('sheetX').focus();
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (opener) opener.focus({ preventScroll: true });
  }
  $('sheetX').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  document.addEventListener('pointerdown', function (e) {
    if (!sheet.hidden && !sheet.contains(e.target) && !e.target.closest('.card')) closeSheet();
  });
  $('sheetBook').addEventListener('click', function () {
    var p = sheetPerson;
    if (p && p.grp !== 'desk') {
      whom.value = String(p.i);
      var map = { doctor: p.room === 'On video' ? 'video' : 'gp', nurse: 'nurse', physio: 'physio' };
      if (map[p.grp]) kind.value = map[p.grp];
      setActive(0); summary();
    }
    sheet.hidden = true;
  });

  // =====================================================================================================
  // Book: "What happens next", changed for a clinic. Each field is tagged with the step it feeds and lights it;
  // clicking a step moves the focus to its first field. A plain sentence sums up the request as it is filled in.
  // Sending (a sample: nothing leaves the page) ticks steps 1 and 2 and lights step 3.
  // =====================================================================================================
  var steps = [].slice.call(document.querySelectorAll('.step'));
  var fields = [].slice.call(document.querySelectorAll('.slip .f'));
  var kind = $('kind'), whom = $('whom'), sum = $('sum'), form = $('slip'), send = $('send'), sendL = $('sendL'), msg = $('msg');
  var MSG0 = msg.textContent, active = -1, sent = false;
  PEOPLE.forEach(function (p) {
    if (p.grp === 'desk') return;
    var o = document.createElement('option'); o.value = String(p.i); o.textContent = p.name; whom.appendChild(o);
  });
  function setActive(i) {
    if (i === active) return;
    active = i;
    steps.forEach(function (s, k) { s.classList.toggle('on', k === i); s.querySelector('.sbtn').setAttribute('aria-current', k === i ? 'step' : 'false'); });
    fields.forEach(function (f) { f.classList.toggle('on', +f.dataset.s === i); });
  }
  setActive(0);
  fields.forEach(function (f) {
    var s = +f.dataset.s;
    ['focusin', 'pointerdown', 'input', 'change'].forEach(function (ev) { f.addEventListener(ev, function () { if (!sent) setActive(s); }); });
  });
  steps.forEach(function (st, i) {
    st.querySelector('.sbtn').addEventListener('click', function () {
      setActive(i);
      var f = fields.filter(function (x) { return +x.dataset.s === i; })[0];
      if (!f) { form.querySelector('.send').focus({ preventScroll: true }); return; }
      var el = f.querySelector('[aria-checked=true]') || f.querySelector('input,select,textarea,.chip');
      if (el) {
        el.focus({ preventScroll: true });
        var r = f.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight) f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      }
    });
  });
  var who = radioChips(form.querySelector('[data-name=who]'), summary);
  var part = radioChips(form.querySelector('[data-name=part]'), summary);
  var dayChips = [].slice.call($('dayPick').querySelectorAll('.chip'));
  dayChips.forEach(function (c) {
    c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); summary(); });
  });
  kind.addEventListener('change', summary); whom.addEventListener('change', summary);

  var KIND = { gp: 'a 20-minute GP appointment', long: 'a 40-minute GP appointment', video: 'a 15-minute video appointment', child: 'a 20-minute child appointment', nurse: 'a nurse appointment', physio: 'a first physio session', check: 'a full health check' };
  var FEE = { gp: 75, long: 130, video: 55, child: 60, nurse: 40, physio: 70, check: 190 };
  function listJoin(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1]; }
  function summary() {
    var w = ['for you', 'for your child', 'for someone you care for'][who.chips.findIndex(function (c) { return c.getAttribute('aria-checked') === 'true'; })];
    var d = dayChips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.textContent; });
    var pt = ['', ' morning', ' afternoon'][part.chips.findIndex(function (c) { return c.getAttribute('aria-checked') === 'true'; })];
    var person = whom.value ? ' with ' + PEOPLE[+whom.value].name : '';
    var when = d.length ? 'on ' + listJoin(d) + pt : (pt ? 'any' + pt : 'on any day');
    sum.textContent = 'Your request: ' + KIND[kind.value] + ' ' + w + person + ', ' + when + '. Fee £' + FEE[kind.value] + ', paid after the visit.';
  }
  summary();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent) return;
    var missing = [$('name'), $('tel')].filter(function (x) { return !x.value.trim(); });
    if (missing.length) {
      msg.textContent = 'Please add your name and a mobile number, so we can text you the time.';
      missing[0].focus(); setActive(2); return;
    }
    sent = true;
    steps[0].classList.add('done'); steps[1].classList.add('done');
    active = -1; setActive(2);
    steps[2].querySelector('.hn').textContent = 'Next: a text within the hour with your time and room.';
    send.disabled = true; sendL.textContent = 'Request sent: see step 3';
    msg.textContent = 'A sample: nothing was sent. In a real clinic, step 3 would follow. ';
    var again = document.createElement('button'); again.type = 'button'; again.textContent = 'Start again';
    again.addEventListener('click', reset); msg.appendChild(again);
  });
  var HN2 = steps[2].querySelector('.hn').textContent;
  function reset() {
    sent = false; steps[0].classList.remove('done'); steps[1].classList.remove('done');
    steps[2].querySelector('.hn').textContent = HN2;
    send.disabled = false; sendL.textContent = 'Send my request'; msg.textContent = MSG0;
    active = -1; setActive(0); send.focus();
  }

  // =====================================================================================================
  // Questions: "Trail questions", changed for a clinic. Ordered by worry; one answer open at a time; some answers
  // are small drawings. A thin thread runs from question to question down to the booking button, and its warm
  // fill grows to the open question, so the reader sees how far down the list they are.
  // =====================================================================================================
  var DIA = {
    today: (function () {
      var h = '<text class="dg-t" x="10" y="20">A WEEKDAY AT HOLLIS LANE</text><rect class="dg-fill" x="10" y="44" width="200" height="30" rx="6"/>';
      h += '<rect class="dg-warm" x="10" y="44" width="62" height="30" rx="6"/><text class="dg-t" x="41" y="63" text-anchor="middle">SAME DAY</text>';
      h += '<path class="dg-ink" d="M10 84v6M72 84v6M140 84v6M210 84v6"/>';
      h += '<text class="dg-m" x="10" y="104">8:00</text><text class="dg-m" x="72" y="104" text-anchor="middle">12:00</text><text class="dg-m" x="140" y="104" text-anchor="middle">15:00</text><text class="dg-m" x="210" y="104" text-anchor="end">18:30</text>';
      return h;
    })(),
    cost: '<rect class="dg-fill" x="40" y="8" width="140" height="124" rx="4"/><path class="dg-ink" d="M40 132l10-6 10 6 10-6 10 6 10-6 10 6 10-6 10 6 10-6 10 6 10-6 10 6 10-6 10 6" />' +
      '<text class="dg-t" x="110" y="28" text-anchor="middle">HOLLIS LANE</text><path class="dg-ink" d="M54 38h112" opacity=".4"/>' +
      '<text class="dg-m" x="54" y="56">GP appointment</text><text class="dg-m" x="166" y="56" text-anchor="end">£75</text>' +
      '<text class="dg-m" x="54" y="74">Blood test</text><text class="dg-m" x="166" y="74" text-anchor="end">quoted first</text>' +
      '<path class="dg-ink" d="M54 86h112" opacity=".4"/><text class="dg-t" x="54" y="104">PAID AFTER</text><text class="dg-t" x="166" y="104" text-anchor="end">£75</text>',
    door: '<path class="dg-fill" d="M0 112h220v28H0z"/><path class="dg-ink" d="M0 112h220" opacity=".4"/>' +
      '<rect fill="var(--card)" stroke="var(--ink)" stroke-width="1.5" x="104" y="24" width="104" height="70" rx="3"/><path class="dg-acc" d="M146 94V62a10 10 0 0 1 20 0v32z"/><text class="dg-t" x="156" y="18" text-anchor="middle">NO. 14</text>' +
      '<path class="dg-ink" d="M136 94l-8 18M176 94l8 18" opacity=".5"/>' +
      '<rect class="dg-warm" x="12" y="62" width="30" height="44" rx="3"/><rect class="dg-warm" x="48" y="62" width="30" height="44" rx="3"/><text class="dg-t" x="27" y="88" text-anchor="middle">P</text><text class="dg-t" x="63" y="88" text-anchor="middle">P</text>' +
      '<path class="dg-dash" d="M63 58C80 34 130 40 152 88"/><circle class="dg-ink" cx="196" cy="104" r="5"/><circle class="dg-ink" cx="210" cy="104" r="5"/>' +
      '<text class="dg-m" x="12" y="128">two bays, no steps</text><text class="dg-m" x="214" y="128" text-anchor="end">bike stands</text>',
  };
  var QS = [
    { q: 'Can I be seen today?', a: ['Usually, yes. We keep a third of every morning’s appointments free until 8:00 on the day.', 'If we cannot fit you in, a doctor calls you back before noon to decide what to do next.'], d: 'today', cap: 'Same-day slots, kept every morning' },
    { q: 'Do you see babies and children?', a: ['Yes, from birth. Every child is seen by a GP, and a parent or carer stays in the room the whole time.', 'We keep the first slot after school for children who do not want to miss lessons.'] },
    { q: 'What will it cost, and when do I pay?', a: ['The price on this page is the price. You pay after the visit, by card or phone.', 'Anything sent to a lab, like a blood test, is quoted before we take it, so there are no surprises.'], d: 'cost', cap: 'What a receipt looks like' },
    { q: 'Can someone come in with me?', a: ['Yes. A partner, a friend or a carer is welcome in the room.', 'If you would like an interpreter, tell us when you book and we arrange one at no extra cost.'] },
    { q: 'Is it step-free, and where do I park?', a: ['The front door has no steps. Two parking bays sit right outside, with more in Mill Street car park, three minutes away.', 'There is a hearing loop at the desk and a quiet room if you would rather wait away from others.'], d: 'door', cap: 'The front of the clinic' },
    { q: 'What if I need a prescription or a specialist?', a: ['We write prescriptions during the visit and send them to the pharmacy you choose.', 'If you need a specialist, the referral letter goes the same day, and you get a copy.'] },
    { q: 'What if I need to cancel?', a: ['Cancel up to two hours before by text or phone and there is no charge.', 'Later than that we charge half the fee, unless you are unwell or something has come up with a child.'] },
  ];
  var qsEl = $('qs'), trail = $('trail'), fill = document.createElement('span');
  fill.className = 'thread-fill'; fill.setAttribute('aria-hidden', 'true'); trail.insertBefore(fill, trail.firstChild);
  var items = QS.map(function (x, i) {
    var li = document.createElement('li'); li.className = 'q';
    var id = 'qa' + i, fig = x.d ? '<figure><svg viewBox="0 0 220 140" role="img" aria-label="' + x.cap + '">' + DIA[x.d] + '</svg><figcaption>' + x.cap + '</figcaption></figure>' : '';
    li.innerHTML = '<span class="q-dot" aria-hidden="true">' + (i + 1) + '</span>' +
      '<h3><button class="q-btn" type="button" aria-expanded="false" aria-controls="' + id + '"><span>' + x.q + '</span><span class="plus" aria-hidden="true"></span></button></h3>' +
      '<div class="q-body" id="' + id + '" role="region" aria-label="' + x.q.replace(/"/g, '') + '"><div><div class="q-in' + (fig ? '' : ' no-fig') + '"><div><p>' + x.a[0] + '</p><p>' + x.a[1] + '</p></div>' + fig + '</div></div></div>';
    qsEl.appendChild(li);
    var btn = li.querySelector('.q-btn'), body = li.querySelector('.q-body');
    body.inert = true;
    btn.addEventListener('click', function () { openQ(li.classList.contains('open') ? -1 : i); });
    return { li: li, btn: btn, body: body };
  });
  function fillTo(i) {
    if (i < 0) { fill.style.setProperty('--fill', '0px'); return; }
    var dot = items[i].li.querySelector('.q-dot');
    fill.style.setProperty('--fill', Math.max(0, items[i].li.offsetTop + dot.offsetTop + dot.offsetHeight / 2 - 24) + 'px');
  }
  // the answers open and close with a short height change, so the thread follows the layout for that time
  function placeFill(i) {
    fillTo(i);
    if (reduce) return;
    var t0 = performance.now();
    (function step(t) { fillTo(i); if (t - t0 < 520) requestAnimationFrame(step); })(t0);
  }
  var openIdx = -1;
  function openQ(i) {
    openIdx = i;
    items.forEach(function (it, k) {
      var on = k === i;
      it.li.classList.toggle('open', on); it.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); it.body.inert = !on;
    });
    placeFill(i);
  }
  openQ(0);

  // ---- scroll and resize: only the menu marker and the thread follow
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; markNav(); }); } }, { passive: true });
  window.addEventListener('resize', function () { markNav(); placeFill(openIdx); });
  markNav();
})();
