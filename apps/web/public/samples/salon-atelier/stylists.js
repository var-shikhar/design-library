// Oriel (sample): "Good with" filter on the stylists page. A plain section on purpose: choose what you'd like and
// the stylists who do it best stay in full colour while the rest step back; their matching tags are marked.
// Answers clicks only.
(function () {
  var chips = [].slice.call(document.querySelectorAll('.filter .chip')), people = [].slice.call(document.querySelectorAll('.person')), out = document.getElementById('filterOut');
  function apply() {
    var on = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; });
    var want = []; on.forEach(function (c) { want = want.concat(c.getAttribute('data-f').split('|')); });
    var names = [];
    people.forEach(function (p) {
      var tags = p.getAttribute('data-tags').split('|');
      var hit = !on.length || on.every(function (c) { var w = c.getAttribute('data-f').split('|'); return tags.some(function (t) { return w.indexOf(t) >= 0; }); });
      p.classList.toggle('dim', !hit);
      p.querySelector('.go a').tabIndex = hit ? 0 : -1;
      [].forEach.call(p.querySelectorAll('.tag'), function (t) { t.classList.toggle('hit', hit && want.indexOf(t.textContent) >= 0); });
      if (hit) names.push(p.querySelector('h2').textContent);
    });
    out.textContent = !on.length ? 'All seven stylists are shown.' : names.length ? 'Best for ' + on.map(function (c) { return c.textContent.toLowerCase(); }).join(' and ') + ': ' + names.join(', ') + '.' : 'Nobody does all of those together. Try one at a time, or call us.';
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); apply(); }); });
})();
