// Signal from noise: a made-up farm survey told one claim at a time. 240 dots, one for each farm that answered,
// start as a ploughed field of furrow rows under the title. Scroll and they lift, scatter like blown seed and
// pack into a dot-matrix of the chapter's figure; then the share of farms that said yes fills the figure in red
// from the bottom up while the count beside the claim rises. The one loaded word in each claim ("drought",
// "debt", "alone") starts as chunky pixel blocks and sharpens into clean type as the dots settle. Scroll on and
// the dots break up and re-form the next figure; scroll back and everything runs in reverse. Point at a dot to
// see which farm it is and how it answered. Figures are placeholders. Our own code; nothing moves until you do.
(function () {
  var T = DEMO.v, reduce = DEMO.reduce;
  var cv = document.getElementById('fx'), g = cv.getContext('2d');
  var intro = document.getElementById('intro'), chs = [].slice.call(document.querySelectorAll('.ch')), tip = document.getElementById('tip');
  function rgb(h) { h = h.replace('#', ''); var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mixA(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function css(c, al) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (al == null ? 1 : al) + ')'; }
  var BG = rgb(T ? T.bg : '#0e1730'), FG = rgb(T ? T.fg : '#f2ede1'), HOT = rgb(T ? T.acc : '#ef4b3a');
  var WHEAT = T ? mixA(rgb(T.muted), FG, .25) : rgb('#e9c46a');
  if (T) document.documentElement.style.setProperty('--wheat', css(WHEAT));
  var FONT = '800 {s} "Inter Tight"';

  var CH = [
    { fig: '71%', yes: 170, q: 'Changed crops after a dry season' },
    { fig: '54%', yes: 130, q: 'Expects debt past 2030' },
    { fig: '33%', yes: 79, q: 'Works the land alone' },
  ];
  var N = 240, MAXP = CH.length;
  var seed = 3; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var dots = []; for (var i = 0; i < N; i++) dots.push({ s: rnd() * .18, curl: (rnd() - .5) * 2, ph: rnd() * 6.28, id: 0 });
  // each dot is a farm with a number; shuffle the numbers so neighbours are not in order
  var ids = []; for (i = 0; i < N; i++) ids.push(i + 1); for (i = N - 1; i > 0; i--) { var j = (rnd() * (i + 1)) | 0, t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
  dots.forEach(function (d, k) { d.id = ids[k]; });

  var W, H, field = [], scatter = [], forms = [], box;
  // a dot-matrix of the figure: sample a hidden drawing on a grid fine enough for exactly N dots
  function figurePoints(text, bw, bh) {
    var c = document.createElement('canvas'); c.width = Math.ceil(bw); c.height = Math.ceil(bh);
    var x = c.getContext('2d'), size = bh * .95; x.font = FONT.replace('{s}', size + 'px'); x.textAlign = 'center'; x.textBaseline = 'middle';
    while (x.measureText(text).width > bw * .96 && size > 10) { size *= .95; x.font = FONT.replace('{s}', size + 'px'); }
    x.fillText(text, bw / 2, bh / 2 + size * .04);
    var data = x.getImageData(0, 0, c.width, c.height).data;
    function grid(step) {
      var out = [];
      for (var y = step / 2; y < bh; y += step) for (var xx = step / 2; xx < bw; xx += step) { var ix = (Math.round(y) * c.width + Math.round(xx)) * 4 + 3; if (data[ix] > 110) out.push([xx, y]); }
      return out;
    }
    var lo = 2, hi = 60, best = null;
    for (var k = 0; k < 26; k++) { var mid = (lo + hi) / 2, pts = grid(mid); if (pts.length >= N) { best = { pts: pts, step: mid }; lo = mid; } else hi = mid; }
    if (!best) best = { pts: grid(2), step: 2 };
    // drop the extra points evenly so exactly N remain
    var extra = best.pts.length - N, keep = [];
    best.pts.forEach(function (p, q) { if (extra > 0 && Math.floor((q + 1) * extra / best.pts.length) !== Math.floor(q * extra / best.pts.length)) return; keep.push(p); });
    keep = keep.slice(0, N); while (keep.length < N) keep.push(keep[keep.length % Math.max(1, keep.length)] || [bw / 2, bh / 2]);
    keep.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    // rank from the bottom up, for the rising red fill
    var byY = keep.map(function (p, q) { return q; }).sort(function (a, b) { return keep[b][1] - keep[a][1] || keep[a][0] - keep[b][0]; });
    var rank = []; byY.forEach(function (q, r) { rank[q] = r; });
    return { pts: keep, step: best.step, rank: rank };
  }
  function layout() {
    DEMO.fitCanvas(cv, g); W = cv.clientWidth; H = cv.clientHeight;
    var phone = W < 760;
    box = phone ? { x: 18, y: H * .42, w: W - 36, h: H * .3 } : { x: W * .47, y: H * .2, w: W * .48, h: H * .62 };
    // the ploughed field: furrow rows in perspective, sorted left to right
    field = []; seed = 9;
    var rows = 8, per = N / rows;
    for (var r = 0; r < rows; r++) {
      var y = H * (.55 + r * .03 + r * r * .0026), spread = W * (.62 + r * .07), sz = 1.6 + r * .32;
      for (var k = 0; k < per; k++) { var u = (k + .5) / per; field.push({ x: W * .5 + (u - .5) * spread, y: y + Math.sin(u * 7 + r) * 3, r: sz, row: r }); }
    }
    var fo = field.map(function (f, q) { return q; }).sort(function (a, b) { return field[a].x - field[b].x; });
    dots.forEach(function (d, q) { d.f = fo[q]; });
    scatter = []; seed = 21;
    for (var q = 0; q < N; q++) scatter.push({ x: W * (.04 + rnd() * .92), y: H * (.08 + rnd() * .84) });
    forms = CH.map(function (c) { return figurePoints(c.fig, box.w, box.h); });
    dirty = true;
  }

  var vs = DEMO.vscroll({ max: MAXP, wheel: .00028, touch: .0012, ease: reduce ? 1 : .08 });
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function stateAt(i, k) { // position and size of dot i in state k (0 = field, 1..3 = figures)
    if (k === 0) { var f = field[dots[i].f]; return [f.x, f.y, f.r]; }
    var F = forms[k - 1], p = F.pts[i]; return [box.x + p[0], box.y + p[1], F.step * .36];
  }

  // the loaded word: drawn in big pixel blocks that shrink as the dots settle
  var pc = document.createElement('canvas'), px = pc.getContext('2d');
  function pixelWord(el, block) {
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el), size = parseFloat(cs.fontSize), f = cs.fontWeight + ' ' + (size / block) + 'px ' + cs.fontFamily;
    px.font = f; var tw = Math.max(1, px.measureText(el.textContent).width);
    var w = Math.ceil(tw) + 1, h = Math.max(1, Math.ceil(r.height / block));
    pc.width = w; pc.height = h; px.font = f; px.textBaseline = 'middle'; px.fillStyle = css(HOT);
    px.fillText(el.textContent, 0, h / 2);
    var dw = r.width * w / tw;
    g.imageSmoothingEnabled = false; g.drawImage(pc, r.left, r.top, dw, h * block); g.imageSmoothingEnabled = true;
  }

  var hover = -1, lastP = -1, dirty = true, lastT = -1;
  function frame() {
    var p = vs.cur, t = DEMO.time();
    if (Math.abs(p - lastP) < 1e-5 && !dirty && t === lastT) { requestAnimationFrame(frame); return; }
    lastP = p; lastT = t; dirty = false;
    g.clearRect(0, 0, W, H);
    var k = Math.min(MAXP - 1, Math.floor(p)), d = p - k, kk = Math.min(MAXP, k + 1);
    if (p >= MAXP) { k = MAXP; d = 0; kk = MAXP; }
    var near = Math.round(p), settle = 1 - sm(.05, .38, Math.abs(p - near)), fieldW = 1 - sm(.05, .4, p);
    // furrow lines under the field
    if (fieldW > .01) {
      g.strokeStyle = css(WHEAT, .16 * fieldW); g.lineWidth = 1;
      for (var r = 0; r < 8; r++) { g.beginPath(); var first = true; field.forEach(function (f) { if (f.row !== r) return; if (first) { g.moveTo(f.x, f.y); first = false; } else g.lineTo(f.x, f.y); }); g.stroke(); }
    }
    var chi = near - 1, F = chi >= 0 ? forms[chi] : null, red = F ? CH[chi].yes * sm(.25, 1, settle) : 0;
    for (var i = 0; i < N; i++) {
      var D = dots[i], A = stateAt(i, k), B = stateAt(i, kk), S = scatter[i];
      var u = Math.max(0, Math.min(1, (d - D.s) / .82));
      var leave = sm(.08, .5, u), arrive = sm(.5, .92, u), x, y, rr;
      if (u < .5) { x = A[0] + (S.x - A[0]) * leave; y = A[1] + (S.y - A[1]) * leave; rr = A[2] + (2.2 - A[2]) * leave; }
      else { x = S.x + (B[0] - S.x) * arrive; y = S.y + (B[1] - S.y) * arrive; rr = 2.2 + (B[2] - 2.2) * arrive; }
      var loose = Math.sin(u * Math.PI); // how far from any shape the dot is
      x += D.curl * 60 * loose * Math.sin(u * Math.PI * 2); y -= 40 * loose * D.curl;
      if (!reduce) { x += Math.sin(t * .0011 + D.ph) * 5 * loose; y += Math.cos(t * .0009 + D.ph) * 5 * loose; }
      D.x = x; D.y = y; D.r = rr;
      var hot = F ? Math.max(0, Math.min(1, red - F.rank[i])) : 0;
      var col = mixA(WHEAT, HOT, hot);
      g.fillStyle = css(col, .55 + .45 * (1 - loose * .5));
      g.beginPath(); g.arc(x, y, Math.max(.8, rr), 0, 6.283); g.fill();
    }
    if (mouse.x > -1e3) pointAt();
    if (hover >= 0) { var hd = dots[hover]; g.strokeStyle = css(FG); g.lineWidth = 1.5; g.beginPath(); g.arc(hd.x, hd.y, hd.r + 5, 0, 6.283); g.stroke(); }
    // text: the intro and each chapter fade and slide with the scroll
    intro.style.opacity = (1 - sm(.06, .32, p)).toFixed(3); intro.style.transform = 'translateY(' + (-p * 60).toFixed(1) + 'px)';
    chs.forEach(function (el, c) {
      var dist = p - (c + 1), o = 1 - sm(.18, .5, Math.abs(dist));
      el.style.opacity = o.toFixed(3); el.style.transform = 'translateY(' + (-dist * 70).toFixed(1) + 'px)';
      var st = el.querySelector('.st'), s = 1 - sm(.04, .4, Math.abs(dist));
      var steps = [22, 16, 11, 7, 4, 2], block = steps[Math.min(steps.length - 1, Math.floor(s * steps.length))];
      var sharp = s > .93 || reduce;
      st.classList.toggle('px', !sharp);
      if (!sharp && o > .01) { g.globalAlpha = o; pixelWord(st, block); g.globalAlpha = 1; }
      var b = el.querySelector('.fig b'); b.textContent = Math.round(CH[c].yes * (c === chi ? sm(.25, 1, settle) : 0));
    });
    requestAnimationFrame(frame);
  }

  // pointing at a dot: which farm and how it answered
  var mouse = { x: -1e4, y: -1e4 };
  addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; pointAt(); });
  function pointAt() {
    var best = -1, bd = 16;
    for (var i = 0; i < N; i++) { var D = dots[i], dd = Math.hypot(D.x - mouse.x, D.y - mouse.y); if (dd < bd) { bd = dd; best = i; } }
    if (best !== hover) { hover = best; dirty = true; }
    if (best < 0) { tip.classList.remove('on'); return; }
    var near = Math.round(vs.cur), chi = near - 1, D = dots[best];
    tip.querySelector('b').textContent = 'Farm ' + ('00' + D.id).slice(-3);
    if (chi >= 0 && Math.abs(vs.cur - near) < .2) {
      var yes = forms[chi].rank[best] < CH[chi].yes;
      tip.querySelector('span').textContent = CH[chi].q + ': ' + (yes ? 'yes' : 'no');
    } else tip.querySelector('span').textContent = 'Answered all 18 questions';
    tip.classList.add('on');
    var tw = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(W - tw - 8, D.x - tw / 2)) + 'px'; tip.style.top = Math.max(8, D.y - tip.offsetHeight - 16) + 'px';
  }

  addEventListener('resize', layout);
  DEMO.fonts(['800 40px "Inter Tight"', '600 40px "Inter Tight"']).then(function () { layout(); requestAnimationFrame(frame); });
})();
