// record-wall: our own code for this Premium demo.
(function () {
  var arts = [
    ['linear-gradient(135deg,#ff5a36,#ffcf3c)', '#ff5a36', '#1a0f05', 'Lorem ipsum'],
    ['radial-gradient(circle at 70% 30%,#9db7ff,#2346d6 45%,#0a1240)', '#3d6bff', '#fff', 'Dolor sit'],
    ['repeating-linear-gradient(45deg,#121212 0 14px,#d4ff3a 14px 28px)', '#d4ff3a', '#121212', 'Amet consectetur'],
    ['conic-gradient(from 90deg at 30% 70%,#ffd1f4,#c86bff,#3b155a,#ffd1f4)', '#c86bff', '#fff', 'Adipiscing elit'],
    ['linear-gradient(180deg,#efe7da 0 50%,#1b1b1b 50%)', '#e04b2a', '#e04b2a', 'Sed do eiusmod'],
    ['radial-gradient(120% 90% at 50% 120%,#ff8a2a,#5a1400 50%,#0b0b0b)', '#ff8a2a', '#ffe7cc', 'Tempor incididunt'],
    ['linear-gradient(90deg,#0e3b3b 0 33%,#2fc4b2 33% 66%,#e9f7f3 66%)', '#2fc4b2', '#0e3b3b', 'Ut labore'],
    ['radial-gradient(circle at 30% 30%,#fff 0 8%,#ffc3a0 9% 30%,#ff6f61 31% 55%,#3b1d4a 56%)', '#ff6f61', '#fff', 'Dolore magna'],
  ];
  var g = document.getElementById('g');
  arts.forEach(function (a, i) {
    var it = document.createElement('div'); it.className = 'item'; it.tabIndex = 0; it.setAttribute('role', 'button'); it.setAttribute('aria-label', a[3]);
    it.innerHTML = '<div class="disc" style="--lab:' + a[1] + '"></div><div class="sleeve" style="--ink:' + a[2] + '"><div class="art" style="background:' + a[0] + '"></div><span class="n">LP ' + String(i + 1).padStart(2, '0') + '</span><span class="t">' + a[3] + '</span><div class="shine"></div></div>';
    g.appendChild(it);
  });
  var items = [].slice.call(g.children), active = null, spins = new Map();
  function open(it) {
    if (active === it) return; if (active) close(active); active = it;
    var disc = it.querySelector('.disc'), sleeve = it.querySelector('.sleeve');
    gsap.to(disc, { xPercent: 52, duration: .7, ease: 'expo.out' });
    spins.set(it, gsap.to(disc, { rotation: '+=360', duration: 1.8, ease: 'none', repeat: -1 }));
    gsap.to(sleeve, { z: 40, duration: .6, ease: 'expo.out' });
    gsap.to(it.querySelector('.shine'), { opacity: 1, duration: .4 });
    items.forEach(function (o) { if (o !== it) gsap.to(o, { opacity: .45, filter: 'saturate(.6)', duration: .5 }); });
    gsap.to(it, { opacity: 1, filter: 'saturate(1)', duration: .3 });
  }
  function close(it) {
    var disc = it.querySelector('.disc'), sleeve = it.querySelector('.sleeve'), s = spins.get(it);
    if (s) s.kill();
    gsap.to(disc, { xPercent: 0, rotation: 0, duration: .6, ease: 'power3.inOut' });
    gsap.to(sleeve, { z: 0, rotationX: 0, rotationY: 0, duration: .6, ease: 'power3.out' });
    gsap.to(it.querySelector('.shine'), { opacity: 0, duration: .3 });
  }
  function reset() { if (active) close(active); active = null; items.forEach(function (o) { gsap.to(o, { opacity: 1, filter: 'saturate(1)', duration: .5 }); }); }
  var user = false;
  items.forEach(function (it) {
    it.addEventListener('pointerenter', function () { user = true; open(it); });
    it.addEventListener('focus', function () { user = true; open(it); });
    it.addEventListener('pointermove', function (e) {
      var r = it.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      gsap.to(it.querySelector('.sleeve'), { rotationY: px * 18, rotationX: -py * 18, duration: .4, ease: 'power2.out' });
      gsap.to(it.querySelector('.shine'), { x: px * 60 + '%', duration: .4 });
    });
  });
  g.addEventListener('pointerleave', function () { reset(); user = false; });
  gsap.from(items, { y: 60, opacity: 0, rotationX: -25, duration: 1.1, ease: 'expo.out', stagger: .07 });
  // In a preview with nobody pointing, walk through the wall on its own.
  var k = 0;
  if (!DEMO.reduce) setInterval(function () { if (!user) open(items[(k++) % items.length]); }, 1900);
})();
