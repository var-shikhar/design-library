// Fennick Corner (sample): the small scripts every page shares. Nothing here moves by itself: the menu button,
// the menu filter, the catering estimate and the form only answer a click, a tap or a key. Opening hours and the
// next bake are read once from the visitor's clock when the page loads.
(function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---- phone menu
  var btn = document.querySelector('.menu-btn'), nav = $('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; btn.focus(); }
    });
  }

  // ---- opening hours: today's row, the header chip and the home page's "today" facts
  var HOURS = { 0: [8.5, 15], 1: [7, 17], 2: [7, 17], 3: [7, 17], 4: [7, 17], 5: [7, 17], 6: [8, 17] };
  function fmt(h) { var m = Math.round((h % 1) * 60); return Math.floor(h) + ':' + (m < 10 ? '0' : '') + m; }
  var now = new Date(), day = now.getDay(), hr = now.getHours() + now.getMinutes() / 60, today = HOURS[day];
  var isOpen = hr >= today[0] && hr < today[1];
  [].forEach.call(document.querySelectorAll('.js-open'), function (chip) {
    var s = chip.querySelector('span');
    if (isOpen) { chip.classList.add('is-open'); s.textContent = 'Open now · until ' + fmt(today[1]); }
    else if (hr < today[0]) s.textContent = 'Closed · opens at ' + fmt(today[0]);
    else s.textContent = 'Closed · opens ' + fmt(HOURS[(day + 1) % 7][0]) + ' tomorrow';
  });
  [].forEach.call(document.querySelectorAll('.hours tr'), function (tr) { if (+tr.getAttribute('data-d') === day) tr.classList.add('is-today'); });
  var th = $('today-hours');
  if (th) th.textContent = (isOpen ? 'Open now, until ' : 'Open ') + (isOpen ? fmt(today[1]) : fmt(today[0]) + '–' + fmt(today[1]));

  // next out of the oven (home): the first bake later than now, today
  var oven = $('oven'), nb = $('next-bake');
  if (oven && nb) {
    var next = null;
    [].forEach.call(oven.querySelectorAll('li'), function (li) {
      var t = li.getAttribute('data-t').split(':'), h = +t[0] + (+t[1]) / 60;
      if (!next && h > hr && h < today[1]) next = { li: li, h: h };
    });
    if (next) {
      next.li.classList.add('is-next');
      var tag = document.createElement('span'); tag.className = 'now'; tag.textContent = 'Next out'; next.li.appendChild(tag);
      nb.textContent = next.li.querySelector('h3').textContent + ', ' + fmt(next.h);
    } else nb.textContent = 'Sourdough & croissants, ' + fmt(Math.max(7, HOURS[(day + 1) % 7][0])) + ' tomorrow';
  }

  // ---- menu: dietary filter (dims what does not fit) and the section index
  var menu = $('menu');
  if (menu) {
    var items = [].slice.call(menu.querySelectorAll('.item')), chips = [].slice.call(document.querySelectorAll('.filter .chip')), result = $('result');
    var NAMES = { vg: 'vegan', gf: 'gluten-free', nn: 'nut-free' };
    function fits(it, f) {
      var t = ' ' + it.getAttribute('data-tags') + ' ';
      if (f === 'vg') return t.indexOf(' vg ') >= 0 || t.indexOf(' oat ') >= 0;
      if (f === 'gf') return t.indexOf(' gf ') >= 0;
      if (f === 'nn') return t.indexOf(' n ') < 0;
      return true;
    }
    function apply() {
      var on = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.getAttribute('data-f'); });
      var n = 0;
      items.forEach(function (it) { var ok = on.every(function (f) { return fits(it, f); }); it.classList.toggle('off', !ok); if (ok) n++; });
      if (!on.length) result.innerHTML = 'All <b>' + items.length + '</b> things on the menu.';
      else {
        var words = on.map(function (f) { return NAMES[f]; });
        var list = words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0];
        result.innerHTML = '<b>' + n + '</b> of ' + items.length + ' things are ' + list + '.' + (on.indexOf('vg') >= 0 ? ' Milk drinks count with oat milk.' : '');
      }
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); apply(); }); });
    apply();
    // mark the section being read in the side index
    var links = [].slice.call(document.querySelectorAll('.menu-index a'));
    if (links.length && 'IntersectionObserver' in window) {
      var seen = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
        var first = links.filter(function (a) { return seen[a.getAttribute('href').slice(1)]; })[0];
        if (first) links.forEach(function (a) { a.setAttribute('aria-current', a === first ? 'true' : 'false'); });
      }, { rootMargin: '-30% 0px -55% 0px' });
      links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
    }
  }

  // ---- catering: kind chips, people stepper, a live estimate, and a send that checks the two fields it needs
  var form = $('enq');
  if (form) {
    var kind = 'boxes', ppl = 12, kinds = [].slice.call(document.querySelectorAll('#kind .chip'));
    var out = $('ppl'), est = $('estimate');
    function money(v) { return '£' + (v % 1 ? v.toFixed(2) : v); }
    function estimate() {
      var p = '<b>' + ppl + (ppl === 1 ? ' person' : ' people') + '</b>', t;
      if (kind === 'boxes') {
        if (ppl <= 6) t = 'For ' + p + ', the Small meeting box is <b>£48</b>, delivered free within two miles.';
        else if (ppl <= 12) t = 'For ' + p + ', the Team breakfast box is <b>£92</b>, delivered free within two miles.';
        else if (ppl <= 20) t = 'For ' + p + ', the All hands box is <b>£150</b>, delivered free within two miles.';
        else t = 'For ' + p + ', about <b>' + money(Math.round(ppl * 7.5)) + '</b> at £7.50 a head; we will mix boxes to fit.';
      } else if (kind === 'coffee') {
        var f = Math.ceil(ppl / 10);
        t = 'For ' + p + ', ' + f + (f === 1 ? ' flask' : ' flasks') + ' of filter coffee with milk, oat milk and cups: <b>' + money(f * 22) + '</b>.';
      } else if (kind === 'class') {
        if (ppl < 4) t = 'For ' + p + ', book places on one of the dates above, <b>£25 to £45</b> each; private group classes start at four people.';
        else if (ppl > 10) t = 'For ' + p + ', we split the group over two evenings: <b>' + money(ppl * 25) + '</b> in all, at £25 each.';
        else t = 'For ' + p + ', a private home-brewing class is <b>' + money(ppl * 25) + '</b>, with a bag of beans each.';
      } else {
        if (ppl > 30) t = 'The café holds 30 standing, so ' + p + ' is too many for the room; we can suggest a hall nearby.';
        else t = 'For ' + p + ', three hours with coffee, bakes and a small savoury menu: about <b>' + money(250 + ppl * 12) + '</b>.';
      }
      est.innerHTML = t;
    }
    kinds.forEach(function (c, i) {
      c.addEventListener('click', function () { pickKind(i); });
      c.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return; e.preventDefault(); var n = (i + d + kinds.length) % kinds.length; pickKind(n); kinds[n].focus();
      });
    });
    function pickKind(i) {
      kind = kinds[i].getAttribute('data-k');
      kinds.forEach(function (x, k) { x.setAttribute('aria-checked', k === i ? 'true' : 'false'); x.tabIndex = k === i ? 0 : -1; });
      estimate();
    }
    pickKind(0);
    var whenEl = $('when'), t0 = new Date(); whenEl.min = t0.getFullYear() + '-' + String(t0.getMonth() + 1).padStart(2, '0') + '-' + String(t0.getDate()).padStart(2, '0');
    // "Book a place" on a class (or "Ask about a date" for hire) fills the form and moves to it
    [].forEach.call(document.querySelectorAll('.ev-book'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-kind'), i = kinds.map(function (x) { return x.getAttribute('data-k'); }).indexOf(k);
        if (i >= 0) pickKind(i);
        if (k === 'class') setPpl(1);
        if (b.getAttribute('data-date')) { $('when').value = b.getAttribute('data-date'); $('when-err').textContent = ''; $('when').removeAttribute('aria-invalid'); }
        var n = $('notes'); n.value = 'About: ' + b.getAttribute('data-what') + (n.value && n.value.indexOf('About: ') !== 0 ? '\n' + n.value : '');
        $('ask').scrollIntoView({ block: 'start' }); $('name').focus({ preventScroll: true });
      });
    });
    function setPpl(v) { ppl = Math.max(1, Math.min(60, v)); out.textContent = ppl; estimate(); }
    $('ppl-minus').addEventListener('click', function () { setPpl(ppl - (ppl > 20 ? 5 : 1)); });
    $('ppl-plus').addEventListener('click', function () { setPpl(ppl + (ppl >= 20 ? 5 : 1)); });

    var sent = $('sent');
    function check() {
      var ok = true, nm = $('name'), em = $('email');
      $('name-err').textContent = ''; $('email-err').textContent = '';
      nm.removeAttribute('aria-invalid'); em.removeAttribute('aria-invalid');
      if (!nm.value.trim()) { $('name-err').textContent = 'Please add your name.'; nm.setAttribute('aria-invalid', 'true'); ok = false; }
      if (!/^\S+@\S+\.\S+$/.test(em.value.trim())) { $('email-err').textContent = 'Please add an email we can reply to.'; em.setAttribute('aria-invalid', 'true'); ok = false; }
      var wh = $('when'); $('when-err').textContent = ''; wh.removeAttribute('aria-invalid');
      if (!wh.value) { $('when-err').textContent = 'Please pick a day; a rough date is fine.'; wh.setAttribute('aria-invalid', 'true'); ok = false; }
      else if (wh.value < wh.min) { $('when-err').textContent = 'Please pick a day from today on.'; wh.setAttribute('aria-invalid', 'true'); ok = false; }
      if (!ok) [nm, em, wh].filter(function (f) { return f.getAttribute('aria-invalid'); })[0].focus();
      return ok;
    }
    function send() {
      if (!check()) return;
      var label = kinds.filter(function (x) { return x.getAttribute('aria-checked') === 'true'; })[0].textContent;
      var day = new Date($('when').value + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      sent.hidden = false;
      sent.textContent = 'Thank you, ' + $('name').value.trim().split(' ')[0] + '. Your request (' + label.toLowerCase() + ', ' + ppl + (ppl === 1 ? ' person, ' : ' people, ') + day + ') would now go to Ines, who replies within one working day with a price. This is a sample site, so nothing was sent.';
      sent.setAttribute('tabindex', '-1'); sent.focus();
    }
    $('send').addEventListener('click', send);
    form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); send(); } });
  }

  // ---- contact form (visit): checks three fields, then says what would happen
  var cs = $('c-send');
  if (cs) cs.addEventListener('click', function () {
    var f = { 'c-name': $('c-name'), 'c-email': $('c-email'), 'c-msg': $('c-msg') }, bad = null;
    var msgs = { 'c-name': f['c-name'].value.trim() ? '' : 'Please add your name.', 'c-email': /^\S+@\S+\.\S+$/.test(f['c-email'].value.trim()) ? '' : 'Please add an email we can reply to.', 'c-msg': f['c-msg'].value.trim() ? '' : 'Please write a message.' };
    Object.keys(f).forEach(function (k) { $(k + '-err').textContent = msgs[k]; if (msgs[k]) { f[k].setAttribute('aria-invalid', 'true'); bad = bad || f[k]; } else f[k].removeAttribute('aria-invalid'); });
    if (bad) { bad.focus(); return; }
    var out = $('c-sent'); out.hidden = false; out.setAttribute('tabindex', '-1');
    out.textContent = 'Thank you, ' + f['c-name'].value.trim().split(' ')[0] + '. Your message (' + $('c-topic').value.toLowerCase() + ') would now reach Ines, who answers within one working day. This is a sample site, so nothing was sent.';
    out.focus();
  });
})();
