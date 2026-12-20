// Staircase strips: a hero picture seen through rounded vertical strips. Scrolling shears each strip's lower
// segments sideways into a staircase, then closes the gaps until the full picture shows. Scroll back to undo.
// Our own code and our own painted scene; nothing moves until you scroll.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr, art, artW, artH;
  var COLS = 11, ROWS = 4;
  var sc = DEMO.vscroll({ max: 1, wheel: .0007, ease: .09 });
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  // Paint the scene once: a night stage with coloured smoke, a beam of light, a crowd and two jumping figures.
  function paint() {
    artW = Math.round(W * dpr); artH = Math.round(H * dpr);
    art = document.createElement('canvas'); art.width = artW; art.height = artH;
    var a = art.getContext('2d'), w = artW, h = artH;
    var sky = a.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#06121c'); sky.addColorStop(.6, '#0b2333'); sky.addColorStop(1, '#030507');
    a.fillStyle = sky; a.fillRect(0, 0, w, h);
    // smoke plumes
    var smoke = [DEMO.col ? DEMO.col('acc', '#7fe3f0') : '#7fe3f0', '#c8f6ff', '#5ec8e5'];
    for (var i = 0; i < 70; i++) {
      var x = w * (rnd(i) * 1.2 - .1), y = h * (.05 + rnd(i + 9) * .65), r = Math.min(w, h) * (.06 + rnd(i + 3) * .16);
      var gr = a.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, smoke[i % 3] + 'cc'); gr.addColorStop(1, smoke[i % 3] + '00');
      a.fillStyle = gr; a.beginPath(); a.arc(x, y, r, 0, 7); a.fill();
    }
    // a warm beam
    a.globalCompositeOperation = 'lighter';
    var bm = a.createLinearGradient(w * .5, 0, w * .62, h); bm.addColorStop(0, 'rgba(255,190,120,.0)'); bm.addColorStop(.5, 'rgba(255,170,90,.18)'); bm.addColorStop(1, 'rgba(255,120,60,0)');
    a.fillStyle = bm; a.beginPath(); a.moveTo(w * .46, 0); a.lineTo(w * .54, 0); a.lineTo(w * .8, h); a.lineTo(w * .3, h); a.fill();
    a.globalCompositeOperation = 'source-over';
    // stage lights: coloured beams fanning down from a truss, crossing in the haze
    a.globalCompositeOperation = 'lighter';
    var beams = [[.18, '255,120,70', -.18], [.34, '255,70,160', .12], [.66, '120,220,255', -.1], [.82, '255,190,90', .2], [.5, '255,255,255', 0]];
    beams.forEach(function (b, i) {
      var x = w * b[0], spread = w * .09, tilt = b[2] * w, lg = a.createLinearGradient(x, 0, x + tilt, h * .9);
      lg.addColorStop(0, 'rgba(' + b[1] + ',.55)'); lg.addColorStop(.55, 'rgba(' + b[1] + ',.14)'); lg.addColorStop(1, 'rgba(' + b[1] + ',0)');
      a.fillStyle = lg; a.beginPath(); a.moveTo(x - 6, h * .04); a.lineTo(x + 6, h * .04); a.lineTo(x + tilt + spread, h * .95); a.lineTo(x + tilt - spread, h * .95); a.fill();
      var lamp = a.createRadialGradient(x, h * .045, 0, x, h * .045, w * .025); lamp.addColorStop(0, 'rgba(255,255,255,.95)'); lamp.addColorStop(1, 'rgba(' + b[1] + ',0)');
      a.fillStyle = lamp; a.beginPath(); a.arc(x, h * .045, w * .025, 0, 7); a.fill();
    });
    a.globalCompositeOperation = 'source-over';
    a.fillStyle = 'rgba(4,8,12,.9)'; a.fillRect(0, h * .03, w, h * .012);
    // crowd: hands and heads along the bottom
    for (var k = 0; k < 160; k++) {
      var cx = rnd(k + 40) * w, cy = h * (.86 + rnd(k + 70) * .12), cr = Math.min(w, h) * (.012 + rnd(k) * .012);
      a.fillStyle = 'rgba(8,14,20,.92)'; a.beginPath(); a.arc(cx, cy, cr, 0, 7); a.fill();
      if (rnd(k + 5) > .55) { a.fillRect(cx - cr * .25, cy - cr * 4, cr * .5, cr * 3.2); a.beginPath(); a.arc(cx, cy - cr * 4, cr * .55, 0, 7); a.fill(); }
    }
    // grain
    var id = a.getImageData(0, 0, w, h), d = id.data;
    for (var p = 0; p < d.length; p += 4) { var n = (Math.random() - .5) * 18; d[p] += n; d[p + 1] += n; d[p + 2] += n; }
    a.putImageData(id, 0, 0);
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smooth(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
  var last = -1;
  function frame() {
    var p = Math.max(0, Math.min(1, sc.cur));
    if (Math.abs(p - last) > 1e-4) { draw(p); last = p; }
    requestAnimationFrame(frame);
  }
  function draw(p) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    var top = H * .085, head = document.querySelector('h1').getBoundingClientRect(), bottom = head.top - H * .02;
    var side = Math.max(14, W * .0125), area = W - side * 2, pitch = area / COLS;
    var close = smooth(.62, 1, p), shear = Math.sin(Math.min(1, p / .62) * Math.PI / 2) * (1 - close);
    var gap = pitch * .36 * (1 - close), colW = pitch - gap, rad = Math.min(12, colW * .12) * (1 - close * .9);
    var hTop = (bottom - top) * .46, segH = (bottom - top - hTop) / ROWS;
    g.save(); g.scale(dpr, dpr);
    g.beginPath();
    for (var i = 0; i < COLS; i++) {
      var x = side + i * pitch + gap / 2;
      g.roundRect(x, top, colW, hTop + 1, [rad, rad, close > .98 ? rad : 0, close > .98 ? rad : 0]);
      for (var r = 0; r < ROWS; r++) {
        // each row below steps one notch further sideways: a staircase that grows with the scroll
        var off = shear * pitch * .5 * (r + 1) / ROWS;
        var y = top + hTop + r * segH;
        g.roundRect(x + off, y - .5, colW, segH + 1, r === ROWS - 1 ? [0, 0, rad, rad] : 0);
      }
    }
    g.restore();
    g.save(); g.clip();
    // the picture drifts up a touch as it opens, so it reads as one image behind the strips
    var zoom = 1.08 - .08 * ease(p), ox = (artW - artW * zoom) / 2, oy = (artH - artH * zoom) / 2 - p * H * dpr * .03;
    g.drawImage(art, ox, oy, artW * zoom, artH * zoom);
    g.restore();
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c); paint(); last = -1; }
  addEventListener('resize', resize);
  DEMO.fonts().then(function () { resize(); requestAnimationFrame(frame); });
})();
