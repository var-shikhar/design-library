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
        if (ppl < 4) t = 'Group classes start at four people; for ' + p + ', join one of the dates above at <b>£25</b> each.';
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
      if (!ok) (nm.getAttribute('aria-invalid') ? nm : em).focus();
      return ok;
    }
    function send() {
      if (!check()) return;
      var label = kinds.filter(function (x) { return x.getAttribute('aria-checked') === 'true'; })[0].textContent;
      sent.hidden = false;
      sent.textContent = 'Thank you, ' + $('name').value.trim().split(' ')[0] + '. Your request (' + label.toLowerCase() + ', ' + ppl + ' people) would now go to Ines, who replies within one working day. This is a sample site, so nothing was sent.';
      sent.setAttribute('tabindex', '-1'); sent.focus();
    }
    $('send').addEventListener('click', send);
    form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); send(); } });
  }
})();
