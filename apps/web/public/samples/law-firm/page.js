// Marsh & Okoro (sample site): the menu for the plain reading pages (privacy, terms, not found). Nothing moves.
(function () {
  var nav = document.getElementById('nav'), menuBtn = document.querySelector('.menu-btn');
  if (!nav || !menuBtn) return;
  function close() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; }
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); menuBtn.focus(); } });
})();
