// Marsh & Okoro (sample site). Calm on purpose: motion only where it helps reading, and only in answer to the
// visitor's own scroll, pointer, tap or keys. Three library pieces are used as page sections, each toned down:
// Filed under (practice areas), Leader menu (fees) and Proof wall (testimonials). Our own code and words.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // ---------- header: a clear menu that opens on small screens and marks where you are ----------
  var nav = document.getElementById('nav'), menuBtn = document.querySelector('.menu-btn');
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; }
  });
  var navLinks = [].slice.call(nav.querySelectorAll('a'));
  var navTargets = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  // ---------- quiet reveal: the four steps rise once as they come into view ----------
  var rv = [].slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var i = rv.indexOf(e.target); e.target.style.transitionDelay = (i * 90) + 'ms'; e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // ---------- What we handle: Filed under, calm ----------
  // Each area is a file folder. Scrolling raises it and sticks it a few pixels below the one before, so the tabs
  // (set at different places along the top) stay in view as an index; a tab click scrolls back to that folder.
  // Calm changes from the library piece: no tilt, no doodles, no stamps, no peeking flap; muted paper tints.
  var AREAS = [
    { tab: 'Divorce', name: 'Divorce and separation', bg: '#e8e2d4', fee: 'Uncontested divorce, £750', help: ['Applying for a divorce or dissolution', 'Dividing the home, savings and pensions', 'Separation agreements', 'Spousal maintenance'], line: 'Most of our clients never see a courtroom. We aim for a fair agreement, put in writing so it holds.', fees: 0 },
    { tab: 'Children', name: 'Children and family arrangements', bg: '#dfe5de', fee: 'Arrangements letter, £450', help: ['Where the children live and when they visit', 'Moving away with a child', 'Mediation, and court if it is needed', 'Grandparents\u2019 contact'], line: 'We keep the focus on the children and the tone low, so parents can still talk to each other afterwards.', fees: 0 },
    { tab: 'Homes', name: 'Buying and selling a home', bg: '#dde2e8', fee: 'Freehold sale, £850', help: ['Buying, selling or both at once', 'Leasehold flats and shared ownership', 'Remortgages and transfers of equity', 'First-time buyers'], line: 'One solicitor from offer to keys, with a weekly update and a call the day the searches come back.', fees: 1 },
    { tab: 'Wills', name: 'Wills, probate and powers of attorney', bg: '#e9e0da', fee: 'Single will, £180', help: ['Wills for single people and couples', 'Lasting powers of attorney', 'Applying for probate', 'Running an estate from start to finish'], line: 'Plain-English wills, checked with you line by line, and gentle help for families after a death.', fees: 2 },
    { tab: 'Leases', name: 'Landlords and tenants', bg: '#e4e3db', fee: 'Tenancy review, £250', help: ['Checking a tenancy before you sign', 'Notices, served properly', 'Deposit and repair disputes', 'Advice for small landlords'], line: 'Quick, practical help for both sides of a let, before a disagreement turns into a dispute.', fees: 3 },
  ];
  var TABX = ['0%', '78%', '39%', '19.5%', '58.5%'];
  var stack = document.getElementById('stack');
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; return 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ')'; }
  var folds = AREAS.map(function (f, i) {
    var s = document.createElement('article'); s.className = 'fold';
    s.style.setProperty('--tx', TABX[i]); s.style.setProperty('--fbg', f.bg); s.style.setProperty('--back', shade(f.bg, .94));
    s.setAttribute('aria-labelledby', 'area-' + i);
    s.innerHTML = '<button class="tab" type="button" aria-label="Go to ' + esc(f.name) + '"><span class="tn">0' + (i + 1) + '</span><b>' + esc(f.tab) + '</b></button>' +
      '<div class="f-body"><div class="f-top"><span>Practice area 0' + (i + 1) + ' of 05</span><span>Typical fixed fee: <b>' + esc(f.fee) + '</b></span></div>' +
      '<h3 id="area-' + i + '">' + esc(f.name) + '</h3>' +
      '<div class="f-cols"><div><h4>We help with</h4><ul>' + f.help.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div><h4>How we work</h4><p>' + esc(f.line) + '</p><div class="f-links"><a href="#contact" data-area="' + i + '">Ask about this</a><a href="#fees" data-fees="' + f.fees + '">See the fees</a></div></div></div>' +
      '<div class="shade"></div></div>';
    stack.appendChild(s);
    s.querySelector('.tab').addEventListener('click', function () { goTo(i); });
    return { el: s, body: s.querySelector('.f-body') };
  });
  var BAR = 64, STEP = 12, GAP = 22, vh = 0, tops = [], nat = [], hs = [];
  function layoutFolds() {
    vh = innerHeight;
    var y = stack.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(stack).paddingTop || 0);
    var phone = innerWidth < 760;
    folds.forEach(function (o, i) {
      tops[i] = BAR + 14 + i * STEP;
      var h = Math.min(vh - tops[i] - 16, phone ? 640 : 540);
      h = Math.max(phone ? 520 : 460, h);
      o.el.style.top = tops[i] + 'px'; o.el.style.height = h + 'px';
      nat[i] = y; hs[i] = h; y += h + GAP;
    });
  }
  function updateFolds() {
    var st = scrollY;
    var a = folds.map(function (o, i) { return clamp(1 - (nat[i] - st - tops[i]) / (vh - tops[i])); });
    folds.forEach(function (o, i) {
      var ci = i < folds.length - 1 ? a[i + 1] : 0;
      o.el.style.setProperty('--a', reduce ? 1 : a[i].toFixed(3));
      o.el.style.setProperty('--c', (ci * .07).toFixed(3));
      o.body.style.transform = reduce ? '' : 'scale(' + (1 - ci * .01).toFixed(4) + ')';
    });
  }
  function goTo(i) { scrollTo({ top: nat[i] - tops[i] + 1, behavior: reduce ? 'auto' : 'smooth' }); }
  stack.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-area]'); if (a) { var sel = document.querySelector('select[name=area]'); if (sel) sel.selectedIndex = Math.min(+a.dataset.area, sel.options.length - 1); }
    var f = e.target.closest('a[data-fees]'); if (f) openFees(+f.dataset.fees, true);
  });

  // ---------- Fees: Leader menu, calm ----------
  // A printed price list inside a double rule. Pick a list from the tabs: the rows come in one after another and
  // the dotted leader runs from the service to its fixed price (no stamp, no ring: a fee should feel settled).
  // Point at, focus or tap a row and the side panel lists what that fee covers. Wheel capture is gone: the page
  // scrolls normally; tabs and arrow keys switch lists.
  var FEES = [
    { name: 'Family', draw: 'family', rows: [
      { s: 'First consultation, 30 minutes', n: 'By phone or video', p: 'Free', inc: ['Where you stand, in plain words', 'Your options and their likely cost', 'A short note of the call by email'] },
      { s: 'Uncontested divorce', n: 'Both of you agree to it', p: '£750', v: 1, inc: ['Preparing and filing the application', 'Dealing with the court until the final order', 'Explaining each stage as it happens'] },
      { s: 'Financial consent order', n: 'Turns your agreement into a court order', p: '£1,200', v: 1, inc: ['Drafting the order and statement of information', 'Checking it is fair for you', 'Sending it to the court'] },
      { s: 'Child arrangements letter', n: 'Opening a calm conversation', p: '£450', v: 1, inc: ['A first meeting about your children', 'A careful letter to the other parent', 'Advice on mediation if talks stall'] },
      { s: 'Separation agreement', n: 'For couples not divorcing yet', p: '£900', v: 1, inc: ['Drafting the agreement', 'One round of changes with the other side', 'Signing and keeping a copy safe'] },
    ] },
    { name: 'Property', draw: 'house', rows: [
      { s: 'Sale of a freehold home', n: 'Up to £500,000', p: '£850', v: 1, inc: ['Contract pack and replies to questions', 'Paying off your mortgage on completion', 'A weekly update until the keys go'] },
      { s: 'Purchase of a freehold home', n: 'Up to £500,000', p: '£950', v: 1, inc: ['Searches ordered and explained', 'A plain-English report on the property', 'Registering you as the owner'] },
      { s: 'Leasehold flat purchase', n: 'Includes reading the lease', p: '£1,150', v: 1, inc: ['A lease report: ground rent, service charge, length', 'Questions to the managing agent', 'Everything in the freehold purchase'] },
      { s: 'Remortgage', n: 'Same owners, new lender', p: '£450', v: 1, inc: ['Checking the new mortgage offer', 'Paying off the old lender', 'Updating the Land Registry'] },
      { s: 'Transfer of equity', n: 'Adding or removing an owner', p: '£500', v: 1, inc: ['Drafting the transfer', 'Lender consent', 'Registration'] },
    ] },
    { name: 'Wills and probate', draw: 'doc', rows: [
      { s: 'Single will', n: 'Checked with you line by line', p: '£180', v: 1, inc: ['A meeting to talk it through', 'Drafting and one round of changes', 'Signing with witnesses, stored free'] },
      { s: 'Mirror wills for a couple', n: 'Two matching wills', p: '£300', v: 1, inc: ['Everything in a single will, for two', 'Advice on guardians for children', 'Free storage'] },
      { s: 'Lasting power of attorney', n: 'Each, health or money', p: '£350', v: 1, inc: ['Choosing attorneys with you', 'Completing and checking the forms', 'Registering it'] },
      { s: 'Grant of probate only', n: 'You run the estate yourself', p: '£1,250', v: 1, inc: ['Valuing the estate with you', 'Tax forms and the application', 'Advice on next steps'] },
      { s: 'Full estate administration', n: 'Quoted after the first call', p: 'Quote', inc: ['Every step from probate to final accounts', 'Dealing with banks and buyers', 'Paying out to the family'] },
    ] },
    { name: 'Tenancies', draw: 'key', rows: [
      { s: 'Tenancy agreement review', n: 'Before you sign', p: '£250', v: 1, inc: ['Reading the whole agreement', 'A marked-up copy with notes', 'A call to explain the risks'] },
      { s: 'Notice to a tenant', n: 'Drafted and served properly', p: '£300', v: 1, inc: ['Checking the right notice for your case', 'Drafting it', 'Serving it with proof'] },
      { s: 'Deposit or repair dispute letter', n: 'For tenants or landlords', p: '£200', v: 1, inc: ['Reading the evidence', 'A firm, fair letter', 'Advice on the next step'] },
      { s: 'Small landlord check-up', n: 'Up to three properties', p: '£400', v: 1, inc: ['Reviewing your paperwork', 'A list of what to fix', 'Template letters you can reuse'] },
    ] },
  ];
  var DRAW = {
    family: '<circle class="s" cx="46" cy="66" r="13"/><path class="s" d="M30 140v-34a16 16 0 0 1 32 0v34"/><circle class="s" cx="96" cy="86" r="10"/><path class="s" d="M84 140v-24a12 12 0 0 1 24 0v24"/><circle class="s" cx="144" cy="66" r="13"/><path class="s" d="M128 140v-34a16 16 0 0 1 32 0v34"/><path class="t" d="M14 146h172"/>',
    house: '<path class="s" d="M36 146V76l64-46 64 46v70zM84 146v-40h32v40M54 92h20v18H54zM126 92h20v18h-20z"/><path class="t" d="M14 146h172M130 48v-18h14v28"/>',
    doc: '<path class="s" d="M56 18h70l24 24v104H56zM126 18v24h24M72 62h60M72 78h60M72 94h44M72 124c8-10 14 6 22-4s12 4 20-2"/><path class="t" d="M14 152h172"/><circle class="s" cx="132" cy="124" r="9"/>',
    key: '<circle class="s" cx="62" cy="80" r="26"/><circle class="s" cx="62" cy="80" r="9"/><path class="s" d="M88 80h80M146 80v18M164 80v12"/><path class="t" d="M14 146h172"/>',
  };
  var tabsEl = document.getElementById('feeTabs'), tabBar = document.getElementById('tabBar'), rowsEl = document.getElementById('feeRows');
  var feeSec = document.getElementById('feeSec'), sketch = document.getElementById('feeSketch'), side = document.querySelector('.side');
  var incName = document.getElementById('incName'), incList = document.getElementById('incList');
  var feeTabs = FEES.map(function (f, i) {
    var b = document.createElement('button'); b.className = 'fee-tab'; b.type = 'button'; b.setAttribute('role', 'tab');
    b.id = 'fee-tab-' + i; b.innerHTML = '<small>0' + (i + 1) + '</small>' + esc(f.name);
    b.addEventListener('click', function () { openFees(i, true); });
    tabsEl.appendChild(b); return b;
  });
  tabsEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { openFees(sec + 1, true); feeTabs[sec].focus(); }
    if (e.key === 'ArrowLeft') { openFees(sec - 1, true); feeTabs[sec].focus(); }
  });
  function placeBar(i) { var t = feeTabs[i]; tabBar.style.left = t.offsetLeft + 'px'; tabBar.style.width = t.offsetWidth + 'px'; }
  var sec = -1, busy = 0;
  function rowHTML(d) {
    return '<div class="line"><span class="svc">' + esc(d.s) + '</span><span class="lead" aria-hidden="true"></span><span class="price">' + esc(d.p) + (d.v ? '<small>+ VAT</small>' : '') + '</span></div><p class="note">' + esc(d.n) + '</p>';
  }
  function showInc(d) {
    incName.textContent = d.s;
    incList.innerHTML = d.inc.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
  }
  function hot(li, d) {
    [].forEach.call(rowsEl.children, function (r) { r.classList.toggle('hot', r === li); });
    side.classList.add('lift'); showInc(d);
  }
  function build(i, anim) {
    rowsEl.innerHTML = '';
    rowsEl.setAttribute('aria-labelledby', 'fee-tab-' + i);
    FEES[i].rows.forEach(function (d) {
      var li = document.createElement('li'); li.className = 'row' + (anim ? ' wait' : ''); li.tabIndex = 0; li.innerHTML = rowHTML(d);
      li.addEventListener('pointerenter', function () { hot(li, d); });
      li.addEventListener('focus', function () { hot(li, d); });
      li.addEventListener('click', function () { hot(li, d); });
      rowsEl.appendChild(li);
    });
    feeSec.textContent = '0' + (i + 1) + ' / 0' + FEES.length + ' \u00b7 ' + FEES[i].name;
    feeTabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
    placeBar(i); showInc(FEES[i].rows[0]); drawSketch(FEES[i].draw, anim);
  }
  function drawSketch(k, anim) {
    sketch.innerHTML = DRAW[k];
    if (!anim || reduce) return;
    var els = sketch.querySelectorAll('.s,.t');
    [].forEach.call(els, function (el, n) {
      el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = '1';
      el.style.transition = 'stroke-dashoffset .9s ease ' + (n * .12).toFixed(2) + 's';
    });
    void sketch.getBoundingClientRect();
    [].forEach.call(els, function (el) { el.style.strokeDashoffset = '0'; });
  }
  rowsEl.addEventListener('pointerleave', function () { side.classList.remove('lift'); [].forEach.call(rowsEl.children, function (r) { r.classList.remove('hot'); }); });
  function openFees(i, anim) {
    i = (i + FEES.length) % FEES.length;
    if (i === sec) return; sec = i;
    if (!anim || reduce) { build(i, false); return; }
    clearTimeout(busy); rowsEl.classList.add('out'); placeBar(i);
    busy = setTimeout(function () {
      build(i, true); rowsEl.classList.remove('out'); void rowsEl.offsetWidth;
      [].forEach.call(rowsEl.children, function (li, k) { setTimeout(function () { li.classList.remove('wait'); li.classList.add('go'); }, 30 + k * 110); });
    }, 200);
  }
  openFees(0, false);

  // ---------- What clients say: Proof wall, calm ----------
  // Short quotes from named people, one at a time on a reading line, the rest faded back. The column follows the
  // section's own scroll progress (no wheel capture); dots on the rail jump to a quote, and the booking button stays
  // pinned in the section. Calm change: no blur, a smaller scale step.
  var QUOTES = [
    ['Helen told us on day one what the divorce would cost and how long it would take. She was right on both.', 'Sarah J.', 'Divorce, 2025'],
    ['Daniel rang me the afternoon the searches came back. Our sale never once felt stuck.', 'Marcus O.', 'House sale, 2026'],
    ['They kept the children at the centre of every letter. We can still talk to each other.', 'Aisha R.', 'Child arrangements, 2024'],
    ['Priya read our wills back to us in plain words. For the first time I understood mine.', 'Graham and Lin P.', 'Mirror wills, 2026'],
    ['A fixed fee, a Friday update and no surprises. That is all I wanted, and that is what I got.', 'Tomasz W.', 'Probate, 2025'],
  ];
  var proof = document.getElementById('proof'), track = document.getElementById('proofTrack'), rail = document.getElementById('proofRail');
  var items = QUOTES.map(function (q, i) {
    var el = document.createElement('figure'); el.className = 'q';
    var ws = q[1].split(' '), ini = ws[0][0] + ws[ws.length - 1][0];
    el.innerHTML = '<blockquote>\u201c' + esc(q[0]) + '\u201d</blockquote><figcaption class="who"><span class="av" aria-hidden="true">' + esc(ini) + '</span><span><b>' + esc(q[1]) + '</b><span>' + esc(q[2]) + '</span></span></figcaption>';
    track.appendChild(el);
    var dot = document.createElement('button'); dot.type = 'button'; dot.setAttribute('aria-label', 'Quote ' + (i + 1) + ' of ' + QUOTES.length + ', ' + q[1]);
    dot.addEventListener('click', function () { var top = proof.getBoundingClientRect().top + scrollY, run = proof.offsetHeight - proofVh(); scrollTo({ top: top + run * (i / (QUOTES.length - 1)) * .999, behavior: reduce ? 'auto' : 'smooth' }); });
    rail.appendChild(dot);
    return el;
  });
  function proofVh() { return innerHeight - BAR; }
  var GAPQ = 240, pCur = 0, pTarget = 0, pShown = -1, pRun = false;
  function proofTarget() {
    var r = proof.getBoundingClientRect(), run = proof.offsetHeight - proofVh();
    return clamp((BAR - r.top) / run) * (QUOTES.length - 1);
  }
  function drawProof() {
    track.style.transform = 'translateY(' + (-pCur * GAPQ).toFixed(1) + 'px)';
    items.forEach(function (el, i) {
      var a = Math.abs(i - pCur);
      el.style.top = (i * GAPQ - el.offsetHeight / 2) + 'px';
      el.style.opacity = String(Math.max(.08, 1 - a * .82));
      el.style.transform = 'scale(' + (1 - Math.min(a, 1.5) * .06) + ')';
      el.setAttribute('aria-hidden', a > .5 ? 'true' : 'false');
    });
    var n = Math.round(pCur);
    if (n !== pShown) { pShown = n; [].forEach.call(rail.children, function (b, j) { b.setAttribute('aria-current', j === n ? 'true' : 'false'); }); }
  }
  function proofLoop() {
    pCur += (pTarget - pCur) * (reduce ? 1 : .14);
    if (Math.abs(pTarget - pCur) < .001) pCur = pTarget;
    drawProof();
    if (pCur !== pTarget) requestAnimationFrame(proofLoop); else pRun = false;
  }
  function kickProof() { pTarget = proofTarget(); if (!pRun) { pRun = true; requestAnimationFrame(proofLoop); } }

  // ---------- contact: a three-step request (details and a time, a summary, a confirmation). A sample: nothing is sent ----------
  var form = document.getElementById('form'), status = document.getElementById('formStatus');
  var review = document.getElementById('review'), done = document.getElementById('done'), list = document.getElementById('reviewList');
  var daysBox = document.getElementById('days');
  (function () { // the next five working days, skipping weekends and the Christmas and New Year bank holidays
    var off = {}, key = function (x) { return x.getFullYear() + '-' + x.getMonth() + '-' + x.getDate(); }, y0 = new Date().getFullYear();
    [y0, y0 + 1].forEach(function (y) { [[y, 0, 1], [y, 11, 25], [y, 11, 26]].forEach(function (h) {
      var x = new Date(h[0], h[1], h[2], 12); while (x.getDay() === 0 || x.getDay() === 6 || off[key(x)]) x.setDate(x.getDate() + 1); off[key(x)] = true;
    }); });
    var d = new Date(); d.setHours(12, 0, 0, 0);
    for (var made = 0; made < 5;) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0 || d.getDay() === 6 || off[key(d)]) continue;
      var lab = document.createElement('label'), inp = document.createElement('input');
      inp.type = 'radio'; inp.name = 'day'; inp.value = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      lab.appendChild(inp); lab.appendChild(document.createTextNode(' ' + d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })));
      daysBox.appendChild(lab); made++;
    }
  })();
  function picked(n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; }
  function show(el) { [form, review, done].forEach(function (x) { x.hidden = x !== el; }); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' }); }
  function row(k, v) { var w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; w.appendChild(dt); w.appendChild(dd); list.appendChild(w); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
    if (!name) { status.textContent = 'Please add your name, so we know who to ask for.'; form.elements.name.focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status.textContent = email ? 'That email address does not look complete.' : 'Please add your email, so we can confirm the call.'; form.elements.email.focus(); return; }
    if (!picked('day')) { status.textContent = 'Please choose a day for the call.'; daysBox.querySelector('input').focus(); return; }
    status.textContent = '';
    list.textContent = '';
    row('Name', name); row('Email', email);
    if (form.elements.phone.value.trim()) row('Phone', form.elements.phone.value.trim());
    row('About', form.elements.area.value);
    row('Call', picked('how') + ', ' + picked('day') + ', ' + picked('time').toLowerCase());
    var msg = form.elements.msg.value.trim();
    if (msg) row('Your note', msg.length > 160 ? msg.slice(0, 157) + '...' : msg);
    show(review);
  });
  document.getElementById('change').addEventListener('click', function () { show(form); form.elements.name.focus({ preventScroll: true }); });
  document.getElementById('confirm').addEventListener('click', function () {
    var how = picked('how'), phone = form.elements.phone.value.trim();
    document.getElementById('doneWhen').textContent = picked('day') + ', ' + picked('time').toLowerCase();
    document.getElementById('doneDay').textContent = picked('day').split(' ')[0];
    document.getElementById('doneCall').textContent = how === 'Video' ? 'We email a video link the day before; the call lasts thirty minutes, free.'
      : how === 'At our office' ? 'Come to 14 Northgate and ring the bell; thirty minutes, free. The entrance is step-free.'
      : 'A solicitor calls ' + (phone || 'the number in our email reply') + ' for thirty minutes, free.';
    show(done);
  });
  document.getElementById('again').addEventListener('click', function () { form.reset(); show(form); form.elements.name.focus({ preventScroll: true }); });

  // ---------- one scroll and resize handler ----------
  function onScroll() {
    updateFolds(); kickProof();
    var y = scrollY + BAR + 40, cur = -1;
    navTargets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top + scrollY <= y) cur = i; });
    navLinks.forEach(function (a, i) { a.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
  }
  function onResize() {
    GAPQ = Math.max(200, Math.min(innerHeight * .34, 280));
    layoutFolds(); placeBar(sec); onScroll(); drawProof();
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize);
  onResize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
})();
