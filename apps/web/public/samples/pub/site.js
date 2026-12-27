// The Lamplighter (sample): what every page shares. The phone menu, the weekly-email sign-up in the footer, and the
// listings filter on What's on. Nothing moves by itself, and nothing is sent anywhere.
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  function close() { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); btn.focus(); } });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  }

  // footer: the weekly email
  var go = document.getElementById('nlGo');
  if (go) go.addEventListener('click', function () {
    var inp = document.getElementById('nlEmail'), out = document.getElementById('nlStatus'), v = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { out.textContent = 'Add an email address, like you@example.com.'; out.className = 'nl-status bad'; inp.setAttribute('aria-invalid', 'true'); inp.focus(); return; }
    inp.setAttribute('aria-invalid', 'false');
    out.className = 'nl-status ok';
    out.textContent = 'Signed up (sample). A real pub would email ' + v + ' to confirm, then send the listings each Monday. This is a sample site: nothing was sent or kept.';
  });

  // What's on: show one kind of night
  var chips = [].slice.call(document.querySelectorAll('.filters .chip'));
  if (chips.length) {
    var out = document.getElementById('filterOut');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-f'), n = 0;
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        [].forEach.call(document.querySelectorAll('.wk'), function (wk) {
          var shown = 0;
          [].forEach.call(wk.querySelectorAll('.ev'), function (ev) { var on = f === 'all' || ev.getAttribute('data-type') === f; ev.hidden = !on; if (on) shown++; });
          wk.querySelector('.wk-none').hidden = shown > 0; n += shown;
        });
        out.textContent = f === 'all' ? 'Showing all ' + n + ' nights.' : 'Showing ' + n + ' ' + c.textContent.toLowerCase() + ' night' + (n === 1 ? '' : 's') + ' over the two weeks.';
      });
    });
  }
})();
