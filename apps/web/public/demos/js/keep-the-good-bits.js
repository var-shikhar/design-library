// Keep the good bits: a made-up ferry company's postcard maker, built as blackout poetry in three steps.
// Step 1: click the words worth keeping in a dry winter timetable notice; each one is highlighted and joins the
// postcard at once. "Black out the rest" slides an ink bar over every other word, line by line.
// Step 2: the kept words fly out of the notice into a word bank as tiles: drag them into a new order, drop one
// with ×, add a comma, dash or full stop, or click a tile and move it with the arrow keys. The postcard sets the
// line live in a typewriter face, breaking after each full stop or dash.
// Step 3: "Post it" flips the card to its back, where a postmark with today's date thumps onto the stamp.
// Nothing is sent anywhere. Our own code, words and drawings; nothing moves until you click, drag or press a key.
(function () {
  var reduce = DEMO.reduce;
  if (DEMO.v && DEMO.v.mode === 'dark') document.body.classList.add('is-dark');
  var body = document.getElementById('body'), notice = document.getElementById('notice');
  var keptEl = document.getElementById('kept'), clearBtn = document.getElementById('clear'), s1note = document.getElementById('s1note');
  var blackBtn = document.getElementById('blackout'), undoBtn = document.getElementById('undo'), bankBtn = document.getElementById('tobank'), postBtn = document.getElementById('post');
  var tilesEl = document.getElementById('tiles'), bankN = document.getElementById('bankN'), poemEl = document.getElementById('poem'), poemBack = document.getElementById('poemBack');
  var card = document.getElementById('card'), note = document.getElementById('note'), fill = document.getElementById('fill');
  var stepEls = [].slice.call(document.querySelectorAll('.kb-step'));

  // ---- the notice: every word here is our own
  var TEXT = 'From the first of November the morning boat leaves at seven and the evening boat at half past five. ' +
    'Sailings may be delayed by fog, wind or a slow tide. Passengers with bicycles board last and leave first. ' +
    'Dogs travel free but must stay on deck. Please do not feed the gulls; they will follow you home. ' +
    'Hot tea is served below until the urn runs dry. Keep your ticket until you reach the island, and keep an eye on small children near the rail. ' +
    'Lost property is held at the harbour office for one month, then given to the lighthouse. ' +
    'On clear evenings the captain may slow down for the seals. Thank you for travelling with us, and mind the step.';
  var words = [];
  TEXT.split(' ').forEach(function (raw, i) {
    var el = document.createElement('span'); el.className = 'kw';
    el.innerHTML = '<span class="t"></span><i class="kb-x"></i>'; el.firstChild.textContent = raw;
    notice.appendChild(el); notice.appendChild(document.createTextNode(' '));
    var bare = raw.replace(/[.,;:]+$/, '');
    var w = { el: el, raw: raw, bare: /^[A-Z]/.test(bare) && !/^(I|November)$/.test(bare) ? bare.toLowerCase() : bare, keep: false, i: i };
    words.push(w);
    el.addEventListener('click', function () { if (state === 'a') toggle(w); });
  });

  // ---- the postcard picture and the stamp, drawn here
  (function scene() {
    var s = '';
    s += '<rect width="320" height="140" fill="color-mix(in srgb,var(--acc) 16%,var(--card))"/>';
    s += '<circle cx="246" cy="44" r="19" fill="var(--sun)"/>';
    for (var r = 0; r < 3; r++) s += '<path d="M' + (212 - r * 3) + ' ' + (44 + r * 7 + 14) + 'h' + (68 + r * 6) + '" stroke="color-mix(in srgb,var(--acc) 16%,var(--card))" stroke-width="2.4"/>';
    s += '<path d="M0 86C30 70 62 64 96 72S150 84 178 78L178 92H0Z" fill="color-mix(in srgb,var(--acc) 42%,var(--card))"/>';
    // the lighthouse on its rock
    s += '<path d="M262 96l8-10h22l10 10z" fill="var(--fg)" opacity=".85"/>';
    s += '<path d="M272 86l3-38h12l3 38z" fill="var(--card)" stroke="var(--fg)" stroke-width="1.4"/>';
    s += '<path d="M274.2 74h13.6l.6 7h-14.8zM275.4 58h11.2l.5 7h-12.2z" fill="var(--red)"/>';
    s += '<rect x="274" y="40" width="14" height="8" fill="var(--sun)" stroke="var(--fg)" stroke-width="1.4"/><path d="M272 40h18l-9-7z" fill="var(--fg)"/>';
    s += '<path d="M290 44l22-6v12z" fill="var(--sun)" opacity=".5"/>';
    // the sea
    function wave(y, a, k, col) { var d = 'M0 ' + y; for (var x = 0; x <= 320; x += 10) d += 'L' + x + ' ' + (y + Math.sin(x / k) * a).toFixed(1); return '<path d="' + d + 'V140H0Z" fill="' + col + '"/>'; }
    s += wave(94, 2.2, 14, 'color-mix(in srgb,var(--acc) 62%,var(--card))');
    // the ferry
    s += '<g transform="translate(70 66)">';
    s += '<path d="M0 30h104l-10 16H8z" fill="var(--fg)"/><path d="M4 34h96" stroke="var(--red)" stroke-width="2.4"/>';
    s += '<rect x="20" y="14" width="64" height="16" rx="2" fill="var(--card)" stroke="var(--fg)" stroke-width="1.4"/>';
    for (var k = 0; k < 7; k++) s += '<rect x="' + (25 + k * 8.4) + '" y="18.5" width="5" height="5" rx="1" fill="var(--fg)" opacity=".8"/>';
    s += '<rect x="34" y="4" width="30" height="10" rx="2" fill="var(--card)" stroke="var(--fg)" stroke-width="1.4"/><rect x="38" y="7" width="22" height="3.5" fill="var(--fg)" opacity=".7"/>';
    s += '<path d="M70 14l2-14h12l-2 14z" fill="var(--red)"/><path d="M71.5 3h12" stroke="var(--fg)" stroke-width="3"/>';
    s += '<circle cx="86" cy="-6" r="4" fill="var(--card)" opacity=".9"/><circle cx="94" cy="-11" r="5.5" fill="var(--card)" opacity=".75"/><circle cx="105" cy="-14" r="6.5" fill="var(--card)" opacity=".55"/>';
    s += '</g>';
    s += wave(110, 3, 11, 'color-mix(in srgb,var(--acc) 82%,var(--fg))');
    s += wave(124, 2.4, 9, 'var(--acc)');
    // gulls
    [[150, 30, 1], [172, 22, .8], [118, 42, .7]].forEach(function (g) { s += '<path d="M' + g[0] + ' ' + g[1] + 'q' + 5 * g[2] + ' ' + -5 * g[2] + ' ' + 10 * g[2] + ' 0q' + 5 * g[2] + ' ' + -5 * g[2] + ' ' + 10 * g[2] + ' 0" fill="none" stroke="var(--fg)" stroke-width="1.5" stroke-linecap="round"/>'; });
    document.getElementById('scene').innerHTML = s;
    var st = '<rect x="0" y="0" width="58" height="70" fill="var(--red)"/>';
    for (var x = 2; x < 58; x += 6) st += '<circle cx="' + x + '" cy="0" r="2.2" fill="var(--card)"/><circle cx="' + x + '" cy="70" r="2.2" fill="var(--card)"/>';
    for (var y = 4; y < 70; y += 6) st += '<circle cx="0" cy="' + y + '" r="2.2" fill="var(--card)"/><circle cx="58" cy="' + y + '" r="2.2" fill="var(--card)"/>';
    st += '<rect x="6" y="6" width="46" height="58" fill="none" stroke="var(--card)" stroke-width="1.2"/>';
    st += '<path d="M24 50l2.4-24h5.2l2.4 24z" fill="var(--card)"/><rect x="25" y="20" width="8" height="6" fill="var(--sun)"/><path d="M14 54c5-3 10-3 15 0s10 3 15 0" fill="none" stroke="var(--card)" stroke-width="1.6"/>';
    st += '<text x="29" y="16" text-anchor="middle" font-family="Space Grotesk,monospace" font-size="7" font-weight="700" fill="var(--card)">1ST</text>';
    document.getElementById('stamp').innerHTML = st;
    var d = new Date(), M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    document.getElementById('pmDate').textContent = d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear();
  })();

  // ---- state: a (keeping), b (blacked out), c (word bank), d (posted)
  var state = 'a', tiles = [];
  function setState(s) {
    state = s; body.className = 'kb-body st-' + s;
    var on = { a: 0, b: 1, c: 2, d: 2 }[s];
    stepEls.forEach(function (el, i) { el.classList.toggle('on', i === on && s !== 'd'); el.classList.toggle('done', i < on || s === 'd'); });
    fill.style.height = ({ a: 0, b: 1, c: 2, d: 2 }[s] * stepEls[0].offsetHeight) + 'px';
    postBtn.textContent = s === 'd' ? 'Write another' : 'Post it';
    if (s === 'd') stepEls[2].classList.add('on');
  }
  function keptWords() { return words.filter(function (w) { return w.keep; }); }
  function toggle(w) {
    w.keep = !w.keep; w.el.classList.toggle('keep', w.keep);
    w.el.classList.remove('pop'); void w.el.offsetWidth; if (w.keep && !reduce) w.el.classList.add('pop');
    counts(); render(w.keep ? w.bare : null);
  }
  function counts() {
    var n = keptWords().length; keptEl.textContent = n; clearBtn.disabled = !n || state !== 'a';
    blackBtn.disabled = n < 3;
    s1note.textContent = n < 3 ? (n ? 'Keep ' + (3 - n) + ' more to go on.' : 'Click any word in the notice to keep it.') : n + ' kept. Black out the rest when ready.';
  }
  clearBtn.addEventListener('click', function () { keptWords().forEach(function (w) { w.keep = false; w.el.classList.remove('keep'); }); counts(); render(); });

  // ---- the line on the postcard: reading order in step 1, tile order after that
  function tokens() {
    if (state === 'a' || state === 'b') return keptWords().map(function (w) { return w.bare; });
    return tiles.filter(function (t) { return !t.off; }).map(function (t) { return t.text; });
  }
  function lines(tok) {
    var out = [[]], cur = out[0];
    tok.forEach(function (t) {
      if (t === ',' || t === '.') { if (cur.length) cur[cur.length - 1] += t; else if (out.length > 1) { var p = out[out.length - 2]; p[p.length - 1] += t; } if (t === '.') { cur = []; out.push(cur); } return; }
      if (t === '—') { if (cur.length) { cur[cur.length - 1] += ' —'; cur = []; out.push(cur); } return; }
      cur.push(t);
    });
    out = out.filter(function (l) { return l.length; });
    var first = true;
    out.forEach(function (l) { l.forEach(function (w, i) { if (first && i === 0) { l[0] = w.charAt(0).toUpperCase() + w.slice(1); first = false; } }); });
    return out;
  }
  function render(fresh) {
    var L = lines(tokens());
    if (!L.length) { poemEl.innerHTML = '<span class="ph">Your line will appear here.</span>'; poemBack.textContent = ''; return; }
    var html = '', n = 0;
    L.forEach(function (l, li) {
      l.forEach(function (w, i) {
        var isNew = fresh && w.toLowerCase().replace(/[.,—\s]+$/, '') === fresh.toLowerCase() ? ' new' : '';
        html += '<span class="w' + isNew + '"></span>' + (i < l.length - 1 ? ' ' : ''); n += w.length + 1;
      });
      if (li < L.length - 1) html += '<br>';
    });
    poemEl.innerHTML = html;
    var spans = poemEl.querySelectorAll('.w'), k = 0;
    L.forEach(function (l) { l.forEach(function (w) { spans[k++].textContent = w; }); });
    poemEl.style.fontSize = (n < 40 ? 19 : n < 70 ? 16 : n < 110 ? 13.5 : 11.5) + 'px';
    poemBack.innerHTML = L.map(function (l) { return l.join(' ').replace(/&/g, '&amp;').replace(/</g, '&lt;'); }).join('<br>');
  }

  // ---- step 1 → black out the rest, line by line
  function lineOf() {
    var tops = [], out = [];
    words.forEach(function (w) { var t = w.el.offsetTop; if (tops.indexOf(t) < 0) tops.push(t); out.push(tops.indexOf(t)); });
    return out;
  }
  function blackout(on) {
    var L = lineOf(), wTxt = notice.offsetWidth || 1;
    words.forEach(function (w, i) {
      if (w.keep) { w.el.classList.remove('cut'); return; }
      var d = on ? L[i] * 85 + (w.el.offsetLeft / wTxt) * 240 : (L[L.length - 1] - L[i]) * 30;
      w.el.style.setProperty('--d', (reduce ? 0 : Math.round(d)) + 'ms');
      w.el.classList.toggle('cut', on);
    });
  }
  blackBtn.addEventListener('click', function () { if (state !== 'a' || keptWords().length < 3) return; blackout(true); setState('b'); counts(); });
  undoBtn.addEventListener('click', function () { backToStart(); });
  function backToStart() {
    tiles.forEach(function (t) { t.el.remove(); }); tiles = [];
    card.classList.remove('posted', 'lift'); note.classList.remove('on');
    blackout(false); setState('a'); counts(); render();
  }

  // ---- step 2 → the kept words fly into the word bank
  function flipFrom(el, from, delay) {
    var to = el.getBoundingClientRect();
    el.style.transition = 'none'; el.style.transform = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px)';
    void el.offsetWidth;
    el.style.transition = reduce ? 'none' : 'transform .62s cubic-bezier(.2,.85,.2,1) ' + (delay || 0) + 'ms';
    el.style.transform = '';
  }
  function makeTile(text, punct) {
    var el = document.createElement('span'); el.className = 'tile' + (punct ? ' punct' : '');
    el.innerHTML = '<span class="t"></span><button class="tx" type="button" aria-label="Drop this word">×</button>'; el.firstChild.textContent = text;
    var t = { el: el, text: text, off: false };
    el.querySelector('.tx').addEventListener('click', function (e) {
      e.stopPropagation();
      if (punct) { tiles.splice(tiles.indexOf(t), 1); el.remove(); bankCount(); render(); return; }
      t.off = !t.off; el.classList.toggle('off', t.off); bankCount(); render();
    });
    el.querySelector('.tx').addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    el.addEventListener('pointerdown', function (e) { startDrag(t, e); });
    tilesEl.appendChild(el); tiles.push(t);
    return t;
  }
  function bankCount() { var n = tiles.filter(function (t) { return !t.off && !t.el.classList.contains('punct'); }).length; bankN.textContent = n + (n === 1 ? ' word' : ' words') + ' in the line'; postBtn.disabled = !n; }
  bankBtn.addEventListener('click', function () {
    if (state !== 'b') return;
    setState('c');
    keptWords().forEach(function (w, i) { var from = w.el.getBoundingClientRect(); var t = makeTile(w.bare); flipFrom(t.el, from, i * 45); });
    bankCount(); render();
  });
  document.querySelectorAll('.kb-punct button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (state !== 'c') return;
      var from = b.getBoundingClientRect(), t = makeTile(b.getAttribute('data-p'), true);
      flipFrom(t.el, from, 0); bankCount(); render();
    });
  });

  // ---- reorder: drag a tile; the others slide aside (FLIP), or click one and use the arrow keys
  var drag = null, sel = null;
  // FLIP: note where every tile is, change the order, then slide each from its old place to its new one
  function reflow(mutate, skip) {
    var before = new Map(); tiles.forEach(function (t) { before.set(t, t.el.getBoundingClientRect()); });
    mutate();
    if (reduce) return;
    tiles.forEach(function (t) {
      if (t === skip) return;
      var r = before.get(t), b = t.el.getBoundingClientRect(); if (!r) return;
      var dx = r.left - b.left, dy = r.top - b.top; if (!dx && !dy) return;
      t.el.style.transition = 'none'; t.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      void t.el.offsetWidth; t.el.style.transition = 'transform .32s cubic-bezier(.2,.8,.2,1)'; t.el.style.transform = '';
    });
  }
  function moveTile(t, to) {
    var from = tiles.indexOf(t); if (from < 0 || to === from || to < 0 || to >= tiles.length) return false;
    reflow(function () {
      tiles.splice(from, 1); tiles.splice(to, 0, t);
      var ref = tiles[to + 1] ? tiles[to + 1].el : null; tilesEl.insertBefore(t.el, ref);
    }, drag && drag.t);
    render(); return true;
  }
  function startDrag(t, e) {
    if (state !== 'c' || e.button > 0) return;
    e.preventDefault();
    var r = t.el.getBoundingClientRect();
    drag = { t: t, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
    try { t.el.setPointerCapture(e.pointerId); } catch (err) {}
  }
  addEventListener('pointermove', function (e) {
    if (!drag) return;
    var t = drag.t;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
    if (!drag.moved) { drag.moved = true; t.el.classList.add('lift'); }
    // where would it sit? the slot whose centre is nearest the pointer; its own slot counts, so it stays put there
    function base() { var r = t.el.getBoundingClientRect(), m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(t.el.style.transform || ''); return { left: r.left - (m ? +m[1] : 0), top: r.top - (m ? +m[2] : 0), width: r.width, height: r.height }; }
    var best = -1, bd = 1e9;
    tiles.forEach(function (o, i) { var b = o === t ? base() : o.el.getBoundingClientRect(); var d = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY); if (d < bd) { bd = d; best = i; } });
    var cur = tiles.indexOf(t);
    if (best >= 0 && best !== cur && bd < 80) {
      var b = tiles[best].el.getBoundingClientRect();
      var after = e.clientX > b.left + b.width / 2, to = best + (after ? 1 : 0); if (to > cur) to--;
      if (to !== cur) moveTile(t, to);
    }
    var bb = base(), bx = bb.left, by = bb.top;
    t.el.style.transform = 'translate(' + (e.clientX - drag.ox - bx) + 'px,' + (e.clientY - drag.oy - by) + 'px) rotate(' + Math.max(-6, Math.min(6, (e.movementX || 0) * .8)) + 'deg)';
  });
  function endDrag() {
    if (!drag) return; var t = drag.t, moved = drag.moved; drag = null;
    t.el.classList.remove('lift');
    if (moved) { t.el.style.transition = reduce ? 'none' : 'transform .34s cubic-bezier(.2,.9,.25,1.2)'; t.el.style.transform = ''; }
    else { if (sel) sel.el.classList.remove('sel'); sel = sel === t ? null : t; if (sel) sel.el.classList.add('sel'); }
  }
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  addEventListener('keydown', function (e) {
    if (state !== 'c' || !sel) return;
    var i = tiles.indexOf(sel);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); moveTile(sel, i - 1); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); moveTile(sel, i + 1); }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); sel.el.querySelector('.tx').click(); }
    else if (e.key === 'Escape') { sel.el.classList.remove('sel'); sel = null; }
  });

  // ---- step 3 → post it: the card flips to its back and the postmark lands
  postBtn.addEventListener('click', function () {
    if (state === 'd') { backToStart(); return; }
    if (state !== 'c' || !tokens().length) return;
    if (sel) { sel.el.classList.remove('sel'); sel = null; }
    setState('d'); card.classList.add('posted'); note.classList.add('on');
  });

  setState('a'); counts(); render();
  addEventListener('resize', function () { setState(state); });
})();
