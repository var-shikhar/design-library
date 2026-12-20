// walkthrough-zoom: our own code for this Premium demo.
(function () {
  gsap.registerPlugin(ScrollTrigger);
  var rooms = [
    { n: 'Lorem', s: 'The entrance', wall: ['#eadbc6', '#cdb596'], floor: ['#7a5636', '#4b311c'], ceil: '#f3e8da', back: '#e2cfb4', art: ['#f4c27a', '#b24a20'], light: 'rgba(255,214,150,' },
    { n: 'Ipsum', s: 'The kitchen', wall: ['#d6e5dc', '#93b3a1'], floor: ['#8a7660', '#5a4b3b'], ceil: '#eef3ef', back: '#c9ddd1', art: ['#9fb3ff', '#1f2f6e'], light: 'rgba(230,245,255,' },
    { n: 'Dolor', s: 'The library', wall: ['#5f403d', '#382422'], floor: ['#3d2b26', '#1d1311'], ceil: '#2b201e', back: '#4d3330', art: ['#ffe2b0', '#7a3b1c'], light: 'rgba(255,190,120,' },
    { n: 'Sit amet', s: 'The garden room', wall: ['#f0e7da', '#d6c4a9'], floor: ['#93836b', '#655844'], ceil: '#f7f2ea', back: '#e9dcc7', art: ['#ffd36b', '#ff7aa2'], light: 'rgba(255,240,200,' },
  ];
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, imgs = [];
  // Paint one room in one-point perspective. Its doorway is exactly the middle quarter of the frame,
  // so the next room drawn at a quarter size fits it, and zooming four times lands in the next room.
  function paint(r) {
    var cv = document.createElement('canvas'), d = Math.min(devicePixelRatio || 1, 2); cv.width = W * d * 1.5; cv.height = H * d * 1.5;
    var x = cv.getContext('2d'), w = cv.width, h = cv.height;
    var bx0 = w * .3, by0 = h * .27, bx1 = w * .7, by1 = h * .71, dx0 = w * .375, dy0 = h * .375, dx1 = w * .625, dy1 = h * .625;
    function poly(pts, fill) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); x.fillStyle = fill; x.fill(); }
    function lg(x0, y0, x1, y1, a, b) { var q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
    poly([0, 0, w, 0, bx1, by0, bx0, by0], lg(0, 0, 0, by0, r.ceil, r.wall[0]));
    poly([0, h, w, h, bx1, by1, bx0, by1], lg(0, h, 0, by1, r.floor[1], r.floor[0]));
    poly([0, 0, bx0, by0, bx0, by1, 0, h], lg(0, 0, bx0, 0, r.wall[1], r.wall[0]));
    poly([w, 0, bx1, by0, bx1, by1, w, h], lg(w, 0, bx1, 0, r.wall[1], r.wall[0]));
    poly([bx0, by0, bx1, by0, bx1, by1, bx0, by1], r.back);
    x.save(); x.beginPath(); x.moveTo(0, h); x.lineTo(w, h); x.lineTo(bx1, by1); x.lineTo(bx0, by1); x.closePath(); x.clip();
    x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = w * .0015;
    for (var i = -10; i <= 10; i++) { x.beginPath(); x.moveTo(w / 2 + i * w * .09, h); x.lineTo(w / 2 + i * w * .018, by1); x.stroke(); }
    x.restore();
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = w * .004;
    x.beginPath(); x.moveTo(0, h * .93); x.lineTo(bx0, by1 - h * .015); x.moveTo(w, h * .93); x.lineTo(bx1, by1 - h * .015); x.stroke();
    poly([w * .06, h * .17, w * .2, h * .28, w * .2, h * .56, w * .06, h * .62], lg(0, h * .2, 0, h * .6, '#a9cdff', '#ffd0a0'));
    x.strokeStyle = r.wall[1]; x.lineWidth = w * .008; x.beginPath(); x.moveTo(w * .06, h * .17); x.lineTo(w * .2, h * .28); x.lineTo(w * .2, h * .56); x.lineTo(w * .06, h * .62); x.closePath(); x.stroke();
    var glow = x.createRadialGradient(w * .14, h * .42, 0, w * .14, h * .42, w * .35); glow.addColorStop(0, r.light + '.35)'); glow.addColorStop(1, r.light + '0)'); x.fillStyle = glow; x.fillRect(0, 0, w, h);
    poly([w * .8, h * .3, w * .9, h * .24, w * .9, h * .56, w * .8, h * .54], '#f5ede2');
    poly([w * .81, h * .315, w * .89, h * .265, w * .89, h * .54, w * .81, h * .525], lg(w * .81, h * .3, w * .89, h * .54, r.art[0], r.art[1]));
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = w * .001; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h * .17); x.stroke();
    var lamp = x.createRadialGradient(w / 2, h * .19, 0, w / 2, h * .19, w * .22); lamp.addColorStop(0, r.light + '.95)'); lamp.addColorStop(.08, r.light + '.55)'); lamp.addColorStop(1, r.light + '0)');
    x.fillStyle = lamp; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(dx0 - w * .006, dy0 - h * .006, dx1 - dx0 + w * .012, dy1 - dy0 + h * .012);
    x.fillStyle = '#111'; x.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0);
    x.font = (h * .03) + 'px "Instrument Serif", serif'; x.fillStyle = 'rgba(0,0,0,.45)'; x.textAlign = 'center'; x.fillText(r.s.toUpperCase(), w / 2, by0 + (dy0 - by0) * .55);
    return cv;
  }
  var cam = { p: 0 }, titleEl = document.getElementById('title'), num = document.getElementById('num'), bar = document.getElementById('bar'), last = -1;
  function draw() {
    if (!imgs.length) return;
    var k = Math.floor(cam.p), f = cam.p - k, s = Math.pow(4, f);
    g.clearRect(0, 0, W, H);
    for (var j = 0; j < 3; j++) {
      var sc = s / Math.pow(4, j), img = imgs[(k + j) % imgs.length];
      g.drawImage(img, W / 2 - W * sc / 2, H / 2 - H * sc / 2, W * sc, H * sc);
    }
    var idx = Math.round(cam.p) % rooms.length;
    if (idx !== last) {
      last = idx; num.textContent = String(idx + 1).padStart(2, '0') + ' / 04';
      titleEl.innerHTML = rooms[idx].n + '<small>' + rooms[idx].s + ' · Lorem House</small>';
      gsap.fromTo(titleEl, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' });
    }
    bar.style.width = ((cam.p % rooms.length) / rooms.length * 100) + '%';
  }
  function build() { DEMO.fitCanvas(c, g); W = c.clientWidth; H = c.clientHeight; imgs = rooms.map(paint); draw(); }
  document.fonts.load('40px "Instrument Serif"').then(build);
  addEventListener('resize', build);
  var lenis = new Lenis({ lerp: .08 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
  var scrolled = false;
  gsap.to(cam, { p: rooms.length, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#track', start: 'top top', end: 'bottom bottom', scrub: 1.2, onUpdate: function (st) { if (st.progress > 0) scrolled = true; } } });
  // With nobody scrolling (for example in a small preview), walk on our own: a step, a pause, the next step.
  if (!DEMO.reduce) {
    var auto = gsap.timeline({ repeat: -1, onRepeat: function () { cam.p = 0; } });
    for (var i = 0; i < rooms.length; i++) auto.to(cam, { p: i + 1, duration: 2.4, ease: 'power2.inOut', onUpdate: function () { if (!scrolled) draw(); } }).to({}, { duration: 1 });
    addEventListener('wheel', function () { scrolled = true; auto.pause(); }, { passive: true });
    addEventListener('touchstart', function () { scrolled = true; auto.pause(); }, { passive: true });
  }
})();
