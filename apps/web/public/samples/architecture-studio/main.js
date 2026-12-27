// Kerne Hollis (sample site). Quiet on purpose: nothing moves by itself; on scroll only rules draw and blocks settle (motion.js). Larger motion only
// answers the visitor's own click, tap or keys. Three library pieces are used, each altered: Focus ladder (Work),
// What happens next (Start a project) and Press-kit mark (footer). Our own code, words and drawings.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // ---------- header: a menu that opens on small screens and marks where you are ----------
  var nav = $('nav'), menuBtn = document.querySelector('.menu-btn');
  function closeMenu() { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; }
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A' && nav.classList.contains('open')) closeMenu(); });
  var links = [].slice.call(nav.querySelectorAll('a'));
  if ('IntersectionObserver' in window) {
    var seen = {};
    var navIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var cur = null; links.forEach(function (a) { var id = a.getAttribute('href').slice(1); if (seen[id] && !cur) cur = a; });
      links.forEach(function (a) { if (a.getAttribute('href').charAt(0) !== '#') return; if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var h = a.getAttribute('href'); if (h.charAt(0) !== '#') return; var t = document.querySelector(h); if (t) navIO.observe(t); });
  }

  // ---------- drawings: each project as a quiet elevation in ink on a tinted plate ----------
  var INK = '#151515', LIT = '#f7f6f2', GLASS = '#2e2e2b';
  function P(d, fill, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"' + (extra || '') + '/>'; }
  function R(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + (fill || 'none') + '" stroke="' + INK + '" stroke-width="1.1"' + (extra || '') + '/>'; }
  function win(x, y, w, h, bars) {
    var s = R(x, y, w, h, GLASS);
    for (var b = 1; b < (bars || 1); b++) s += '<path d="M' + (x + w * b / bars).toFixed(1) + ' ' + y + 'v' + h + '" stroke="#d8d6cf" stroke-width=".7"/>';
    return s;
  }
  function lines(x0, x1, y0, y1, step, vertical, op) {
    var s = '<g stroke="' + INK + '" stroke-width=".6" opacity="' + (op || .22) + '">';
    if (vertical) for (var x = x0 + step; x < x1; x += step) s += '<path d="M' + x.toFixed(1) + ' ' + y0 + 'V' + y1 + '"/>';
    else for (var y = y0 + step; y < y1; y += step) s += '<path d="M' + x0 + ' ' + y.toFixed(1) + 'H' + x1 + '"/>';
    return s + '</g>';
  }
  function person(x, y, k) {
    k = k || 1;
    return '<g fill="none" stroke="' + INK + '" stroke-width="1" stroke-linecap="round"><circle cx="' + x + '" cy="' + (y - 18 * k).toFixed(1) + '" r="' + (2.4 * k).toFixed(1) + '"/>' +
      '<path d="M' + x + ' ' + (y - 15.5 * k).toFixed(1) + 'v' + (8.5 * k).toFixed(1) + 'l' + (-2.4 * k).toFixed(1) + ' ' + (7 * k).toFixed(1) + 'M' + x + ' ' + (y - 7 * k).toFixed(1) + 'l' + (2.4 * k).toFixed(1) + ' ' + (7 * k).toFixed(1) +
      'M' + x + ' ' + (y - 13.5 * k).toFixed(1) + 'l' + (-3.2 * k).toFixed(1) + ' ' + (5 * k).toFixed(1) + 'M' + x + ' ' + (y - 13.5 * k).toFixed(1) + 'l' + (3 * k).toFixed(1) + ' ' + (4.6 * k).toFixed(1) + '"/></g>';
  }
  function tree(x, y, r) {
    return '<g fill="none" stroke="' + INK + '" stroke-width=".8" opacity=".6"><path d="M' + x + ' ' + y + 'V' + (y - r * 1.3) + '"/><circle cx="' + x + '" cy="' + (y - r * 1.9) + '" r="' + r + '" stroke-dasharray="1.6 3"/></g>';
  }
  function ground(id, y, poly) {
    var shape = poly || ('M0 ' + y + 'H300V200H0Z');
    return '<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" stroke="' + INK + '" stroke-width=".7" opacity=".35"/></pattern></defs>' +
      '<path d="' + shape + '" fill="url(#' + id + ')"/>' + '<path d="' + (poly ? poly.split('V200')[0].replace(/Z$/, '') : 'M0 ' + y + 'H300') + '" fill="none" stroke="' + INK + '" stroke-width="1.4"/>';
  }
  var DRAW = [
    // 0 Weir House: an asymmetric pitched roof, timber boards, glazing to the water
    function () {
      return ground('g0', 168, 'M0 168H244L256 182H300V200H0Z') + '<rect x="256" y="182" width="44" height="18" fill="#c6cdcf"/><path d="M262 189h10M280 193h12" stroke="' + INK + '" stroke-width=".6" opacity=".5"/>' +
        P('M60 168V104L150 62L234 112V168Z', LIT) + lines(60, 234, 70, 168, 6, true, .16) +
        win(176, 124, 50, 44, 3) + win(88, 100, 30, 22, 2) + R(132, 130, 16, 38, '#c9c5bb') + person(38, 168) + tree(16, 168, 13);
    },
    // 1 Tanner's Yard: a long brick shed, four arched doors and the old chimney
    function () {
      var s = ground('g1', 168) + R(226, 36, 14, 44, '#c9c5bb') + P('M34 108L62 76H248L276 108Z', '#cfcac0') + R(40, 108, 230, 60, LIT) + lines(40, 270, 108, 168, 5, false, .18);
      [62, 110, 158, 206].forEach(function (x) { s += P('M' + x + ' 168V138a13 13 0 0 1 26 0V168Z', GLASS); });
      return s + person(285, 168);
    },
    // 2 Reading Room: a north-light sawtooth roof over one big reading window
    function () {
      return ground('g2', 168) + P('M50 168V110L50 78L100 110V78L150 110V78L200 110V78L250 110V168Z', LIT) +
        R(50, 78, 5, 32, GLASS) + R(100, 78, 5, 32, GLASS) + R(150, 78, 5, 32, GLASS) + R(200, 78, 5, 32, GLASS) +
        win(70, 126, 92, 42, 4) + R(196, 130, 24, 38, '#c9c5bb') + person(182, 168) + person(236, 168, .92) + tree(278, 168, 14);
    },
    // 3 Orchard Studio: a small monopitch box among the fruit trees
    function () {
      return ground('g3', 168) + tree(40, 168, 15) + tree(78, 168, 11) + tree(246, 168, 13) + tree(278, 168, 10) +
        P('M112 168V120L194 98V168Z', LIT) + lines(112, 194, 96, 168, 5, true, .16) + win(152, 120, 34, 48, 2) + R(122, 132, 18, 36, '#c9c5bb') + person(212, 168);
    },
    // 4 Quay Terrace: an interior in one-point perspective, with one long oak wall
    function () {
      var s = '<path d="M0 0H300V200H0Z" fill="#e9e7e1"/>' + P('M0 0L95 55V140L0 200Z', '#d8c8ab') + P('M300 0L205 55V140L300 200Z', '#e2dfd8') +
        P('M0 200L95 140H205L300 200Z', '#cfc9bd') + R(95, 55, 110, 85, LIT) + '<g stroke="' + INK + '" stroke-width=".6" opacity=".35">';
      for (var k = 1; k < 9; k++) { var t = k / 9, xb = 95 + 110 * t, xf = 300 * t; s += '<path d="M' + xb.toFixed(1) + ' 140L' + xf.toFixed(1) + ' 200"/>'; }
      for (var j = 1; j < 10; j++) { var u = j / 10, x = 95 * u, yt = 55 * u, yb = 200 - 60 * u; s += '<path d="M' + x.toFixed(1) + ' ' + yt.toFixed(1) + 'V' + yb.toFixed(1) + '"/>'; }
      s += '</g>' + R(122, 70, 56, 52, '#dfe4e3') + '<path d="M150 70v52M122 96h56" stroke="' + INK + '" stroke-width=".8"/>';
      s += P('M218 156h56M224 156v24M268 156v28', 'none') + person(188, 170, 1.5);
      return s;
    },
    // 5 Ash Lane: the old house in a dashed line, the new brick room in front of it
    function () {
      return ground('g5', 168) + P('M54 168V92L108 58L162 92V168', 'none', ' stroke-dasharray="4 3" opacity=".55"') +
        R(118, 116, 146, 52, '#d6c3b2') + lines(118, 264, 116, 168, 4.5, false, .22) + R(114, 110, 154, 6, INK) +
        win(168, 128, 78, 40, 3) + person(96, 168) + tree(286, 168, 9);
    },
    // 6 Coombe Cottages: two small cottages stepping down a slope
    function () {
      return ground('g6', 0, 'M0 182L300 144V200H0Z') +
        P('M44 179V142L82 116L120 142V174Z', LIT) + win(60, 150, 16, 18, 2) + R(92, 148, 14, 28, '#c9c5bb') +
        P('M160 169V128L198 102L236 128V164Z', LIT) + win(176, 136, 16, 18, 2) + R(208, 134, 14, 28, '#c9c5bb') +
        R(104, 104, 8, 18, '#c9c5bb') + R(220, 90, 8, 18, '#c9c5bb') + person(140, 175) + tree(270, 150, 12);
    }
  ];
  var TINT = ['#e4e1d9', '#dcdcd5', '#e7e1d6', '#d8dcd7', '#e6e0d4', '#dddad3', '#d9dcd8'];
  var WORK = [
    { t: 'Weir House', id: 'weir-house', l: 'A timber house beside the mill weir, closed to the lane and opened right up to the water.', f: [['Place', 'Lower Harwick'], ['Year', '2024'], ['Type', 'New house, 210 m²'], ['Build cost', 'about £780,000']] },
    { t: 'Tanner\u2019s Yard', id: 'tanners-yard', l: 'A Victorian tannery shed turned into four homes behind the old arched doors; the chimney stays.', f: [['Place', 'Harwick'], ['Year', '2023'], ['Type', 'Conversion, four homes'], ['Build cost', 'about £1.3m']] },
    { t: 'Orchard Studio', id: 'orchard-studio', l: 'A one-room workshop for a ceramicist, set between old apple trees, with one big north window.', f: [['Place', 'Selby Cross'], ['Year', '2021'], ['Type', 'Garden studio, 38 m²'], ['Build cost', 'about £96,000']] },
    { t: 'Harwick Reading Room', id: 'reading-room', l: 'A small library extension whose sawtooth roof brings soft north light to every desk.', f: [['Place', 'Harwick'], ['Year', '2022'], ['Type', 'Public building, 310 m²'], ['Build cost', 'about £1.1m']] },
    { t: 'Flat 4, Quay Terrace', id: 'quay-terrace', l: 'A 1960s flat re-planned around one long oak wall that hides the kitchen, the stores and a desk.', f: [['Place', 'Harwick Quay'], ['Year', '2024'], ['Type', 'Interior, 86 m²'], ['Build cost', 'about £120,000']] },
    { t: 'Ash Lane', id: 'ash-lane', l: 'A brick room on the back of a 1930s house, with a deep window seat and a parapet instead of a roof.', f: [['Place', 'Kettlesby'], ['Year', '2023'], ['Type', 'Extension, 44 m²'], ['Build cost', 'about £160,000']] },
    { t: 'Coombe Cottages', id: 'coombe-cottages', l: 'Two small holiday cottages that step down a field, each with one room facing the valley.', f: [['Place', 'Coombe End'], ['Year', '2020'], ['Type', 'Two new cottages'], ['Build cost', 'about £540,000']] }
  ];
  // the drawing order follows WORK; map each project to its drawing
  var DRAWFOR = [0, 1, 3, 2, 4, 5, 6];

  // ---------- WORK: Focus ladder, altered ----------
  // Plates stand on one ground line like buildings in a street elevation, stepping down in size away from the focus;
  // the focus spans columns 4 to 9 of the grid so its caption lines up with the page. Changed from the library piece:
  // no wheel capture, no drag, no fixed full-screen stage, drawings instead of painted photos, gaps between plates,
  // an index list for scanning, and the focus moves only on a click, a tap or the arrow keys.
  // ---------- PROJECTS PAGE: each case study shows its project's drawing on its plate ----------
  [].forEach.call(document.querySelectorAll('[data-draw]'), function (el) {
    var i = +el.getAttribute('data-draw');
    el.innerHTML = '<svg viewBox="0 0 300 200" focusable="false" aria-hidden="true"><rect width="300" height="200" fill="' + TINT[i] + '"/>' + DRAW[DRAWFOR[i]]() + '</svg>';
  });

  if ($('row')) (function () {
  var row = $('row'), ladder = $('ladder'), info = document.querySelector('.focus-info'), indexEl = $('index');
  var capN = $('capN'), capT = $('capT'), capL = $('capL'), capF = $('capF'), prev = $('prev'), next = $('next');
  var n = WORK.length, cur = 3;
  row.setAttribute('aria-hidden', 'true');
  var plates = WORK.map(function (w, i) {
    var d = document.createElement('div'); d.className = 'plate';
    d.innerHTML = '<svg viewBox="0 0 300 200" focusable="false"><rect width="300" height="200" fill="' + TINT[i] + '"/>' + DRAW[DRAWFOR[i]]() + '</svg>';
    d.addEventListener('click', function () { go(i); });
    row.appendChild(d); return d;
  });
  var idxBtns = WORK.map(function (w, i) {
    var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
    b.innerHTML = '<span class="ix">' + (i < 9 ? '0' : '') + (i + 1) + '</span><span class="it">' + esc(w.t) + '</span><span class="iy">' + w.f[1][1] + '</span>';
    b.addEventListener('click', function () { go(i); });
    li.appendChild(b); indexEl.appendChild(li); return b;
  });
  function scaleAt(d) { return d === 0 ? 1 : d === 1 ? .58 : d === 2 ? .4 : .3; }
  function layout() {
    var W = row.clientWidth, gap = parseFloat(getComputedStyle(info).columnGap) || 24, wide = W >= 900;
    var colW = (W - 11 * gap) / 12, F = wide ? 6 * colW + 5 * gap : W * .8, left = wide ? 3 * (colW + gap) : 0, g = wide ? 14 : 10;
    var ws = plates.map(function (_, i) { return F * scaleAt(Math.abs(i - cur)); }), xs = [];
    xs[cur] = left;
    for (var i = cur + 1; i < n; i++) xs[i] = xs[i - 1] + ws[i - 1] + g;
    for (var j = cur - 1; j >= 0; j--) xs[j] = xs[j + 1] - ws[j] - g;
    row.style.setProperty('--lh', (F / 1.5).toFixed(1) + 'px');
    plates.forEach(function (p, k) {
      p.style.width = ws[k].toFixed(1) + 'px'; p.style.height = (ws[k] / 1.5).toFixed(1) + 'px';
      p.style.transform = 'translateX(' + xs[k].toFixed(1) + 'px)';
      p.classList.toggle('is-focus', k === cur);
    });
  }
  function caption() {
    var w = WORK[cur];
    capN.textContent = 'No. ' + (cur < 9 ? '0' : '') + (cur + 1) + ' of ' + (n < 10 ? '0' : '') + n;
    capT.textContent = w.t; capL.textContent = w.l;
    var capA = $('capA'); if (capA) { capA.href = 'projects.html#' + w.id; capA.textContent = 'Read about ' + w.t; }
    capF.innerHTML = w.f.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    idxBtns.forEach(function (b, k) { if (k === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    prev.disabled = cur === 0; next.disabled = cur === n - 1;
  }
  function go(i) { i = Math.max(0, Math.min(n - 1, i)); if (i === cur) return; cur = i; layout(); caption(); }
  prev.addEventListener('click', function () { go(cur - 1); });
  next.addEventListener('click', function () { go(cur + 1); });
  $('work').addEventListener('keydown', function (e) {
    if (!/^(BUTTON)$/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); if (indexEl.contains(e.target)) idxBtns[cur].focus(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); if (indexEl.contains(e.target)) idxBtns[cur].focus(); }
  });
  // first layout without the slide, so nothing moves on load
  plates.forEach(function (p) { p.style.transition = 'none'; });
  layout(); caption();
  requestAnimationFrame(function () { requestAnimationFrame(function () { plates.forEach(function (p) { p.style.transition = ''; }); }); });
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () {
    plates.forEach(function (p) { p.style.transition = 'none'; }); layout();
    requestAnimationFrame(function () { plates.forEach(function (p) { p.style.transition = ''; }); });
  }, 80); });
  })();

  // ---------- START A PROJECT: What happens next, altered ----------
  // Four stages run across the page above a drawing's scale bar counted in weeks; the lit stage's span is marked over
  // the bar. Every field of the note says which stage it feeds and lights it. Changed from the library piece: the
  // steps sit above the form instead of beside it, the duration bar became a scale bar, plain radio chips replace the
  // slider, no drawing-paper grid or title block, no springy tick.
  if ($('note')) (function () {
  var stages = [].slice.call(document.querySelectorAll('.stage'));
  var fields = [].slice.call(document.querySelectorAll('.note .f'));
  var scale = document.querySelector('.scale');
  var SPAN = [[0, 1], [1, 3], [3, 6], [6, 8]]; // weeks
  var active = -1, sent = false;
  function setActive(i) {
    if (i === active) return; active = i;
    stages.forEach(function (s, k) { s.classList.toggle('on', k === i); var b = s.querySelector('.sbtn'); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    fields.forEach(function (f) { f.classList.toggle('on', +f.dataset.s === i); });
    scale.style.setProperty('--from', (SPAN[i][0] / 8 * 100) + '%');
    scale.style.setProperty('--span', ((SPAN[i][1] - SPAN[i][0]) / 8 * 100) + '%');
  }
  setActive(0);
  fields.forEach(function (f) {
    var s = +f.dataset.s;
    f.addEventListener('focusin', function () { setActive(s); });
    f.addEventListener('change', function () { setActive(s); });
    f.addEventListener('input', function () { setActive(s); });
  });
  stages.forEach(function (st, i) {
    st.querySelector('.sbtn').addEventListener('click', function () {
      setActive(i);
      var f = fields.filter(function (x) { return +x.dataset.s === i; })[0];
      var el = f && (f.querySelector('input:checked') || f.querySelector('input,textarea'));
      if (el) { el.focus({ preventScroll: true }); f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
    });
  });
  var form = $('note'), send = $('send'), status = $('status'), STATUS0 = status.textContent, HERE1 = stages[1].querySelector('.here').textContent;
  var sentBox = $('sent'), sentList = $('sentList');
  function picked(n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; }
  function sentRow(k, v) { var w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; w.appendChild(dt); w.appendChild(dd); sentList.appendChild(w); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent) return;
    var name = form.elements.name.value.trim(), contact = form.elements.contact.value.trim();
    var isMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact), isPhone = contact.replace(/[^0-9]/g, '').length >= 10 && !/@/.test(contact);
    if (!name) { status.textContent = 'Please add your name, so we know who to reply to.'; form.elements.name.focus(); return; }
    if (!isMail && !isPhone) { status.textContent = contact ? 'That does not look like a full email address or phone number.' : 'Please add an email or phone number, so we can reply.'; form.elements.contact.focus(); return; }
    sent = true; stages[0].classList.add('done');
    stages[1].querySelector('.here').textContent = 'We will reply within two working days.';
    active = -1; setActive(1);
    send.disabled = true; send.textContent = 'Note sent';
    status.textContent = '';
    sentList.textContent = '';
    sentRow('From', name); sentRow('Reply to', contact);
    if (form.elements.site.value.trim()) sentRow('Site', form.elements.site.value.trim());
    sentRow('Project', picked('kind')); sentRow('Budget', picked('budget')); sentRow('Start', picked('when'));
    var idea = form.elements.msg.value.trim();
    if (idea) sentRow('Your note', idea.length > 140 ? idea.slice(0, 137) + '...' : idea);
    $('sentNext').textContent = (picked('kind') === 'Interior' ? 'Ines Abara' : 'Mara or Jonah') + ' will read it this week and ' + (isMail ? 'email' : 'ring') + ' you within two working days to arrange the first conversation, at ' + (form.elements.site.value.trim() || 'your site') + ' or in the studio.';
    sentBox.hidden = false; sentBox.focus({ preventScroll: true });
  });
  $('again').addEventListener('click', function () {
    sent = false; stages[0].classList.remove('done'); stages[1].querySelector('.here').textContent = HERE1;
    send.disabled = false; send.textContent = 'Send the note'; status.textContent = STATUS0; sentBox.hidden = true; form.reset(); active = -1; setActive(0); form.elements.name.focus();
  });
  })();

  // ---------- FOOTER: Press-kit mark, altered ----------
  // Right-click or long-press the mark (or use the button) for a plain paper menu: copy the mark as SVG, download
  // it, or copy the studio colours as CSS. Changed from the library piece: no painted scene, no enamel plate, no
  // toast or rowing animation; the result is said in a status line and the code is shown to select if copying is
  // blocked. Elsewhere the browser's own menu stays.
  if ($('kit')) (function () {
  var mark = $('mark'), kitBtn = $('kitBtn'), kit = $('kit'), kitStatus = $('kitStatus'), opener = null, code = null;
  var MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="512" height="512">\n  <title>Kerne Hollis mark</title>\n  <rect width="28" height="28" fill="#f2f1ec"/>\n  <path d="M2 2h24v24H2z M14 2v9 M2 15h7" fill="none" stroke="#151515" stroke-width="1.6"/>\n  <path d="M9 15a5 5 0 0 1 5-4" fill="none" stroke="#151515" stroke-width=".9"/>\n</svg>';
  var CSS = ':root {\n  --kh-ink: #151515;\n  --kh-paper: #f2f1ec;\n  --kh-oxide: #9b3a22;\n  --kh-stone: #dedbd2;\n}';
  var items = [].slice.call(kit.querySelectorAll('[role=menuitem]'));
  function openKit(from, x, y) {
    opener = from; kit.hidden = false;
    [mark, kitBtn].forEach(function (b) { b.setAttribute('aria-expanded', b === from ? 'true' : 'false'); });
    var host = kit.offsetParent.getBoundingClientRect(), r = from.getBoundingClientRect();
    var px = (x != null ? x : r.left) - host.left, py = (y != null ? y : r.bottom + 6) - host.top;
    px = Math.max(-host.left + 8, Math.min(px, innerWidth - host.left - kit.offsetWidth - 8));
    kit.style.left = px + 'px'; kit.style.top = py + 'px';
    items[0].focus({ preventScroll: true });
  }
  function closeKit(back) {
    if (kit.hidden) return; kit.hidden = true;
    [mark, kitBtn].forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (back && opener) opener.focus({ preventScroll: true });
  }
  var lp = null, held = false;
  mark.addEventListener('contextmenu', function (e) { e.preventDefault(); if (!held || kit.hidden) openKit(mark, e.clientX, e.clientY); });
  mark.addEventListener('click', function () { if (held) { held = false; return; } kit.hidden ? openKit(mark) : closeKit(true); });
  kitBtn.addEventListener('click', function () { kit.hidden ? openKit(kitBtn) : closeKit(true); });
  mark.addEventListener('pointerdown', function (e) {
    held = false; if (e.pointerType === 'mouse') return;
    var x = e.clientX, y = e.clientY; clearTimeout(lp); lp = setTimeout(function () { lp = null; held = true; openKit(mark, x, y); }, 480);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { mark.addEventListener(t, function () { clearTimeout(lp); }); });
  kit.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  kit.addEventListener('keydown', function (e) {
    var k = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); closeKit(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(k + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(k - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Tab') closeKit(false);
  });
  document.addEventListener('pointerdown', function (e) { if (!kit.hidden && !kit.contains(e.target) && e.target !== mark && !mark.contains(e.target) && e.target !== kitBtn) closeKit(false); });
  function showCode(text) {
    if (!code) { code = document.createElement('pre'); code.className = 'kit-code'; code.setAttribute('tabindex', '0'); code.setAttribute('aria-label', 'The copied code'); kitStatus.after(code); }
    code.textContent = text;
  }
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      var had = document.activeElement; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; } ta.remove(); if (had && had.focus) had.focus({ preventScroll: true }); done(ok);
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { done(true); }, fallback); return; } } catch (err) { /* fall through */ }
    fallback();
  }
  items.forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.act; closeKit(true);
      if (act === 'dl') {
        try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([MARK], { type: 'image/svg+xml' })); a.download = 'kerne-hollis-mark.svg'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } catch (err) { /* shown below either way */ }
        kitStatus.textContent = 'Mark saved as kerne-hollis-mark.svg (if your browser allows downloads here). The code is below.'; showCode(MARK); return;
      }
      var text = act === 'css' ? CSS : MARK, what = act === 'css' ? 'Our four colours' : 'The mark';
      copy(text, function (ok) { kitStatus.textContent = ok ? what + ' copied. The code is below too.' : 'Copying is blocked here; select the code below instead.'; showCode(text); });
    });
  });
  })();
})();
