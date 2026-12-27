// Linden Row Employment Law (sample). One script for every page; each part runs only where its markup exists.
// Nothing moves by itself: every change answers a click, a key, a scroll or the pointer, and reduced motion
// shows end states at once. No storage, no network: the pages run in a sandbox.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- header: the phone menu
  var menuBtn = $('.menu-btn'), nav = $('#nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; menuBtn.focus(); }
    });
  }

  // ---- home: which side are you on (tabs; the list and the usual first step answer at once)
  var tabs = $$('.side-switch [role="tab"]');
  if (tabs.length) {
    var pick = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab, panel = document.getElementById(t.getAttribute('aria-controls'));
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panel.hidden = !on;
        if (on && !reduce) { panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in'); }
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); }
      });
    });
  }

  // ---- advice: the margin index marks the chapter being read
  var tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var seen = {};
    var mark = function () {
      var best = null;
      Object.keys(seen).forEach(function (id) { if (seen[id] && (!best || seen[id] < seen[best])) best = id; });
      if (!best) return;
      tocLinks.forEach(function (a) { if (a === byId[best]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting ? en.target.getBoundingClientRect().top + 1e4 : 0; });
      mark();
    }, { rootMargin: '-30% 0px -55% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  // ---- people: who acts for whom (side tiles and role chips filter one calm grid)
  var grid = $('#people');
  if (grid) {
    var cards = $$('.person', grid), rooms = $$('.room'), chips = $$('.filters .chip'), out = $('#count'), reset = $('.reset');
    var state = { side: 'all', role: 'all' };
    var apply = function () {
      var before = new Map();
      cards.forEach(function (c) { if (!c.classList.contains('is-out')) before.set(c, c.getBoundingClientRect()); });
      var n = 0;
      cards.forEach(function (c) {
        var okSide = state.side === 'all' || c.dataset.side === state.side || c.dataset.side === 'both';
        var okRole = state.role === 'all' || c.dataset.role === state.role;
        var show = okSide && okRole;
        c.classList.toggle('is-out', !show);
        if (show) n++;
      });
      rooms.forEach(function (r) { r.setAttribute('aria-pressed', String(r.dataset.side === state.side)); });
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.role === state.role)); });
      out.textContent = n + ' of ' + cards.length;
      reset.hidden = state.side === 'all' && state.role === 'all';
      if (reduce || !grid.animate) return;
      out.animate([{ transform: 'translateY(-6px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
      cards.forEach(function (c) {
        if (c.classList.contains('is-out')) return;
        var a = before.get(c), b = c.getBoundingClientRect();
        if (!a) { c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); return; }
        var dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      });
    };
    rooms.forEach(function (r) { r.addEventListener('click', function () { state.side = r.dataset.side; apply(); }); });
    chips.forEach(function (c) { c.addEventListener('click', function () { state.role = c.dataset.role; apply(); }); });
    reset.addEventListener('click', function () { state.side = 'all'; state.role = 'all'; apply(); rooms[rooms.length - 1].focus(); });

    var sheet = $('#sheet');
    var fill = function (id, text) { document.getElementById(id).textContent = text; };
    var SIDE = { employees: 'Acts for employees', employers: 'Acts for employers', both: 'Works with both teams' };
    cards.forEach(function (c) {
      $('button', c).addEventListener('click', function () {
        var bio = $('.bio', c);
        fill('sheet-ini', $('.mono-tile span', c).textContent);
        fill('sheet-h', $('h3', c).textContent);
        fill('sheet-role', $('.role', c).textContent);
        fill('sheet-side', SIDE[c.dataset.side]);
        fill('sheet-bio', bio.textContent);
        fill('sheet-best', bio.dataset.best);
        fill('sheet-langs', bio.dataset.langs);
        var book = document.getElementById('sheet-book');
        if (c.dataset.role === 'support') { book.textContent = 'Book a free call'; book.href = 'contact.html'; }
        else { book.textContent = 'Book a free call with ' + $('h3', c).textContent.split(' ')[0]; book.href = 'contact.html?with=' + c.dataset.id; }
        if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
      });
    });
    $('.sheet-close').addEventListener('click', function () { sheet.close(); });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) sheet.close(); });
  }

  // ---- insights: the Briefing. Rules draw in when they first scroll into view; notes unfold and sort.
  var drawn = $$('[data-draw]');
  if (drawn.length && 'IntersectionObserver' in window && !reduce) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.remove('blank'); dio.unobserve(en.target); } });
    }, { threshold: 0.15 });
    drawn.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) return; // already on screen at load: stays drawn, nothing moves by itself
      el.classList.add('blank');
      dio.observe(el);
    });
  }
  var list = $('#notices');
  if (list) {
    var notes = $$('.notice', list);
    var toggle = function (n, open) {
      var b = $('button', n);
      if (open) n.setAttribute('data-open', ''); else n.removeAttribute('data-open');
      b.setAttribute('aria-expanded', String(open));
    };
    notes.forEach(function (n) {
      $('button', n).addEventListener('click', function () {
        var open = !n.hasAttribute('data-open');
        notes.forEach(function (m) { if (m !== n) toggle(m, false); });
        toggle(n, open);
      });
    });
    var ORDER = { employees: 0, both: 1, employers: 2 };
    var sorts = $$('[data-sort]');
    sorts.forEach(function (s) {
      s.addEventListener('click', function () {
        var how = s.dataset.sort;
        sorts.forEach(function (o) { o.setAttribute('aria-pressed', String(o === s)); });
        var before = new Map();
        notes.forEach(function (n) { before.set(n, n.getBoundingClientRect().top); });
        var sorted = notes.slice().sort(function (a, b) {
          var na = +a.dataset.no, nb = +b.dataset.no;
          if (how === 'old') return na - nb;
          if (how === 'side') return (ORDER[a.dataset.side] - ORDER[b.dataset.side]) || nb - na;
          return nb - na;
        });
        sorted.forEach(function (n) { list.appendChild(n); });
        if (reduce || !list.animate) return;
        sorted.forEach(function (n) {
          var dy = before.get(n) - n.getBoundingClientRect().top;
          if (dy) n.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.7,.2,1)' });
        });
      });
    });
    // a link to one note (from the home page) opens it
    var hash = location.hash.slice(1);
    var target = hash && document.getElementById(hash);
    if (target && target.classList.contains('notice')) toggle(target, true);
  }

  // ---- contact: preselect from the people page, the time-limit answer, a sample form that sends nothing
  var form = $('#book');
  if (form) {
    var params = new URLSearchParams(location.search);
    var who = params.get('with');
    var whoSel = $('#f-who');
    if (who && whoSel.querySelector('option[value="' + who.replace(/[^a-z-]/g, '') + '"]')) whoSel.value = who;

    var dateIn = $('#f-date'), ans = $('#limit-answer');
    var fmt = function (d) { return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
    dateIn.addEventListener('change', function () {
      if (!dateIn.value) { ans.hidden = true; return; }
      var p = dateIn.value.split('-').map(Number), start = new Date(p[0], p[1] - 1, p[2]);
      var today = new Date(); today.setHours(0, 0, 0, 0);
      if (start > today) { ans.hidden = false; ans.innerHTML = 'That date is still to come. If a meeting is coming up, say so in the note and we will call before it.'; return; }
      var lim = new Date(start.getFullYear(), start.getMonth() + 3, start.getDate());
      if (lim.getDate() !== start.getDate()) lim = new Date(start.getFullYear(), start.getMonth() + 4, 0); // month too short: its last day
      lim.setDate(lim.getDate() - 1);
      var days = Math.round((lim - today) / 864e5);
      ans.hidden = false;
      if (days < 0) ans.innerHTML = 'That may be past the usual three-month limit, but some claims allow more time. <b>Book anyway</b>, and we will check yours on the call.';
      else if (days <= 21) ans.innerHTML = 'For most tribunal claims the usual limit would be <b>' + fmt(lim) + '</b>, in ' + days + ' day' + (days === 1 ? '' : 's') + '. <b>We will call you the same working day.</b>';
      else ans.innerHTML = 'For most tribunal claims the usual limit would be <b>' + fmt(lim) + '</b> (three months less one day). We will confirm your exact limit on the call.';
    });

    // the call window: the next five working days (no weekends; Christmas, Boxing Day and New Year's Day are off,
    // and when one falls on a weekend the next free weekday is off instead, as with bank holidays)
    var daysEl = $('#days'), DAYN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var off = {}, key = function (x) { return x.getFullYear() + '-' + x.getMonth() + '-' + x.getDate(); };
    [new Date().getFullYear(), new Date().getFullYear() + 1].forEach(function (y) {
      [[y, 0, 1], [y, 11, 25], [y, 11, 26]].forEach(function (h) {
        var x = new Date(h[0], h[1], h[2], 12);
        while (x.getDay() === 0 || x.getDay() === 6 || off[key(x)]) x.setDate(x.getDate() + 1);
        off[key(x)] = true;
      });
    });
    var d = new Date(); d.setHours(12, 0, 0, 0);
    for (var made = 0; made < 5;) {
      d.setDate(d.getDate() + 1);
      var wd = d.getDay();
      if (wd === 0 || wd === 6 || off[key(d)]) continue;
      var lab = document.createElement('label'), inp = document.createElement('input'), sp = document.createElement('span');
      inp.type = 'radio'; inp.name = 'day'; inp.value = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      sp.innerHTML = DAYN[wd] + ' <small>' + d.getDate() + ' ' + MON[d.getMonth()] + '</small>';
      lab.appendChild(inp); lab.appendChild(sp); daysEl.appendChild(lab); made++;
    }

    var err = $('#book-err'), review = $('#review'), done = $('#done'), rlist = $('#review-list'), urgent = $('#review-urgent');
    var val = function (n) { var el = form.elements[n]; return el ? (el.value || '').trim() : ''; };
    var picked = function (n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; };
    var show = function (el) { [form, review, done].forEach(function (x) { x.hidden = x !== el; }); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start' }); };
    var row = function (k, v) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; rlist.appendChild(dt); rlist.appendChild(dd); };
    var SIDES = { employee: 'I work for someone', employer: 'I run a business', other: 'Something else' };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var bad = $$('[required]', form).filter(function (f) { return !f.checkValidity(); });
      if (bad.length) {
        var f0 = bad[0], lbl = form.querySelector('label[for="' + f0.id + '"]').textContent.toLowerCase().replace(/^your /, '');
        err.textContent = f0.value ? 'Please check your ' + lbl + ': it does not look complete.' : 'Please add your ' + lbl + ', so we can reach you.';
        err.hidden = false; f0.focus(); return;
      }
      if (!picked('day')) { err.textContent = 'Please choose a day for the call.'; err.hidden = false; daysEl.querySelector('input').focus(); return; }
      rlist.textContent = '';
      row('Side', SIDES[picked('side')]);
      row('About', val('topic'));
      if (val('date')) row('When it happened', new Date(val('date') + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
      row('Call', picked('how') + ', ' + picked('day') + ', ' + picked('slot'));
      row('With', whoSel.value ? whoSel.options[whoSel.selectedIndex].text : 'Whoever is free first');
      row('Name', val('name')); row('Phone', val('phone')); row('Email', val('email'));
      if (val('note')) row('Your note', val('note').length > 160 ? val('note').slice(0, 157) + '...' : val('note'));
      var close = !ans.hidden && /same working day/.test(ans.textContent);
      urgent.hidden = !close;
      if (close) urgent.innerHTML = 'Your time limit is close, so <b>we will call you today</b> as well as at the time you chose.';
      show(review);
    });
    $('#change').addEventListener('click', function () { show(form); form.elements.name.focus({ preventScroll: true }); });
    $('#confirm').addEventListener('click', function () {
      var who = whoSel.value ? whoSel.options[whoSel.selectedIndex].text.split(' ')[0] : 'A solicitor';
      $('#done-when').textContent = picked('day') + ', ' + picked('slot');
      $('#done-ref').textContent = 'LR-' + String(Date.now()).slice(-5);
      $('#done-day').textContent = picked('day').split(' ')[0];
      $('#done-call').textContent = who + ' ' + (picked('how') === 'Video' ? 'emails you a video link and joins' : 'calls ' + val('phone')) + ' some time from ' + picked('slot') + '.';
      show(done);
    });
    $('#again').addEventListener('click', function () { form.reset(); ans.hidden = true; show(form); form.elements.name.focus({ preventScroll: true }); });
  }

  // ---- insights: the Briefing by email (a sample: nothing is sent or stored)
  var news = $('#news');
  if (news) {
    var nOk = $('#news-ok'), nErr = $('#news-err');
    news.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = news.elements.email;
      nErr.hidden = true;
      if (!em.value.trim() || !em.checkValidity()) { nErr.textContent = em.value.trim() ? 'That email address does not look complete.' : 'Please add your email address.'; nErr.hidden = false; em.focus(); return; }
      var which = news.querySelector('input[name="nside"]:checked').value;
      nOk.textContent = 'Thank you. You would get ' + which + ' on the first Friday of each month, with a link to stop in every email. This is a sample site, so nothing was sent and your address was not kept.';
      nOk.hidden = false; news.querySelector('button').disabled = true; nOk.focus();
    });
  }

  // ---- contact: the card of distances draws the way on the plan
  var dist = $('#dist');
  if (dist) {
    var rows = $$('button', dist);
    var routes = {}, starts = {};
    $$('.plan .route').forEach(function (p) { var L = Math.ceil(p.getTotalLength()); p.style.setProperty('--len', L); routes[p.dataset.route] = p; });
    $$('.plan .start').forEach(function (c) { starts[c.dataset.start] = c; });
    var choose = function (btn) {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      rows.forEach(function (b) {
        var on = open && b === btn, id = b.dataset.route;
        b.setAttribute('aria-expanded', String(on));
        document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
        routes[id].classList.toggle('on', on);
        routes[id].classList.remove('peek');
        starts[id].classList.toggle('on', on);
      });
    };
    rows.forEach(function (b) {
      var id = b.dataset.route;
      b.addEventListener('click', function () { choose(b); });
      var peek = function (on) { if (!routes[id].classList.contains('on')) routes[id].classList.toggle('peek', on); };
      b.addEventListener('pointerenter', function () { peek(true); });
      b.addEventListener('pointerleave', function () { peek(false); });
      b.addEventListener('focus', function () { peek(true); });
      b.addEventListener('blur', function () { peek(false); });
    });
  }
})();
