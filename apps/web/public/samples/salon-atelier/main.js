// Oriel (sample): what every page shares. The phone menu, and the portraits drawn into any canvas that names a
// stylist or a colour-book look (data-portrait="stylist:ines" or "look:honey"). Nothing moves by itself.
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; btn.focus(); }
    });
  }

  function lookFor(ref) {
    var p = (ref || '').split(':'), D = window.ORIEL;
    if (!D) return null;
    if (p[0] === 'stylist') { var s = D.stylist(p[1]); return s && s.look; }
    if (p[0] === 'look') { for (var i = 0; i < D.LOOKS.length; i++) if (D.LOOKS[i].id === p[1]) return D.LOOKS[i].look; }
    return null;
  }
  var canvases = [].slice.call(document.querySelectorAll('canvas[data-portrait]'));
  function drawAll() { canvases.forEach(function (c) { var L = lookFor(c.getAttribute('data-portrait')); if (L && window.ORIEL_ART) window.ORIEL_ART.draw(c, L); }); }
  if (canvases.length) {
    drawAll();
    var lastW = window.innerWidth, t = 0;
    window.addEventListener('resize', function () { if (window.innerWidth === lastW) return; lastW = window.innerWidth; clearTimeout(t); t = setTimeout(drawAll, 150); });
  }
})();
