// The room, from the library's "Focus ladder": one calm sentence, then a row of pictures that step up in size
// towards the middle. The middle one is the focus and the only one with a caption. Scrolling through the section
// moves the focus along the row; a click on a picture, a sideways drag, the arrow buttons or the arrow keys scroll
// the page to that picture. Pictures are painted here in code.
(function () {
  var sec = document.getElementById('room'), row = document.getElementById('ladder'), cap = document.getElementById('ladderCap'), idx = document.getElementById('roomIdx');
  var ITEMS = [
    ['The counter by the fire', 'Six stools facing the oven. Kept for walk-ins every night.'],
    ['The long table', 'Fourteen seats under the skylight. Strangers often leave as friends.'],
    ['Window seats', 'Tables for two, looking out on Quarry Street.'],
    ['The pantry shelves', 'Jars of pickles and preserves line the back wall.'],
    ['The courtyard', 'Open from May, under the old vine.'],
    ['The pass', 'Where every plate stops for a last look before it goes out.'],
    ['The snug', 'A small room for up to ten, with its own door.'],
  ];
  var PAL = [
    ['#5a3424', '#3b2418', '#f08a2e', '#d9c6a6'], ['#e9dcc5', '#d8c4a4', '#8a5a34', '#4b572a'], ['#b9cbd6', '#efe6d6', '#a3461f', '#6e4a2c'],
    ['#e9dcc5', '#d9c6a6', '#c0392b', '#8a5a34'], ['#cfe0b8', '#f2ead6', '#4b572a', '#9a6a3c'], ['#d6d0c4', '#efe9df', '#2b2118', '#a3461f'], ['#7a4a3a', '#5a3424', '#e8b84a', '#c9a27a']];
  function rnd(i) { var x = Math.sin(i * 77.3 + 5.1) * 43758.5453; return x - Math.floor(x); }
  function paint(cv, i) {
    var w = cv.width, h = cv.height, g = cv.getContext('2d'), p = PAL[i];
    var wall = g.createLinearGradient(0, 0, 0, h * .66); wall.addColorStop(0, p[0]); wall.addColorStop(1, p[1]); g.fillStyle = wall; g.fillRect(0, 0, w, h);
    var fl = h * .66; g.fillStyle = p[3]; g.fillRect(0, fl, w, h - fl);
    g.fillStyle = 'rgba(0,0,0,.08)'; for (var b = 0; b < 10; b++) g.fillRect(0, fl + b * (h - fl) / 10, w, 2);
    // pendant lamps
    for (var l = 0; l < 3; l++) { var lx = w * (.22 + l * .28); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, h * .16); g.stroke();
      var gl = g.createRadialGradient(lx, h * .2, 4, lx, h * .2, h * .3); gl.addColorStop(0, 'rgba(255,220,160,.6)'); gl.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gl; g.fillRect(lx - h * .3, 0, h * .6, h * .55);
      g.fillStyle = p[2]; g.beginPath(); g.moveTo(lx - 34, h * .2); g.quadraticCurveTo(lx, h * .1, lx + 34, h * .2); g.closePath(); g.fill(); }
    if (i === 0 || i === 5) { // the oven arch / the pass
      g.fillStyle = '#1c100b'; g.beginPath(); g.moveTo(w * .55, fl); g.lineTo(w * .55, h * .38); g.arc(w * .72, h * .38, w * .17, Math.PI, 0); g.lineTo(w * .89, fl); g.fill();
      var fg = g.createRadialGradient(w * .72, fl - 20, 4, w * .72, fl - 20, w * .2); fg.addColorStop(0, 'rgba(255,190,90,.95)'); fg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = fg; g.fillRect(w * .5, h * .2, w * .44, fl - h * .2);
    }
    if (i === 2) { g.fillStyle = '#f7f1e6'; g.fillRect(w * .1, h * .14, w * .8, h * .42); g.fillStyle = '#9fb8c8'; for (var q = 0; q < 3; q++) g.fillRect(w * (.13 + q * .26), h * .17, w * .23, h * .36); }
    if (i === 3) { for (var s = 0; s < 3; s++) { g.fillStyle = '#6e4a2c'; g.fillRect(w * .08, h * (.22 + s * .14), w * .84, 8); for (var j = 0; j < 9; j++) { g.fillStyle = ['#c0392b', '#e8b84a', '#e07b2e', '#6c8a3a', '#8e3b5b'][(s + j) % 5]; g.fillRect(w * (.1 + j * .09), h * (.22 + s * .14) - 46, w * .06, 46); } } }
    if (i === 4) { g.fillStyle = '#4b572a'; for (var v = 0; v < 18; v++) { g.beginPath(); g.arc(w * rnd(v), h * .08 + rnd(v + 9) * 60, 26 + rnd(v + 3) * 20, 0, 7); g.fill(); } g.fillStyle = '#e8b84a'; for (var st = 0; st < 12; st++) { g.beginPath(); g.arc(w * (st + .5) / 12, h * .2 + Math.sin(st) * 10, 5, 0, 7); g.fill(); } }
    if (i === 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w * .06, h * .2, w * .22, fl - h * .2); g.fillStyle = '#e8b84a'; g.beginPath(); g.arc(w * .24, h * .44, 5, 0, 7); g.fill(); }
    // a table and chairs
    var ty = fl + (h - fl) * .3, tw = i === 1 ? w * .86 : w * .44, tx = i === 1 ? w * .07 : (i === 0 || i === 5 ? w * .06 : w * .28);
    g.fillStyle = '#6e4a2c'; g.fillRect(tx, ty, tw, 16); g.fillRect(tx + 12, ty + 16, 10, h * .22); g.fillRect(tx + tw - 22, ty + 16, 10, h * .22);
    var seats = Math.max(2, Math.round(tw / 110));
    for (var c = 0; c < seats; c++) { var cx = tx + 30 + c * (tw - 60) / Math.max(1, seats - 1); g.fillStyle = '#fbf7ef'; g.beginPath(); g.ellipse(cx, ty - 4, 22, 6, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(40,24,14,.75)'; g.fillRect(cx - 18, ty - 60, 4, 60); g.fillRect(cx - 18, ty - 60, 30, 4); }
  }
  var els = ITEMS.map(function (it, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lp'; b.setAttribute('aria-label', 'Picture ' + (i + 1) + ': ' + it[0]); b.tabIndex = -1;
    var cv = document.createElement('canvas'); cv.width = 900; cv.height = 600; paint(cv, i); b.appendChild(cv); row.appendChild(b);
    b.addEventListener('click', function () { if (!dragMoved) go(i); });
    return b;
  });
  var N = ITEMS.length, cur = 0, target = 0, W = 0, big = 300, lastDrawn = null, shown = -1;
  function layout() { W = innerWidth; var H = innerHeight; big = W < 700 ? W * .66 : Math.min(W * .38, H * .42 * 1.5); row.style.setProperty('--lh', (big / 1.5).toFixed(0) + 'px'); lastDrawn = null;
    cap.style.marginLeft = '0px'; var cl = cap.getBoundingClientRect().left; cap.style.marginLeft = Math.max(0, W / 2 - big / 2 - cl).toFixed(0) + 'px'; }
  // scroll position of the page that puts picture i in focus
  function scrollFor(i) { var top = sec.getBoundingClientRect().top + scrollY, total = sec.offsetHeight - innerHeight; return top + total * (i / (N - 1)) * .92 + total * .04; }
  function go(i) { i = Math.max(0, Math.min(N - 1, i)); scrollTo({ top: scrollFor(i), behavior: S.reduce ? 'auto' : 'smooth' }); }
  document.getElementById('roomPrev').addEventListener('click', function () { go(Math.round(cur) - 1); });
  document.getElementById('roomNext').addEventListener('click', function () { go(Math.round(cur) + 1); });
  row.tabIndex = 0;
  row.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(cur) + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(cur) - 1); } });
  var dx = null, dragMoved = false, dragStart = 0;
  row.addEventListener('pointerdown', function (e) { dx = e.clientX; dragStart = cur; dragMoved = false; });
  addEventListener('pointermove', function (e) { if (dx === null || !(e.buttons & 1)) return; var d = e.clientX - dx; if (Math.abs(d) > 8) dragMoved = true; });
  addEventListener('pointerup', function (e) { if (dx === null) return; var d = e.clientX - dx; dx = null; if (dragMoved) go(Math.round(dragStart - d / (big * .6))); setTimeout(function () { dragMoved = false; }, 0); });

  function sizeAt(d) { return d < 1 ? 1 - d * .33 : Math.max(.26, 1 - Math.min(d, 3) * .33); }
  function frame() {
    var p = (S.progress(sec) - .04) / .92; target = Math.max(0, Math.min(1, p)) * (N - 1);
    cur += (target - cur) * (S.reduce ? 1 : .14); if (Math.abs(target - cur) < .0005) cur = target;
    if (lastDrawn === null || Math.abs(cur - lastDrawn) > .0003) {
      lastDrawn = cur;
      var ws = els.map(function (_, i) { return big * sizeAt(Math.abs(i - cur)); });
      var fi = Math.floor(cur), fr = cur - fi, xs = [];
      xs[fi] = W / 2 - ws[fi] / 2 - fr * ws[fi];
      for (var i = fi + 1; i < N; i++) xs[i] = xs[i - 1] + ws[i - 1];
      for (var j = fi - 1; j >= 0; j--) xs[j] = xs[j + 1] - ws[j];
      els.forEach(function (el, k) {
        var w = ws[k], h = w / 1.5;
        el.style.width = w.toFixed(1) + 'px'; el.style.height = h.toFixed(1) + 'px';
        el.style.transform = 'translateX(' + xs[k].toFixed(1) + 'px)';
        el.style.zIndex = String(10 - Math.round(Math.abs(k - cur)));
      });
      var n = Math.round(cur);
      cap.style.opacity = String(Math.max(0, 1 - Math.abs(cur - n) * 3));
      if (n !== shown) { shown = n; cap.querySelector('b').textContent = ITEMS[n][0]; cap.querySelector('span').textContent = ITEMS[n][1]; idx.textContent = '0' + (n + 1) + ' / 0' + N; }
    }
    requestAnimationFrame(frame);
  }
  layout(); addEventListener('resize', layout);
  requestAnimationFrame(frame);
})();
