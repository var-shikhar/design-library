// Trail questions: a calm FAQ for a dental clinic that sees nervous patients. The questions are ordered by worry,
// not by topic, and some answers open into a small drawn diagram (the parking bays and the side door, the hand
// signal for stop, a first visit minute by minute). A dashed trail runs down the page past every question to the
// booking section, and a round tooth badge slides along it to sit level with the open answer. Typing in the search
// box narrows the questions and marks the words that matched. Our own code, drawings and words; nothing moves
// until you do.
(function () {
  if (DEMO.v && DEMO.v.mode === 'dark') document.body.classList.add('dark');
  else if (DEMO.v) document.documentElement.style.setProperty('--trail', 'color-mix(in srgb,' + DEMO.v.fg + ' 16%,' + DEMO.v.bg + ')');
  var wrap = document.getElementById('wrap'), faq = document.getElementById('faq'), svg = document.getElementById('trail');
  var badge = document.getElementById('badge'), find = document.getElementById('find'), count = document.getElementById('count');
  var none = document.getElementById('none'), book = document.getElementById('book'), tools = document.querySelector('.tools');

  // ---- small drawings for the answers that are easier to show than to tell (viewBox 220 x 150)
  var DIA = {
    hurt: '<path class="d-dash" d="M52 62H96M124 62H168"/>' +
      '<circle class="d-fill" cx="36" cy="62" r="20"/><path class="d-accl" d="M36 50C31 58 29 62 29 66a7 7 0 0 0 14 0c0-4-2-8-7-16z"/>' +
      '<circle class="d-fill" cx="110" cy="62" r="20"/><circle class="d-ink" cx="110" cy="62" r="11"/><path class="d-ink" d="M110 55v7l5 3"/>' +
      '<circle class="d-accl" cx="184" cy="62" r="20"/><path class="d-ink" d="M176 62l6 6 10-12" stroke-width="2"/>' +
      '<text class="d-txt" x="36" y="102" text-anchor="middle">GEL</text><text class="d-txt" x="110" y="102" text-anchor="middle">2 MIN</text><text class="d-txt" x="184" y="102" text-anchor="middle">YOU SAY GO</text>' +
      '<text class="d-mut" x="36" y="116" text-anchor="middle">no needle</text><text class="d-mut" x="110" y="116" text-anchor="middle">a quiet wait</text><text class="d-mut" x="184" y="116" text-anchor="middle">then slowly</text>',
    park: '<path fill="color-mix(in srgb,var(--fg) 10%,var(--card))" d="M0 112H220V150H0Z"/><path class="d-ink" d="M14 131h22M56 131h22M98 131h22M140 131h22M182 131h22" stroke-width="2" opacity=".5"/>' +
      '<rect class="d-fill" x="112" y="14" width="96" height="64" rx="3"/><path class="d-ink" d="M126 30h20v14h-20zM160 30h20v14h-20z" opacity=".5"/><rect class="d-acc" x="186" y="54" width="14" height="24" rx="2"/><text class="d-txt" x="160" y="10" text-anchor="middle">CLINIC</text>' +
      '<rect class="d-accl" x="14" y="58" width="32" height="46" rx="3"/><rect class="d-accl" x="52" y="58" width="32" height="46" rx="3"/><text class="d-txt" x="30" y="85" text-anchor="middle">P1</text><text class="d-txt" x="68" y="85" text-anchor="middle">P2</text>' +
      '<path class="d-dash" d="M68 56C80 30 140 92 186 82"/><path class="d-ink" d="M180 76l7 6-8 4" stroke="var(--acc)" stroke-width="2"/><text class="d-mut" x="104" y="104">no steps</text>',
    stop: '<g transform="rotate(-8 150 68)"><rect class="d-accl" x="118" y="34" width="70" height="46" rx="8"/><text class="d-txt" x="153" y="62" text-anchor="middle" style="font-size:13px;letter-spacing:.2em">STOP</text></g>' +
      '<path class="d-fill" d="M46 128V84C46 80 40 78 38 82L30 96C27 101 22 99 24 93L34 64C36 58 40 56 46 56H50V30a6 6 0 0 1 12 0V52V22a6 6 0 0 1 12 0V52V26a6 6 0 0 1 12 0V54V36a6 6 0 0 1 12 0V92C98 112 88 128 70 128Z"/>' +
      '<path class="d-ink" d="M100 30l8-6M102 42l10-2M100 20l4-9" stroke="var(--acc)" stroke-width="2"/><text class="d-mut" x="112" y="110">we stop at once</text><text class="d-mut" x="112" y="122">every time</text>',
    time: (function () {
      var seg = [['HELLO', 5], ['CHAT', 10], ['CARE', 25], ['REST', 5]], x = 14, W = 192, h = '', tot = 45;
      seg.forEach(function (s, i) {
        var w = s[1] / tot * W;
        h += '<rect class="' + (i === 2 ? 'd-accl' : 'd-fill') + '" x="' + (x + 1).toFixed(1) + '" y="56" width="' + (w - 2).toFixed(1) + '" height="26" rx="5"/>';
        h += '<text class="d-txt" x="' + (x + 3).toFixed(1) + '" y="100">' + s[0] + '</text><text class="d-mut" x="' + (x + 3).toFixed(1) + '" y="112">' + s[1] + ' min</text>';
        x += w;
      });
      return h + '<path class="d-ink" d="M14 44h192M14 40v8M206 40v8"/><text class="d-txt" x="110" y="34" text-anchor="middle">ABOUT 45 MINUTES</text>';
    })(),
  };
  var QS = [
    { q: 'Will it hurt?', a: ['Almost never, and never by surprise. We numb the gum with a cherry gel first, wait two quiet minutes, and only then begin, slowly.', 'You can ask us to pause at any point.'], d: 'hurt', cap: 'Numbing, in three small steps' },
    { q: 'Can I bring someone with me?', a: ['Yes, please do. A partner, a friend or a parent can sit beside the chair the whole time. Every room has a second chair for exactly this.'] },
    { q: 'Where do I park?', a: ['<b>Two bays beside our side door are kept for patients, marked P1 and P2.</b>', 'From there it is a dozen flat steps to the door, with no stairs. If both are taken, the street behind us is free after ten.'], d: 'park', cap: 'Side door, step-free' },
    { q: 'What if I need to stop?', a: ['Raise your left hand and we stop, straight away, every time. We agree on the signal before we start and check in with you as we go.'], d: 'stop', cap: 'One hand up means stop' },
    { q: 'How long will it take?', a: ['A first visit takes about 45 minutes, and most of that is talking. We never treat on the same day unless you ask us to.'], d: 'time', cap: 'A first visit, minute by minute' },
    { q: 'What will it cost?', a: ['Before anything starts you get a printed plan with every price on it. Nothing is added without asking you, and you can take the plan home to think.'] },
    { q: 'Can I eat before I come?', a: ['Yes. Eat as normal and brush if you can. If we numb your mouth, wait until the feeling comes back before hot drinks, usually an hour or two.'] },
    { q: 'What if I am running late?', a: ['Come anyway and tell the desk. We would rather shorten the visit than have you rush, and being late is never a reason to be told off.'] },
  ];
  var items = QS.map(function (Q, i) {
    var li = document.createElement('li'); li.className = 'q';
    li.innerHTML = '<button class="qb" type="button" aria-expanded="false" aria-controls="a' + i + '" id="q' + i + '"><span class="rank" aria-hidden="true">' + (i + 1) + '</span><span class="qt"></span><span class="pl" aria-hidden="true"></span></button>' +
      '<div class="ans" id="a' + i + '" role="region" aria-labelledby="q' + i + '"><div class="ai"><div class="ag' + (Q.d ? '' : ' solo') + '"><div>' + Q.a.map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>' +
      (Q.d ? '<figure class="dia"><svg viewBox="0 0 220 150" aria-hidden="true">' + DIA[Q.d] + '</svg><figcaption>' + Q.cap + '</figcaption></figure>' : '') + '</div></div></div>';
    li.querySelector('.qt').textContent = Q.q;
    faq.appendChild(li);
    var btn = li.querySelector('.qb');
    btn.addEventListener('click', function () { open(open_ === i ? -1 : i); });
    btn.addEventListener('keydown', function (e) {
      var vis = items.filter(function (x) { return !x.li.hidden; }), k = vis.indexOf(items[i]), n = null;
      if (e.key === 'ArrowDown') n = vis[k + 1]; else if (e.key === 'ArrowUp') n = vis[k - 1]; else if (e.key === 'Home') n = vis[0]; else if (e.key === 'End') n = vis[vis.length - 1];
      if (n) { e.preventDefault(); n.btn.focus(); }
    });
    return { li: li, btn: btn, text: (Q.q + ' ' + Q.a.join(' ') + ' ' + (Q.cap || '')).replace(/<[^>]+>/g, '').toLowerCase() };
  });

  var open_ = -1;
  function open(i) {
    open_ = i;
    items.forEach(function (it, k) { it.li.classList.toggle('open', k === i); it.btn.setAttribute('aria-expanded', k === i ? 'true' : 'false'); });
    layout(true);
  }

  // ---- the trail: a smooth line through one point per visible question, from the top of the page to the booking
  var path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('class', 'tp'); svg.appendChild(path);
  var dots = document.createElementNS(svg.namespaceURI, 'g'); svg.appendChild(dots);
  var at = { s: 0, from: 0, to: 0, t0: 0, run: false }, wps = [], L = 1;
  function topOf(el) { return el.getBoundingClientRect().top - wrap.getBoundingClientRect().top; }
  function spline(p) {
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) + ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) + ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }
  function lengthAtY(y) { var lo = 0, hi = L; for (var k = 0; k < 22; k++) { var m = (lo + hi) / 2; if (path.getPointAtLength(m).y < y) lo = m; else hi = m; } return (lo + hi) / 2; }
  function place(s) { var p = path.getPointAtLength(Math.max(0, Math.min(L, s))); badge.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; }
  function layout(animate) {
    var H = wrap.scrollHeight, fr = faq.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + wr.width + ' ' + H);
    var x = Math.max(16, fr.left - wr.left - (innerWidth < 760 ? 18 : 52));
    var narrow = innerWidth < 760, pts = narrow ? [[x, topOf(tools) - 6], [x, topOf(tools) + 24]] : [[x + 26, 0], [x + 6, topOf(tools) * .55], [x, topOf(tools) + 24]];
    wps = [];
    items.forEach(function (it, k) {
      if (it.li.hidden) return;
      var y = topOf(it.li) + Math.min(30, it.li.offsetHeight / 2);
      var p = [x + Math.sin(wps.length * 1.1) * 9, y]; pts.push(p); wps.push({ k: k, p: p });
    });
    var bh = book.querySelector('h2'), by = topOf(bh) + bh.offsetHeight / 2, last = pts[pts.length - 1];
    var ex = Math.min(fr.left - wr.left + fr.width / 2 - bh.offsetWidth / 2 - 30, x + 160);
    if (narrow) pts.push([x + 6, Math.max(last[1] + 50, topOf(bh) - 26)]);
    else { pts.push([x + 4, Math.max(last[1] + 60, (last[1] + by) / 2)]); pts.push([Math.max(ex, x + 30), by]); }
    path.setAttribute('d', spline(pts)); L = path.getTotalLength();
    var end = pts[pts.length - 1];
    dots.innerHTML = wps.map(function (w) { return '<circle class="wp' + (w.k === open_ ? ' on' : '') + '" cx="' + w.p[0].toFixed(1) + '" cy="' + w.p[1].toFixed(1) + '" r="6"/>'; }).join('') +
      '<circle class="endr" cx="' + end[0].toFixed(1) + '" cy="' + end[1].toFixed(1) + '" r="13"/><circle class="end" cx="' + end[0].toFixed(1) + '" cy="' + end[1].toFixed(1) + '" r="7"/>';
    var w = wps.filter(function (q) { return q.k === open_; })[0];
    var target = lengthAtY(w ? w.p[1] : topOf(tools) + 24);
    if (animate && !DEMO.reduce) { at.from = at.s; at.to = target; at.t0 = performance.now(); if (!at.run) { at.run = true; requestAnimationFrame(step); } }
    else if (at.run) at.to = target;
    else { at.s = target; place(at.s); }
  }
  function step(t) {
    var e = Math.min(1, (t - at.t0) / 420); e = e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
    at.s = at.from + (at.to - at.from) * e; place(at.s);
    if (e < 1) requestAnimationFrame(step); else at.run = false;
  }
  // heights change while an answer opens or the window resizes: keep the trail and the badge in step
  if (window.ResizeObserver) new ResizeObserver(function () { layout(false); }).observe(faq);
  addEventListener('resize', function () { layout(false); });

  // ---- search: narrow the list and mark the words that matched
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  find.addEventListener('input', function () {
    var words = find.value.toLowerCase().trim().split(/\s+/).filter(Boolean), shown = 0;
    var re = words.length ? new RegExp('(' + words.map(esc).join('|') + ')', 'gi') : null;
    items.forEach(function (it, k) {
      var hit = words.every(function (w) { return it.text.indexOf(w) >= 0; });
      it.li.hidden = !hit; if (hit) shown++;
      var qt = it.li.querySelector('.qt'), q = QS[k].q;
      if (re) { qt.innerHTML = ''; q.split(re).forEach(function (part, j) { var n = j % 2 ? document.createElement('mark') : document.createTextNode(part); if (j % 2) n.textContent = part; qt.appendChild(n); }); }
      else qt.textContent = q;
    });
    none.hidden = shown > 0;
    count.textContent = shown + ' of ' + QS.length + ' questions';
    if (open_ >= 0 && items[open_].li.hidden) open_ = -1;
    var vis = items.filter(function (x) { return !x.li.hidden; });
    if (words.length && vis.length && open_ < 0) open(items.indexOf(vis[0])); else layout(true);
  });

  document.getElementById('bk').addEventListener('click', function () { document.getElementById('bnote').textContent = 'Demo only: no booking is made here.'; });

  // the most asked question starts open, as a still page
  open_ = 0; items[0].li.classList.add('open'); items[0].btn.setAttribute('aria-expanded', 'true');
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { layout(false); });
  layout(false);
})();
