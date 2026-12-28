/* Kanghi & Kainchi (sample) — home: depth after the hair. Layers drift at different rates as you scroll.
   Scroll-linked only; with reduced motion nothing moves. Our own code. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var marq = document.querySelector('.marq');
  var titles = [].slice.call(document.querySelectorAll('.svc-t'));
  var quotes = [].slice.call(document.querySelectorAll('.vq blockquote'));
  var heads = [].slice.call(document.querySelectorAll('.fh, .bh'));
  var vh = window.innerHeight;
  function rel(el) { var r = el.getBoundingClientRect(); return (r.top + r.height / 2 - vh / 2) / vh; }
  function run() {
    vh = window.innerHeight;
    if (marq) {
      var r = marq.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) marq.style.transform = 'translate3d(' + (-8 + rel(marq) * 22).toFixed(2) + '%,0,0)';
    }
    titles.forEach(function (t, i) {
      var k = rel(t); if (k < -1.2 || k > 1.2) return;
      t.style.transform = 'translate3d(' + ((i % 2 ? 1 : -1) * k * 2.5).toFixed(2) + 'vw,0,0) scaleY(1.15)';
    });
    quotes.forEach(function (q, i) {
      var k = rel(q); if (k < -1.4 || k > 1.4) return;
      q.style.transform = 'translate3d(0,' + (k * (i === 0 ? -40 : 30 + i * 18)).toFixed(1) + 'px,0)';
    });
    heads.forEach(function (h) {
      var k = rel(h); if (k < -1.4 || k > 1.4) return;
      var s = 1 + Math.max(0, Math.min(1, 0.6 - k)) * 0.06;
      h.style.transform = 'scale(' + s.toFixed(4) + ',' + (1.18 * s).toFixed(4) + ')';
    });
  }
  var on = false;
  window.addEventListener('scroll', function () { if (!on) { on = true; requestAnimationFrame(function () { on = false; run(); }); } }, { passive: true });
  window.addEventListener('resize', run);
  run();
})();
