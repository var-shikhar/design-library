// Small shared helpers for this sample. Our own code. Nothing here moves by itself: the input clock only runs
// while the visitor moves, scrolls, touches or types, and eases to a stop a moment after.
window.S = (function () {
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var input = { last: -1e9, time: 0, rate: 0 };
  function touched() { input.last = performance.now(); }
  ['pointermove', 'pointerdown', 'wheel', 'scroll', 'touchstart', 'touchmove', 'keydown'].forEach(function (ev) {
    addEventListener(ev, touched, { passive: true });
  });
  var lastT = performance.now();
  (function tick(t) {
    var dt = Math.min(50, t - lastT); lastT = t;
    input.rate += ((t - input.last < 1200 ? 1 : 0) - input.rate) * 0.06;
    if (input.rate < 0.002) input.rate = 0;
    input.time += dt * input.rate;
    requestAnimationFrame(tick);
  })(lastT);
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  // How far the visitor has scrolled through a tall section: 0 when its top reaches the top of the screen,
  // 1 when its bottom reaches the bottom.
  function progress(el) {
    var r = el.getBoundingClientRect(), total = r.height - innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
  }
  // Calls cb once, the first time the element comes into view.
  function onceInView(el, cb, margin) {
    if (!('IntersectionObserver' in window)) { cb(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, { rootMargin: margin || '0px 0px -20% 0px' });
    io.observe(el);
  }
  function inView(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function fit(c, g) {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(c.clientWidth * dpr)); c.height = Math.max(1, Math.round(c.clientHeight * dpr));
    if (g) g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return dpr;
  }
  function fonts(list) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(list.map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  }
  return { reduce: reduce, input: input, clamp: clamp, progress: progress, onceInView: onceInView, inView: inView, fit: fit, fonts: fonts,
    time: function () { return input.time; } };
})();
