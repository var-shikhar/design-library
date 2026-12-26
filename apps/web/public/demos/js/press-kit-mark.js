// Press-kit mark: a made-up rowing club's press page. On the left, a river at first light painted in code as flat
// bands; on it, the club crest (two crossed oars in a ring). Right-click the crest, long-press it, press Shift+F10
// or the Menu key on it, or use the "Open the press kit" button, and a small enamel badge-plate menu opens instead
// of the browser's own: copy the crest as SVG, copy the wordmark, download the crest as SVG or PNG (made here, in
// the page), copy any of the three club colours, or all of them as CSS. Every action gives a toast, the crest's
// oars take one stroke and the scull on the river glides on a length. Elsewhere the normal browser menu stays.
// Our own code, art and words; nothing is fetched or sent, and nothing moves until the visitor acts.
(function () {
  var reduce = DEMO.reduce;
  var $ = function (id) { return document.getElementById(id); };
  var mark = $('mark'), menu = $('menu'), psst = $('psst'), clip = $('clip'), toast = $('toast'), toastT = $('toastT'), paint = $('paint');
  var COL = { teal: '#1F5F61', peach: '#F2B48A', reed: '#6F8F4E', cream: '#FBF3E3' };
  var NAME = (document.querySelector('.mark .wm b') || {}).textContent || 'Still Water';
  if (DEMO.v) paint.style.filter = 'hue-rotate(' + DEMO.v.hue + 'deg) saturate(' + DEMO.v.sat + ')';

  // ---- the crest: our own mark, used on the page and in every copy and download
  function crestInner(c) {
    var blade = function (cls, ang, col) {
      return '<g class="' + cls + '"><g transform="rotate(' + ang + ' 32 32)"><path d="M32 7V50" stroke="' + c.cream + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M28.6 46.5h6.8l-.6 10.6a3 3 0 0 1-2.8 2.4 3 3 0 0 1-2.8-2.4z" fill="' + col + '" stroke="' + c.cream + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M29.6 11.5h4.8" stroke="' + c.cream + '" stroke-width="3.2" stroke-linecap="round"/></g></g>';
    };
    return '<circle cx="32" cy="32" r="29" fill="' + c.teal + '" stroke="' + c.cream + '" stroke-width="2.4"/>' +
      '<circle cx="32" cy="32" r="24.5" fill="none" stroke="' + c.cream + '" stroke-width="1" stroke-dasharray="1.6 2.4" opacity=".75"/>' +
      '<path d="M15 40c3-2 6-2 9 0s6 2 9 0 6-2 9 0 5 2 7 1" fill="none" stroke="' + c.peach + '" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>' +
      blade('oarL', -38, c.peach) + blade('oarR', 38, c.reed) +
      '<circle cx="32" cy="32" r="3.2" fill="' + c.cream + '"/><circle cx="32" cy="32" r="1.3" fill="' + c.teal + '"/>';
  }
  function crestSVG() { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">\n  <title>' + NAME + ' crest</title>\n  ' + crestInner(COL).replace(/<g class="oar[LR]">/g, '<g>') + '\n</svg>'; }
  function wordSVG() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 72" width="640" height="144">\n  <title>' + NAME + ' wordmark</title>\n' +
      '  <text x="0" y="40" font-family="Georgia, serif" font-style="italic" font-size="40" fill="' + COL.teal + '">' + NAME + '</text>\n' +
      '  <text x="2" y="64" font-family="monospace" font-size="11" letter-spacing="3" fill="' + COL.reed + '">ROWING CLUB · EST. 1889</text>\n</svg>';
  }
  $('crest').innerHTML = crestInner(COL);

  // ---- the painted river at first light: flat bands, our own drawing
  (function scene() {
    var s = '';
    var sky = ['#f7d9b5', '#f6cba3', '#f3bd93', '#efae86', '#eaa27e'];
    sky.forEach(function (c, i) { s += '<rect x="-60" y="' + (i * 64 - 40) + '" width="720" height="' + (i === 4 ? 140 : 66) + '" fill="' + c + '"/>'; });
    s += '<g class="ly" data-d="6"><circle cx="372" cy="330" r="58" fill="#fbe7c9"/><circle cx="372" cy="330" r="78" fill="#fbe7c9" opacity=".25"/></g>';
    s += '<g class="ly" data-d="10"><path d="M-60 352C40 300 120 290 200 318S330 282 430 300 560 270 660 296V420H-60Z" fill="#c9a6a6" opacity=".85"/></g>';
    s += '<g class="ly" data-d="16"><path d="M-60 372C60 340 140 350 230 336S380 344 470 328 600 340 660 330V430H-60Z" fill="#5f8a86"/>';
    for (var i = 0; i < 26; i++) { var x = -40 + i * 27, h = 14 + ((i * 37) % 19); s += '<path d="M' + x + ' 388q6-' + h + ' 13-' + (h + 6) + 'q7 ' + 6 + ' 13 ' + (h + 6) + 'z" fill="#2f5b58"/>'; }
    s += '<rect x="-60" y="386" width="720" height="10" fill="#2f5b58"/></g>';
    // the water: bands and the sun's broken reflection
    s += '<g class="ly" data-d="22"><rect x="-60" y="394" width="720" height="360" fill="#7fa7a0"/><rect x="-60" y="470" width="720" height="300" fill="#6c9993"/><rect x="-60" y="560" width="720" height="220" fill="#5d8b86"/>';
    s += '<g id="glints">';
    for (var k = 0; k < 16; k++) { var y = 404 + k * 13 + k * k * .9, w = 50 - k * 1.6 + (k % 3) * 10; s += '<rect x="' + (372 - w / 2 + ((k * 23) % 17) - 8) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (2.2 + k * .12).toFixed(1) + '" rx="1.2" fill="#fbe7c9" opacity="' + (0.85 - k * .04).toFixed(2) + '"/>'; }
    s += '</g>';
    for (var r = 0; r < 9; r++) s += '<path d="M' + (40 + (r * 97) % 520) + ' ' + (430 + r * 28) + 'h' + (24 + (r % 3) * 16) + '" stroke="#a9c7c0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>';
    // the scull with one rower, and its wake
    s += '<g class="boat" id="boat"><g transform="translate(150 486)"><g class="wake" id="wake"><path d="M-6 6l-40 8M-6 6l-40-4" stroke="#d8ebe6" stroke-width="1.5" stroke-linecap="round" transform-origin="-6 6"/></g>' +
      '<path d="M-4 4h120l12-3-12 6H0z" fill="#fbf3e3"/><path d="M0 7h116" stroke="#2f5b58" stroke-width="1.4"/>' +
      '<g id="rower"><path d="M50 3l4-14" stroke="#1d2b2a" stroke-width="5" stroke-linecap="round"/><circle cx="55" cy="-15" r="4" fill="#1d2b2a"/><path d="M22 18L84 -6M22 -10l62 22" stroke="#1d2b2a" stroke-width="1.6" stroke-linecap="round"/><path d="M14 20l12-3M80 -8l10-3" stroke="#f2b48a" stroke-width="3.6" stroke-linecap="round"/></g>' +
      '<path d="M-4 9h124" stroke="#2f5b58" stroke-width="1" opacity=".4"/></g></g></g>';
    // reeds in front
    s += '<g class="ly" data-d="34">';
    function reeds(x0, n, dir) { var o = ''; for (var q = 0; q < n; q++) { var x = x0 + q * 9 * dir, h = 110 + ((q * 53) % 70), bend = (q % 2 ? 1 : -1) * (10 + q % 4 * 5); o += '<path d="M' + x + ' 740Q' + (x + bend * .3) + ' ' + (740 - h * .6) + ' ' + (x + bend) + ' ' + (740 - h) + '" stroke="' + (q % 3 ? '#6f8f4e' : '#4f6e3a') + '" stroke-width="' + (3 + q % 3) + '" fill="none" stroke-linecap="round"/>'; if (q % 4 === 1) o += '<rect x="' + (x + bend - 3) + '" y="' + (740 - h - 2) + '" width="6" height="22" rx="3" fill="#7a4f2e" transform="rotate(' + (bend * .5) + ' ' + (x + bend) + ' ' + (740 - h) + ')"/>'; } return o; }
    s += reeds(-10, 12, 1) + reeds(610, 10, -1) + '</g>';
    s += '<g fill="none" stroke="#7a5a52" stroke-width="1.6" stroke-linecap="round"><path d="M120 190q6-5 12 0q6-5 12 0"/><path d="M164 220q4-4 9 0q4-4 9 0"/><path d="M470 160q5-4 10 0q5-4 10 0"/></g>';
    $('scene').innerHTML = s;
  })();
  var layers = [].slice.call(document.querySelectorAll('#scene .ly')).map(function (g) { return { el: g, d: +g.dataset.d, x: 0 }; });
  var glints = $('glints'), boat = $('boat'), wake = $('wake'), boatX = 0;

  // ---- the painting leans a touch with the pointer and the sun's reflection follows it; only while it moves
  var px = null, running = false, gl = 0;
  function wake2() { if (!running && !reduce) { running = true; requestAnimationFrame(loop); } }
  function loop() {
    var r = paint.getBoundingClientRect(), nx = px == null ? 0 : Math.max(-1, Math.min(1, (px - r.left - r.width / 2) / (r.width / 2))), moving = false;
    layers.forEach(function (l) { var t = -nx * l.d * .45; l.x += (t - l.x) * .08; if (Math.abs(t - l.x) > .05) moving = true; l.el.setAttribute('transform', 'translate(' + l.x.toFixed(2) + ' 0)'); });
    var tg = nx * 26; gl += (tg - gl) * .08; if (Math.abs(tg - gl) > .05) moving = true;
    glints.setAttribute('transform', 'translate(' + gl.toFixed(2) + ' 0)');
    if (moving) requestAnimationFrame(loop); else running = false;
  }
  addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { px = e.clientX; wake2(); } }, { passive: true });

  // ---- "psst" after two seconds of pointing at the crest
  var psstT = null;
  mark.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; clearTimeout(psstT); psstT = setTimeout(function () { if (!menu.classList.contains('open')) psst.classList.add('on'); }, 2000); });
  mark.addEventListener('pointerleave', function () { clearTimeout(psstT); psst.classList.remove('on'); });

  // ---- open and close the menu
  var opener = null;
  function openMenu(x, y, from) {
    psst.classList.remove('on'); clearTimeout(psstT);
    var w = 258, h = menu.offsetHeight || 330, m = 10;
    var left = Math.min(Math.max(m, x), innerWidth - w - m), top = Math.min(Math.max(m, y), innerHeight - h - m);
    menu.style.left = left + 'px'; menu.style.top = top + 'px';
    menu.style.setProperty('--ox', (x - left) + 'px'); menu.style.setProperty('--oy', (y - top) + 'px');
    menu.classList.remove('open', 'shine'); void menu.offsetWidth;
    menu.classList.add('open'); if (!reduce) menu.classList.add('shine');
    opener = from || mark;
    var first = menu.querySelector('.mi'); setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
  }
  function closeMenu(back) {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open', 'shine');
    if (back && opener) opener.focus({ preventScroll: true });
  }
  mark.addEventListener('contextmenu', function (e) { e.preventDefault(); openMenu(e.clientX, e.clientY, mark); });
  menu.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // long-press for touch and pen
  var lp = null, lpXY = null;
  mark.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    lpXY = [e.clientX, e.clientY]; mark.classList.add('held');
    lp = setTimeout(function () { lp = null; mark.classList.remove('held'); openMenu(lpXY[0], lpXY[1], mark); }, 480);
  });
  function cancelLp() { if (lp) { clearTimeout(lp); lp = null; } mark.classList.remove('held'); }
  mark.addEventListener('pointerup', cancelLp); mark.addEventListener('pointercancel', cancelLp);
  mark.addEventListener('pointermove', function (e) { if (lp && lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) cancelLp(); });
  // a plain click on the crest: one oar stroke and a nudge
  mark.addEventListener('click', function () { stroke(); psst.textContent = 'Right-click (or long-press) for the press kit'; psst.classList.add('on'); clearTimeout(psstT); psstT = setTimeout(function () { psst.classList.remove('on'); psst.textContent = 'psst: right-click me'; }, 2200); });
  mark.addEventListener('keydown', function (e) {
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); var r = mark.getBoundingClientRect(); openMenu(r.left + 12, r.bottom + 8, mark); }
  });
  $('openBtn').addEventListener('click', function (e) {
    var r = mark.getBoundingClientRect();
    openMenu(r.left + 12, r.bottom + 8, e.currentTarget);
  });
  addEventListener('pointerdown', function (e) { if (menu.classList.contains('open') && !menu.contains(e.target) && e.target.closest('#openBtn') == null) closeMenu(false); });
  addEventListener('resize', function () { closeMenu(false); });

  // keys inside the menu: arrows move, Enter runs, Esc closes, letters jump to an action
  function items() { return [].slice.call(menu.querySelectorAll('.mi,.chip')); }
  menu.addEventListener('keydown', function (e) {
    var list = items(), i = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || (e.key === 'ArrowRight' && document.activeElement.classList.contains('chip'))) { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp' || (e.key === 'ArrowLeft' && document.activeElement.classList.contains('chip'))) { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
    else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Home') { e.preventDefault(); list[0].focus(); } else if (e.key === 'End') { e.preventDefault(); list[list.length - 1].focus(); }
    else { var k = { c: 'svg', w: 'word', d: 'dsvg', p: 'dpng', k: 'css' }[e.key.toLowerCase()]; if (k) { e.preventDefault(); run(k, menu.querySelector('[data-act="' + k + '"]')); } }
  });

  // ---- the actions: all copy or make our own placeholder assets
  function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(fallback); } catch (err) { /* fall through */ }
    fallback(); return Promise.resolve();
    function fallback() { var had = document.activeElement, ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (err) { /* ignore */ } ta.remove(); if (had && had.focus) had.focus({ preventScroll: true }); }
  }
  function download(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function showClip(text, kind) {
    var h = esc(text);
    // one pass each, so a later rule never touches the markup an earlier one added
    if (kind === 'xml') h = h.replace(/(&lt;\/?)([a-zA-Z]+)|([a-zA-Z:-]+)=("[^"]*")|(&lt;!--[\s\S]*?--&gt;)/g, function (m, lt, tag, at, val, cm) {
      if (tag) return lt + '<span class="tg">' + tag + '</span>';
      if (at) return '<span class="at">' + at + '</span>=<span class="st">' + val + '</span>';
      return '<span class="cm">' + cm + '</span>';
    });
    if (kind === 'css') h = h.replace(/(--[a-z-]+)|(#[0-9A-F]{6})|(\/\*[^*]*\*\/)/g, function (m, v, hex, cm) { return v ? '<span class="at">' + v + '</span>' : hex ? '<span class="st">' + hex + '</span>' : '<span class="cm">' + cm + '</span>'; });
    clip.innerHTML = h; clip.classList.remove('fresh'); void clip.offsetWidth; clip.classList.add('fresh');
  }
  var tt = null;
  function say(t) { toastT.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 1700); }
  function stroke() {
    mark.classList.remove('stroke'); void mark.offsetWidth; mark.classList.add('stroke');
    // the scull glides on one length, with a wake; it comes round again from the left
    boatX += 70; if (boatX > 420) { boatX = -230; boat.style.transition = 'none'; boat.style.transform = 'translateX(' + (boatX - 70) + 'px)'; void boat.getBoundingClientRect(); boat.style.transition = ''; }
    boat.style.transform = 'translateX(' + boatX + 'px)';
    wake.classList.remove('go'); void wake.getBoundingClientRect(); if (!reduce) wake.classList.add('go');
  }
  function flash(el) { if (!el) return; el.classList.add('done'); setTimeout(function () { el.classList.remove('done'); }, 600); }
  function run(act, el) {
    if (act === 'svg') { var s = crestSVG(); copyText(s); showClip(s, 'xml'); say('Crest copied as SVG'); }
    else if (act === 'word') { var w = wordSVG(); copyText(w); showClip(w, 'xml'); say('Wordmark copied'); }
    else if (act === 'dsvg') { var d = crestSVG(); download('still-water-crest.svg', new Blob([d], { type: 'image/svg+xml' })); showClip('<!-- still-water-crest.svg, 512 × 512, made in this page -->\n' + d, 'xml'); say('Crest ready: still-water-crest.svg'); }
    else if (act === 'dpng') {
      var img = new Image(), c = document.createElement('canvas'); c.width = c.height = 512;
      img.onload = function () { c.getContext('2d').drawImage(img, 0, 0, 512, 512); c.toBlob(function (b) { if (b) download('still-water-crest.png', b); }); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(crestSVG());
      showClip('<!-- still-water-crest.png, 512 × 512 pixels, drawn from our crest in this page -->', 'xml'); say('Crest ready: still-water-crest.png');
    }
    else if (act === 'css') { var css = ':root {\n  --river-teal: ' + COL.teal + ';\n  --dawn-peach: ' + COL.peach + ';\n  --reed-green: ' + COL.reed + ';\n}'; copyText(css); showClip(css, 'css'); say('Club colours copied as CSS'); }
    flash(el); stroke();
  }
  [].forEach.call(menu.querySelectorAll('.mi'), function (b) { b.addEventListener('click', function () { run(b.dataset.act, b); }); });
  [].forEach.call(menu.querySelectorAll('.chip'), function (b) {
    b.addEventListener('click', function () {
      var hex = b.dataset.hex; copyText(hex);
      showClip('/* ' + b.dataset.name + ' */\n--' + b.dataset.name.toLowerCase().replace(/ /g, '-') + ': ' + hex + ';', 'css');
      b.classList.add('ok'); setTimeout(function () { b.classList.remove('ok'); }, 1100);
      say(b.dataset.name + ' ' + hex + ' copied'); stroke();
    });
  });
})();
