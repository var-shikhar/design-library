// Oriel (sample): the price list, altered from the library's Leader menu. The idea kept: a printed card with tabs,
// dotted leaders from each service to its price, rows that come in one after another when you change section, and
// a line drawing beside the card that draws itself for the row you point at. What changed: salon services in five
// tabs; a level switch (Stylist, Senior, Director) re-sets every price with a short roll; each row also gives the
// time it takes; the drawing is the tool of that service (scissors, comb, bowl and brush, foils, diffuser, dryer,
// treatment bottle, pins and a sprig), and the panel says what's included with a Book this link. No wheel capture
// and no stamping ring: tabs answer clicks and the arrow keys inside the tab list only. Nothing moves by itself.
(function () {
  var D = window.ORIEL; if (!D) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tabsEl = document.getElementById('tabs'), bar = document.getElementById('tabbar'), rowsEl = document.getElementById('rows');
  var svg = document.getElementById('sketch'), plate = document.getElementById('plate');
  var sName = document.getElementById('sName'), sDur = document.getElementById('sDur'), sPrice = document.getElementById('sPrice'), sDesc = document.getElementById('sDesc'), sBook = document.getElementById('sBook');
  var lvlBtns = [].slice.call(document.querySelectorAll('[data-lvl]'));
  var SLUG = ['cutting', 'colour', 'curls', 'care', 'occasions'];

  // ---- line drawings of the tools, on a 400x400 sheet. s = ink line, t = fine line, f = soft fill, a = accent
  function P(d, c) { return '<path class="' + (c || 's') + '" d="' + d + '"/>'; }
  function E(cx, cy, rx, ry, rot, c) { return '<ellipse class="' + (c || 's') + '" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + rot + ' ' + cx + ' ' + cy + ')"/>'; }
  function C(cx, cy, r, c) { return '<circle class="' + (c || 's') + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>'; }
  var TOOLS = {
    scissors: function () {
      return E(120, 300, 46, 30, -38, 'f') + E(120, 300, 46, 30, -38) + E(120, 300, 30, 17, -38, 't') +
        E(196, 330, 46, 30, -8, 'f') + E(196, 330, 46, 30, -8) + E(196, 330, 30, 17, -8, 't') +
        P('M150 276Q180 246 206 214') + P('M208 300Q210 256 214 222') +
        P('M200 222L332 58Q344 48 344 64L222 226Z') + P('M206 214L366 124Q380 120 372 134L224 230Z') +
        C(213, 220, 7, 'a') +
        P('M300 210q22 26 12 60', 't') + P('M318 200q30 24 24 70', 't') + P('M286 222q14 30 2 58', 't');
    },
    comb: function () {
      var t = '';
      for (var x = 78; x <= 326; x += (x < 200 ? 8 : 13)) t += 'M' + x + ' 204L' + x + ' ' + (x < 200 ? 246 : 256);
      return '<g transform="rotate(-24 200 210)">' + '<rect class="f" x="62" y="168" width="278" height="36" rx="8"/><rect class="s" x="62" y="168" width="278" height="36" rx="8"/>' + P(t) + P('M70 186H332', 't') + '</g>' +
        P('M110 320q40 -18 90 -6t96 -8', 't') + P('M120 338q50 -14 90 -4t80 -6', 't') + C(320, 112, 6, 'a');
    },
    bowl: function () {
      return E(170, 238, 128, 34, 0, 'f') + P('M42 238Q52 352 170 356Q288 352 298 238') + E(170, 238, 128, 34, 0) + E(170, 238, 112, 26, 0, 't') +
        P('M118 240q30 -16 56 0t54 0', 'a') + P('M98 300H242', 't') +
        P('M236 212L358 70') + P('M246 220L366 80') + P('M358 70Q372 62 366 80', 's') +
        '<rect class="s" x="206" y="206" width="44" height="22" rx="4" transform="rotate(-49 228 217)"/>' + P('M214 230l-10 12M222 236l-10 12M230 242l-10 12', 't');
    },
    foils: function () {
      var h = '';
      [[-14, 't'], [0, 'f'], [14, 't']].forEach(function (r, i) {
        h += '<g transform="rotate(' + r[0] + ' 200 360)">' + (i === 1 ? '<rect class="f" x="136" y="70" width="128" height="250" rx="3"/>' : '') +
          '<rect class="s" x="136" y="70" width="128" height="250" rx="3"/>' + P('M136 150H264M136 232H264', 't') + P('M176 100q22 70 2 190', i === 1 ? 'a' : 't') + P('M206 96q-14 80 8 196', 't') + '</g>';
      });
      return h + C(200, 360, 5, 's');
    },
    diffuser: function () {
      var h = C(200, 196, 132, 'f') + C(200, 196, 132) + C(200, 196, 110, 't');
      for (var ring = 1; ring <= 3; ring++) { var n = ring * 7, r = ring * 30; for (var i = 0; i < n; i++) { var a = i / n * 6.283 + ring; h += C((200 + Math.cos(a) * r).toFixed(1), (196 + Math.sin(a) * r).toFixed(1), 6); } }
      return h + C(200, 196, 11, 'a') + P('M262 316q30 40 70 46', 't') + P('M290 300q34 30 78 30', 't');
    },
    dryer: function () {
      return P('M110 140H290Q306 140 306 156V160H352V222H306V226Q306 242 290 242H110') + C(110, 191, 56, 'f') + C(110, 191, 56) + C(110, 191, 34, 't') + C(110, 191, 8, 'a') +
        P('M180 242L196 358Q198 372 212 372H226Q238 372 236 358L222 242') + P('M196 290H226', 't') +
        P('M368 168q20 0 30 -10M370 192h30M368 216q20 0 30 10', 't');
    },
    bottle: function () {
      return '<rect class="f" x="140" y="178" width="120" height="186" rx="22"/><rect class="s" x="140" y="178" width="120" height="186" rx="22"/>' +
        P('M168 178V150H232V178') + P('M176 150V122H224V150') + E(200, 98, 22, 30, 0, 'a') +
        '<rect class="s" x="160" y="232" width="80" height="70" rx="4"/>' + P('M172 254H228M172 270H216M172 286H222', 't') +
        P('M300 206q10 16 0 24q-10 -8 0 -24Z', 'a') + P('M322 250q8 13 0 20q-8 -7 0 -20Z', 'a');
    },
    pins: function () {
      return '<g transform="rotate(18 150 220)">' + P('M130 60Q130 40 150 40Q170 40 170 60V330') + P('M130 60V96q10 10 0 20t0 20t0 20t0 20t0 20V340') + '</g>' +
        '<g transform="rotate(-10 210 220)">' + P('M196 74Q196 56 214 56Q232 56 232 74V320') + P('M196 74V110q9 9 0 18t0 18t0 18t0 18V330') + '</g>' +
        P('M262 340Q290 260 340 170', 'a') +
        E(300, 270, 22, 9, -55, 'f') + E(300, 270, 22, 9, -55) + E(328, 214, 20, 8, -60, 'f') + E(328, 214, 20, 8, -60) +
        E(268, 300, 20, 8, 30, 'f') + E(268, 300, 20, 8, 30) + E(316, 248, 18, 7, 25, 'f') + E(316, 248, 18, 7, 25) + C(342, 168, 6, 'a');
    }
  };

  var tab = 0, lvl = 'stylist', current = null, busy = false;

  // ---- tabs (a proper tab list: arrow keys move between tabs)
  D.SERVICES.forEach(function (sec, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.id = 'tab-' + SLUG[i]; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'rows');
    b.innerHTML = '<small>0' + (i + 1) + '</small>' + sec.name;
    b.addEventListener('click', function () { open(i, true); });
    b.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return; e.preventDefault();
      var j = (i + k + D.SERVICES.length) % D.SERVICES.length; tabs[j].focus(); open(j, true);
    });
    tabsEl.insertBefore(b, bar);
  });
  var tabs = [].slice.call(tabsEl.querySelectorAll('.tab'));
  function placeBar() { var t = tabs[tab]; bar.style.left = t.offsetLeft + 'px'; bar.style.width = t.offsetWidth + 'px'; bar.style.top = (t.offsetTop + t.offsetHeight - 1) + 'px'; bar.style.bottom = 'auto'; }

  function priceHTML(s) {
    var v = D.priceAt(s, lvl);
    if (v === null || v === undefined) return '<small>senior +</small>';
    return v === 0 ? 'Free' : '&pound;' + v;
  }
  function rowHTML(s) {
    return '<button type="button"><span class="line"><span class="svc">' + s.n + '</span><span class="lead" aria-hidden="true"></span><span class="price">' + priceHTML(s) + '</span></span>' +
      '<span class="desc"><span>' + s.d + '</span><span class="dur">' + D.fmtMin(s.min) + '</span></span></button>';
  }
  function build(anim) {
    rowsEl.innerHTML = '';
    rowsEl.setAttribute('aria-labelledby', tabs[tab].id);
    D.SERVICES[tab].items.forEach(function (s) {
      var li = document.createElement('li'); li.className = 'row' + (anim ? ' wait' : ''); li.innerHTML = rowHTML(s);
      var btn = li.firstChild;
      btn.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') pick(li, s); });
      btn.addEventListener('focus', function () { pick(li, s); });
      btn.addEventListener('click', function () { pick(li, s); });
      li._svc = s;
      rowsEl.appendChild(li);
    });
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === tab ? 'true' : 'false'); t.tabIndex = k === tab ? 0 : -1; });
    placeBar();
  }
  function open(i, anim) {
    if (i === tab && rowsEl.children.length) return;
    if (busy) return;
    tab = i;
    if (anim && history.replaceState) history.replaceState(null, '', '#' + SLUG[i]);
    if (!anim || reduce) { build(false); pick(rowsEl.firstChild, D.SERVICES[i].items[0], false); return; }
    busy = true; rowsEl.classList.add('out'); placeBar();
    tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    setTimeout(function () {
      build(true); rowsEl.classList.remove('out'); void rowsEl.offsetWidth;
      [].forEach.call(rowsEl.children, function (li, k) { setTimeout(function () { li.classList.remove('wait'); li.classList.add('go'); }, 30 + k * 70); });
      pick(rowsEl.firstChild, D.SERVICES[i].items[0], true);
      setTimeout(function () { busy = false; }, 420);
    }, 180);
  }

  // ---- the panel beside the card: the tool draws itself, then the facts
  function pick(li, s, anim) {
    [].forEach.call(rowsEl.children, function (r) { r.classList.toggle('on', r === li); });
    plate.classList.toggle('lift', anim !== false);
    panel(s);
    if (current !== s.tool) { current = s.tool; draw(s.tool, anim !== false); }
  }
  function panel(s) {
    sName.textContent = s.n;
    sDur.textContent = D.fmtMin(s.min);
    var v = D.priceAt(s, lvl), lname = lvl;
    sPrice.textContent = v === null ? 'Senior and Director only' : (v === 0 ? 'Free' : 'From \u00a3' + v + (s.p.length > 1 ? ' with a ' + lname : ''));
    sDesc.textContent = s.d + '.';
    sBook.href = 'book.html?s=' + s.id + (s.p.length > 1 && v !== null ? '&lvl=' + lvl : '');
  }
  function draw(tool, anim) {
    svg.innerHTML = TOOLS[tool]();
    if (!anim || reduce) return;
    var els = svg.querySelectorAll('.s,.t,.a'), fills = svg.querySelectorAll('.f'), n = els.length;
    [].forEach.call(els, function (el, k) {
      el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = '1';
      el.style.transition = 'stroke-dashoffset ' + (el.classList.contains('t') ? .4 : .7) + 's cubic-bezier(.45,0,.2,1) ' + (k / n * .5).toFixed(3) + 's';
    });
    [].forEach.call(fills, function (el) { el.style.transition = 'opacity .5s .25s'; el.style.opacity = '0'; });
    void svg.getBoundingClientRect();
    [].forEach.call(els, function (el) { el.style.strokeDashoffset = '0'; });
    [].forEach.call(fills, function (el) { el.style.opacity = ''; });
  }

  // ---- the level switch re-sets every price
  lvlBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      lvl = b.getAttribute('data-lvl');
      lvlBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      [].forEach.call(rowsEl.children, function (li, k) {
        var p = li.querySelector('.price'); p.innerHTML = priceHTML(li._svc);
        if (!reduce) { p.classList.remove('roll'); void p.offsetWidth; p.style.animationDelay = (k * 40) + 'ms'; p.classList.add('roll'); }
      });
      var on = rowsEl.querySelector('.row.on'); if (on) panel(on._svc);
    });
  });

  addEventListener('resize', placeBar);
  function fromHash() { var want = location.hash.slice(1) || new URLSearchParams(location.search).get('tab') || ''; var i = SLUG.indexOf(want); return i < 0 ? 0 : i; }
  addEventListener('hashchange', function () { open(fromHash(), false); });
  tab = -1; open(fromHash(), false);
  plate.classList.remove('lift');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBar);
})();
