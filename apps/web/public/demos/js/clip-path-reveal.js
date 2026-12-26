// Clip-path reveal: three words frame a hairline window. Scrolling slides the words apart while the window's clip-path
// opens to full screen, revealing a living artwork and a second headline. Our own code: clip-path, canvas art, own scroll.
(function () {
  var win = document.getElementById('win'), art = document.getElementById('art'), g = art.getContext('2d'), W, H, dpr;
  var w1 = document.getElementById('w1'), w2 = document.getElementById('w2'), w3 = document.getElementById('w3'), inner = document.getElementById('inner');
  var sc = DEMO.vscroll({ max: 1, speed: .14, wheel: .0009 });
  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function paint(t) {
    // flowing ribbons on a deep violet field
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b0820'); bg.addColorStop(1, '#1b1148'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (var k = 0; k < 7; k++) {
      g.beginPath();
      for (var x = -40; x <= W + 40; x += 18) {
        var y = H * (.2 + k * .1) + Math.sin(x * .004 + t * .0006 + k) * H * .12 + Math.sin(x * .011 - t * .0009 + k * 2) * H * .04;
        x === -40 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      var gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(140,110,255,0)'); gr.addColorStop(.5, 'rgba(' + (150 + k * 12) + ',' + (120 + k * 8) + ',255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = 18 + k * 6; g.globalCompositeOperation = 'lighter'; g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  }
  function frame(t) {
    var p = Math.max(0, Math.min(1, sc.cur)), e = ease(p);
    // the window: starts as a hairline of the artwork between the words (the clip edge is the line, no divider
    // object), and opens to full screen. Width in px so it starts at exactly 1.5px on any screen.
    var wpx = 1.5 + e * (W - 1.5), ix = (W - wpx) / 2, iy = 18 * (1 - e), rad = Math.min(18, wpx / 2) * (1 - e);
    win.style.clipPath = 'inset(' + iy + '% ' + ix.toFixed(2) + 'px ' + iy + '% ' + ix.toFixed(2) + 'px round ' + rad.toFixed(2) + 'px)';
    var spread = e * W * .6;
    w1.style.transform = 'translate(' + (-spread) + 'px,' + (-e * 40) + 'px)'; w2.style.transform = 'translate(' + spread + 'px,0)'; w3.style.transform = 'translate(' + (-spread * .8) + 'px,' + (e * 40) + 'px)';
    [w1, w2, w3].forEach(function (w) { w.style.opacity = (1 - e * 1.1).toFixed(3); });
    inner.style.opacity = Math.max(0, (p - .7) / .3).toFixed(3); inner.style.transform = 'translateY(' + (1 - Math.max(0, (p - .7) / .3)) * 30 + 'px)';
    paint(DEMO.time());
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(art, g); }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
