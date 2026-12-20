// Guitar strings: sweep the cursor across the strings to strum, or grab one and pull until it snaps free.
// The sound is synthesized here (Karplus-Strong plucked string); no recorded audio is used.
(function () {
  var c = document.getElementById('c'), ctx = c.getContext('2d'), snd = document.getElementById('snd');
  var W = 0, H = 0, dpr = 1, x0 = 0, x1 = 0;
  // DADGAD: rings open and sounds good strummed with no chord shape
  var TUNING = [['D', 2, 73.42], ['A', 2, 110.0], ['D', 3, 146.83], ['G', 3, 196.0], ['A', 3, 220.0], ['D', 4, 293.66]];
  var MODES = 14;
  var strings = TUNING.map(function (t, i) { return { name: t[0] + t[1], f: t[2], i: i, y: 0, gauge: 3.4 - i * .48, wound: i < 3, amp: new Float32Array(MODES), phase: 0, t: 0, energy: 0, pull: null, label: 0 }; });
  var floats = [];
  var audio = null, buffers = [], master = null;
  var prev = null, held = null, lastInteract = -1e9, auto = null;

  function layout() {
    x0 = Math.max(40, W * .06); x1 = W - x0;
    var top = H * .56, gap = Math.min(54, (H * .36) / 5);
    strings.forEach(function (s, k) { s.y = top + (5 - k) * gap; }); // low string at the bottom
  }

  // ---------- sound ----------
  function makeBuffer(f, sr) {
    var len = Math.floor(sr * 3), out = new Float32Array(len), N = Math.round(sr / f), buf = new Float32Array(N), i;
    for (i = 0; i < N; i++) buf[i] = Math.random() * 2 - 1;
    // soften the initial burst a little: a picked string, not a harsh one
    for (var pass = 0; pass < 2; pass++) for (i = 1; i < N; i++) buf[i] = (buf[i] + buf[i - 1]) * .5;
    var decay = .996 - (f > 200 ? .0015 : 0), idx = 0, last = 0;
    for (i = 0; i < len; i++) { var cur = buf[idx], nxt = buf[(idx + 1) % N], v = decay * .5 * (cur + nxt); buf[idx] = v; out[i] = cur; idx = (idx + 1) % N; last = v; }
    var b = audio.createBuffer(1, len, sr); b.copyToChannel ? b.copyToChannel(out, 0) : b.getChannelData(0).set(out); return b;
  }
  function enableSound() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    audio = new AC();
    master = audio.createGain(); master.gain.value = .55;
    var body = audio.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 180; body.Q.value = .9; body.gain.value = 4;
    var tone = audio.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 4200;
    var comp = audio.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(body); body.connect(tone); tone.connect(comp); comp.connect(audio.destination);
    buffers = strings.map(function (s) { return makeBuffer(s.f, audio.sampleRate); });
    snd.classList.add('on'); snd.innerHTML = '<i></i>Sound on';
  }
  function playString(s, strength) {
    if (!audio || audio.state !== 'running') return;
    var src = audio.createBufferSource(), g = audio.createGain(), pan = audio.createStereoPanner ? audio.createStereoPanner() : null;
    src.buffer = buffers[s.i]; g.gain.value = Math.min(1, .25 + strength * .85);
    src.connect(g); if (pan) { pan.pan.value = (s.i - 2.5) / 6; g.connect(pan); pan.connect(master); } else g.connect(master);
    if (s.voice) { try { s.voice.g.gain.setTargetAtTime(0, audio.currentTime, .015); s.voice.src.stop(audio.currentTime + .1); } catch (e) {} }
    src.start(); s.voice = { src: src, g: g };
  }

  // ---------- string motion: a sum of standing waves set by where it was plucked ----------
  function pluck(s, px, strength) {
    var p = Math.min(.97, Math.max(.03, (px - x0) / (x1 - x0))), A = Math.min(36, 10 + strength * 28);
    for (var n = 1; n <= MODES; n++) s.amp[n - 1] = 2 * A / (n * n * Math.PI * Math.PI * p * (1 - p)) * Math.sin(n * Math.PI * p);
    s.t = 0; s.energy = 1; s.label = 1;
    playString(s, strength);
    floats.push({ x: px, y: s.y - 14, text: s.name, life: 1, hue: s.i });
  }
  function displacement(s, u) {
    if (s.pull) { // pulled by the cursor: a straight-sided triangle
      var p = s.pull.p; return s.pull.d * (u < p ? u / p : (1 - u) / (1 - p));
    }
    if (s.energy < .002) return 0;
    var y = 0, w1 = (9 + s.i * 2.2) * Math.PI * 2;
    for (var n = 1; n <= MODES; n++) y += s.amp[n - 1] * Math.sin(n * Math.PI * u) * Math.cos(n * w1 * s.t * .5) * Math.exp(-(1.4 + n * .55) * s.t);
    return y;
  }

  // ---------- input ----------
  function stringNear(y, tol) { var best = null, bd = tol; strings.forEach(function (s) { var d = Math.abs(y - s.y); if (d < bd) { bd = d; best = s; } }); return best; }
  function sweep(ax, ay, bx, by, auto) {
    var speed = Math.hypot(bx - ax, by - ay);
    strings.forEach(function (s) {
      if (s === held) return;
      if ((ay - s.y) * (by - s.y) < 0) {
        var t = (s.y - ay) / (by - ay), x = ax + (bx - ax) * t;
        if (x > x0 && x < x1) pluck(s, x, Math.min(1, (auto ? .45 : .2) + speed / 90));
      }
    });
  }
  c.addEventListener('pointerdown', function (e) {
    lastInteract = performance.now(); stopAuto(); enableSound();
    var s = stringNear(e.clientY, 22);
    if (s && e.clientX > x0 && e.clientX < x1) { held = s; s.energy = 0; s.pull = { p: (e.clientX - x0) / (x1 - x0), d: e.clientY - s.y }; c.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; }
    prev = { x: e.clientX, y: e.clientY };
  });
  c.addEventListener('pointermove', function (e) {
    lastInteract = performance.now(); stopAuto();
    var x = e.clientX, y = e.clientY;
    if (held) {
      var d = y - held.y, max = Math.min(46, H * .045);
      held.pull.p = Math.min(.97, Math.max(.03, (x - x0) / (x1 - x0))); held.pull.d = d;
      if (Math.abs(d) > max) letGo(Math.abs(d) / max);
    } else if (prev) sweep(prev.x, prev.y, x, y, false);
    prev = { x: x, y: y };
  });
  function letGo(force) {
    var s = held; if (!s) return; held = null; c.style.cursor = 'crosshair';
    var px = x0 + s.pull.p * (x1 - x0), d = Math.abs(s.pull.d); s.pull = null;
    pluck(s, px, Math.min(1, .3 + d / 50 * (force || 1)));
  }
  c.addEventListener('pointerup', function () { if (held) letGo(1); });
  c.addEventListener('pointercancel', function () { if (held) { held.pull = null; held = null; } });
  c.addEventListener('pointerleave', function () { prev = null; });

  // ---------- autoplay strums when idle (silent until sound is on) ----------
  function stopAuto() { if (auto) { auto.kill(); auto = null; } }
  function startAuto() {
    var down = Math.random() < .6, xa = W * (.25 + Math.random() * .5), p = { x: xa, y: down ? strings[5].y - 40 : strings[0].y + 40 }, last = { x: p.x, y: p.y };
    auto = gsap.to(p, { x: xa + (Math.random() - .5) * 120, y: down ? strings[0].y + 40 : strings[5].y - 40, duration: .45 + Math.random() * .3, ease: 'power2.in',
      onUpdate: function () { sweep(last.x, last.y, p.x, p.y, true); last.x = p.x; last.y = p.y; },
      onComplete: function () { auto = null; lastInteract = performance.now() - 2200 + Math.random() * 900; } });
  }

  // ---------- drawing ----------
  var pins = [];
  function frame(now) {
    var dt = Math.min(.05, (now - (frame.last || now)) / 1000); frame.last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    // nut and bridge
    ctx.fillStyle = 'rgba(239,230,214,.08)'; ctx.fillRect(x0 - 10, strings[5].y - 26, 6, strings[0].y - strings[5].y + 52); ctx.fillRect(x1 + 4, strings[5].y - 26, 6, strings[0].y - strings[5].y + 52);
    strings.forEach(function (s) {
      s.t += dt; if (!s.pull) s.energy = Math.exp(-1.9 * s.t) * (s.energy > 0 ? 1 : 0);
      var e = s.pull ? Math.min(1, Math.abs(s.pull.d) / 40) : s.energy, seg = 96;
      ctx.beginPath();
      for (var k = 0; k <= seg; k++) { var u = k / seg, x = x0 + (x1 - x0) * u, y = s.y + displacement(s, u); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      var base = s.wound ? 'rgb(176,140,96)' : 'rgb(206,201,192)';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s.gauge;
      ctx.shadowColor = 'rgba(232,162,90,' + (e * .9) + ')'; ctx.shadowBlur = (4 + e * 22) * dpr;
      ctx.strokeStyle = base; ctx.stroke(); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      // a thin bright line along the top edge: the light catching the metal
      ctx.save(); ctx.translate(0, -s.gauge * .22); ctx.lineWidth = Math.max(.6, s.gauge * .32); ctx.strokeStyle = 'rgba(255,248,232,' + (.45 + e * .5) + ')'; ctx.stroke(); ctx.restore();
      if (s.wound) { ctx.setLineDash([1.2, 2.2]); ctx.lineWidth = s.gauge * .7; ctx.strokeStyle = 'rgba(40,28,16,.45)'; ctx.stroke(); ctx.setLineDash([]); }
      // pins at each end
      ctx.fillStyle = '#cbb99f'; ctx.beginPath(); ctx.arc(x0 - 7, s.y, 2.6, 0, Math.PI * 2); ctx.arc(x1 + 7, s.y, 2.6, 0, Math.PI * 2); ctx.fill();
      // note name at the left
      s.label = Math.max(0, s.label - dt * 1.2);
      ctx.font = '500 10px "Space Grotesk", monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(' + (156 + s.label * 76) + ',' + (139 + s.label * 23) + ',' + (116 - s.label * 26) + ',' + (.6 + s.label * .4) + ')';
      ctx.fillText(s.name, x0 - 18, s.y);
    });
    // note names that float up from each pluck
    for (var i = floats.length - 1; i >= 0; i--) {
      var f = floats[i]; f.life -= dt * .9; f.y -= dt * 38; if (f.life <= 0) { floats.splice(i, 1); continue; }
      ctx.font = 'italic 400 ' + (18 + (1 - f.life) * 6) + 'px "Instrument Serif", serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(232,162,90,' + f.life * .85 + ')'; ctx.fillText(f.text, f.x, f.y);
    }
    if (!held && !auto && !(audio && audio.state === 'running') && !DEMO.reduce && now - lastInteract > 2600) startAuto();
    requestAnimationFrame(frame);
  }
  function resize() { W = innerWidth; H = innerHeight; dpr = DEMO.fitCanvas(c, ctx); layout(); }
  addEventListener('resize', resize);
  resize(); lastInteract = performance.now() - 1800; requestAnimationFrame(frame);
})();
