// Mixtape meter: a grainy, photocopied page for a music curator. Scrolling plays the tape: the tape counter runs,
// the track list moves down, a reel turns, every letter of the giant word at the bottom fills like a level meter
// to its own beat (with a peak line above it), and at each new track a paper scrap is slapped onto the collage
// with a strip of tape. Pointing at a letter pumps it up. A click flips the tape to side B: new colour, tracks and
// scraps. Our own code, drawings and words; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var collage = document.getElementById('collage'), cg = collage.getContext('2d');
  var meter = document.getElementById('meter'), mg = meter.getContext('2d');
  var reel = document.getElementById('reel'), tracksEl = document.getElementById('tracks');
  var timeEl = document.getElementById('time'), sideEl = document.getElementById('side');

  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var FG = hex(DEMO.col('fg', '#efe9dc')), BG = hex(DEMO.col('bg', '#161514'));
  var SIDES = [
    { name: 'Side A', acc: hex(T ? T.acc : '#ff5a1f'), tracks: ['Lobby, first light', 'Bar, golden hour', 'Spa, low tide', 'Rooftop, after nine', 'Lift, last call'] },
    { name: 'Side B', acc: T ? mix(hex(T.acc), FG, .45) : hex('#5cc8ff'), tracks: ['Kitchen, prep shift', 'Shop floor, Saturday', 'Gym, second set', 'Garden room, rain', 'Front desk, midnight'] },
  ];
  var sideI = 0, TR = 5;

  // ---- grain: a still noise tile laid over the page
  (function () {
    var c = document.createElement('canvas'); c.width = c.height = 180; var x = c.getContext('2d'), d = x.createImageData(180, 180), r = rng(7);
    for (var i = 0; i < d.data.length; i += 4) { var v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); document.getElementById('grain').style.backgroundImage = 'url(' + c.toDataURL() + ')';
  })();
  var speck = document.createElement('canvas'); speck.width = speck.height = 96;
  (function () { var x = speck.getContext('2d'), r = rng(11); for (var i = 0; i < 900; i++) { x.fillStyle = 'rgba(0,0,0,' + (.15 + r() * .5) + ')'; x.fillRect(r() * 96, r() * 96, 1 + r() * 1.6, 1 + r() * 1.6); } })();

  // ---- reel icon
  function drawReel(acc) {
    var holes = '';
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; holes += '<circle cx="' + (50 + Math.cos(a) * 21).toFixed(1) + '" cy="' + (50 + Math.sin(a) * 21).toFixed(1) + '" r="7" fill="' + css(BG) + '"/>'; }
    reel.innerHTML = '<circle cx="50" cy="50" r="48" fill="' + css(acc) + '"/><circle cx="50" cy="50" r="34" fill="' + css(mix(acc, BG, .35)) + '"/>' + holes + '<circle cx="50" cy="50" r="6" fill="' + css(BG) + '"/><rect x="47" y="2" width="6" height="14" fill="' + css(BG) + '"/>';
  }

  // ---- track list
  var rows = [];
  function buildTracks() {
    tracksEl.innerHTML = ''; rows = [];
    SIDES[sideI].tracks.forEach(function (t, i) {
      var li = document.createElement('li'); li.innerHTML = '<i>0' + (i + 1) + '</i><span></span><s>3:30</s><u></u>';
      li.querySelector('span').textContent = t; tracksEl.appendChild(li); rows.push(li);
    });
  }

  // ---- paper scraps (drawn once per side into their own canvases)
  function torn(x, w, h, r, jag) {
    x.beginPath(); var n = 18, i;
    for (i = 0; i <= n; i++) x.lineTo(i / n * w, (r() - .5) * jag);
    for (i = 0; i <= n; i++) x.lineTo(w + (r() - .5) * jag, i / n * h);
    for (i = n; i >= 0; i--) x.lineTo(i / n * w, h + (r() - .5) * jag);
    for (i = n; i >= 0; i--) x.lineTo((r() - .5) * jag, i / n * h);
    x.closePath();
  }
  function halftone(x, cx, cy, R, col, step) {
    x.fillStyle = col;
    for (var yy = cy - R; yy < cy + R; yy += step) for (var xx = cx - R; xx < cx + R; xx += step) {
      var d = Math.hypot(xx - cx, yy - cy) / R; if (d >= 1) continue; x.beginPath(); x.arc(xx, yy, step * .5 * (1 - d * .85), 0, 7); x.fill();
    }
  }
  function grainOver(x, w, h) { x.save(); x.globalAlpha = .45; x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(speck, 'repeat'); x.fillRect(0, 0, w, h); x.restore(); }
  var DRAW = [
    function photo(x, w, h, r, s) { // a torn print: sky, a halftone sun, hills
      torn(x, w, h, r, w * .03); x.save(); x.clip();
      var sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, s ? '#2b5fd9' : '#3d8bff'); sky.addColorStop(1, s ? '#9fd0ff' : '#cfe6ff'); x.fillStyle = sky; x.fillRect(0, 0, w, h);
      halftone(x, w * .62, h * .5, h * .34, s ? '#ffe36b' : '#ff7a2f', Math.max(5, w * .03));
      x.fillStyle = '#141414'; x.beginPath(); x.moveTo(0, h * .72);
      for (var i = 0; i <= 12; i++) x.lineTo(i / 12 * w, h * (.7 + .08 * Math.sin(i * 1.3 + s)));
      x.lineTo(w, h); x.lineTo(0, h); x.fill();
      x.strokeStyle = '#141414'; x.lineWidth = Math.max(1.5, w * .008);
      for (var b = 0; b < 3; b++) { var bx = w * (.2 + b * .09), by = h * (.25 + b * .05); x.beginPath(); x.moveTo(bx - 9, by); x.quadraticCurveTo(bx - 4, by - 6, bx, by); x.quadraticCurveTo(bx + 4, by - 6, bx + 9, by); x.stroke(); }
      grainOver(x, w, h); x.restore();
    },
    function ticket(x, w, h, r, s) { // a ticket stub with a stamp
      x.fillStyle = '#efe4cc'; x.beginPath(); x.rect(0, 0, w, h); x.fill();
      x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, h / 2, h * .14, 0, 7); x.arc(w, h / 2, h * .14, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
      x.setLineDash([4, 5]); x.strokeStyle = 'rgba(20,20,20,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(w * .72, 6); x.lineTo(w * .72, h - 6); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#141414'; var fs = h * .26; x.font = '800 ' + Math.round(fs) + 'px Syne,sans-serif'; while (x.measureText('ADMIT ONE').width > w * .6 && fs > 8) { fs *= .92; x.font = '800 ' + Math.round(fs) + 'px Syne,sans-serif'; } x.fillText('ADMIT ONE', w * .07, h * .45);
      x.font = '500 ' + Math.round(Math.min(h * .1, w * .035)) + 'px "Space Grotesk",monospace'; x.fillText((s ? 'SIDE B' : 'SIDE A') + ' · NO. 0046 · 23:00', w * .07, h * .7);
      x.save(); x.translate(w * .86, h * .5); x.rotate(-.35); x.strokeStyle = s ? '#2a7de1' : '#d8382a'; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, h * .27, 0, 7); x.stroke();
      x.fillStyle = x.strokeStyle; x.font = '700 ' + Math.round(h * .12) + 'px "Space Grotesk",monospace'; x.textAlign = 'center'; x.fillText('PLAYED', 0, h * .04); x.restore();
      grainOver(x, w, h);
    },
    function star(x, w, h, r, s) { // a torn green sheet with a starburst
      torn(x, w, h, r, w * .04); x.fillStyle = s ? '#ff8fc7' : '#3fbf6a'; x.fill(); x.save(); x.clip();
      x.translate(w / 2, h / 2); x.fillStyle = '#141414'; x.beginPath();
      for (var i = 0; i < 28; i++) { var a = i / 28 * Math.PI * 2, rr = (i % 2 ? .3 : .46) * Math.min(w, h); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      x.closePath(); x.fill(); x.fillStyle = '#efe4cc'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '800 ' + Math.round(Math.min(w, h) * .2) + 'px Syne,sans-serif'; x.fillText(s ? 'SOFT' : 'LOUD', 0, 2); x.restore();
      grainOver(x, w, h);
    },
    function speaker(x, w, h, r, s) { // a yellow card with a speaker cone in halftone rings
      x.fillStyle = s ? '#b7a6ff' : '#ffd23a'; x.fillRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2, R = Math.min(w, h) * .42;
      for (var k = 5; k > 0; k--) { x.fillStyle = k % 2 ? '#141414' : (s ? '#b7a6ff' : '#ffd23a'); x.beginPath(); x.arc(cx, cy, R * k / 5, 0, 7); x.fill(); }
      halftone(x, cx, cy, R * .55, s ? '#e9e2ff' : '#fff1a8', Math.max(4, w * .035));
      x.fillStyle = '#141414'; x.beginPath(); x.arc(cx, cy, R * .12, 0, 7); x.fill();
      grainOver(x, w, h);
    },
    function note(x, w, h, r, s) { // a strip of lined paper with a scribbled note
      torn(x, w, h, r, h * .06); x.fillStyle = '#f6f1e4'; x.fill(); x.save(); x.clip();
      x.strokeStyle = 'rgba(70,120,200,.35)'; x.lineWidth = 1; for (var y = h * .2; y < h; y += h * .2) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
      x.strokeStyle = 'rgba(210,60,60,.5)'; x.beginPath(); x.moveTo(w * .08, 0); x.lineTo(w * .08, h); x.stroke();
      x.fillStyle = '#1c2a6b'; x.font = 'italic 400 ' + Math.round(h * .34) + 'px Fraunces,serif'; x.fillText(s ? 'keep it low after ten' : 'turn it up at six', w * .13, h * .62);
      x.strokeStyle = '#1c2a6b'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * .78, h * .8); x.quadraticCurveTo(w * .9, h * .9, w * .95, h * .55); x.stroke();
      x.beginPath(); x.moveTo(w * .92, h * .6); x.lineTo(w * .95, h * .55); x.lineTo(w * .97, h * .63); x.stroke();
      grainOver(x, w, h); x.restore();
    },
  ];
  // where each scrap lands in the collage box: centre, width (of the box's short side), aspect, turn
  var PLACE = [[.3, .36, .78, .7, -.06], [.72, .22, .7, .42, .07], [.76, .64, .5, .9, -.12], [.2, .74, .42, 1, .1], [.5, .9, .82, .26, -.04]];
  var scraps = [[], []], shown = [1, 0, 0, 0, 0];
  function buildScraps(side) {
    var bw = collage.clientWidth, bh = collage.clientHeight, base = Math.min(bw, bh * 1.45), dpr = Math.min(devicePixelRatio || 1, 2);
    scraps[side] = PLACE.map(function (pl, i) {
      var w = base * pl[2] * .74, h = w * pl[3], c = document.createElement('canvas'), pad = 12;
      c.width = Math.ceil((w + pad * 2) * dpr); c.height = Math.ceil((h + pad * 2) * dpr);
      var x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(pad, pad);
      x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 8; x.shadowOffsetY = 4; DRAW[i](x, w, h, rng(31 + i * 7 + side * 3), side); x.restore();
      // a strip of tape across the top edge
      var r = rng(91 + i + side), tw = w * .34, th = Math.max(14, h * .12);
      x.save(); x.translate(w * (.3 + r() * .4), 0); x.rotate((r() - .5) * .45); x.fillStyle = 'rgba(232,221,190,.8)';
      x.beginPath(); x.moveTo(-tw / 2, -th / 2); for (var k = 0; k <= 4; k++) x.lineTo(-tw / 2 + (k % 2 ? 3 : 0), -th / 2 + k * th / 4);
      x.lineTo(tw / 2, th / 2); for (k = 4; k >= 0; k--) x.lineTo(tw / 2 - (k % 2 ? 3 : 0), -th / 2 + k * th / 4); x.closePath(); x.fill(); x.restore();
      return { c: c, w: w + pad * 2, h: h + pad * 2 };
    });
  }

  // ---- layout
  var CW = 0, CH = 0, MW = 0, MH = 0;
  function resize() {
    DEMO.fitCanvas(collage, cg); DEMO.fitCanvas(meter, mg);
    CW = collage.clientWidth; CH = collage.clientHeight; MW = meter.clientWidth; MH = meter.clientHeight;
    buildScraps(0); buildScraps(1); measureWord(); lastSig = '';
  }
  var WORD = (T ? T.words[1] : 'Mixtape').toUpperCase(), letters = [];
  function measureWord() {
    var fs = MH * 1.28; mg.font = '800 ' + fs + 'px Syne,sans-serif';
    var widths = WORD.split('').map(function (ch) { return mg.measureText(ch).width; }), gap = fs * .02;
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (WORD.length - 1), sx = MW / total, x = 0;
    letters = WORD.split('').map(function (ch, i) { var l = { ch: ch, x: x, w: widths[i] * sx, fs: fs, sx: sx }; x += (widths[i] + gap) * sx; return l; });
  }
  function level(i, ph) {
    var s = sideI * 1.7;
    var v = .16 + .5 * Math.abs(Math.sin(ph * 5.3 + i * 1.31 + s)) * (.55 + .45 * Math.sin(ph * 2.1 + i * .77)) + .26 * Math.abs(Math.sin(ph * 13.7 + i * 2.9 + s));
    return Math.max(.05, Math.min(1, v));
  }

  // ---- input
  var sc = DEMO.vscroll({ max: TR - .001, wheel: .0005, ease: .1 });
  var boost = [], lastSig = '', lastTrack = -1;
  addEventListener('click', function () {
    sideI = 1 - sideI; var S = SIDES[sideI];
    document.body.style.setProperty('--acc', css(S.acc)); sideEl.textContent = S.name; drawReel(S.acc); buildTracks(); lastTrack = -1; lastSig = '';
  });

  function frame() {
    var ph = Math.max(0, Math.min(TR - .001, sc.cur)), S = SIDES[sideI], P = DEMO.pointer;
    var mr = meter.getBoundingClientRect(), over = P.active && P.y >= mr.top && P.y <= mr.bottom && P.x >= mr.left && P.x <= mr.right;
    var moving = false;
    letters.forEach(function (l, i) {
      var want = over && P.x - mr.left >= l.x && P.x - mr.left <= l.x + l.w ? 1 : 0;
      var b = boost[i] || 0, nb = b + (want - b) * (reduce ? 1 : .18); if (Math.abs(nb - want) < .002) nb = want; boost[i] = nb; if (nb !== b) moving = true;
    });
    var ti = Math.floor(ph);
    shown.forEach(function (v, k) {
      var want = k <= ti ? 1 : 0, nv = reduce ? want : v + (want - v) * (want ? .16 : .3); if (Math.abs(nv - want) < .003) nv = want;
      if (nv !== v) moving = true; shown[k] = nv;
    });
    var sig = [ph.toFixed(4), sideI, boost.map(function (b) { return b.toFixed(3); }).join(), shown.map(function (b) { return b.toFixed(3); }).join(), CW, MW].join();
    if (sig !== lastSig) {
      lastSig = sig;
      // reel, counter and track list
      reel.style.transform = 'rotate(' + (ph * 540).toFixed(1) + 'deg)';
      var secs = Math.floor(ph * 210); timeEl.textContent = Math.floor(secs / 60) + ':' + ('0' + secs % 60).slice(-2);
      if (ti !== lastTrack) { rows.forEach(function (r, i) { r.classList.toggle('on', i === ti); }); lastTrack = ti; }
      rows.forEach(function (r, i) { r.querySelector('u').style.transform = 'scaleX(' + (i < ti ? 1 : i === ti ? (ph - ti) : 0).toFixed(3) + ')'; });

      // collage
      cg.clearRect(0, 0, CW, CH);
      scraps[sideI].forEach(function (s, k) {
        var e = shown[k]; if (e <= 0) return; var pl = PLACE[k], q = 1 - e;
        cg.save(); cg.globalAlpha = Math.min(1, e * 1.6); cg.translate(pl[0] * CW, pl[1] * CH); cg.rotate(pl[4] + q * .25 * (k % 2 ? 1 : -1)); cg.scale(1 + q * .4, 1 + q * .4);
        cg.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); cg.restore();
      });

      // the meter word
      mg.clearRect(0, 0, MW, MH);
      var base = MH * .97, cap = letters.length ? letters[0].fs * .72 : 0;
      letters.forEach(function (l, i) {
        var lv = Math.min(1, level(i, ph) + boost[i] * .45), pk = 0;
        for (var k = 0; k < 6; k++) pk = Math.max(pk, Math.min(1, level(i, ph - k * .025) + boost[i] * .45));
        mg.save(); mg.translate(l.x, base); mg.scale(l.sx, 1); mg.font = '800 ' + l.fs + 'px Syne,sans-serif';
        mg.fillStyle = css(FG, .07); mg.fillText(l.ch, 0, 0);
        mg.lineWidth = 1.2 / l.sx; mg.strokeStyle = css(FG, .22); mg.strokeText(l.ch, 0, 0);
        mg.beginPath(); mg.rect(-2, -lv * cap, l.w / l.sx + 4, lv * cap + 4); mg.clip();
        mg.fillStyle = css(S.acc); mg.fillText(l.ch, 0, 0);
        mg.globalCompositeOperation = 'source-atop'; mg.fillStyle = mg.createPattern(speck, 'repeat'); mg.fillRect(-2, -cap * 1.1, l.w / l.sx + 4, cap * 1.2);
        mg.restore();
        mg.fillStyle = css(FG, .85); mg.fillRect(l.x + l.w * .08, base - pk * cap - 3, l.w * .84, 3);
      });
    }
    requestAnimationFrame(frame);
  }
  DEMO.fonts(['800 40px Syne', 'italic 400 40px Fraunces', '500 12px "Space Grotesk"', '300 40px "Inter Tight"']).then(function () {
    drawReel(SIDES[0].acc); buildTracks(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
  });
})();
