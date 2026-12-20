// Hyperspace tunnel: project tiles line the walls of a round tunnel. Scrolling flies forward, and the faster you go,
// the more the tiles stretch into warp-speed streaks. Our own code: rings of tiles projected in 2D canvas.
(function () {
  var c = document.getElementById('c'), g = c.getContext('2d'), W, H, dpr;
  var tiles = [], RINGS = 16, PER = 16, DEPTH = 1.6, z0 = 0, speed = 0;
  var PALS = [['#ff6b3d', '#ffd36e'], ['#4d5bff', '#a9c2ff'], ['#12a37b', '#c9ff7a'], ['#e8417c', '#ffc1d4'], ['#262626', '#9a9a9a'], ['#ff9f1c', '#ff4d1c'], ['#f2efe9', '#c9c2b6'], ['#7c4dff', '#d2c4ff']];
  function tile(p, k) {
    var cv = document.createElement('canvas'); cv.width = 160; cv.height = 110; var x = cv.getContext('2d');
    var gr = x.createLinearGradient(0, 0, 160, 110); gr.addColorStop(0, p[1]); gr.addColorStop(1, p[0]); x.fillStyle = gr; x.fillRect(0, 0, 160, 110);
    x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, 78, 160, 32);
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(40 + (k % 3) * 40, 38, 22 + (k % 4) * 4, 0, 7); x.fill();
    x.fillStyle = '#151515'; x.fillRect(10, 88, 50 + (k % 5) * 10, 7); x.fillStyle = '#999'; x.fillRect(10, 99, 34, 4);
    return cv;
  }
  for (var k = 0; k < 24; k++) tiles.push(tile(PALS[k % PALS.length], k));
  var sc = DEMO.vscroll({ max: 1, loop: true, speed: .05, wheel: .0004 });
  var lastCur = 0, vel = 0, step = DEPTH / RINGS, zAbs = 0;
  function frame(t) {
    var v = sc.cur - lastCur; lastCur = sc.cur;
    // Signed: scroll down flies in, scroll up flies back out. With no scrolling it eases to a full stop.
    vel += (Math.max(-.6, Math.min(.6, v * 14)) - vel) * .08;
    if (Math.abs(vel) < .0004) vel = 0;
    var s = Math.abs(vel);
    // zAbs is the distance travelled; off keeps each ring's tiles and angle the same as it passes by.
    zAbs += vel * .5; z0 = ((zAbs % step) + step) % step; var off = Math.floor(zAbs / step);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Trails fade in smoothly with speed (no on/off switch, which read as a flicker).
    g.fillStyle = 'rgba(242,239,233,' + (1 - Math.min(.65, s * 3.2)) + ')'; g.fillRect(0, 0, W, H);
    var cx = W / 2 + (DEMO.pointer.sx - W / 2) * .06, cy = H / 2 + (DEMO.pointer.sy - H / 2) * .06, R0 = Math.max(W, H) * .16;
    for (var r = RINGS - 1; r >= 0; r--) {
      var z = (r + 1) * (DEPTH / RINGS) - z0; if (z <= .03) continue;
      var rad = R0 / z, rad2 = R0 / (z + DEPTH / RINGS * .9);
      // At rest a tile fills its ring (rad2 to rad); speed pulls its inner edge toward the centre into a streak.
      var stretch = 1 + s * 6, inner = rad2 / stretch;
      var alpha = Math.min(1, (DEPTH - z) / .5) * Math.min(1, z * 3);
      for (var i = 0; i < PER; i++) {
        var w = r + off, a = (i / PER) * Math.PI * 2 + w * .37, img = tiles[(((w * PER + i) % tiles.length) + tiles.length) % tiles.length];
        var arc = (Math.PI * 2 / PER) * inner * .92;
        g.save(); g.translate(cx, cy); g.rotate(a); g.globalAlpha = alpha;
        g.drawImage(img, inner, -arc / 2, Math.max(2, rad - inner), arc);
        g.restore();
      }
    }
    g.globalAlpha = 1;
    // a small badge at the vanishing point
    g.fillStyle = '#151515'; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill();
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, g); }
  addEventListener('resize', resize); resize(); requestAnimationFrame(frame);
})();
