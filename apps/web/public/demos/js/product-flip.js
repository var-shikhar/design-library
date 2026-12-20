// 3D product flip: a drinks can built from CSS 3D faces turns slowly, and each scroll step flips it into the next flavour,
// with the label, the colours and the giant name changing together. Our own code and our own label art.
(function () {
  var FLAV = [
    { n: 'Lorem', s: 'Citrus & mint', bg: '#f6d33c', ink: '#1a1a12', lab: ['#ffe680', '#f2a900'], acc: '#e24a1b' },
    { n: 'Ipsum', s: 'Berry & hibiscus', bg: '#ff5f8f', ink: '#2a0714', lab: ['#ffd1e0', '#e3245e'], acc: '#3b0a1f' },
    { n: 'Dolor', s: 'Green tea & yuzu', bg: '#7fd36b', ink: '#0f2410', lab: ['#e2ffcf', '#2f9a3a'], acc: '#0f3d14' },
    { n: 'Sit', s: 'Cold brew & cacao', bg: '#c99067', ink: '#1e120a', lab: ['#f3dcc4', '#6b3b1d'], acc: '#1e120a' },
  ];
  var FACES = 36, can = document.getElementById('can'), wrap = document.getElementById('canwrap'), labels = [];
  function label(f) {
    var cv = document.createElement('canvas'), w = 1080, h = 420; cv.width = w; cv.height = h; var x = cv.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, f.lab[0]); gr.addColorStop(1, f.lab[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.22)'; for (var i = 0; i < 9; i++) { x.beginPath(); x.arc(i * 130 + 40, h * .78, 70 + (i % 3) * 20, 0, 7); x.fill(); }
    x.fillStyle = f.acc; x.font = '800 150px Syne, sans-serif'; x.textBaseline = 'middle'; x.fillText(f.n.toUpperCase(), 70, h * .42);
    x.font = '500 28px "Space Grotesk", monospace'; x.fillText(f.s.toUpperCase() + ' · 330 ML', 76, h * .72);
    x.fillText('SPARKLING · NO SUGAR', 640, h * .14);
    return cv.toDataURL('image/png');
  }
  function build() {
    can.innerHTML = '';
    var Wc = Math.min(innerWidth * .2, innerHeight * .22, 200), Hc = Wc * 1.85, R = Wc / 2, fw = 2 * Math.PI * R / FACES + .6;
    wrap.style.width = Wc + 'px'; wrap.style.height = Hc + 'px';
    for (var i = 0; i < FACES; i++) {
      var f = document.createElement('div'); f.className = 'face';
      f.style.cssText = 'width:' + fw + 'px;height:' + Hc * .86 + 'px;left:' + (Wc / 2 - fw / 2) + 'px;top:' + Hc * .07 + 'px;transform:rotateY(' + (i * 360 / FACES) + 'deg) translateZ(' + R + 'px);background-size:' + (fw * FACES) + 'px 100%;background-position:' + (-i * fw) + 'px 0';
      var shade = document.createElement('i'); shade.style.opacity = (.5 - .5 * Math.cos(i / FACES * Math.PI * 2 + .6)).toFixed(2); f.appendChild(shade);
      can.appendChild(f);
    }
    ['top', 'bot'].forEach(function (k) { var d = document.createElement('div'); d.className = 'lid ' + k; d.style.cssText = 'width:' + Wc + 'px;height:' + Wc + 'px;top:' + (k === 'top' ? Hc * .07 - Wc / 2 : Hc * .93 - Wc / 2) + 'px;transform:rotateX(90deg)'; can.appendChild(d); });
    setLabel(cur);
  }
  function setLabel(i) { [].forEach.call(can.querySelectorAll('.face'), function (f) { f.style.backgroundImage = 'url(' + labels[i] + ')'; }); }
  var cur = 0, spin = 0, flip = { x: 0, z: 0 }, busy = false;
  function go(i) {
    if (i === cur || busy) return; busy = true;
    var f = FLAV[i], dir = i > cur ? 1 : -1;
    gsap.to(flip, { x: flip.x + 360 * dir, duration: 1.1, ease: 'power3.inOut', onComplete: function () { busy = false; } });
    gsap.delayedCall(.45, function () { setLabel(i); });
    gsap.to(document.body, { backgroundColor: f.bg, color: f.ink, duration: .9, ease: 'power2.inOut' });
    var big = document.getElementById('big');
    gsap.to(big, { yPercent: -110 * dir, opacity: 0, duration: .45, ease: 'power2.in', onComplete: function () { big.textContent = f.n; document.getElementById('sub').textContent = f.s; gsap.fromTo(big, { yPercent: 110 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: 'power3.out' }); } });
    document.getElementById('idx').textContent = '0' + (i + 1) + ' / 0' + FLAV.length;
    cur = i;
  }
  var sc = DEMO.vscroll({ max: FLAV.length - .001, speed: .09, wheel: .0006 });
  function frame() {
    var i = Math.max(0, Math.min(FLAV.length - 1, Math.floor(sc.cur + .5)));
    if (i !== cur) go(i);
    var p = DEMO.pointer; spin += sc.v * 260;
    can.style.transform = 'rotateX(' + (flip.x + (p.sy / innerHeight - .5) * -14) + 'deg) rotateY(' + (spin + (p.sx / innerWidth - .5) * 40) + 'deg) rotateZ(' + (-8) + 'deg)';
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () {
    labels = FLAV.map(label); build(); addEventListener('resize', build);
    document.body.style.backgroundColor = FLAV[0].bg; requestAnimationFrame(frame);
  });
})();
