// Declassified: a made-up city archive opens an old file about a lost public garden. Every word of the file
// starts under a black bar. Scrolling is the release: word by word, each bar shrinks to a line at the baseline
// and slides off, a pencil tick lands beside each finished sentence and a RELEASED stamp thumps into the margin
// when a paragraph is complete. Scroll back and the file is redacted again. Point at a word still under its bar
// to peek through it. The tall file title is cropped by the toolbar as you start, and the last paragraph lifts
// the withheld labels on the site plan and draws the old walking route. Our own code, words and drawing;
// nothing moves until you scroll, point or press a key.
(function () {
  var reduce = DEMO.reduce;
  if (DEMO.v && DEMO.v.mode === 'dark') document.body.classList.add('is-dark');
  var mast = document.getElementById('mast'), title = document.getElementById('title'), bar = document.getElementById('bar');
  var doc = document.getElementById('doc'), sheet = document.getElementById('sheet'), card = document.getElementById('card');
  var cnt = document.getElementById('cnt'), meter = document.getElementById('meter'), plan = document.getElementById('plan'), planState = document.getElementById('planState');

  // ---- the file: every word here is our own placeholder history
  var PARAS = [
    { h: 'The garden', s: ['In the spring of 1931 the city planted a public garden on Lantern Street, between the tram depot and the river wall.', 'It had forty pear trees, a small glasshouse and a gate that was never locked.'] },
    { h: 'The closing', s: ['In 1958 the garden was closed without notice.', 'The minutes of that meeting were filed under the wrong number, and the glasshouse was sold for the value of its iron.'] },
    { h: 'The night planting', s: ['Residents kept planting after dark.', 'A survey in 1962 counted eleven new pear trees, a bench of railway sleepers and a sign that read Open to all, by order of nobody.'] },
    { h: 'The opening', s: ['This file is now open to everyone.', 'The gate, the trees and the sign are marked on the plan beside it.', 'Come and walk the old paths on the first Sunday of May.'] },
  ];
  var words = [], sentences = [], paras = [];
  PARAS.forEach(function (P, pi) {
    var sec = document.createElement('section'); sec.className = 'para';
    sec.innerHTML = '<span class="tag">0' + (pi + 1) + '</span><h2>' + P.h + '</h2><p class="txt tw"></p><div class="stamp">Released<small>Ref 0417 / ' + (pi + 1) + ' · 26 XII 2026</small></div>' + (pi === 3 ? '<span class="note">see the plan →</span>' : '');
    var p = sec.querySelector('.txt'), first = words.length;
    P.s.forEach(function (s) {
      var sFirst = words.length;
      s.split(' ').forEach(function (w, k) {
        var el = document.createElement('span'); el.className = 'wd';
        // names, numbers and the words that carry the story get a lighter bar, like a second censor's pen
        if (k > 0 && /^[A-Z0-9]/.test(w)) el.className += ' k';
        el.innerHTML = '<span class="t"></span><i class="bar2"></i>';
        el.firstChild.textContent = w;
        p.appendChild(el); p.appendChild(document.createTextNode(' '));
        words.push({ el: el, b: el.lastChild, f: -1, para: pi });
        el.addEventListener('pointerenter', function () { el.classList.add('peek'); });
        el.addEventListener('pointerleave', function () { el.classList.remove('peek'); });
      });
      var tick = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      tick.setAttribute('class', 'tick'); tick.setAttribute('viewBox', '0 0 22 18');
      tick.innerHTML = '<path d="M2 10c2 1 4 3 6 6 3-6 7-11 12-14"/>';
      sec.appendChild(tick);
      sentences.push({ a: sFirst, b: words.length - 1, tick: tick, on: false });
    });
    sheet.appendChild(sec);
    paras.push({ el: sec, a: first, b: words.length - 1, stamp: sec.querySelector('.stamp'), note: sec.querySelector('.note'), on: false });
  });
  var N = words.length;
  function pad3(n) { return ('00' + n).slice(-3); }
  cnt.textContent = '000 / ' + pad3(N);

  // ---- exhibit A: a site plan drawn in code, labels withheld until the last paragraph
  (function drawPlan() {
    var h = '';
    h += '<rect class="ln" x="14" y="14" width="252" height="252"/>';
    h += '<rect class="fn" x="14" y="14" width="96" height="58"/>';
    for (var i = 0; i < 12; i++) h += '<path class="fn" d="M' + (14 + i * 9) + ' 72L' + (14 + Math.min(96, i * 9 + 58)) + ' ' + (72 - Math.min(58, 96 - i * 9)) + '"/>';
    var river = 'M6 284'; for (var x = 6; x <= 274; x += 12) river += 'Q' + (x + 6) + ' ' + (x % 24 ? 280 : 288) + ' ' + (x + 12) + ' 284';
    h += '<path class="ln" d="' + river + '"/><path class="fn" d="M14 266H266"/>';
    // paths: a long walk and a cross walk
    h += '<path class="fn" d="M140 266V96M40 180H240" stroke-dasharray="2 3"/>';
    // forty pear trees in four rows along the long walk
    for (var r = 0; r < 4; r++) for (var c = 0; c < 10; c++) {
      var tx = r < 2 ? 112 - r * 22 : 168 + (r - 2) * 22, ty = 100 + c * 16.5;
      h += '<circle class="tr" cx="' + tx + '" cy="' + ty.toFixed(1) + '" r="5.2"/>';
    }
    // the glasshouse and the gate
    h += '<rect class="ln" x="196" y="196" width="56" height="34"/>';
    for (i = 0; i < 6; i++) h += '<path class="fn" d="M' + (198 + i * 9) + ' 228L' + (206 + i * 9) + ' 198"/>';
    h += '<path class="ln" d="M128 266l-10 -12M152 266l10 -12" stroke-width="2"/>';
    // the sign
    h += '<path class="ln" d="M226 112v18M216 104h20v9h-20z"/>';
    // the old walking route, drawn by the last paragraph
    h += '<path class="route" id="route" d="M140 262V182H62V124H140V100H218V140H224V184H236V196"/>';
    var labels = [['Gate', 140, 252], ['Pear walk', 63, 92], ['Glasshouse', 224, 244], ['The sign', 226, 98], ['Tram depot', 62, 47]];
    labels.forEach(function (L, k) {
      h += '<text x="' + L[1] + '" y="' + L[2] + '" text-anchor="middle">' + L[0] + '</text>';
      var w = L[0].length * 5.9 + 6;
      h += '<rect class="rb" data-k="' + k + '" x="' + (L[1] - w / 2) + '" y="' + (L[2] - 8) + '" width="' + w + '" height="10"/>';
    });
    plan.innerHTML = h;
  })();
  var route = document.getElementById('route'), rlen = route.getTotalLength();
  route.style.strokeDasharray = 'none';
  var rbars = [].slice.call(plan.querySelectorAll('.rb'));

  // ---- layout
  var VW, VH, top0, top1, titleH, barH = 52, wordTop = [], sheetH = 0;
  function fitTitle() {
    var pad = parseFloat(getComputedStyle(mast).paddingLeft) * 2;
    title.style.fontSize = '100px';
    var w = title.scrollWidth;
    var size = Math.max(48, Math.min(260, 100 * (VW - pad) / w * .985, VH * .3));
    title.style.fontSize = size + 'px';
  }
  function layout() {
    VW = innerWidth; VH = innerHeight;
    mast.style.transform = 'none'; bar.style.transform = 'none';
    fitTitle();
    var mh = mast.offsetHeight;
    titleH = title.offsetHeight;
    top0 = mh + 14;
    top1 = title.offsetTop + titleH * .5;
    wordTop = words.map(function (w) { var e = w.el, y = 0; while (e && e !== sheet) { y += e.offsetTop; e = e.offsetParent; } return y; });
    sentences.forEach(function (s) { s.tick.style.top = (wordTop[s.b] - paras[words[s.b].para].el.offsetTop + 4) + 'px'; });
    sheetH = sheet.offsetHeight;
    last = {};
  }

  // ---- scroll is the release
  var vs = DEMO.vscroll({ max: 1, wheel: .00028, touch: .0011 });
  var MAST = .08;
  var curY = 0, last = {};
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function frame() {
    var p = clamp(vs.cur, 0, 1);
    var m = ease(clamp(p / MAST, 0, 1));
    var barTop = top0 + (top1 - top0) * m;
    if (last.m !== m) {
      bar.style.transform = 'translateY(' + barTop.toFixed(1) + 'px)';
      mast.style.transform = 'translateY(' + (-m * titleH * .12).toFixed(1) + 'px)';
      doc.style.transform = 'translateY(' + (barTop + barH).toFixed(1) + 'px)'; doc.style.height = (VH - barTop - barH).toFixed(1) + 'px';
      card.style.transform = 'translateY(' + (barTop + barH + 34).toFixed(1) + 'px) rotate(1.6deg)';
      last.m = m;
    }
    var rel = clamp((p - MAST) / (1 - MAST - .03), 0, 1) * (N + 1.6);
    var released = 0;
    for (var i = 0; i < N; i++) {
      var w = words[i], f = clamp((rel - i) / 1.6, 0, 1);
      if (f >= 1) released++;
      if (Math.abs(f - w.f) < .002) continue;
      w.f = f;
      if (reduce) { w.b.style.setProperty('--o', (1 - f).toFixed(3)); continue; }
      // first the bar shrinks to a line on the baseline, then the line slides off to the right and fades
      var a = clamp(f / .55, 0, 1), b = clamp((f - .55) / .45, 0, 1);
      var sy = 1 - a * .9, tx = b * 115, sx = 1 - b * .7;
      w.b.style.transform = f <= 0 ? '' : 'translateX(' + tx.toFixed(1) + '%) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
      w.b.style.setProperty('--o', (1 - b).toFixed(3));
    }
    if (released !== last.rel) {
      cnt.textContent = pad3(released) + ' / ' + pad3(N);
      meter.style.width = (released / N * 100).toFixed(1) + '%';
      last.rel = released;
      sentences.forEach(function (s) { var on = released > s.b; if (on !== s.on) { s.on = on; s.tick.classList.toggle('on', on); } });
      paras.forEach(function (P) {
        var on = released > P.b;
        if (on === P.on) return;
        P.on = on;
        if (on) { P.stamp.classList.remove('off'); P.stamp.classList.add('on'); P.el.classList.remove('jolt'); void P.el.offsetWidth; P.el.classList.add('jolt'); }
        else { P.stamp.classList.remove('on'); P.stamp.classList.add('off'); }
        if (P.note) P.note.classList.toggle('on', on);
      });
    }
    // the last paragraph lifts the plan's labels and draws the old route
    var lp = paras[3], fp = clamp((rel - lp.a) / (lp.b - lp.a + 1.6), 0, 1);
    if (fp !== last.fp) {
      last.fp = fp;
      route.style.strokeDasharray = fp <= 0 ? '0 ' + rlen : (fp >= 1 ? '5 5' : (rlen * fp).toFixed(1) + ' ' + rlen);
      rbars.forEach(function (r, k) { var q = clamp(fp * 1.4 - k * .12, 0, 1); r.setAttribute('transform', 'translate(' + (q * 12).toFixed(1) + ' 0)'); r.style.opacity = (1 - q).toFixed(3); });
      planState.textContent = fp >= 1 ? '[ labels released ]' : '[ labels withheld ]';
    }
    // the file follows the word being released
    var vh = VH - (barTop + barH);
    var act = clamp(Math.floor(rel), 0, N - 1);
    var target = clamp(wordTop[act] - vh * .4, 0, Math.max(0, sheetH - vh - VH * .3));
    if (p < MAST + .01) target = 0;
    curY += (target - curY) * (reduce ? 1 : .09);
    if (Math.abs(curY - (last.y || 0)) > .05) { sheet.style.transform = 'translateY(' + (-curY).toFixed(1) + 'px)'; last.y = curY; }
    requestAnimationFrame(frame);
  }

  DEMO.fonts(['800 100px Syne', '700 14px Syne', '500 12px "Space Grotesk"', '500 14px "Inter Tight"', 'italic 400 20px "Instrument Serif"']).then(function () {
    layout();
    addEventListener('resize', layout);
    requestAnimationFrame(frame);
  });
})();
