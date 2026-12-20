// floral-scramble: our own code for this Premium demo.
(function () {
  // Each word flickers through flower glyphs and stray letters, then lands letter by letter.
  var GL = '✿❀✾❁✽❃✻❋✺'.split(''), AZ = 'abcdefghijklmnopqrstuvwxyz';
  function scramble(el, dur) {
    var target = el.dataset.t, start = performance.now(), total = dur || 1100;
    el._t && cancelAnimationFrame(el._t);
    (function step(now) {
      var p = Math.min(1, (now - start) / total), out = '';
      for (var i = 0; i < target.length; i++) {
        var ch = target[i], land = (i + 1) / target.length;
        if (ch === ' ' || ch === ',' || p >= land) out += ch;
        else if (p > land - 0.35) out += '<span class="g">' + GL[(Math.random() * GL.length) | 0] + '</span>';
        else out += AZ[(Math.random() * 26) | 0];
      }
      el.innerHTML = out;
      if (p < 1) el._t = requestAnimationFrame(step);
    })(start);
  }
  var words = [].slice.call(document.querySelectorAll('h1 .w'));
  if (!DEMO.reduce) {
    words.forEach(function (w, i) { setTimeout(function () { scramble(w, 1400); }, 250 + i * 260); w.addEventListener('pointerenter', function () { scramble(w, 900); }); });
    gsap.from('.meta', { opacity: 0, y: 20, duration: 1.2, delay: 1.2, ease: 'expo.out' });
  }

  // Petals drift down and swirl around the pointer.
  var c = document.getElementById('petals'), g = c.getContext('2d'), P = DEMO.pointer, W, H, petals = [];
  function resize() { DEMO.fitCanvas(c, g); W = c.clientWidth; H = c.clientHeight; }
  resize(); addEventListener('resize', resize);
  var cols = ['#f3b5c8', '#e98aa8', '#f7d6c4', '#d9a6e8', '#fbe3ea'];
  for (var i = 0; i < (innerWidth < 700 ? 26 : 54); i++) petals.push({ x: Math.random() * W, y: Math.random() * H, r: 6 + Math.random() * 14, a: Math.random() * 6.28, s: .3 + Math.random() * .7, c: cols[i % cols.length], vx: 0, vy: 0 });
  function petal(p) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.globalAlpha = .75;
    g.beginPath(); g.moveTo(0, -p.r); g.bezierCurveTo(p.r * .9, -p.r * .6, p.r * .7, p.r * .7, 0, p.r); g.bezierCurveTo(-p.r * .7, p.r * .7, -p.r * .9, -p.r * .6, 0, -p.r); g.fill();
    g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-p.r * .15, -p.r * .25, p.r * .12, p.r * .45, .3, 0, 6.28); g.fill(); g.restore();
  }
  function frame(t) {
    g.clearRect(0, 0, W, H);
    // Petals fall and swirl only while someone moves the pointer, then settle in place.
    var k = DEMO.input.rate, tt = DEMO.time();
    for (var i = 0; i < petals.length; i++) {
      var p = petals[i], dx = p.x - P.sx, dy = p.y - P.sy, d = Math.sqrt(dx * dx + dy * dy) + .01;
      if (d < 180 && !DEMO.reduce && k > 0) { p.vx += (-dy / d) * 0.6 + dx / d * 0.25; p.vy += (dx / d) * 0.6 + dy / d * 0.25; }
      p.vx *= .94; p.vy *= .94;
      p.x += p.vx + Math.sin(tt / 1400 + i) * .35 * k; p.y += p.vy + p.s * k; p.a += (.01 + p.vx * .01) * k;
      if (p.y > H + 30) { p.y = -30; p.x = Math.random() * W; } if (p.x < -30) p.x = W + 30; if (p.x > W + 30) p.x = -30;
      petal(p);
    }
    if (!DEMO.reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
