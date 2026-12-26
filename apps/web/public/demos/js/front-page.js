// Front page: a made-up allotment society's monthly sheet, laid out like a broadsheet. It opens as a paste-up board:
// blue non-print guides, grey placeholder lines and the masthead letters lying loose. Scrolling sets the page: the
// letters drop onto the line one by one, the double rule and the column rules draw in ink, the column heads stamp
// in, the numbered notices slide into their slots, the figure draws itself and a "passed for press" stamp lands.
// Then pointing at a notice unfolds it and inks its number from the bottom up, a click pins it open, and the sort
// buttons reorder the numbered rows with a smooth move. Our own code, drawings and words.
(function () {
  var reduce = DEMO.reduce;
  var NOTES = [
    { id: 1, t: 'Water troughs back on', b: 'The mains go on again on the first Saturday. Check your trough for frost cracks before you fill it.', d: 1, p: 'All' },
    { id: 2, t: 'Seed swap at the hut', b: 'Bring spares in paper envelopes, labelled. Tea from ten, swapping until the biscuits run out.', d: 15, p: 'Hut' },
    { id: 3, t: 'Manure arrives Tuesday', b: 'Two loads by the gate. Barrows only, one heap per plot until everyone has had some.', d: 11, p: 'Gate' },
    { id: 4, t: 'Plot 14 needs a tenant', b: 'Half plot, sunny, with a shed that mostly keeps the rain out. Ask at the hut on Sundays.', d: 4, p: '14' },
    { id: 5, t: 'Lost: a green trowel', b: 'Last seen near the comfrey bed. Sentimental value only. Reward offered in rhubarb.', d: 8, p: '22' },
    { id: 6, t: 'Bonfires after dusk only', b: 'Dry material, small piles, and stay with it until it is out. Neighbours have washing out.', d: 20, p: 'All' },
    { id: 7, t: 'Shed roof fund: thank you', b: 'We reached the total. The new felt goes on as soon as the weather turns.', d: 27, p: 'Hut' },
  ];
  var list = document.getElementById('list'), mast = document.getElementById('mast');
  function pad(n) { return ('00' + n).slice(-3); }
  NOTES.forEach(function (n) {
    var li = document.createElement('li'); li.className = 'nr';
    li.innerHTML = '<div class="rt"><span class="num">' + pad(n.id) + '</span><span class="ti"></span><i class="lead"></i><span class="meta">' + n.d + ' Mar · Plot ' + n.p + '</span></div>' +
      '<div class="bd"><div><p></p></div></div><svg class="hr" viewBox="0 0 100 3" preserveAspectRatio="none"><line x1="0" y1="1.5" x2="100" y2="1.5" pathLength="1" stroke-width="1"/></svg>';
    li.querySelector('.ti').textContent = n.t; li.querySelector('p').textContent = n.b;
    list.appendChild(li); n.el = li; n.num = li.querySelector('.num'); n.hr = li.querySelector('.hr line');
  });

  // the masthead, letter by letter, each with a loose spot on the board
  var word = DEMO.word('The Plot', 0), letters = [];
  function rng(s) { return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  var R = rng(41);
  word.split('').forEach(function (ch, i) {
    var s = document.createElement('span'); s.textContent = ch === ' ' ? '\u00a0' : ch;
    if (i === word.length - 1 && ch !== ' ') { var em = document.createElement('em'); em.appendChild(s); mast.appendChild(em); } else mast.appendChild(s);
    letters.push({ el: s, dx: (R() - .5) * 220, dy: -50 + R() * 90, r: (R() - .5) * 80 });
  });

  // the figure: a spade in the soil, a seedling and a low sun, drawn as lines
  var cut = document.getElementById('cut'), NS = 'http://www.w3.org/2000/svg', strokes = [];
  function el(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); cut.appendChild(e); return e; }
  [
    ['circle', { cx: 228, cy: 46, r: 18 }],
    ['path', { d: 'M228,14 v-8 M252,22 l6,-6 M260,46 h8 M204,22 l-6,-6 M196,46 h-8' }],
    ['path', { d: 'M10,112 C60,104 110,118 160,110 S250,104 292,112' }],
    ['path', { d: 'M20,126 C70,120 120,132 170,125 S250,120 286,127' }],
    ['path', { d: 'M40,140 C90,135 140,145 190,139 S260,136 280,140' }],
    ['path', { d: 'M92,20 h22 M103,20 v58' }],
    ['path', { d: 'M88,78 h30 l-3,30 c-1,8 -23,8 -24,0 z' }],
    ['path', { d: 'M178,110 C177,96 178,86 182,74', class: 'sp' }],
    ['path', { d: 'M181,84 C170,74 158,76 152,82 C162,90 174,90 181,84 z', class: 'sp' }],
    ['path', { d: 'M182,78 C190,64 204,62 212,66 C206,78 194,82 182,78 z', class: 'sp' }],
    ['path', { d: 'M30,96 l8,-10 l8,10 M54,100 l6,-8 l6,8 M240,98 l7,-9 l7,9' }],
  ].forEach(function (d) { var e = el(d[0], d[1]); e.setAttribute('pathLength', '1'); strokes.push(e); });

  // the things that set themselves, each with its stretch of the scroll
  var rules = [].slice.call(document.querySelectorAll('.dl .rule line')), vrs = [].slice.call(document.querySelectorAll('.vr line'));
  var heads = [].slice.call(document.querySelectorAll('.hd')), greeks = [].slice.call(document.querySelectorAll('.greek'));
  var lede = document.getElementById('lede'), fig = document.getElementById('fig'), sowLis = [].slice.call(document.querySelectorAll('#sow li'));
  var free = document.getElementById('free'), freeN = document.getElementById('freeN'), next = document.getElementById('next'), ad = document.getElementById('ad');
  var stamp = document.getElementById('stamp'), guides = document.getElementById('guides'), ears = [].slice.call(document.querySelectorAll('.ear, .dl > span'));
  var sc = DEMO.vscroll({ max: 1, wheel: .00075, ease: .09 });
  function seg(p, a, b) { var x = Math.max(0, Math.min(1, (p - a) / (b - a))); return x * x * (3 - 2 * x); }
  function draw(line, k) { line.style.strokeDasharray = '1 1'; line.style.strokeDashoffset = (1 - k).toFixed(4); line.style.opacity = k > .002 ? 1 : 0; }
  function back(x) { var c = 1.6; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  var lastP = -1, set = false;
  function apply(p) {
    letters.forEach(function (L, i) {
      var k = back(seg(p, .02 + i * .028, .14 + i * .028)), u = 1 - k;
      L.el.style.transform = 'translate(' + (L.dx * u).toFixed(1) + 'px,' + (L.dy * u).toFixed(1) + 'px) rotate(' + (L.r * u).toFixed(1) + 'deg)';
      L.el.style.opacity = (.35 + .65 * Math.min(1, k * 1.4)).toFixed(3);
    });
    rules.forEach(function (r, i) { draw(r, seg(p, .12 + i * .04, .34 + i * .04)); });
    vrs.forEach(function (r, i) { draw(r, seg(p, .28 + i * .05, .56 + i * .05)); });
    ears.forEach(function (e, i) { var k = seg(p, .2 + i * .02, .34 + i * .02); e.style.opacity = k.toFixed(3); e.style.transform = 'translateY(' + ((1 - k) * 8).toFixed(1) + 'px)'; });
    heads.forEach(function (h, i) { var k = seg(p, .34 + i * .04, .44 + i * .04); h.style.opacity = k.toFixed(3); h.style.transform = 'scale(' + (1 + (1 - back(k)) * .35).toFixed(3) + ')'; h.style.transformOrigin = '0 50%'; });
    NOTES.forEach(function (n, i) {
      var k = seg(p, .42 + i * .045, .58 + i * .045);
      n.el.style.translate = ((1 - back(k)) * 60).toFixed(1) + 'px 0'; n.el.style.opacity = k.toFixed(3);
      draw(n.hr, seg(p, .5 + i * .045, .7 + i * .045));
    });
    var lk = seg(p, .5, .78); lede.style.opacity = lk.toFixed(3);
    lede.style.webkitMaskImage = lede.style.maskImage = 'linear-gradient(180deg,#000 ' + (lk * 120 - 20) + '%,transparent ' + (lk * 120) + '%)';
    strokes.forEach(function (s, i) { draw(s, seg(p, .58 + i * .025, .78 + i * .025)); });
    fig.style.opacity = seg(p, .82, .92).toFixed(3);
    sowLis.forEach(function (l, i) { var k = seg(p, .58 + i * .04, .7 + i * .04); l.style.opacity = k.toFixed(3); l.style.transform = 'translateY(' + ((1 - k) * 10).toFixed(1) + 'px)'; });
    var fk = seg(p, .74, .9); free.style.opacity = fk.toFixed(3); freeN.textContent = Math.round(fk * 3);
    next.style.opacity = seg(p, .84, .94).toFixed(3);
    var ak = seg(p, .88, .97); ad.style.opacity = ak.toFixed(3); ad.style.transform = 'rotate(' + ((1 - ak) * -4 - 1.2).toFixed(2) + 'deg)';
    greeks.forEach(function (gk, i) { gk.style.opacity = (1 - seg(p, .4 + i * .06, .62 + i * .06)).toFixed(3); });
    guides.style.opacity = (1 - seg(p, .82, .98) * .92).toFixed(3);
    var sk = seg(p, .94, 1); stamp.style.opacity = Math.min(1, sk * 2).toFixed(3); stamp.style.transform = 'rotate(-14deg) scale(' + (1.6 - .6 * back(sk)).toFixed(3) + ')';
    var was = set; set = p > .9; if (set !== was) { list.style.pointerEvents = set ? 'auto' : 'none'; document.getElementById('sort').style.pointerEvents = set ? 'auto' : 'none'; if (!set) NOTES.forEach(function (n) { n.el.classList.remove('open'); n.pin = false; }); }
  }
  list.style.pointerEvents = 'none'; document.getElementById('sort').style.pointerEvents = 'none';

  // reading: point to unfold, click to pin
  NOTES.forEach(function (n) {
    n.el.addEventListener('pointerenter', function () { if (set) n.el.classList.add('open'); });
    n.el.addEventListener('pointerleave', function () { if (!n.pin) n.el.classList.remove('open'); });
    n.el.addEventListener('click', function () { if (!set) return; n.pin = !n.pin; n.el.classList.toggle('open', n.pin || n.el.matches(':hover')); });
  });

  // sorting: the rows move to their new places (first, last, invert, play)
  var sortBtns = [].slice.call(document.querySelectorAll('#sort button'));
  sortBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      sortBtns.forEach(function (x) { x.classList.toggle('on', x === b); });
      var k = b.getAttribute('data-k');
      var order = NOTES.slice().sort(function (a, c) {
        if (k === 'date') return a.d - c.d;
        if (k === 'plot') { var na = isNaN(+a.p), nc = isNaN(+c.p); return na !== nc ? (na ? 1 : -1) : na ? a.p.localeCompare(c.p) || a.id - c.id : +a.p - +c.p; }
        return a.id - c.id;
      });
      var first = NOTES.map(function (n) { return n.el.getBoundingClientRect().top; });
      order.forEach(function (n) { list.appendChild(n.el); });
      NOTES.forEach(function (n, i) {
        var dy = first[i] - n.el.getBoundingClientRect().top;
        if (!dy || reduce) return;
        n.el.style.transition = 'none'; n.el.style.transform = 'translateY(' + dy + 'px)';
        n.el.getBoundingClientRect();
        n.el.style.transition = ''; n.el.style.transform = '';
      });
    });
  });

  function frame() {
    var p = Math.max(0, Math.min(1, reduce ? sc.target : sc.cur));
    if (Math.abs(p - lastP) > .0004) { apply(p); lastP = p; }
    requestAnimationFrame(frame);
  }
  apply(0); lastP = 0; requestAnimationFrame(frame);
})();
