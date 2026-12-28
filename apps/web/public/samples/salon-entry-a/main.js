/* Marlowe & Finch (sample) — shared script: menu, motion layer, small page hooks. */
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
  var revealEls = [].slice.call(document.querySelectorAll('[data-r], .head.draw'));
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
      num.textContent = Math.round(14 * cut);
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
    lb.querySelectorAll('.head.wait').forEach(function (h) { if (h.getBoundingClientRect().left < window.innerWidth * 0.85) h.classList.remove('wait'); });
  }
  if (lb) { sizeLB(); if (bar) bar.style.transform = 'scaleX(0.02)'; window.addEventListener('resize', function () { sizeLB(); runLB(); }); }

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
      words.forEach(function (w, i) { w.style.transform = 'translateX(' + ((i - c) * Math.min(y, 400) * 0.06).toFixed(1) + 'px)'; });
    }
    if (morph) morph();
    runLB(); runLegal(); runRoute();
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(function () { ticking = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* SERVICES: highlight a level column; prices rise in turn */
  var lvBtns = [].slice.call(document.querySelectorAll('.lvl button'));
  lvBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      lvBtns.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', String(on));
      var cells = [].slice.call(document.querySelectorAll('.ptable td[data-l]'));
      cells.forEach(function (td) { td.classList.remove('hl'); td.style.transitionDelay = ''; });
      if (on) cells.filter(function (td) { return td.getAttribute('data-l') === b.getAttribute('data-lv'); }).forEach(function (td, i) {
        td.querySelector('.pr').style.transitionDelay = reduce ? '' : (i % 6) * 40 + 'ms';
        td.classList.add('hl');
      });
    });
  });

  /* STYLISTS: one list, matches stay in ink */
  var fBtns = [].slice.call(document.querySelectorAll('.filters button'));
  var rows = [].slice.call(document.querySelectorAll('.st'));
  var count = document.querySelector('.count');
  var TAGS = { all: 'everyone', cut: 'cuts', colour: 'colour', grey: 'grey blending', correction: 'colour correction', curl: 'curls', bridal: 'bridal hair', men: 'men and barber cuts', kids: 'children' };
  fBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f'), n = 0;
      fBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      rows.forEach(function (r) {
        var hit = f === 'all' || r.getAttribute('data-tags').split(',').indexOf(f) > -1;
        r.classList.toggle('dim', !hit); r.classList.toggle('match', hit && f !== 'all');
        if (hit) n++;
      });
      count.textContent = f === 'all' ? 'Showing all 11.' : n + ' of 11 are good with ' + TAGS[f] + '; the rest step back.';
    });
  });
})();
