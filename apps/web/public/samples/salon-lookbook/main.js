/* Kanghi & Kainchi (sample) — shared script: menu, motion layer, small page hooks. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = window.requestAnimationFrame.bind(window);
  root.classList.add('js');

  /* menu */
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    });
  }

  /* reveals: only things below the fold wait, and only once JS runs */
  var revealEls = [].slice.call(document.querySelectorAll('[data-r], .head.draw, .slot'));
  document.querySelectorAll('.head.draw path').forEach(function (p) {
    try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); } catch (e) {}
  });
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > window.innerHeight || r.left > window.innerWidth) {
        var sib = el.parentElement ? [].indexOf.call(el.parentElement.children, el) : 0;
        el.style.transitionDelay = Math.min(sib, 6) * 70 + 'ms';
        el.classList.add('wait');
        io.observe(el);
      }
    });
  }

  /* page headline: words drift apart as you scroll past (finished state at top) */
  var ph = document.querySelector('.page-h[data-split]');
  var words = [];
  if (ph) {
    var txt = ph.textContent.trim().split(/\s+/);
    ph.setAttribute('aria-label', ph.textContent.trim());
    ph.innerHTML = txt.map(function (w) { return '<span class="w" aria-hidden="true">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>'; }).join(' ');
    ph.classList.add('split');
    words = [].slice.call(ph.querySelectorAll('.w'));
  }

  /* pointer lean on line drawings and the voucher card */
  var leaners = [].slice.call(document.querySelectorAll('.lean, .tilt'));
  function lean(x, y) {
    root.classList.add('live');
    leaners.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var dx = (x - (r.left + r.width / 2)) / window.innerWidth;
      var dy = (y - (r.top + r.height / 2)) / window.innerHeight;
      if (el.classList.contains('tilt')) el.style.transform = 'perspective(700px) rotateY(' + (dx * 16).toFixed(2) + 'deg) rotateX(' + (-dy * 12).toFixed(2) + 'deg)';
      else el.style.transform = 'rotate(' + (dx * 6).toFixed(2) + 'deg) translate(' + (dx * 14).toFixed(1) + 'px,' + (dy * 8).toFixed(1) + 'px)';
    });
  }
  if (!reduce && leaners.length) {
    window.addEventListener('pointermove', function (e) { lean(e.clientX, e.clientY); }, { passive: true });
    window.addEventListener('pointerdown', function (e) { lean(e.clientX, e.clientY); }, { passive: true });
  }

  /* HOME signature: the cut. Scroll shortens the hair from long to a bob */
  var change = document.getElementById('change');
  var morph = null;
  if (change) {
    var LONG = 'M226 92 C160 86 124 132 126 196 C128 262 120 334 110 424 C140 434 176 428 200 412 C186 342 182 282 190 228 C200 196 232 162 266 168 C266 122 250 96 226 92 Z';
    var BOB = 'M226 92 C160 86 124 132 126 196 C128 228 126 252 130 280 C152 292 178 290 194 280 C188 262 186 246 190 228 C200 196 232 162 266 168 C266 122 250 96 226 92 Z';
    var SL = ['M150 130 C134 220 132 320 128 418', 'M176 112 C156 200 158 300 170 420', 'M210 100 C190 150 184 200 190 226'];
    var SB = ['M150 130 C140 180 142 230 150 276', 'M176 112 C160 160 160 220 172 282', 'M210 100 C190 140 186 190 190 226'];
    var nums = function (d) { return d.match(/-?\d+(\.\d+)?/g).map(Number); };
    var lerpPath = function (a, b, t) {
      var na = nums(a), nb = nums(b), i = 0;
      return a.replace(/-?\d+(\.\d+)?/g, function () { var v = na[i] + (nb[i] - na[i]) * t; i++; return v.toFixed(1); });
    };
    var svg = change.querySelector('.head-morph');
    var hair = svg.querySelector('.hair');
    var strands = svg.querySelectorAll('.hl');
    var blade = svg.querySelector('.blade');
    var letters = [].slice.call(change.querySelectorAll('.stretch span'));
    var num = change.querySelector('.ruler-n');
    var steps = [].slice.call(change.querySelectorAll('.change-step'));
    morph = function () {
      var r = change.getBoundingClientRect();
      var total = change.offsetHeight - window.innerHeight;
      var p = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
      if (reduce) p = r.top < window.innerHeight ? 1 : 0;
      var cut = Math.min(1, Math.max(0, (p - 0.25) / 0.55));
      letters.forEach(function (s, i) {
        var t = Math.min(1, Math.max(0, p * 2.6 - i * 0.18));
        s.style.transform = 'translateY(' + ((1 - t) * 70).toFixed(1) + '%) scaleY(' + (1.4 * (0.4 + 0.6 * t)).toFixed(3) + ')';
        s.style.color = t >= 1 && i === letters.length - 1 ? 'var(--acc)' : '';
      });
      hair.setAttribute('d', lerpPath(LONG, BOB, cut));
      strands.forEach(function (s, i) { if (SL[i]) s.setAttribute('d', lerpPath(SL[i], SB[i], cut)); });
      var by = 424 - (424 - 284) * cut;
      blade.setAttribute('y1', by); blade.setAttribute('y2', by);
      blade.style.opacity = cut > 0 && cut < 1 ? 1 : 0;
      num.textContent = Math.round(10 * cut);
      var on = cut <= 0 ? 0 : cut < 1 ? 1 : 2;
      steps.forEach(function (s, i) { s.classList.toggle('on', i === on); });
    };
  }

  /* LOOKBOOK: vertical scroll runs the spread sideways (desktop only, no wheel capture) */
  var lb = document.querySelector('.lb'), track = lb && lb.querySelector('.lb-track'), bar = lb && lb.querySelector('.lb-bar span');
  var wideLB = false;
  function sizeLB() {
    if (!lb) return;
    wideLB = window.innerWidth > 820 && !reduce;
    if (wideLB) lb.style.height = (track.scrollWidth - window.innerWidth + window.innerHeight) + 'px';
    else { lb.style.height = ''; track.style.transform = ''; }
  }
  function runLB() {
    if (!lb || !wideLB) return;
    var r = lb.getBoundingClientRect();
    var total = lb.offsetHeight - window.innerHeight + 62;
    var p = Math.min(1, Math.max(0, (62 - r.top) / Math.max(1, total)));
    track.style.transform = 'translate3d(' + (-p * (track.scrollWidth - window.innerWidth)).toFixed(1) + 'px,0,0)';
    bar.style.transform = 'scaleX(' + Math.max(0.02, p).toFixed(3) + ')';
    lb.querySelectorAll('.head.wait, .slot.wait').forEach(function (h) { if (h.getBoundingClientRect().left < window.innerWidth * 0.85) h.classList.remove('wait'); });
  }
  if (lb) { sizeLB(); if (bar) bar.style.transform = 'scaleX(0.02)'; window.addEventListener('resize', function () { sizeLB(); runLB(); }); }


  /* LOOKBOOK: a round label follows the pointer over a picture; a click or a tap opens the stylist's notes */
  var plates = [].slice.call(document.querySelectorAll('.plate'));
  if (plates.length) {
    var cur = document.createElement('div');
    cur.className = 'lb-cursor'; cur.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cur);
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    plates.forEach(function (pl) {
      var art = pl.querySelector('.plate-art'), btn = pl.querySelector('.plate-tap');
      if (!art || !btn) return;
      btn.addEventListener('click', function () {
        var on = !pl.classList.contains('notes-on');
        plates.forEach(function (o) { if (o !== pl) { o.classList.remove('notes-on'); var b = o.querySelector('.plate-tap'); if (b) b.setAttribute('aria-expanded', 'false'); } });
        pl.classList.toggle('notes-on', on);
        btn.setAttribute('aria-expanded', String(on));
        label(pl);
      });
      if (!fine || reduce) return;
      art.addEventListener('pointerenter', function () { label(pl); cur.classList.add('on'); });
      art.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
      art.addEventListener('pointermove', function (e) { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px'; if (!cur.classList.contains('on')) { label(pl); cur.classList.add('on'); } });
    });
    function label(pl) {
      var a = pl.querySelector('.plate-art');
      cur.innerHTML = '';
      var b = document.createElement('b'); b.textContent = a.getAttribute('data-price');
      cur.appendChild(b);
      cur.appendChild(document.createTextNode(pl.classList.contains('notes-on') ? 'Close the notes' : a.getAttribute('data-who') + '\u2019s notes'));
    }
    window.addEventListener('scroll', function () { cur.classList.remove('on'); }, { passive: true });
  }

  /* legal pages: reading line and contents */
  var line = document.querySelector('.readline span');
  var tocLinks = [].slice.call(document.querySelectorAll('.ltoc a'));
  function runLegal() {
    if (line) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      line.style.transform = 'scaleX(' + (h > 0 ? window.scrollY / h : 0).toFixed(3) + ')';
    }
    if (tocLinks.length) {
      var cur = tocLinks[0];
      tocLinks.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < window.innerHeight * 0.35) cur = a; });
      tocLinks.forEach(function (a) { a.classList.toggle('on', a === cur); });
    }
  }

  /* visit: the route draws as the map scrolls into view */
  var route = document.querySelector('.m-route');
  function runRoute() {
    if (!route || reduce) return;
    var r = route.ownerSVGElement.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight * 0.7)));
    if (r.top < window.innerHeight * 0.3) p = 1;
    route.style.strokeDasharray = '8 6';
    route.style.opacity = (0.25 + 0.75 * p).toFixed(2);
    route.style.strokeDashoffset = ((1 - p) * 300).toFixed(0);
  }

  function onScroll() {
    var y = window.scrollY;
    if (words.length && !reduce) {
      var c = (words.length - 1) / 2;
      var k = Math.min(1, window.innerWidth / 1100);
      words.forEach(function (w, i) { w.style.transform = 'translateX(' + ((i - c) * Math.min(y, 400) * 0.06 * k).toFixed(1) + 'px)'; });
    }
    if (morph) morph();
    runLB(); runLegal(); runRoute();
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(function () { ticking = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* a price that ticks: counts from one rupee figure to another (only after a click, so nothing moves on load) */
  var fmt = function (n) { return '\u20b9' + Math.round(n).toLocaleString('en-IN'); };
  function tick(el, from, to) {
    if (reduce || from === to) { el.textContent = fmt(to); return; }
    var t0 = null, dur = 520;
    el.classList.add('ticking');
    (function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      var v = from + (to - from) * e;
      el.textContent = fmt(k < 1 ? Math.round(v / 10) * 10 : to);
      if (k < 1) raf(step); else el.classList.remove('ticking');
    })(performance.now());
  }
  window.KKtick = tick;

  /* HOME: menu prices at a level */
  var lviBtns = [].slice.call(document.querySelectorAll('.lvl button[data-lvi]'));
  lviBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var cur = lviBtns.filter(function (o) { return o.getAttribute('aria-pressed') === 'true'; })[0];
      var from = cur ? +cur.getAttribute('data-lvi') : 0, to = +b.getAttribute('data-lvi');
      lviBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      document.querySelectorAll('.tick[data-p]').forEach(function (el, i) {
        var p = el.getAttribute('data-p').split(',').map(Number);
        setTimeout(function () { tick(el, p[from], p[to]); }, reduce ? 0 : i * 60);
      });
    });
  });

  /* SERVICES: highlight a level column; its prices tick up from the level before */
  var lvBtns = [].slice.call(document.querySelectorAll('.lvl button[data-lv]'));
  var LVI = { 'Stylist': 0, 'Senior': 1, 'Art director': 2 };
  lvBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      lvBtns.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', String(on));
      var cells = [].slice.call(document.querySelectorAll('.ptable td[data-l]'));
      cells.forEach(function (td) { td.classList.remove('hl'); });
      if (on) cells.filter(function (td) { return td.getAttribute('data-l') === b.getAttribute('data-lv'); }).forEach(function (td, i) {
        var pr = td.querySelector('.pr'), to = +pr.getAttribute('data-v');
        var row = td.parentNode, lv = LVI[td.getAttribute('data-l')];
        var prev = lv > 0 ? +row.querySelectorAll('td[data-l] .pr')[lv - 1].getAttribute('data-v') : Math.round(to * 0.8 / 10) * 10;
        td.classList.add('hl');
        setTimeout(function () { tick(pr, prev, to); }, reduce ? 0 : (i % 8) * 40);
      });
    });
  });

  /* STYLISTS: one list, matches stay in ink */
  var fBtns = [].slice.call(document.querySelectorAll('.filters button'));
  var rows = [].slice.call(document.querySelectorAll('.st'));
  var count = document.querySelector('.count');
  var TAGS = { all: 'everyone', cut: 'cuts', colour: 'colour', grey: 'grey blending', correction: 'colour correction', curl: 'curls', treat: 'smoothening and care', bridal: 'bridal hair', men: 'men\u2019s cuts and beards', kids: 'kids\u2019 cuts' };
  fBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f'), n = 0;
      fBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      rows.forEach(function (r) {
        var hit = f === 'all' || r.getAttribute('data-tags').split(',').indexOf(f) > -1;
        r.classList.toggle('dim', !hit); r.classList.toggle('match', hit && f !== 'all');
        if (hit) n++;
      });
      count.textContent = f === 'all' ? 'Showing all ' + rows.length + '.' : n + ' of ' + rows.length + ' are good with ' + TAGS[f] + '; the rest step back.';
    });
  });
})();
