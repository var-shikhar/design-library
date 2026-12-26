// Colour memory: a made-up slow-travel journal, "Slow mornings". Each morning fills the screen as a stack of soft
// horizontal colour bands, and each band's colour is sampled in code from the part of a painted scene that sits
// behind it (a harbour, rice terraces, a desert road, a snowy station, a misty lake, rooftops with washing lines).
// The band under the pointer swells a little. Press and hold anywhere (or the Hold button, or the space bar) and the
// bands draw apart like blinds to show the painted place they were remembered from; let go and they close again.
// A click, the arrow keys or the wheel go to the next morning, and the bands re-sort into its colours from the top
// down. H hides the labels. Our own scenes, palette, words and code; nothing moves until you point, press or scroll.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var c = document.getElementById('c'), g = c.getContext('2d');
  var noEl = document.getElementById('no'), cnt = document.getElementById('cnt'), placeT = document.getElementById('placeT');
  var mini = document.getElementById('mini'), holdBtn = document.getElementById('hold'), ringC = document.getElementById('ringC');
  if (T) c.style.filter = 'hue-rotate(' + Math.round(T.hue * .4) + 'deg) saturate(' + (.7 + T.sat * .3).toFixed(2) + ')';

  var M = [
    { place: 'Harbour at low tide', time: '06:40', cuts: [0, .2, .38, .47, .56, .67, .8, 1] },
    { place: 'Terraces above the valley', time: '07:15', cuts: [0, .17, .3, .42, .54, .66, .8, 1] },
    { place: 'The long road east', time: '06:05', cuts: [0, .22, .4, .5, .58, .7, .84, 1] },
    { place: 'A station in the snow', time: '07:30', cuts: [0, .2, .34, .44, .55, .68, .82, 1] },
    { place: 'Mist on the lake', time: '05:50', cuts: [0, .22, .36, .46, .55, .68, .82, 1] },
    { place: 'Washing over the rooftops', time: '08:10', cuts: [0, .24, .4, .52, .62, .72, .85, 1] },
  ];
  var N = M.length;

  // ---------- painting helpers on an offscreen canvas
  var G;
  function R(x, y, w, h, f) { G.fillStyle = f; G.fillRect(x, y, w, h); }
  function lin(y0, y1, stops) { var gr = G.createLinearGradient(0, y0, 0, y1); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }
  function P(pts, f) { G.beginPath(); G.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) G.lineTo(pts[i], pts[i + 1]); G.closePath(); G.fillStyle = f; G.fill(); }
  function ridge(y, amp, freq, seed, col, w, h) { G.beginPath(); G.moveTo(0, h); for (var x = 0; x <= w + 10; x += 10) G.lineTo(x, y + Math.sin(x / w * freq + seed) * amp + Math.sin(x / w * freq * 2.7 + seed * 2) * amp * .4); G.lineTo(w, h); G.closePath(); G.fillStyle = col; G.fill(); }
  function ell(x, y, rx, ry, f) { G.beginPath(); G.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); G.fillStyle = f; G.fill(); }
  function glow(x, y, r, col, a) { var gr = G.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); G.fillStyle = gr; G.fillRect(x - r, y - r, r * 2, r * 2); }
  function rnd(seed) { var v = seed; return function () { v = (v * 16807) % 2147483647; return (v - 1) / 2147483646; }; }

  var PAINT = [
    function harbour(w, h) {
      R(0, 0, w, h * .48, lin(0, h * .48, [[0, '#9fb3c4'], [.45, '#e7c3b2'], [1, '#f4d6a8']]));
      glow(w * .3, h * .42, h * .3, '255,230,190', .6);
      ridge(h * .41, h * .02, 5, 1, '#8c97a8', w, h); ridge(h * .45, h * .012, 9, 3, '#6f7f8e', w, h);
      R(0, h * .47, w, h * .2, lin(h * .47, h * .67, [[0, '#c9c6bb'], [1, '#6f9294']]));
      var r = rnd(9); for (var i = 0; i < 50; i++) R(r() * w, h * (.48 + r() * .17), w * (.02 + r() * .07), 1.5, 'rgba(255,240,220,.4)');
      for (var b = 0; b < 4; b++) { var bx = w * (.18 + b * .19), by = h * (.57 + (b % 2) * .03), bs = h * .045; P([bx - bs, by, bx + bs * 1.2, by, bx + bs * .8, by + bs * .35, bx - bs * .7, by + bs * .35], '#3e3a3a'); R(bx, by - bs * 1.8, 2, bs * 1.8, '#3e3a3a'); P([bx + 2, by - bs * 1.7, bx + bs * .9, by - bs * .2, bx + 2, by - bs * .2], '#efe3cf'); }
      R(0, h * .66, w, h * .15, lin(h * .66, h * .81, [[0, '#a78a5e'], [1, '#7b6343']]));
      for (var k = 0; k < 30; k++) ell(r() * w, h * (.68 + r() * .12), w * .02, h * .004, 'rgba(240,220,180,.35)');
      R(0, h * .8, w, h * .2, lin(h * .8, h, [[0, '#7c7b78'], [1, '#4e4b48']]));
      for (var s = 0; s < 14; s++) R(s * w / 13, h * .8, 2, h * .2, 'rgba(40,36,32,.35)');
      R(0, h * .8, w, h * .012, '#a3a19b');
    },
    function terraces(w, h) {
      R(0, 0, w, h * .35, lin(0, h * .35, [[0, '#cfd9d4'], [1, '#eef0e2']]));
      ridge(h * .2, h * .03, 4, 2, '#93aca7', w, h); ridge(h * .27, h * .025, 6, 5, '#7c9a8a', w, h);
      var cols = ['#9ab866', '#7da552', '#b6c97a', '#6b9447', '#8fb35c', '#5d843e'];
      for (var i = 0; i < 6; i++) {
        var y = h * (.31 + i * .115);
        ridge(y, h * .03, 3 + i * .4, i * 1.3, cols[i], w, h);
        G.globalAlpha = .45; ridge(y + h * .012, h * .03, 3 + i * .4, i * 1.3, '#d9e6c4', w, h); G.globalAlpha = 1;
        ridge(y + h * .02, h * .03, 3 + i * .4, i * 1.3, cols[i], w, h);
      }
      glow(w * .7, h * .12, h * .25, '255,255,240', .5);
      var r = rnd(4); for (var t = 0; t < 12; t++) { var tx = r() * w, ty = h * (.3 + r() * .2); ell(tx, ty, h * .02, h * .03, '#3f6040'); }
      R(0, h * .86, w, h * .14, lin(h * .86, h, [[0, '#4f7a38'], [1, '#2f4d26']]));
    },
    function road(w, h) {
      R(0, 0, w, h * .5, lin(0, h * .5, [[0, '#2f4a7a'], [.55, '#c77a6a'], [1, '#f5b26b']]));
      glow(w * .5, h * .5, h * .35, '255,200,140', .6);
      P([0, h * .5, w * .06, h * .38, w * .2, h * .37, w * .24, h * .5], '#8a4a3e'); P([w * .62, h * .5, w * .68, h * .4, w * .86, h * .395, w * .9, h * .5], '#7d4237'); P([w * .88, h * .5, w * .92, h * .43, w * 1.02, h * .43, w * 1.02, h * .5], '#9a5644');
      R(0, h * .5, w, h * .5, lin(h * .5, h, [[0, '#d9a574'], [.4, '#c98e5e'], [1, '#8a5a3a']]));
      P([w * .49, h * .5, w * .51, h * .5, w * .85, h, w * .15, h], '#4a3d3a');
      for (var i = 0; i < 9; i++) { var t0 = Math.pow(i / 9, 2), t1 = Math.pow((i + .45) / 9, 2); P([w * (.5 - .002 - t0 * .01), h * (.5 + t0 * .5), w * (.5 + .002 + t0 * .01), h * (.5 + t0 * .5), w * (.5 + .002 + t1 * .01), h * (.5 + t1 * .5), w * (.5 - .002 - t1 * .01), h * (.5 + t1 * .5)], '#f2d38a'); }
      var r = rnd(8); for (var k = 0; k < 40; k++) { var y = h * (.55 + r() * .45), x = r() * w; if (Math.abs(x - w * .5) < (y - h * .5) * .75) continue; ell(x, y, h * .012, h * .008, '#6e5a36'); }
    },
    function station(w, h) {
      R(0, 0, w, h * .45, lin(0, h * .45, [[0, '#b9c5d2'], [.8, '#e6e9ea'], [1, '#eef0ef']]));
      var r = rnd(6); for (var i = 0; i < 70; i++) { var x = r() * w, s = h * (.05 + r() * .08); P([x - s * .35, h * .44, x, h * .44 - s, x + s * .35, h * .44], '#3c5148'); }
      R(0, h * .43, w, h * .02, '#3c5148');
      R(w * .08, h * .3, w * .5, h * .045, '#a8443a'); R(w * .08, h * .28, w * .5, h * .022, '#f4f6f6');
      R(w * .1, h * .345, w * .46, h * .1, '#e9dfcf'); for (var k = 0; k < 6; k++) R(w * (.12 + k * .072), h * .36, w * .04, h * .05, '#ffd58e');
      R(0, h * .45, w, h * .1, lin(h * .45, h * .55, [[0, '#dfe4e8'], [1, '#c7ced6']]));
      R(0, h * .55, w, h * .14, '#5c6066'); for (var t = 0; t < 2; t++) { R(0, h * (.58 + t * .06), w, h * .008, '#2e3034'); }
      R(0, h * .68, w, h * .32, lin(h * .68, h, [[0, '#f4f6f8'], [1, '#d7dde4']]));
      R(0, h * .68, w, h * .015, '#c9b25b');
      R(w * .78, h * .3, h * .01, h * .38, '#2e3034'); glow(w * .78 + h * .005, h * .3, h * .14, '255,210,140', .6);
      for (var f = 0; f < 90; f++) ell(r() * w, r() * h, 1.6, 1.6, 'rgba(255,255,255,.75)');
    },
    function lake(w, h) {
      R(0, 0, w, h * .46, lin(0, h * .46, [[0, '#a99bb8'], [.7, '#d9cbd3'], [1, '#e9dfd9']]));
      var r = rnd(2); for (var i = 0; i < 60; i++) { var x = r() * w, s = h * (.04 + r() * .06); ell(x, h * .44 - s * .5, s * .4, s * .7, '#6a6f7e'); }
      R(0, h * .34, w, h * .1, lin(h * .34, h * .44, [[0, 'rgba(240,235,235,0)'], [1, 'rgba(240,235,235,.85)']]));
      R(0, h * .45, w, h * .37, lin(h * .45, h * .82, [[0, '#c9c8d2'], [.5, '#8ea0b2'], [1, '#5f7488']]));
      for (var k = 0; k < 40; k++) R(r() * w, h * (.47 + r() * .32), w * (.03 + r() * .1), 1.4, 'rgba(255,255,255,.3)');
      P([w * .47, h * .55, w * .53, h * .55, w * .62, h * .84, w * .38, h * .84], '#6b5444');
      for (var p = 0; p < 7; p++) { var t = p / 7; R(w * (.47 - t * .09), h * (.55 + t * .29), w * (.06 + t * .18), 1.5, 'rgba(40,30,24,.45)'); }
      R(0, h * .82, w, h * .18, lin(h * .82, h, [[0, '#7e7a52'], [1, '#4a4a30']]));
      G.strokeStyle = '#3e3e26'; G.lineWidth = 2; for (var q = 0; q < 70; q++) { var x2 = r() * w; G.beginPath(); G.moveTo(x2, h); G.quadraticCurveTo(x2 + h * .01, h * (.9 - r() * .05), x2 + h * (r() - .3) * .05, h * (.8 + r() * .06)); G.stroke(); }
    },
    function rooftops(w, h) {
      R(0, 0, w, h * .4, lin(0, h * .4, [[0, '#5c8fc4'], [1, '#bcd6e6']]));
      var r = rnd(12), x = 0;
      while (x < w) { var bw = h * (.12 + r() * .14), top = h * (.3 + r() * .1); P([x, h * .54, x, top + h * .04, x + bw / 2, top, x + bw, top + h * .04, x + bw, h * .54], r() > .5 ? '#c45a3a' : '#d47a4a'); R(x, top + h * .04, bw, h * .5, '#e8d7bd'); for (var k = 0; k < 2; k++) R(x + bw * (.2 + k * .4), top + h * .1, bw * .18, h * .06, '#5a6e7a'); x += bw; }
      R(0, h * .52, w, h * .1, '#d9c4a2');
      G.strokeStyle = '#4a3a30'; G.lineWidth = 1.5; G.beginPath(); G.moveTo(0, h * .62); G.quadraticCurveTo(w * .5, h * .7, w, h * .6); G.stroke();
      var cl = ['#e05a4a', '#f2c94c', '#4a8ac4', '#f4f1ea', '#6fae7a', '#e98ab0'];
      for (var i = 0; i < 16; i++) { var t = (i + .5) / 16, lx = w * t, ly = h * .62 + Math.sin(t * Math.PI) * h * .07 - t * h * .02; R(lx - h * .02, ly, h * .04, h * (.05 + r() * .05), cl[i % cl.length]); }
      R(0, h * .72, w, h * .13, '#cc7a52');
      for (var j = 0; j < 30; j++) R(j * w / 29, h * .72, 2, h * .13, 'rgba(90,40,24,.35)');
      R(0, h * .85, w, h * .15, lin(h * .85, h, [[0, '#f1e9dc'], [1, '#d8cbb6']]));
      ell(w * .82, h * .9, h * .05, h * .03, '#6f8f4a'); ell(w * .86, h * .88, h * .04, h * .035, '#86a85a');
    },
  ];

  // ---------- scenes painted once per size, with a soft painterly pass and grain; bands sampled from them
  var scenes = [], bands = [], W = 0, H = 0;
  function sample(cv, cuts) {
    var sw = 60, sh = 80, t = document.createElement('canvas'); t.width = sw; t.height = sh; var tg = t.getContext('2d'); tg.drawImage(cv, 0, 0, sw, sh);
    var d = tg.getImageData(0, 0, sw, sh).data, out = [];
    for (var i = 0; i < cuts.length - 1; i++) {
      var y0 = Math.floor(cuts[i] * sh), y1 = Math.max(y0 + 1, Math.floor(cuts[i + 1] * sh)), r = 0, gg = 0, b = 0, n = 0;
      for (var y = y0; y < y1; y++) for (var x = 0; x < sw; x++) { var k = (y * sw + x) * 4; r += d[k]; gg += d[k + 1]; b += d[k + 2]; n++; }
      r /= n; gg /= n; b /= n;
      // lift the saturation a little so the remembered colour reads stronger than the place
      var m = (r + gg + b) / 3; r = m + (r - m) * 1.6; gg = m + (gg - m) * 1.6; b = m + (b - m) * 1.6;
      out.push([Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, gg)), Math.max(0, Math.min(255, b))]);
    }
    return out;
  }
  var grain = null;
  function makeGrain() {
    grain = document.createElement('canvas'); grain.width = grain.height = 160; var gg = grain.getContext('2d'), id = gg.createImageData(160, 160), r = rnd(77);
    for (var i = 0; i < id.data.length; i += 4) { var v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 18; }
    gg.putImageData(id, 0, 0);
  }
  function paintAll() {
    scenes = M.map(function (m, i) {
      var raw = document.createElement('canvas'); raw.width = W; raw.height = H; G = raw.getContext('2d'); G.fillStyle = '#8a8580'; G.fillRect(0, 0, W, H); PAINT[i](W, H);
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var cg = cv.getContext('2d');
      cg.filter = 'blur(' + Math.max(1, H / 500).toFixed(1) + 'px)'; cg.drawImage(raw, 0, 0); cg.filter = 'none';
      cg.fillStyle = cg.createPattern(grain, 'repeat'); cg.fillRect(0, 0, W, H);
      return cv;
    });
    bands = M.map(function (m, i) { return sample(scenes[i], m.cuts); });
    // the small colour strips on the right, one per morning
    mini.innerHTML = '';
    bands.forEach(function (bs, i) {
      var li = document.createElement('li'); li.title = M[i].place;
      bs.forEach(function (col, k) { var e = document.createElement('i'); e.style.background = rgb(col); e.style.flex = String(M[i].cuts[k + 1] - M[i].cuts[k]); li.appendChild(e); });
      li.addEventListener('pointerdown', function (e) { e.stopPropagation(); go(i); });
      mini.appendChild(li);
    });
    paintLabels();
  }
  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }
  function lum(c) { return (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255; }

  // ---------- state: which morning, the change between mornings, the hold
  var cur = 0, prev = 0, trans = 1, transAt = -1, hold = 0, holding = false, hideUI = false;
  function go(i) {
    i = ((i % N) + N) % N; if (i === cur && trans >= 1) return;
    prev = cur; cur = i; trans = reduce ? 1 : 0; transAt = performance.now(); paintLabels();
  }
  function paintLabels() {
    var n = String(cur + 1).padStart(2, '0'); noEl.textContent = n;
    cnt.textContent = 'Morning ' + n + ' / 0' + N + ' · ' + M[cur].time; placeT.textContent = M[cur].place;
    [].forEach.call(mini.children, function (li, k) { li.classList.toggle('on', k === cur); });
    if (!bands.length) return;
    var top = bands[cur][0], bot = bands[cur][bands[cur].length - 1];
    var r = document.documentElement.style;
    r.setProperty('--lt', lum(top) > .62 ? '#211c17' : '#fbf6ee'); r.setProperty('--lb', lum(bot) > .62 ? '#211c17' : '#fbf6ee');
  }

  // press: a short press is a click (next morning); a longer one holds the blinds open
  var downAt = 0, downXY = null, holdTimer = 0;
  function startHold() { holding = true; document.body.classList.add('held'); }
  function endHold() { holding = false; document.body.classList.remove('held'); }
  c.addEventListener('pointerdown', function (e) {
    downAt = performance.now(); downXY = [e.clientX, e.clientY];
    clearTimeout(holdTimer); holdTimer = setTimeout(startHold, 170);
  });
  addEventListener('pointerup', function (e) {
    clearTimeout(holdTimer);
    if (downXY && !holding && performance.now() - downAt < 260 && Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]) < 10) go(cur + 1);
    downXY = null; endHold();
  });
  addEventListener('pointercancel', function () { clearTimeout(holdTimer); downXY = null; endHold(); });
  holdBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); startHold(); });
  holdBtn.addEventListener('click', function (e) { e.preventDefault(); });
  var wheelAt = 0;
  addEventListener('wheel', function (e) { var now = performance.now(); if (now - wheelAt < 650 || Math.abs(e.deltaY) < 4) return; wheelAt = now; go(cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(cur + 1);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(cur - 1);
    if (e.key === ' ' && !e.repeat) { e.preventDefault(); startHold(); }
    if (e.key === 'h' || e.key === 'H') { hideUI = !hideUI; document.body.classList.toggle('hide', hideUI); }
  });
  addEventListener('keyup', function (e) { if (e.key === ' ') endHold(); });

  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var swell = [], sig = '';
  function frame(now) {
    if (transAt >= 0) { trans = Math.min(1, (now - transAt) / 1100); if (trans >= 1) transAt = -1; }
    hold += ((holding ? 1 : 0) - hold) * (reduce ? 1 : (holding ? .042 : .09)); if (Math.abs(hold - (holding ? 1 : 0)) < .002) hold = holding ? 1 : 0;
    var py = DEMO.pointer.active ? DEMO.pointer.sy : -1e4;
    var s = trans.toFixed(4) + '|' + hold.toFixed(4) + '|' + Math.round(py) + '|' + cur + '|' + W + 'x' + H;
    if (s !== sig && bands.length) {
      sig = s;
      var nb = bands[cur].length, cuts = [], cols = [];
      for (var i = 0; i < nb; i++) {
        var t = sm((trans - i * .07) / .55);
        cols.push(mix(bands[prev][i], bands[cur][i], t));
        cuts.push(M[prev].cuts[i] + (M[cur].cuts[i] - M[prev].cuts[i]) * t);
      }
      cuts.push(1);
      // the band under the pointer swells a little; the others give way
      var ws = [], tot = 0;
      for (var j = 0; j < nb; j++) {
        var mid = (cuts[j] + cuts[j + 1]) / 2 * H, d = (py - mid) / (H * .13), k = 1 + .6 * Math.exp(-d * d) * (1 - hold);
        ws.push((cuts[j + 1] - cuts[j]) * k); tot += ws[j];
      }
      // the painted place behind, cross-fading during a change
      g.globalAlpha = 1;
      if (trans < 1) { g.drawImage(scenes[prev], 0, 0, W, H); g.globalAlpha = sm(trans); }
      g.drawImage(scenes[cur], 0, 0, W, H); g.globalAlpha = 1;
      g.fillStyle = 'rgba(12,10,8,' + (.18 * (1 - hold)).toFixed(3) + ')'; g.fillRect(0, 0, W, H);
      // the bands, drawn apart like blinds by the hold
      var y = 0;
      for (var b = 0; b < nb; b++) {
        var bh = ws[b] / tot * H, open = sm((hold * 1.5 - b * .075)) * .93, hh = bh / 2 * (1 - open), yc = y + bh / 2;
        var top = yc - hh, bot = yc + hh, col = cols[b], up = cols[Math.max(0, b - 1)], dn = cols[Math.min(nb - 1, b + 1)];
        if (bot - top > .5) {
          var gr = g.createLinearGradient(0, top, 0, bot), fe = .5 * (1 - open);
          gr.addColorStop(0, rgb(mix(col, up, fe))); gr.addColorStop(.3, rgb(col)); gr.addColorStop(.7, rgb(col)); gr.addColorStop(1, rgb(mix(col, dn, fe)));
          g.fillStyle = gr; g.fillRect(0, top - (open ? 0 : .5), W, bot - top + (open ? 0 : 1));
          if (open > .02) { g.fillStyle = 'rgba(0,0,0,' + (.22 * open).toFixed(3) + ')'; g.fillRect(0, bot - 1.5, W, 1.5); }
        }
        y += bh;
      }
      g.globalAlpha = .35; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      ringC.setAttribute('stroke-dashoffset', (194.8 * (1 - hold)).toFixed(1));
    }
    requestAnimationFrame(frame);
  }
  function layout() { DEMO.fitCanvas(c, g); W = c.clientWidth; H = c.clientHeight; g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); paintAll(); sig = ''; }
  makeGrain();
  DEMO.fonts(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"']).then(function () { layout(); addEventListener('resize', layout); requestAnimationFrame(frame); });
})();
