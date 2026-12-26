// What's on, from the library's "Mixtape meter": a grainy, photocopied page. Scrolling through the section plays
// the week like a tape: the counter runs from Monday to Sunday, the list moves down, the reel turns, every letter of
// the giant word along the bottom fills like a level meter with its own peak line, and at each new night a paper
// scrap (a poster, a ticket stub, a starburst, a speaker card, a note) is slapped onto the collage. Pointing at a
// letter pumps it up; the Side button flips to next week. Our own code, art and listings.
(function () {
  var sec = document.getElementById('whatson'), stick = sec.querySelector('.wo-stick');
  var collage = document.getElementById('collage'), cg = collage.getContext('2d');
  var meter = document.getElementById('meter'), mg = meter.getContext('2d');
  var tracksEl = document.getElementById('tracks'), sideBtn = document.getElementById('side'), timeEl = document.getElementById('tapeTime');
  var reel = document.getElementById('reel'), reduce = S.reduce;
  var SIDES = [
    { label: 'Side A · this week', next: 'Show next week', word: 'THIS WEEK', tracks: [
      ['MON', 'Pie & board games', 'Pick a game off the shelf, we bring the pie', '18:00'],
      ['TUE', 'Quiz night', 'Eight rounds, teams of up to six, free to play', '20:00'],
      ['WED', 'Folk session in the snug', 'Bring an instrument or just listen', '20:30'],
      ['THU', 'Open mic', 'Sign up from 19:00, three songs each', '20:00'],
      ['FRI', 'Live: The Night Ferries', 'Five-piece soul and swing, free entry', '21:00'],
      ['SAT', 'Live: Copper & Coal', 'Loud guitars, louder harmonies, £5 on the door', '21:30'],
      ['SUN', 'Roast & slow records', 'Vinyl from the house collection, all afternoon', '13:00'],
    ] },
    { label: 'Side B · next week', next: 'Show this week', word: 'NEXT WEEK', tracks: [
      ['MON', 'Pie & board games', 'The chess club takes the back table', '18:00'],
      ['TUE', 'Quiz night: music special', 'Name that intro, eight rounds', '20:00'],
      ['WED', 'Songwriters in the round', 'Four writers, one stage, turns each', '20:30'],
      ['THU', 'Open mic', 'Sign up from 19:00, three songs each', '20:00'],
      ['FRI', 'Live: Paper Lanterns', 'Indie pop with a horn section, free entry', '21:00'],
      ['SAT', 'Live: The Low Tides', 'Surf rock and sea shanties, £5 on the door', '21:30'],
      ['SUN', 'Roast & slow records', 'Guest selector: the landlord\'s dad', '13:00'],
    ] },
  ];
  var sideI = 0, rows = [], CW, CH, MW, MH, letters = [], boost = [], peak = [], lastTrack = -1, lastSig = '';
  var COL = ['#d4553a', '#ffb547', '#4fc1b0', '#f5e8d2', '#e98a6b', '#ffd98a', '#9fd8cf'];

  // grain for the whole stage, made once
  (function () { var n = document.createElement('canvas'); n.width = n.height = 140; var x = n.getContext('2d'), id = x.createImageData(140, 140);
    for (var i = 0; i < id.data.length; i += 4) { var v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    x.putImageData(id, 0, 0); stick.style.setProperty('--grain', 'url(' + n.toDataURL() + ')'); })();

  function drawReel() {
    var h = '<circle cx="50" cy="50" r="46" fill="none" stroke="#f5e8d2" stroke-width="3"/><circle cx="50" cy="50" r="12" fill="#d4553a"/>';
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; h += '<circle cx="' + (50 + Math.cos(a) * 28).toFixed(1) + '" cy="' + (50 + Math.sin(a) * 28).toFixed(1) + '" r="9" fill="none" stroke="#f5e8d2" stroke-width="2.5"/>'; }
    reel.innerHTML = h;
  }
  function buildTracks() {
    var S2 = SIDES[sideI]; tracksEl.innerHTML = '';
    rows = S2.tracks.map(function (t) {
      var li = document.createElement('li');
      li.innerHTML = '<i>' + t[0] + '</i><span>' + t[1].replace('&', '&amp;') + '<small>' + t[2].replace('&', '&amp;') + '</small></span><s>' + t[3] + '</s><u></u>';
      tracksEl.appendChild(li); return li;
    });
    sideBtn.textContent = S2.label; sideBtn.setAttribute('aria-label', S2.next);
    lastTrack = -1; lastSig = ''; measureWord();
  }
  // ---- paper scraps
  function torn(x, w, h, seed) {
    x.beginPath(); x.moveTo(0, 0);
    for (var i = 0; i <= 12; i++) x.lineTo(w * i / 12, (i % 2 ? 4 : 0) + ((seed * 7 + i * 13) % 5));
    for (var j = 0; j <= 10; j++) x.lineTo(w - ((j % 2 ? 4 : 0)), h * j / 10);
    for (var k = 12; k >= 0; k--) x.lineTo(w * k / 12, h - ((k % 2 ? 5 : 0) + ((seed * 3 + k * 11) % 4)));
    x.closePath();
  }
  function scrap(x, kind, w, h, t, seed) {
    x.save();
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 14; x.shadowOffsetY = 6;
    if (kind === 0) { // a poster with a halftone sun
      torn(x, w, h, seed); x.fillStyle = '#efe2c8'; x.fill(); x.shadowColor = 'transparent';
      x.fillStyle = COL[seed % COL.length]; for (var yy = 10; yy < h * .6; yy += 9) for (var xx = 10; xx < w - 6; xx += 9) { var d = Math.hypot(xx - w * .6, yy - h * .3) / (w * .5); var r = Math.max(0, 3.8 * (1 - d)); if (r > .3) { x.beginPath(); x.arc(xx, yy, r, 0, 7); x.fill(); } }
      x.fillStyle = '#1a120d'; x.font = '800 ' + Math.round(w * .13) + 'px Syne'; x.textBaseline = 'alphabetic'; wrapText(x, t[1].toUpperCase(), 12, h * .72, w - 24, w * .14);
    } else if (kind === 1) { // a ticket stub
      x.fillStyle = COL[(seed + 1) % COL.length]; x.beginPath(); x.rect(0, 0, w, h * .55); x.fill(); x.shadowColor = 'transparent';
      x.fillStyle = '#1a120d'; x.beginPath(); x.arc(0, h * .275, 10, -Math.PI / 2, Math.PI / 2); x.arc(w, h * .275, 10, Math.PI / 2, Math.PI * 1.5); x.fill();
      x.setLineDash([4, 5]); x.strokeStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo(w * .72, 4); x.lineTo(w * .72, h * .55 - 4); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#1a120d'; x.font = '700 ' + Math.round(w * .09) + 'px "Space Grotesk"'; x.fillText('ADMIT ONE', 14, h * .2); x.font = '800 ' + Math.round(w * .11) + 'px Syne'; x.fillText(t[0] + ' ' + t[3], 14, h * .42);
    } else if (kind === 2) { // a starburst
      x.fillStyle = COL[(seed + 2) % COL.length]; x.beginPath(); for (var i = 0; i < 28; i++) { var a = i / 28 * Math.PI * 2, rr = i % 2 ? w * .34 : w * .5; x.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } x.closePath(); x.fill(); x.shadowColor = 'transparent';
      x.fillStyle = '#1a120d'; x.textAlign = 'center'; x.font = '800 ' + Math.round(w * .15) + 'px Syne'; x.fillText(t[0], w / 2, h / 2 - 2); x.font = '700 ' + Math.round(w * .09) + 'px "Space Grotesk"'; x.fillText(t[3], w / 2, h / 2 + w * .12);
    } else if (kind === 3) { // a speaker card
      x.fillStyle = '#ffb547'; x.fillRect(0, 0, w, h); x.shadowColor = 'transparent';
      for (var k = 5; k > 0; k--) { x.fillStyle = k % 2 ? '#1a120d' : '#ffb547'; x.beginPath(); x.arc(w / 2, h * .45, k * w * .075, 0, 7); x.fill(); }
      x.fillStyle = '#1a120d'; x.font = '700 ' + Math.round(w * .08) + 'px "Space Grotesk"'; x.textAlign = 'center'; x.fillText('LIVE · ' + t[0], w / 2, h * .9);
    } else { // a strip of lined paper with a note
      torn(x, w, h, seed); x.fillStyle = '#f5f0e2'; x.fill(); x.shadowColor = 'transparent';
      x.strokeStyle = 'rgba(80,140,200,.35)'; for (var l = 18; l < h; l += 14) { x.beginPath(); x.moveTo(6, l); x.lineTo(w - 6, l); x.stroke(); }
      x.fillStyle = '#2c1a6a'; x.font = 'italic 600 ' + Math.round(w * .085) + 'px "Inter Tight"'; wrapText(x, t[2], 10, 30, w - 20, w * .1);
    }
    // a strip of tape
    x.fillStyle = 'rgba(245,232,210,.55)'; x.save(); x.translate(w * .5, 0); x.rotate(-.12); x.fillRect(-w * .2, -8, w * .4, 16); x.restore();
    x.restore();
  }
  function wrapText(x, s, X, Y, maxW, lh) { var words = s.split(' '), line = ''; words.forEach(function (wd) { var t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > maxW && line) { x.fillText(line, X, Y); Y += lh; line = wd; } else line = t; }); x.fillText(line, X, Y); }
  var PLACE = [[.06, .1, -.12, 0], [.46, .02, .08, 1], [.18, .44, .14, 2], [.6, .38, -.06, 3], [.02, .66, .05, 4], [.4, .62, -.14, 0], [.68, .7, .1, 2]];

  function resize() {
    S.fit(collage, cg); S.fit(meter, mg);
    CW = collage.clientWidth; CH = collage.clientHeight; MW = meter.clientWidth; MH = meter.clientHeight;
    measureWord(); lastSig = '';
  }
  function measureWord() {
    if (!MW) return;
    var WORD = SIDES[sideI].word, fs = MH * 1.05;
    mg.font = '800 ' + fs + 'px Syne';
    var widths = WORD.split('').map(function (ch) { return mg.measureText(ch).width; }), gap = fs * .02;
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * (WORD.length - 1), pad = MW * .02, sx = (MW - pad * 2) / total, x = pad;
    letters = WORD.split('').map(function (ch, i) { var l = { ch: ch, x: x, w: widths[i] * sx, sx: sx, fs: fs }; x += (widths[i] + gap) * sx; return l; });
    boost = letters.map(function () { return 0; }); peak = letters.map(function () { return 0; });
  }
  function level(i, ph) {
    if (letters[i].ch === ' ') return 0;
    var base = .3 + .55 * Math.abs(Math.sin(ph * 2.6 + i * 1.7)) * (.6 + .4 * Math.abs(Math.sin(ph * 5.3 + i * .9)));
    return Math.min(1, Math.max(.06, base * Math.min(1, ph * 3 + .15) + boost[i]));
  }
  var P = { x: -1, y: -1, on: false };
  meter.addEventListener('pointermove', function (e) { var r = meter.getBoundingClientRect(); P.x = e.clientX - r.left; P.y = e.clientY - r.top; P.on = true; });
  meter.addEventListener('pointerleave', function () { P.on = false; });
  sideBtn.addEventListener('click', function () { sideI = 1 - sideI; buildTracks(); });

  function frame() {
    requestAnimationFrame(frame);
    if (!S.inView(sec)) return;
    var p = S.progress(sec), ph = p * 7.0, ti = Math.min(6, Math.floor(ph));
    var act = S.input.rate;
    letters.forEach(function (l, i) {
      var over = P.on && P.x >= l.x && P.x <= l.x + l.w;
      boost[i] += ((over && !reduce ? .7 : 0) - boost[i]) * .2;
      var lv = level(i, ph); if (lv > peak[i]) peak[i] = lv; else peak[i] -= .006 * act;
    });
    var sig = [ph.toFixed(4), sideI, boost.map(function (b) { return b.toFixed(3); }).join(), peak.map(function (b) { return b.toFixed(3); }).join(), CW, MW].join();
    if (sig === lastSig) return; lastSig = sig;
    if (ti !== lastTrack) { rows.forEach(function (r, i) { r.classList.toggle('on', i === ti); }); lastTrack = ti; timeEl.textContent = SIDES[sideI].tracks[ti][0] + ' ' + SIDES[sideI].tracks[ti][3]; }
    rows.forEach(function (r, i) { r.querySelector('u').style.transform = 'scaleX(' + (i < ti ? 1 : i === ti ? Math.min(1, ph - ti) : 0).toFixed(3) + ')'; });
    reel.style.transform = 'rotate(' + (p * 1080).toFixed(1) + 'deg)';
    // collage
    if (CW > 40) {
      cg.clearRect(0, 0, CW, CH);
      var sw = Math.min(CW * .34, CH * .42);
      SIDES[sideI].tracks.forEach(function (t, k) {
        var age = ph - k + .25; if (age < 0) return;
        var slap = reduce ? 1 : Math.min(1, age / .18), sc = 1 + (1 - slap) * .5, pl = PLACE[k];
        var kind = pl[3], w = kind === 2 ? sw * .9 : sw, h = kind === 1 ? sw * .62 : kind === 4 ? sw * .55 : kind === 2 ? sw * .9 : sw * 1.15;
        cg.save(); cg.globalAlpha = Math.min(1, slap * 1.5); cg.translate(pl[0] * CW + w / 2, pl[1] * CH + h / 2); cg.rotate(pl[2] * (1 + (1 - slap))); cg.scale(sc, sc); cg.translate(-w / 2, -h / 2);
        scrap(cg, kind, w, h, t, k + sideI * 3); cg.restore();
      });
    }
    // the meter word
    mg.clearRect(0, 0, MW, MH);
    mg.font = '800 ' + (letters[0] ? letters[0].fs : 100) + 'px Syne'; mg.textBaseline = 'alphabetic';
    var base = MH * .96, top = MH * .06;
    letters.forEach(function (l, i) {
      if (l.ch === ' ') return;
      var lv = level(i, ph), y = top + (base - top) * (1 - lv);
      mg.save(); mg.translate(l.x, base); mg.scale(l.sx, 1);
      mg.lineWidth = 1.5 / l.sx; mg.strokeStyle = 'rgba(245,232,210,.35)'; mg.strokeText(l.ch, 0, 0);
      mg.restore();
      mg.save(); mg.beginPath(); mg.rect(l.x - 2, y, l.w + 4, base - y + 4); mg.clip();
      var gr = mg.createLinearGradient(0, base, 0, top); gr.addColorStop(0, '#d4553a'); gr.addColorStop(.6, '#ffb547'); gr.addColorStop(1, '#fff1c9');
      mg.fillStyle = gr; mg.translate(l.x, base); mg.scale(l.sx, 1); mg.fillText(l.ch, 0, 0); mg.restore();
      var py = top + (base - top) * (1 - peak[i]);
      mg.fillStyle = '#f5e8d2'; mg.fillRect(l.x + l.w * .08, py - 2, l.w * .84, 3);
    });
  }
  drawReel();
  S.fonts(['800 40px Syne', '700 12px "Space Grotesk"', 'italic 600 14px "Inter Tight"']).then(function () {
    buildTracks(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame);
  });
})();
