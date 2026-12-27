// Ferrow Street Health (sample): the quiet motion layer on every page. Hairlines draw, lists and cards settle a few pixels,
// long pages carry a reading line and an index that marks the part being read, and choice cards lift under a finger or pointer.
(function () {
  'use strict';
  // ---- the motion layer. Every change answers a scroll, the pointer or a tap; nothing plays by itself.
  // Anything already on screen when the page opens keeps its finished state. With prefers-reduced-motion, or
  // if this file fails, every block simply stays where it is: nothing is hidden until this script has run.
  function motion(C) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window) || !document.documentElement.animate) return;
    var root = document.documentElement;
    root.classList.add('m-js');
    var $$ = function (s, r) { return s ? Array.prototype.slice.call((r || document).querySelectorAll(s)) : []; };
    var ease = C.ease || 'cubic-bezier(.2,.7,.2,1)';
    var dist = C.distance || 16, dur = C.duration || 640, step = C.stagger || 70;
    var KF = {
      rise: function () { return [{ opacity: 0, translate: '0 ' + dist + 'px' }, { opacity: 1, translate: '0 0' }]; },
      settle: function () { return [{ opacity: 0, translate: '0 ' + Math.round(dist * 0.6) + 'px' }, { opacity: 1, translate: '0 0' }]; },
      fade: function () { return [{ opacity: 0 }, { opacity: 1 }]; },
      left: function () { return [{ opacity: 0, translate: (-dist * 1.5) + 'px 0' }, { opacity: 1, translate: '0 0' }]; },
      right: function () { return [{ opacity: 0, translate: (dist * 1.5) + 'px 0' }, { opacity: 1, translate: '0 0' }]; },
      scale: function () { return [{ opacity: 0, scale: '0.96' }, { opacity: 1, scale: '1' }]; },
      clip: function () { return [{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, offset: 0.15 }, { opacity: 1, clipPath: 'inset(0 0 0% 0)' }]; },
      grow: function () { return [{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, offset: 0.15 }, { opacity: 1, clipPath: 'inset(0% 0 0 0)' }]; },
      line: function () { return [{ scale: '0 1' }, { scale: '1 1' }]; }
    };
    var inView = function (el) { var r = el.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0; };
    var skip = function (el) {
      if (!el.getClientRects().length || el.closest('[hidden], dialog, .no-motion')) return true;
      for (var p = el; p && p !== document.body; p = p.parentElement) {
        var cs = getComputedStyle(p);
        if (cs.position === 'fixed' || cs.position === 'sticky' || /(auto|scroll)/.test(cs.overflowX)) return true;
      }
      return false;
    };

    // reveal: blocks rise, settle, fade, slide or unclip as they first scroll into view; what enters together staggers
    var queue = [];
    var flush = function () {
      var list = queue.splice(0).sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
      list.forEach(function (el, i) { show(el, Math.min(i, 8) * step); });
    };
    var show = function (el, delay) {
      var k = el.getAttribute('data-m');
      if (el.classList.contains('m-undrawn')) { el.style.setProperty('--m-delay', delay + 'ms'); el.classList.remove('m-undrawn'); }
      if (el.classList.contains('m-uncounted')) count(el);
      if (!el.classList.contains('m-pending')) return;
      el.classList.remove('m-pending');
      if (k === 'line') el.style.transformOrigin = '0 50%';
      el.animate(KF[k](), { duration: k === 'line' ? dur * 1.4 : (k === 'clip' || k === 'grow') ? dur * 1.5 : dur, delay: delay, easing: ease, fill: 'backwards' });
    };
    var io = new IntersectionObserver(function (entries) {
      var any = false;
      entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); queue.push(en.target); any = true; } });
      if (any) flush();
    }, { rootMargin: '0px 0px -7% 0px' });
    var pending = [];
    var tag = function (el, kind) {
      var attr = kind === 'draw' ? 'data-mdraw' : 'data-m';
      if (el.hasAttribute(attr) || skip(el)) return;
      el.setAttribute(attr, kind);
      if (inView(el)) return; // on screen at load: stays finished
      if (kind === 'draw') {
        var cs = getComputedStyle(el), bw = parseFloat(cs.borderTopWidth);
        if (!bw || cs.borderTopStyle === 'none' || getComputedStyle(el, '::before').content !== 'none') return;
        if (cs.position === 'static') {
          var abs = $$('*', el).some(function (d) { var p = getComputedStyle(d).position; return p === 'absolute' || p === 'fixed'; });
          if (abs) return;
          el.classList.add('m-rel');
        }
        el.style.setProperty('--m-bc', cs.borderTopColor);
        el.style.setProperty('--m-bw', bw + 'px');
        el.classList.add('m-rule', 'm-undrawn');
      } else if (kind === 'count') {
        if (!prepCount(el)) return;
      } else el.classList.add('m-pending');
      if (pending.indexOf(el) < 0) { pending.push(el); io.observe(el); }
    };
    (C.reveal || []).forEach(function (r) {
      $$(r.s).forEach(function (el) {
        if (r.kids) $$(':scope > ' + r.kids, el).forEach(function (k) { tag(k, r.k || 'rise'); });
        else tag(el, r.k || 'rise');
      });
    });
    $$((C.draw || []).join(',')).forEach(function (el) { tag(el, 'draw'); });
    $$((C.line || []).join(',')).forEach(function (el) { tag(el, 'line'); });

    // numbers count up once, the first time they scroll into view
    function prepCount(el) {
      var tn = null, w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { if (/\d/.test(w.currentNode.nodeValue)) { tn = w.currentNode; break; } }
      if (!tn) return false;
      var m = tn.nodeValue.match(/^([^\d]*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
      if (!m) return false;
      var raw = m[2], val = parseFloat(raw.replace(/,/g, '')), dec = (raw.split('.')[1] || '').length;
      el._m = { tn: tn, pre: m[1], post: m[3], val: val, dec: dec, comma: raw.indexOf(',') > -1, end: tn.nodeValue };
      tn.nodeValue = m[1] + fmt(0, el._m) + m[3];
      el.classList.add('m-uncounted');
      return true;
    }
    function fmt(v, d) {
      var s = v.toFixed(d.dec);
      if (d.comma) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
      return s;
    }
    function count(el) {
      var d = el._m, t0 = 0, len = C.countMs || 1100;
      el.classList.remove('m-uncounted');
      var tick = function (t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / len), e = 1 - Math.pow(1 - p, 3);
        if (p >= 1) { d.tn.nodeValue = d.end; return; }
        d.tn.nodeValue = d.pre + fmt(d.val * e, d) + d.post;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    $$((C.count || []).join(',')).forEach(function (el) { tag(el, 'count'); });

    // the last blocks of a short page or the footer edge: at the very bottom, everything on screen shows
    var atEnd = function () {
      if (window.scrollY + window.innerHeight < root.scrollHeight - 4) return;
      pending = pending.filter(function (el) {
        if (!el.classList.contains('m-pending') && !el.classList.contains('m-undrawn') && !el.classList.contains('m-uncounted')) return false;
        if (el.getBoundingClientRect().top < window.innerHeight) { io.unobserve(el); queue.push(el); return false; }
        return true;
      });
      if (queue.length) flush();
    };

    // a drawing can have a scroll offset (parallax) and a pointer offset (lean) at once
    var setT = function (el) {
      var x = (el._px || 0) + (el._qx || 0), y = (el._py || 0) + (el._qy || 0);
      el.style.translate = x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
    };

    // scroll-linked layers: a reading line on long pages, gentle parallax on drawings
    var par = [];
    var centre = function (el) { var r = (el.parentElement || el).getBoundingClientRect(); return r.top + r.height / 2 - window.innerHeight / 2; };
    // a drawing already on screen at load starts from where it is, so the first screen looks exactly as designed
    (C.parallax || []).forEach(function (p) { $$(p.s).forEach(function (el) { if (!skip(el)) par.push({ el: el, f: p.f || 0.08, max: p.max || 40, d0: inView(el) ? centre(el) : 0 }); }); });
    var bar = null;
    if (C.read && $$(C.read).length) {
      bar = document.createElement('div');
      bar.className = 'm-read';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    var spy = C.spy ? $$(C.spy) : [];
    var spyT = spy.map(function (a) { var id = decodeURIComponent((a.getAttribute('href') || '').split('#')[1] || ''); return id && document.getElementById(id); });
    var ticking = false;
    var frame = function () {
      ticking = false;
      var vh = window.innerHeight;
      par.forEach(function (p) {
        var d = (centre(p.el) - p.d0) * -p.f;
        p.el._py = Math.max(-p.max, Math.min(p.max, d));
        setT(p.el);
      });
      if (bar) {
        var h = root.scrollHeight - vh;
        bar.style.scale = (h > 0 ? Math.min(1, window.scrollY / h) : 0).toFixed(4) + ' 1';
      }
      if (spy.length) {
        var best = -1;
        spyT.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < vh * 0.35) best = i; });
        spy.forEach(function (a, i) { a.classList.toggle('m-here', i === best); });
      }
    };
    var onScroll = function () { atEnd(); if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    frame();

    // pointer: a few drawings lean toward the pointer (or a tap) and settle back when it leaves
    (C.pointer || []).forEach(function (p) {
      $$(p.s).forEach(function (zone) {
        var layers = $$(p.t, zone).map(function (el, i) { return { el: el, d: (p.depth || 10) * (1 + i * (p.spread || 0)), x: 0, y: 0 }; });
        if (!layers.length) return;
        var tx = 0, ty = 0, run = false;
        var loop = function () {
          var moving = false;
          layers.forEach(function (L) {
            L.x += (tx * L.d - L.x) * 0.12; L.y += (ty * L.d - L.y) * 0.12;
            if (Math.abs(tx * L.d - L.x) > 0.05 || Math.abs(ty * L.d - L.y) > 0.05) moving = true;
            else { L.x = tx * L.d; L.y = ty * L.d; }
            L.el._qx = L.x; L.el._qy = L.y;
            setT(L.el);
          });
          run = moving;
          if (moving) requestAnimationFrame(loop);
        };
        var aim = function (e) {
          var r = zone.getBoundingClientRect();
          tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
          ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
          if (!run) { run = true; requestAnimationFrame(loop); }
        };
        zone.addEventListener('pointermove', aim);
        zone.addEventListener('pointerdown', aim);
        zone.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!run) { run = true; requestAnimationFrame(loop); } });
      });
    });

    // cards lift a little under a pointer, on keyboard focus and while pressed
    // and links in a list slide a few pixels along the line the same way
    var hand = function (list, cls) {
      $$((list || []).join(',')).forEach(function (el) {
        var cs = getComputedStyle(el), t = cs.transitionDuration !== '0s' && cs.transition ? cs.transition + ', ' : '';
        el.style.transition = t + 'translate .32s ' + ease;
        if (cs.display === 'inline') el.style.display = 'inline-block';
        el.classList.add(cls);
      });
    };
    hand(C.lift, 'm-lift');
    hand(C.nudge, 'm-nudge');

    // filters glide: a page script calls glide(items, change) and the items move from where they were
    window.MOTION_GLIDE = function (items, change) {
      var before = new Map();
      items.forEach(function (el) { if (el.getClientRects().length) before.set(el, el.getBoundingClientRect()); });
      change();
      items.forEach(function (el) {
        if (!el.getClientRects().length) return;
        var a = before.get(el), b = el.getBoundingClientRect();
        if (!a) { el.animate([{ opacity: 0, scale: '0.97' }, { opacity: 1, scale: '1' }], { duration: 300, easing: ease }); return; }
        var dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) el.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], { duration: 380, easing: ease });
      });
    };
    // a step, a summary or a confirmation that a tap brings into view settles into place instead of jumping
    if (C.appear !== false) C.appear = C.appear || '.done, .confirm, .review, .sent, .co-pane, .slip-done, form .step';
    if (C.appear && window.MutationObserver) {
      var shown = function (el) { return el.getClientRects().length > 0; };
      var watch = $$(C.appear);
      watch.forEach(function (el) { el._mv = shown(el); });
      new MutationObserver(function (ms) {
        watch.forEach(function (el) {
          var now = shown(el);
          if (now && !el._mv) el.animate(KF.settle(), { duration: Math.round(dur * 0.8), easing: ease });
          el._mv = now;
        });
      }).observe(document.querySelector('main') || document.body, { attributes: true, attributeFilter: ['hidden', 'class', 'open'], subtree: true });
    }
    if (C.after) C.after({ tag: tag, $$: $$, ease: ease });
  }

  motion({
    distance: 10, duration: 500, stagger: 55, ease: 'cubic-bezier(.25,.6,.25,1)',
    reveal: [
      // every page: section headings and the blocks under them
      { s: '.section .sec-head, .section > div > h2, .split > div > h2, .cta-band .wrap > div', k: 'settle' },
      // home
      { s: '.needs', kids: 'li', k: 'settle' },
      { s: '.ticks', kids: 'li', k: 'settle' },
      { s: '.record', k: 'scale' },
      { s: '.visit-teaser address, .visit-teaser .hours', k: 'settle' },
      // treatments
      { s: '.dept', k: 'settle' },
      // doctors
      { s: '.key, .days', k: 'fade' },
      { s: '#roll', kids: '.person', k: 'settle' },
      // prices
      { s: '.price-group', k: 'settle' },
      { s: '.insurers', kids: 'li', k: 'settle' },
      { s: '.steps3', kids: 'li', k: 'settle' },
      // your visit
      { s: '.here-facts', kids: 'li', k: 'settle' },
      { s: '.map', k: 'fade' },
      { s: '.ways', kids: 'li', k: 'settle' },
      { s: '.faq > div', kids: 'details', k: 'settle' },
      // book and contact
      { s: '.urgent', k: 'fade' },
      { s: 'form.book > div', kids: 'fieldset', k: 'settle' },
      { s: '.lines', kids: 'li', k: 'settle' },
      { s: '.addr, .social', k: 'fade' },
      { s: '.services', kids: 'article', k: 'settle' },
      // privacy, terms, 404
      { s: '.legal-body', kids: 'section', k: 'settle' },
      { s: '.lost', kids: 'li', k: 'settle' }
    ],
    draw: ['.hero-facts', '.needs', '.roll', '.insurers', '.steps3 li', '.ways', '.faq details', '.lines li', '.services article', '.lost li a'],
    lift: ['.choice', '.dept-grid aside'],
    nudge: ['.lost li a', '.nf-links a'],
    read: '.depts, .legal',
    spy: '.legal-index a',
    after: function (m) {
      // doctors: once the clinic key or a day is used, every row shows at once so the filter's own glide is never held back
      m.$$('.key button, .days button, #reset').forEach(function (bt) {
        bt.addEventListener('click', function () { m.$$('#roll .m-pending').forEach(function (el) { el.classList.remove('m-pending'); }); }, true);
      });
      // prices: when the payer switch is tapped, the price column turns over quietly rather than jumping
      m.$$('.pay-switch button').forEach(function (bt) {
        bt.addEventListener('click', function () {
          m.$$('.ptable td[data-self], .ptable .pcol').forEach(function (td, i) {
            var r = td.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            td.animate([{ opacity: 0, translate: '0 -5px' }, { opacity: 1, translate: '0 0' }], { duration: 280, delay: Math.min(i, 10) * 18, easing: m.ease, fill: 'backwards' });
          });
        });
      });
    }
  });
})();
