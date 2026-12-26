// Our story, from the library's "Toss stack": an olive band with wavy edges. On the left, a single-line drawing of
// Mara the chef above one sentence, two round arrows and a counter; on the right, a slightly fanned pile of four
// painted cards. Drag the top card and it leans with the drag; let go past the line, or flick it, and it flies off
// and slides back in under the pile; short of the line it springs back. Each new top card swaps the sentence and
// what Mara holds draws itself in. Her eyes follow the pointer. Our own code, drawings and words.
(function () {
  var pile = document.getElementById('pile'), lineEl = document.getElementById('line'), numEl = document.getElementById('num');
  var chef = document.getElementById('chef'), reduce = S.reduce;
  var CARDS = [
    { chip: 'Market, 7am', say: 'Mara walks to the Saturday market at seven and writes the week\'s menu on the way back.', paint: market },
    { chip: 'The wood fire', say: 'Most plates meet the fire. We burn oak and old apple wood from the orchard down the road.', paint: fire },
    { chip: 'The long table', say: 'Plates come out when they\'re ready, so the table fills up a little at a time. Share everything.', paint: table },
    { chip: 'The pantry', say: 'What we can\'t cook today goes into a jar for winter: pickles, jams and a lot of quince.', paint: pantry },
  ];

  // ---- painted cards (800 x 1000)
  function rnd(i) { var x = Math.sin(i * 91.7 + 3.3) * 43758.5453; return x - Math.floor(x); }
  function market(g, w, h) {
    var sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f2c58a'); sky.addColorStop(.6, '#f6e2c0'); sky.addColorStop(1, '#e9d7b8'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,248,230,.85)'; g.beginPath(); g.arc(w * .72, h * .2, 70, 0, 7); g.fill();
    for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbf3e4' : '#a3461f'; g.fillRect(i * w / 8, h * .32, w / 8, 90); g.beginPath(); g.arc(i * w / 8 + w / 16, h * .32 + 90, w / 16, 0, Math.PI); g.fill(); }
    g.fillStyle = '#6e4a2c'; g.fillRect(40, h * .32, 14, h * .5); g.fillRect(w - 54, h * .32, 14, h * .5);
    var cols = ['#e07b2e', '#6c8a3a', '#b8352b', '#e8b84a', '#4b572a'];
    for (var c = 0; c < 3; c++) { var cx = 90 + c * 220, cy = h * .66; g.fillStyle = '#9a6a3c'; g.fillRect(cx, cy, 190, 130); g.fillStyle = 'rgba(0,0,0,.14)'; for (var s = 0; s < 3; s++) g.fillRect(cx, cy + 30 + s * 36, 190, 6);
      for (var k = 0; k < 9; k++) { g.fillStyle = cols[(c * 2 + k) % cols.length]; g.beginPath(); g.arc(cx + 24 + (k % 5) * 36, cy - 6 - Math.floor(k / 5) * 26 + rnd(k + c) * 6, 22, 0, 7); g.fill(); } }
    g.fillStyle = '#5a3f28'; g.fillRect(0, h * .86, w, h);
  }
  function fire(g, w, h) {
    g.fillStyle = '#3b2418'; g.fillRect(0, 0, w, h);
    for (var r = 0; r < 26; r++) for (var c = 0; c < 9; c++) { g.fillStyle = (r + c) % 3 ? '#5a3424' : '#4a2b1e'; g.fillRect(c * 96 + (r % 2 ? 48 : 0) - 48, r * 40, 92, 36); }
    var cx = w / 2, cy = h * .62;
    g.fillStyle = '#1c100b'; g.beginPath(); g.moveTo(cx - 240, cy + 120); g.lineTo(cx - 240, cy - 40); g.arc(cx, cy - 40, 240, Math.PI, 0); g.lineTo(cx + 240, cy + 120); g.fill();
    var gl = g.createRadialGradient(cx, cy + 60, 10, cx, cy + 40, 260); gl.addColorStop(0, 'rgba(255,214,120,.95)'); gl.addColorStop(.35, 'rgba(240,120,40,.7)'); gl.addColorStop(1, 'rgba(120,40,10,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(cx, cy + 40, 260, 0, 7); g.fill();
    for (var f = 0; f < 7; f++) { var fx = cx - 150 + f * 50; g.fillStyle = f % 2 ? '#ffd27a' : '#f08a2e'; g.beginPath(); g.moveTo(fx - 30, cy + 100); g.quadraticCurveTo(fx - 10, cy + 10 - rnd(f) * 60, fx, cy - 40 - rnd(f + 3) * 70); g.quadraticCurveTo(fx + 14, cy + 20, fx + 30, cy + 100); g.fill(); }
    g.fillStyle = '#6e4a2c'; for (var l = 0; l < 3; l++) { g.save(); g.translate(cx - 120 + l * 120, cy + 108); g.rotate((l - 1) * .2); g.fillRect(-90, -16, 180, 32); g.restore(); }
    g.fillStyle = '#d9c6a6'; g.fillRect(0, h * .84, w, h);
  }
  function table(g, w, h) {
    g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (var i = 0; i < 14; i++) g.fillRect(i * 60, 0, 3, h);
    g.fillStyle = '#f3e9d8'; g.fillRect(w * .32, 0, w * .36, h);
    for (var p = 0; p < 5; p++) { var y = 120 + p * 190;
      [w * .17, w * .83].forEach(function (x, s) { g.fillStyle = '#fbf7ef'; g.beginPath(); g.arc(x, y, 72, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 54, 0, 7); g.stroke();
        g.fillStyle = ['#a3461f', '#6c8a3a', '#e8b84a', '#b8352b', '#4b572a'][(p + s) % 5]; g.beginPath(); g.arc(x + (s ? -10 : 10), y - 6, 26, 0, 7); g.fill(); });
      g.fillStyle = '#fff'; g.globalAlpha = .7; g.beginPath(); g.arc(w * .5, y + 40, 28, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = '#fbf7ef'; for (var b = 0; b < 3; b++) { g.beginPath(); g.ellipse(w * .5, 210 + b * 300, 90, 56, 0, 0, 7); g.fill(); g.fillStyle = '#c98a4a'; g.beginPath(); g.ellipse(w * .5, 210 + b * 300, 60, 34, 0, 0, 7); g.fill(); g.fillStyle = '#fbf7ef'; }
  }
  function pantry(g, w, h) {
    g.fillStyle = '#e9dcc5'; g.fillRect(0, 0, w, h);
    var cols = ['#c0392b', '#e8b84a', '#e07b2e', '#6c8a3a', '#8e3b5b', '#d7a24a'];
    for (var s = 0; s < 4; s++) { var y = 200 + s * 220; g.fillStyle = '#8a5a34'; g.fillRect(40, y, w - 80, 22);
      for (var j = 0; j < 5; j++) { var x = 80 + j * 136, jh = 120 + rnd(s * 5 + j) * 40, jw = 96;
        g.fillStyle = cols[(s * 2 + j) % cols.length]; g.fillRect(x, y - jh, jw, jh);
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x + 10, y - jh + 10, 12, jh - 20);
        g.fillStyle = '#5a3f28'; g.fillRect(x - 6, y - jh - 22, jw + 12, 24);
        g.fillStyle = '#fbf3e4'; g.fillRect(x + 16, y - jh * .62, jw - 32, 34); } }
  }

  // ---- the chef: base lines, plus one prop group per card
  var BASE =
    '<path class="ln" d="M84 44c-14-2-22-14-14-26 6-9 18-8 22-2 4-12 22-14 30-4 8-8 24-2 22 12 10 0 14 14 4 20"/>' +
    '<path class="ln" d="M80 48h62v12H80z"/>' +
    '<circle class="ln" cx="111" cy="86" r="28"/>' +
    '<circle class="pupil" id="eyeL" cx="101" cy="84" r="3.4"/><circle class="pupil" id="eyeR" cx="121" cy="84" r="3.4"/>' +
    '<path class="ln fine" d="M102 100q9 7 18 0"/>' +
    '<path class="spot" d="M93 116l18 18 18-18z"/>' +
    '<path class="ln" d="M60 250c0-60 10-104 50-114 40 10 52 54 52 114"/>' +
    '<path class="ln fine" d="M84 160h54v90M84 160v90M84 196h54"/>';
  var PROPS = [
    // basket of veg, both hands
    '<path class="ln" d="M70 170c-8 20-6 38 14 46M152 170c8 20 6 38-14 46"/><path class="ln" d="M76 214h70l-8 34H84z"/><path class="ln" d="M84 214c4-30 50-30 54 0"/><circle class="ln fine" cx="96" cy="206" r="9"/><circle class="ln fine" cx="114" cy="202" r="10"/><path class="ln fine" d="M126 206c2-14 10-18 16-20"/>',
    // a pan over a flame
    '<path class="ln" d="M70 170c-10 18-6 36 10 40M152 170c14 10 22 22 30 30"/><path class="ln" d="M182 200l26-6"/><ellipse class="ln" cx="160" cy="212" rx="40" ry="10"/><path class="ln fine" d="M140 238c4-10 0-14 6-20M160 240c4-12-2-16 4-24M180 238c4-10 0-14 6-20"/>',
    // a stack of plates on one hand
    '<path class="ln" d="M70 170c-14 14-22 28-26 40M152 170c10 14 14 26 12 38"/><ellipse class="ln" cx="40" cy="214" rx="34" ry="8"/><ellipse class="ln" cx="40" cy="206" rx="34" ry="8"/><ellipse class="ln" cx="40" cy="198" rx="34" ry="8"/><path class="ln fine" d="M150 210c10 2 20-2 24-10"/>',
    // a jar held up
    '<path class="ln" d="M70 170c-6 20-2 34 16 40M152 170c10-10 14-26 16-42"/><path class="ln" d="M152 128h34v12h-34zM154 140h30v44h-30z"/><path class="ln fine" d="M160 154h18v14h-18z"/>',
  ];
  chef.innerHTML = BASE + PROPS.map(function (p, i) { return '<g class="prop' + (i === 0 ? ' on' : '') + '">' + p + '</g>'; }).join('');
  var props = chef.querySelectorAll('.prop'), eyeL = document.getElementById('eyeL'), eyeR = document.getElementById('eyeR');
  addEventListener('pointermove', function (e) {
    if (reduce) return;
    var r = chef.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    var cx = r.left + r.width * .5, cy = r.top + r.height * .33, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 200) * 3.2;
    var ox = (dx / d * k).toFixed(2), oy = (dy / d * k).toFixed(2);
    eyeL.setAttribute('transform', 'translate(' + ox + ' ' + oy + ')'); eyeR.setAttribute('transform', 'translate(' + ox + ' ' + oy + ')');
  }, { passive: true });

  // ---- the pile
  var els = CARDS.map(function (c, i) {
    var d = document.createElement('div'); d.className = 'cardx'; d.setAttribute('role', 'img'); d.setAttribute('aria-label', c.chip);
    var cv = document.createElement('canvas'); cv.width = 800; cv.height = 1000; c.paint(cv.getContext('2d'), 800, 1000); d.appendChild(cv);
    d.insertAdjacentHTML('beforeend', '<span class="chip">' + c.chip + '</span><span class="no">0' + (i + 1) + '</span>');
    pile.appendChild(d); return d;
  });
  var order = [0, 1, 2, 3];
  function rest(pos) { return { x: pos * 12, y: pos * -8, r: [-2, 4, -6, 7][pos] }; }
  function place(animate) {
    order.forEach(function (ci, pos) {
      var el = els[ci], p = rest(pos);
      el.style.transition = animate && !reduce ? 'transform .5s cubic-bezier(.2,.9,.25,1.1)' : 'none';
      el.style.transform = 'translate(-50%,-50%) translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg)';
      el.style.zIndex = String(10 - pos);
      el.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
    });
  }
  function say() {
    var top = order[0];
    lineEl.classList.add('out');
    setTimeout(function () { lineEl.textContent = CARDS[top].say; lineEl.classList.remove('out'); }, reduce ? 0 : 200);
    numEl.innerHTML = '<b>0' + (top + 1) + '</b> / 0' + CARDS.length;
    [].forEach.call(props, function (p, i) { p.classList.toggle('on', i === top); });
  }
  function toss(dir) {
    var el = els[order[0]];
    if (reduce) { order.push(order.shift()); place(false); say(); return; }
    el.style.transition = 'transform .38s cubic-bezier(.3,.6,.4,1)';
    el.style.transform = 'translate(-50%,-50%) translate(' + (dir * 130) + '%,-12%) rotate(' + (dir * 28) + 'deg)';
    order.push(order.shift()); say();
    setTimeout(function () { el.style.zIndex = '1'; place(true); }, 360);
  }
  function back() {
    order.unshift(order.pop()); var el = els[order[0]];
    if (!reduce) { el.style.transition = 'none'; el.style.transform = 'translate(-50%,-50%) translate(-130%,-12%) rotate(-28deg)'; el.style.zIndex = '20'; el.getBoundingClientRect(); }
    place(true); say();
  }
  document.getElementById('nextCard').addEventListener('click', function () { toss(1); });
  document.getElementById('prevCard').addEventListener('click', back);

  var drag = null;
  pile.addEventListener('pointerdown', function (e) {
    var el = els[order[0]]; if (e.target !== el) return;
    drag = { el: el, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, t: performance.now(), vx: 0, lx: e.clientX, lt: performance.now() };
    el.setPointerCapture(e.pointerId); el.classList.add('held'); el.style.transition = 'none';
  });
  pile.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var now = performance.now(); drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
    drag.dx = e.clientX - drag.x0; drag.dy = e.clientY - drag.y0;
    drag.el.style.transform = 'translate(-50%,-50%) translate(' + drag.dx + 'px,' + (drag.dy * .5 - 8) + 'px) rotate(' + (-2 + drag.dx * .06) + 'deg)';
  });
  function end() {
    if (!drag) return; var d = drag; drag = null; d.el.classList.remove('held');
    var limit = pile.clientWidth * .28;
    if (Math.abs(d.dx) > limit || Math.abs(d.vx) > .7) toss(d.dx + d.vx * 100 > 0 ? 1 : -1); else place(true);
  }
  pile.addEventListener('pointerup', end); pile.addEventListener('pointercancel', end);

  place(false); lineEl.textContent = CARDS[0].say; numEl.innerHTML = '<b>01</b> / 0' + CARDS.length;
})();
