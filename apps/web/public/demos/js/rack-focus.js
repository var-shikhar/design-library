// Rack focus: twelve mugs, drawn in code, stand on a table at different depths. Only one is in focus; scroll, point or
// use the arrow keys to pull focus to the next, like a camera lens. Blur follows the distance from the focus plane, so
// mugs in between sharpen for a moment as the focus passes them. An AF frame hunts and locks, a lens scale on the right
// shows the focus distance and the caption racks its own type. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  // Each mug: glaze name, shape, colours, surface effect, size and price. Placeholder copy of our own.
  var M = [
    { n: 'Speckled Oat', shape: 'tall', body: '#e8dcc3', clay: '#c39a72', fx: 'speck', ml: 350, p: 34, x: .55, y: .64, d: .2, note: 'A warm oat glaze over buff stoneware. Iron in the clay rises through the glaze in the kiln as dark freckles, so no two mugs are spotted alike.' },
    { n: 'Celadon', shape: 'belly', body: '#a9c7b2', clay: '#cfb79a', fx: 'crackle', ml: 300, p: 38, x: .79, y: .42, d: .56, note: 'A pale sea-green glaze that pools deeper in the curves and settles into a fine crackle as it cools.' },
    { n: 'Tenmoku', shape: 'taper', body: '#3a2419', clay: '#b88a62', fx: 'break', ml: 320, p: 36, x: .43, y: .42, d: .63, note: 'A deep iron brown that breaks to rust wherever the glaze runs thin, so the rim and the edges glow orange.' },
    { n: 'Cobalt Drip', shape: 'squat', body: '#eeeadf', clay: '#c9a27c', fx: 'drip', c2: '#2747a5', ml: 380, p: 40, x: .68, y: .86, d: .04, note: 'Chalk-white body, rim dipped in cobalt. The blue is left to run down the walls in the firing and stops wherever it likes.' },
    { n: 'Shino Peach', shape: 'cup', body: '#e8b48c', clay: '#d1a77e', fx: 'carbon', ml: 240, p: 42, x: .92, y: .74, d: .3, note: 'A soft peach glaze with grey clouds where the kiln smoke caught it. Wide and low, for a long slow coffee.' },
    { n: 'Ash Green', shape: 'tall', body: '#7a8442', clay: '#b9926b', fx: 'runs', ml: 350, p: 36, x: .48, y: .24, d: .9, note: 'Wood-ash glaze that runs in fine streaks from rim to foot, olive where it is thick and gold where it is thin.' },
    { n: 'Chalk White', shape: 'tumbler', body: '#f2eee6', clay: '#c7a07a', fx: 'none', ml: 280, p: 30, x: .2, y: .58, d: .44, note: 'A dry, matte white tumbler with no handle, warm in the hand. The raw clay foot is left bare to show the throwing lines.' },
    { n: 'Moss Matte', shape: 'taper', body: '#56684c', clay: '#bf9671', fx: 'speck', light: true, ml: 320, p: 34, x: .63, y: .31, d: .76, note: 'A velvety moss green with pale flecks, like lichen on stone. Matte outside, glossy inside.' },
    { n: 'Ink Blue', shape: 'espresso', body: '#24345a', clay: '#c19a74', fx: 'speck', light: true, ml: 90, p: 24, x: .87, y: .22, d: .98, note: 'A small cup for one strong espresso, in a midnight blue with tiny pale stars in the glaze.' },
    { n: 'Iron Red', shape: 'belly', body: '#9a3a22', clay: '#b98e66', fx: 'gloss', ml: 300, p: 38, x: .42, y: .9, d: .11, note: 'A glossy red-brown that goes almost black at the rim. Round in the belly so it sits snugly in two hands.' },
    { n: 'Honey Amber', shape: 'squat', body: '#c88a31', clay: '#c19670', fx: 'pool', ml: 380, p: 38, x: .74, y: .6, d: .38, note: 'A clear amber glaze that collects in a darker pool just above the foot, like honey at the bottom of a jar.' },
    { n: 'Rose Quartz', shape: 'tumbler', body: '#e4b6ae', clay: '#cda07a', fx: 'dip', c2: '#f3e7df', ml: 280, p: 32, x: .55, y: .46, d: .5, note: 'Dipped twice at an angle: dusty rose below, milk white above. No handle, made for tea.' },
  ];
  var N = M.length;
  var SH = {
    tall: { wt: 96, wb: 92, top: 40, bot: 192, b: 0, h: 1, cx: 88 },
    squat: { wt: 120, wb: 110, top: 92, bot: 192, b: 5, h: 1, cx: 88 },
    taper: { wt: 104, wb: 74, top: 50, bot: 192, b: 0, h: 1, cx: 90 },
    belly: { wt: 92, wb: 86, top: 60, bot: 192, b: 16, h: 1, cx: 88 },
    tumbler: { wt: 88, wb: 76, top: 46, bot: 192, b: 0, h: 0, cx: 100 },
    cup: { wt: 128, wb: 66, top: 104, bot: 180, b: -6, h: 1, cx: 92, saucer: 1 },
    espresso: { wt: 72, wb: 66, top: 124, bot: 192, b: 2, h: 1, cx: 92 },
  };
  function rng(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function shade(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var t = k < 0 ? 0 : 255, a = Math.abs(k);
    return 'rgb(' + Math.round(r + (t - r) * a) + ',' + Math.round(g + (t - g) * a) + ',' + Math.round(b + (t - b) * a) + ')';
  }
  // One mug as an SVG string, in a 200 x 220 box. Every id carries a prefix so several can share a page.
  function mugSVG(m, id) {
    var s = SH[m.shape], cx = s.cx, L = cx - s.wt / 2, R = cx + s.wt / 2, l = cx - s.wb / 2, r = cx + s.wb / 2, T = s.top, B = s.bot, H = B - T;
    var ry = s.wt * .15, ryb = s.wb * .15, R1 = rng(id.length * 31 + m.n.length * 7 + m.ml);
    var body = 'M' + L + ',' + T + ' C' + (L - s.b) + ',' + (T + H * .35) + ' ' + (l - s.b) + ',' + (B - H * .3) + ' ' + l + ',' + B +
      ' A' + s.wb / 2 + ',' + ryb + ' 0 0 0 ' + r + ',' + B + ' C' + (r + s.b) + ',' + (B - H * .3) + ' ' + (R + s.b) + ',' + (T + H * .35) + ' ' + R + ',' + T +
      ' A' + s.wt / 2 + ',' + ry + ' 0 0 1 ' + L + ',' + T + 'Z';
    var dk = shade(m.body, -.35), lt = shade(m.body, .25), out = [];
    out.push('<svg viewBox="0 0 200 220" xmlns="' + NS + '" aria-hidden="true"><defs>');
    out.push('<clipPath id="' + id + 'c"><path d="' + body + '"/></clipPath>');
    out.push('<linearGradient id="' + id + 's" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".2" stop-color="#000" stop-opacity=".06"/><stop offset=".33" stop-color="#fff" stop-opacity="' + (m.fx === 'none' ? .12 : .3) + '"/><stop offset=".47" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>');
    out.push('<radialGradient id="' + id + 'g"><stop offset="0" stop-color="#1a1209" stop-opacity=".42"/><stop offset="1" stop-color="#1a1209" stop-opacity="0"/></radialGradient>');
    out.push('<linearGradient id="' + id + 'v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + (m.fx === 'break' ? '#a55a2a' : m.body) + '"/><stop offset="1" stop-color="' + m.body + '" stop-opacity="0"/></linearGradient>');
    out.push('</defs>');
    // shadow on the table, cast to the lower right
    out.push('<ellipse cx="' + (cx + 16) + '" cy="' + (B + 6) + '" rx="' + (s.wb * .85 + (s.saucer ? 20 : 0)) + '" ry="' + (12 + (s.saucer ? 4 : 0)) + '" fill="url(#' + id + 'g)"/>');
    if (s.saucer) out.push('<ellipse cx="' + cx + '" cy="' + (B + 4) + '" rx="78" ry="15" fill="' + shade(m.body, -.12) + '"/><ellipse cx="' + cx + '" cy="' + (B + 1) + '" rx="74" ry="12" fill="' + lt + '"/><ellipse cx="' + cx + '" cy="' + (B + 1) + '" rx="44" ry="7" fill="' + shade(m.body, -.08) + '"/>');
    if (s.h) {
      var hx = R - 6, hy1 = T + H * .2, hy2 = T + H * .76, ox = Math.max(34, H * .34);
      var hp = 'M' + hx + ',' + hy1 + ' C' + (hx + ox) + ',' + (hy1 - 4) + ' ' + (hx + ox + 4) + ',' + (hy2 + 2) + ' ' + (hx - 2) + ',' + hy2;
      out.push('<path class="hit" d="' + hp + '" fill="none" stroke="' + shade(m.body, -.18) + '" stroke-width="' + Math.max(10, H * .1) + '" stroke-linecap="round"/>');
      out.push('<path d="' + hp + '" fill="none" stroke="' + lt + '" stroke-opacity=".45" stroke-width="2.4" stroke-linecap="round" transform="translate(-2,-2)"/>');
    }
    out.push('<path class="hit" d="' + body + '" fill="' + m.body + '"/>');
    out.push('<g clip-path="url(#' + id + 'c)">');
    var i, x, y;
    if (m.fx === 'drip') {
      out.push('<rect x="' + (L - 20) + '" y="' + (T - 20) + '" width="' + (s.wt + 40) + '" height="' + (32) + '" fill="' + m.c2 + '"/>');
      for (i = 0; i < 9; i++) { x = L + 6 + i * (s.wt - 12) / 8 + (R1() - .5) * 6; var len = 14 + R1() * H * .55, w = 6 + R1() * 7; out.push('<rect x="' + (x - w / 2) + '" y="' + (T + 4) + '" width="' + w + '" height="' + len + '" rx="' + w / 2 + '" fill="' + m.c2 + '"/>'); }
    }
    if (m.fx === 'dip') out.push('<path d="M' + (L - 30) + ',' + (T + H * .2) + ' L' + (R + 40) + ',' + (T + H * .62) + ' L' + (R + 40) + ',' + (T - 30) + ' L' + (L - 30) + ',' + (T - 30) + 'Z" fill="' + m.c2 + '"/>');
    if (m.fx === 'break') out.push('<rect x="' + (L - 20) + '" y="' + (T - 4) + '" width="' + (s.wt + 40) + '" height="' + (H * .22) + '" fill="url(#' + id + 'v)"/>');
    if (m.fx === 'runs') for (i = 0; i < 16; i++) { x = L + R1() * s.wt; out.push('<path d="M' + x + ',' + (T - 4) + ' q' + ((R1() - .5) * 6) + ',' + H * .4 + ' ' + ((R1() - .5) * 8) + ',' + (H * (.5 + R1() * .4)) + '" stroke="' + (R1() > .5 ? shade(m.body, -.3) : shade(m.body, .3)) + '" stroke-width="' + (1.2 + R1() * 2.2) + '" stroke-opacity=".55" fill="none" stroke-linecap="round"/>'); }
    if (m.fx === 'pool') out.push('<rect x="' + (L - 20) + '" y="' + (B - H * .42) + '" width="' + (s.wt + 40) + '" height="' + (H * .3) + '" fill="' + shade(m.body, -.32) + '" opacity=".55"/>');
    if (m.fx === 'carbon') for (i = 0; i < 6; i++) out.push('<ellipse cx="' + (L + R1() * s.wt) + '" cy="' + (T + R1() * H * .7) + '" rx="' + (6 + R1() * 14) + '" ry="' + (4 + R1() * 9) + '" fill="#5d5551" opacity="' + (.18 + R1() * .2) + '"/>');
    if (m.fx === 'crackle') for (i = 0; i < 22; i++) { x = L + R1() * s.wt; y = T + R1() * H * .8; out.push('<path d="M' + x + ',' + y + ' l' + ((R1() - .5) * 18) + ',' + ((R1() - .5) * 14) + ' l' + ((R1() - .5) * 16) + ',' + ((R1() - .5) * 12) + '" stroke="' + lt + '" stroke-width=".7" stroke-opacity=".7" fill="none"/>'); }
    if (m.fx === 'speck') for (i = 0; i < 90; i++) out.push('<circle cx="' + (L - 4 + R1() * (s.wt + 8)) + '" cy="' + (T + R1() * H) + '" r="' + (.5 + R1() * 1.5) + '" fill="' + (m.light ? '#efe6d2' : '#3d2a1c') + '" opacity="' + (.35 + R1() * .5) + '"/>');
    // the bare clay foot, with a wavy glaze line
    var fy = B - Math.max(12, H * .13), wave = 'M' + (l - 30) + ',' + (fy + 4);
    for (i = 0; i <= 8; i++) wave += ' Q' + (l - 20 + i * (s.wb + 40) / 8 - 6) + ',' + (fy + (i % 2 ? -3 : 5) + (R1() - .5) * 3) + ' ' + (l - 20 + i * (s.wb + 40) / 8) + ',' + (fy + (R1() - .5) * 3);
    out.push('<path d="' + wave + ' L' + (r + 40) + ',' + (B + 40) + ' L' + (l - 40) + ',' + (B + 40) + 'Z" fill="' + m.clay + '"/>');
    out.push('<path d="' + body + '" fill="url(#' + id + 's)"/>');
    if (m.fx === 'gloss' || m.fx === 'pool' || m.fx === 'crackle') out.push('<rect x="' + (L + s.wt * .24) + '" y="' + (T + 12) + '" width="' + (s.wt * .07) + '" height="' + (H * .6) + '" rx="4" fill="#fff" opacity=".38"/>');
    out.push('</g>');
    // the rim and the inside
    out.push('<ellipse cx="' + cx + '" cy="' + T + '" rx="' + s.wt / 2 + '" ry="' + ry + '" fill="' + (m.fx === 'drip' ? m.c2 : m.fx === 'dip' ? m.c2 : m.fx === 'break' ? '#a55a2a' : lt) + '"/>');
    out.push('<ellipse cx="' + cx + '" cy="' + (T + 1.5) + '" rx="' + (s.wt / 2 - 4.5) + '" ry="' + (ry - 3) + '" fill="' + (m.fx === 'dip' ? shade(m.c2, -.25) : dk) + '"/>');
    out.push('<path d="M' + (L + 5) + ',' + (T + 1) + ' A' + (s.wt / 2 - 5) + ',' + (ry - 3) + ' 0 0 0 ' + (R - 5) + ',' + (T + 1) + '" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="3"/>');
    out.push('</svg>');
    return out.join('');
  }

  // ----- layout -----
  var stage = document.getElementById('stage'), els = [], boxes = [];
  M.forEach(function (m, i) {
    var b = document.createElement('button'); b.className = 'mug'; b.type = 'button';
    b.setAttribute('aria-label', 'No. ' + (i + 1) + ', ' + m.n);
    b.innerHTML = mugSVG(m, 'm' + i);
    b.style.zIndex = String(Math.round((1 - m.d) * 100));
    stage.appendChild(b); els.push(b);
  });
  var scaleEl = document.getElementById('scale'), needle = document.getElementById('needle'), marks = [];
  // depth 0..1 to metres, and metres to a place on the focus scale
  function metres(d) { return .5 * Math.pow(10, d * 1.15); }
  var TICKS = [['0.5', 0], ['0.7', .127], ['1', .262], ['1.5', .415], ['2', .524], ['3', .677], ['5', .87], ['∞', 1.1]];
  function scaleY(d) { var r = scaleEl.clientHeight, top = 34, bot = r - 46; return bot - (Math.max(-.05, Math.min(1.1, d)) / 1.1) * (bot - top); }
  function buildScale() {
    [].slice.call(scaleEl.querySelectorAll('.tk,.lb,.mk')).forEach(function (e) { e.remove(); });
    marks = [];
    for (var k = 0; k <= 44; k++) { var t = document.createElement('i'); t.className = 'tk'; var dd = k / 40; t.style.top = scaleY(dd) + 'px'; t.style.width = (k % 4 === 0 ? 14 : 7) + 'px'; scaleEl.appendChild(t); }
    TICKS.forEach(function (tk) { var l = document.createElement('span'); l.className = 'lb'; l.textContent = tk[0]; l.style.top = scaleY(tk[1]) + 'px'; scaleEl.appendChild(l); });
    M.forEach(function (m) { var e = document.createElement('i'); e.className = 'mk'; e.style.top = scaleY(m.d) + 'px'; scaleEl.appendChild(e); marks.push(e); });
    marks[cur] && marks[cur].classList.add('on');
  }
  function layout() {
    var W = stage.clientWidth, Hh = stage.clientHeight, S = W < 640 ? Math.min(Hh * .22, W * .3) : Math.min(Hh * .34, W * .17);
    boxes = M.map(function (m, i) {
      var w = S * (1.22 - m.d * .66), h = w * 1.1, x = m.x * W - w / 2, y = m.y * Hh - h * .9;
      els[i].style.width = w + 'px'; els[i].style.height = h + 'px';
      return { x: x, y: y, w: w, h: h };
    });
    buildScale();
    dirty = true;
  }

  // ----- focus -----
  var cur = 0, f = M[0].d, fv = 0, ft = M[0].d, sheetOpen = false, dirty = true, lastBlur = [], af = document.getElementById('af');
  var afBox = null, px = 0, py = 0;
  function target(i, from) {
    i = (i + N) % N;
    if (i === cur && !sheetOpen) return;
    marks[cur] && marks[cur].classList.remove('on');
    cur = i; ft = M[i].d;
    marks[cur] && marks[cur].classList.add('on');
    if (reduce) { f = ft; fv = 0; }
    caption(i);
    dirty = true;
  }
  var capEl = document.getElementById('cap'), capT = 0;
  function caption(i, now) {
    var m = M[i], two = ('0' + (i + 1)).slice(-2);
    document.getElementById('crumb').innerHTML = 'Mug index / <b>' + two + '</b> ' + m.n;
    document.getElementById('count').innerHTML = two + ' <i>/ 12</i>';
    function put() {
      document.getElementById('capNo').textContent = 'No. ' + two + ' · ' + (m.fx === 'none' ? 'matte' : 'glazed') + ' stoneware';
      document.getElementById('capName').textContent = m.n;
      document.getElementById('capSpec').textContent = SHAPE_NAME[m.shape] + ' · ' + m.ml + ' ml · ' + m.p.toFixed(2);
    }
    if (reduce || now) { put(); return; }
    capEl.classList.add('out'); clearTimeout(capT);
    capT = setTimeout(function () { put(); capEl.classList.remove('out'); }, 220);
  }
  var SHAPE_NAME = { tall: 'Tall mug', squat: 'Wide mug', taper: 'Tapered mug', belly: 'Round mug', tumbler: 'Tumbler', cup: 'Latte cup and saucer', espresso: 'Espresso cup' };

  function frame() {
    // a lens that hunts a little: a spring that overshoots once, then settles
    var goal = sheetOpen ? 1.7 : ft;
    if (!reduce) { var a = (goal - f) * .16 - fv * .42; fv += a; f += fv; } else { f = goal; fv = 0; }
    if (Math.abs(goal - f) < .0004 && Math.abs(fv) < .0002) { if (f !== goal) dirty = true; f = goal; fv = 0; } else dirty = true;
    var p = DEMO.pointer, npx = (p.sx / innerWidth - .5), npy = (p.sy / innerHeight - .5);
    if (Math.abs(npx - px) > .0005 || Math.abs(npy - py) > .0005) { px = npx; py = npy; dirty = true; }
    if (dirty) {
      dirty = false;
      var breathe = 1 + (Math.min(f, 1.2) - .5) * .035;
      stage.style.transform = 'scale(' + breathe.toFixed(4) + ')';
      for (var i = 0; i < N; i++) {
        var m = M[i], dd = Math.abs(m.d - f), bl = Math.min(16, dd * 30) * (.7 + (1 - m.d) * .5);
        if (bl < .25) bl = 0;
        var ox = px * (.55 - m.d) * -34, oy = py * (.55 - m.d) * -14;
        els[i].style.transform = 'translate(' + (boxes[i].x + ox).toFixed(1) + 'px,' + (boxes[i].y + oy).toFixed(1) + 'px)';
        if (lastBlur[i] === undefined || Math.abs(lastBlur[i] - bl) > .08) {
          lastBlur[i] = bl;
          els[i].style.filter = bl ? 'blur(' + bl.toFixed(2) + 'px) saturate(' + (1 - Math.min(.35, bl / 40)).toFixed(3) + ') brightness(' + (1 + Math.min(.08, bl / 160)).toFixed(3) + ')' : 'none';
        }
      }
      // the AF frame follows the target mug, and locks when the focus lands
      var b = boxes[cur], sc = breathe, ox2 = px * (.55 - M[cur].d) * -34, oy2 = py * (.55 - M[cur].d) * -14;
      var W0 = stage.clientWidth, H0 = stage.clientHeight, ocx = stage.offsetLeft + W0 * .56, ocy = stage.offsetTop + H0 * .52;
      var bx = ocx + (b.x + ox2 - W0 * .56) * sc, by = ocy + (b.y + oy2 - H0 * .52) * sc;
      var tb = { x: bx - 6, y: by + b.h * .08 * sc, w: b.w * sc + 12, h: b.h * .9 * sc };
      if (!afBox || reduce) afBox = { x: tb.x, y: tb.y, w: tb.w, h: tb.h };
      else { for (var k in tb) afBox[k] += (tb[k] - afBox[k]) * .28; if (Math.abs(afBox.x - tb.x) > .3 || Math.abs(afBox.w - tb.w) > .3) dirty = true; }
      var lock = Math.abs(f - ft) < .012 && Math.abs(fv) < .003 && !sheetOpen;
      var grow = lock ? 0 : 10;
      af.style.transform = 'translate(' + (afBox.x - grow).toFixed(1) + 'px,' + (afBox.y - grow).toFixed(1) + 'px)';
      af.style.width = (afBox.w + grow * 2).toFixed(1) + 'px'; af.style.height = (afBox.h + grow * 2).toFixed(1) + 'px';
      af.classList.toggle('lock', lock); af.classList.toggle('on', !sheetOpen);
      document.getElementById('afTag').textContent = lock ? 'AF ● ' + metres(M[cur].d).toFixed(2) + ' m' : 'AF · seeking';
      document.getElementById('afDot').classList.toggle('lock', lock);
      document.getElementById('lens').textContent = 'f/2 · ' + (f > 1.08 ? '∞' : metres(f).toFixed(2) + ' m');
      needle.style.transform = 'translateY(' + scaleY(f).toFixed(1) + 'px)';
    }
    requestAnimationFrame(frame);
  }

  // ----- input -----
  var touched = false, acc = 0, lastStep = 0;
  function wake() { if (!touched) { touched = true; dirty = true; } }
  addEventListener('wheel', function (e) {
    if (sheetOpen) return; wake();
    acc += e.deltaY + e.deltaX; var now = performance.now();
    if (now - lastStep > 600) acc = e.deltaY + e.deltaX;
    if (Math.abs(acc) > 50 && now - lastStep > 230) { target(cur + (acc > 0 ? 1 : -1)); acc = 0; lastStep = now; }
  }, { passive: true });
  els.forEach(function (b, i) {
    b.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !sheetOpen) { wake(); target(i); } });
    b.addEventListener('click', function () { wake(); if (i === cur && Math.abs(f - ft) < .2) openSheet(); else target(i); });
    b.addEventListener('focus', function () { if (!sheetOpen) { wake(); target(i); } });
  });
  var sy = null;
  addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') sy = e.clientY; });
  addEventListener('pointerup', function (e) { if (sy != null && Math.abs(e.clientY - sy) > 40 && !sheetOpen) { wake(); target(cur + (e.clientY < sy ? 1 : -1)); } sy = null; });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheetOpen) { closeSheet(); return; }
    if (sheetOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); wake(); target(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); wake(); target(cur - 1); }
    else if (e.key === 'Enter' && document.activeElement === document.body) { wake(); openSheet(); }
  });

  // ----- detail sheet -----
  var sheet = document.getElementById('sheet'), veil = document.getElementById('veil'), add = document.getElementById('add'), bag = 0;
  function openSheet() {
    var m = M[cur], two = ('0' + (cur + 1)).slice(-2);
    var pic = document.getElementById('sheetPic'); pic.innerHTML = mugSVG(m, 'dsheet'); pic.style.setProperty('--glaze', m.c2 && m.fx === 'drip' ? m.c2 : m.body);
    document.getElementById('sheetNo').textContent = 'No. ' + two;
    document.getElementById('sheetName').textContent = m.n;
    document.getElementById('sheetNote').textContent = m.note;
    document.getElementById('sheetPrice').textContent = m.p.toFixed(2);
    var rows = [['Shape', SHAPE_NAME[m.shape]], ['Holds', m.ml + ' ml'], ['Clay', 'Stoneware, fired to 1260°'], ['Glaze', m.n + (m.fx === 'none' ? ', matte' : ', food safe')], ['Care', 'Dishwasher safe; hand wash keeps the shine']];
    document.getElementById('sheetSpec').innerHTML = rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('');
    add.textContent = 'Add to basket'; add.classList.remove('done');
    sheetOpen = true; sheet.classList.add('on'); veil.classList.add('on'); sheet.setAttribute('aria-hidden', 'false'); dirty = true;
    setTimeout(function () { document.getElementById('close').focus({ preventScroll: true }); }, 50);
  }
  function closeSheet() { sheetOpen = false; sheet.classList.remove('on'); veil.classList.remove('on'); sheet.setAttribute('aria-hidden', 'true'); dirty = true; els[cur].focus({ preventScroll: true }); }
  document.getElementById('close').addEventListener('click', closeSheet);
  veil.addEventListener('click', closeSheet);
  add.addEventListener('click', function () {
    bag++; var b = document.getElementById('bagN'); b.textContent = bag; b.classList.add('pop'); setTimeout(function () { b.classList.remove('pop'); }, 300);
    add.textContent = 'Added ✓'; add.classList.add('done');
  });

  layout(); caption(0, true);
  addEventListener('resize', layout);
  DEMO.fonts(['400 40px Fraunces', '500 12px "Space Grotesk"', '500 20px "Inter Tight"']).then(function () { dirty = true; });
  requestAnimationFrame(frame);
})();
