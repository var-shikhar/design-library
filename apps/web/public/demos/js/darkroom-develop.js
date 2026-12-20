// Darkroom develop: a print lies in a tray of developer under a red safelight. Scrolling develops it: the paper
// is blank, the shadows come first, then the midtones, until the picture is full. The bath ripples only while
// you scroll. A button switches the room light on to see the print in true black and white.
// Our own code and our own drawn photograph; nothing moves until you scroll.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr, photo, mask, lit = false;
  var sc = DEMO.vscroll({ max: 1, wheel: .0005, ease: .07 });
  var sec = document.getElementById('sec'), stage = document.getElementById('stage');
  var btn = document.querySelector('button.light');
  btn.addEventListener('click', function () { lit = !lit; document.body.classList.toggle('lit', lit); btn.setAttribute('aria-pressed', lit); btn.querySelector('span').textContent = lit ? 'Back to the safelight' : 'Switch the light on'; dirty = true; });
  function rnd(i) { var x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }
  // Our photograph, drawn in greys: mountains over a lake at dusk, with a pier and a lone figure.
  function paintPhoto(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var a = cv.getContext('2d');
    var sky = a.createLinearGradient(0, 0, 0, h * .55); sky.addColorStop(0, '#2a2a2a'); sky.addColorStop(1, '#cfcfcf'); a.fillStyle = sky; a.fillRect(0, 0, w, h * .56);
    a.fillStyle = '#f2f2f2'; a.beginPath(); a.arc(w * .68, h * .36, h * .07, 0, 7); a.fill();
    function ridge(y, amp, shade, seed) { a.fillStyle = shade; a.beginPath(); a.moveTo(0, h * .56); for (var x = 0; x <= w; x += w / 60) { var k = x / w; a.lineTo(x, h * y - (Math.sin(k * 7 + seed) * .5 + Math.sin(k * 17 + seed * 2) * .25 + .5) * h * amp); } a.lineTo(w, h * .56); a.fill(); }
    ridge(.5, .2, '#8a8a8a', 1); ridge(.54, .15, '#5c5c5c', 4); ridge(.57, .09, '#2e2e2e', 9);
    // lake with the reflection
    var lake = a.createLinearGradient(0, h * .56, 0, h); lake.addColorStop(0, '#9a9a9a'); lake.addColorStop(1, '#141414'); a.fillStyle = lake; a.fillRect(0, h * .56, w, h * .44);
    a.save(); a.globalAlpha = .35; a.translate(0, h * 1.12); a.scale(1, -1); a.drawImage(cv, 0, 0, w, h * .56, 0, 0, w, h * .56); a.restore();
    for (var i = 0; i < 90; i++) { a.fillStyle = 'rgba(255,255,255,' + (.05 + rnd(i) * .18) + ')'; a.fillRect(rnd(i + 1) * w, h * (.58 + rnd(i + 2) * .4), w * (.02 + rnd(i + 3) * .08), 1.5); }
    // pier and figure
    a.fillStyle = '#0c0c0c'; a.fillRect(w * .12, h * .7, w * .42, h * .02);
    for (var j = 0; j < 8; j++) a.fillRect(w * (.14 + j * .05), h * .7, w * .006, h * .1);
    a.fillRect(w * .5, h * .62, w * .012, h * .08); a.beginPath(); a.arc(w * .506, h * .61, w * .009, 0, 7); a.fill();
    // grain and vignette
    var id = a.getImageData(0, 0, w, h), d = id.data;
    for (var p = 0; p < d.length; p += 4) { var px = (p / 4) % w, py = Math.floor(p / 4 / w), vx = px / w - .5, vy = py / h - .5, v = 1 - (vx * vx + vy * vy) * 1.1, n = (Math.random() - .5) * 26; var L = d[p] * v + n; d[p] = d[p + 1] = d[p + 2] = L; }
    a.putImageData(id, 0, 0);
    return cv;
  }
  // Uneven development: a soft noise field, so some areas come up a moment before others.
  function paintMask(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var a = cv.getContext('2d');
    a.fillStyle = '#808080'; a.fillRect(0, 0, w, h);
    for (var i = 0; i < 40; i++) { var x = rnd(i + 5) * w, y = rnd(i + 8) * h, r = Math.min(w, h) * (.15 + rnd(i) * .3), gr = a.createRadialGradient(x, y, 0, x, y, r), v = rnd(i + 2) > .5 ? 255 : 0; gr.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',.35)'); gr.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); a.fillStyle = gr; a.fillRect(0, 0, w, h); }
    return cv;
  }
  var dirty = true, lastP = -1, ripple = 0, tt = 0, tray;
  function frame(t) {
    var p = Math.max(0, Math.min(1, sc.cur));
    ripple += (Math.min(1, Math.abs(sc.v) * 60) - ripple) * .1; if (ripple < .002) ripple = 0;
    if (dirty || Math.abs(p - lastP) > 1e-4 || ripple > 0) { draw(p); lastP = p; dirty = false; }
    requestAnimationFrame(frame);
  }
  function draw(p) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = lit ? '#d9d6cf' : '#070303'; g.fillRect(0, 0, W, H);
    // the tray
    var narrow = W < 760, tw = narrow ? W * .86 : Math.min(W * .5, H * 1.0), th = tw * .72, tx = narrow ? W * .07 : W * .6 - tw / 2, ty = narrow ? H * .5 : H / 2 - th / 2 + H * .02;
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 20;
    g.fillStyle = lit ? '#e8e5df' : '#1a0b0b'; g.beginPath(); g.roundRect(tx - 18, ty - 18, tw + 36, th + 36, 16); g.fill(); g.restore();
    g.fillStyle = lit ? '#bdb7ad' : '#0e0606'; g.beginPath(); g.roundRect(tx - 6, ty - 6, tw + 12, th + 12, 8); g.fill();
    // the print, developing: paper white at first, shadows arrive before midtones
    var pw = tw * .86, ph = pw * .66, px = tx + (tw - pw) / 2, py = ty + (th - ph) / 2;
    var dev = p, contrast = .15 + dev * .85, bright = 1 + (1 - dev) * 2.2;
    tt = DEMO.time();
    var slices = ripple > 0 ? 36 : 1, sh = ph / slices;
    for (var s = 0; s < slices; s++) {
      var off = ripple * Math.sin(s * .55 + tt / 140) * 5;
      g.filter = 'grayscale(1) brightness(' + bright.toFixed(3) + ') contrast(' + contrast.toFixed(3) + ')';
      g.drawImage(photo, 0, s * photo.height / slices, photo.width, photo.height / slices, px + off, py + s * sh, pw, sh + .6);
    }
    g.filter = 'none';
    // uneven areas come up first
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = Math.sin(dev * Math.PI) * .55;
    g.drawImage(mask, px, py, pw, ph); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // the liquid over the print: a thin sheen and a meniscus line that moves only with the ripple
    var sheen = g.createLinearGradient(px, py, px + pw, py + ph); sheen.addColorStop(0, 'rgba(255,255,255,.06)'); sheen.addColorStop(.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(255,255,255,.05)');
    g.fillStyle = sheen; g.fillRect(px, py, pw, ph);
    if (ripple > 0) { g.strokeStyle = 'rgba(255,255,255,' + ripple * .25 + ')'; g.lineWidth = 1.2; for (var r = 0; r < 4; r++) { g.beginPath(); for (var x = 0; x <= pw; x += 12) { var y = py + ph * (.2 + r * .2) + Math.sin(x * .03 + tt / 160 + r) * 6 * ripple; x ? g.lineTo(px + x, y) : g.moveTo(px + x, y); } g.stroke(); } }
    // tongs resting on the rim
    g.strokeStyle = lit ? '#8a857c' : '#3a1414'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx + tw + 30, ty - 30); g.lineTo(tx + tw * .78, ty + th * .2); g.moveTo(tx + tw + 44, ty - 18); g.lineTo(tx + tw * .8, ty + th * .24); g.stroke();
    // the safelight turns everything red
    if (!lit) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ff2d2d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    var secs = Math.round(dev * 90); sec.textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
    stage.textContent = dev < .05 ? 'Unexposed' : dev < .35 ? 'Shadows appear' : dev < .75 ? 'Midtones' : dev < .98 ? 'Almost there' : 'Fully developed';
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c); var w = Math.round((W < 760 ? W * .86 : Math.min(W * .5, H * 1.0)) * .86 * Math.min(dpr, 1.5)); photo = paintPhoto(w, Math.round(w * .66)); mask = paintMask(256, 170); dirty = true; }
  addEventListener('resize', resize);
  DEMO.fonts().then(function () { resize(); requestAnimationFrame(frame); });
})();
