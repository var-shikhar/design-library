// Oriel (sample): getting here, altered from the library's Distance card. The idea kept: the feeling first and the
// facts last, a drawn plan of the streets in place of a map embed, and a card of distances under it whose rows are
// the control: choose where you start and the row opens with the way to walk while a dotted route draws itself on
// the plan to the door. What changed: a market town (station, market cross bus stop, car park) instead of a museum
// quarter; the plan is drawn in the salon's oat, ink and mulberry; the vignettes became one paragraph and the
// opening hours; the address has a Copy button that falls back to selecting the text. Answers clicks only.
(function () {
  var NS = 'http://www.w3.org/2000/svg', plan = document.getElementById('plan'), list = document.getElementById('dist');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || plan).appendChild(e); return e; }
  function text(x, y, s, cls, anchor) { var t = el('text', { x: x, y: y, class: cls || 'txt', 'text-anchor': anchor || 'start' }); t.textContent = s; return t; }

  // ---- the plan, drawn once
  var g = el('g', { 'aria-hidden': 'true' });
  [['75,0 512,0 485,262 348,262', 'blk'], ['0,64 14,64 236,262 0,262', 'blk'], ['545,0 600,0 600,262 497,262', 'blk'],
    ['0,298 202,298 202,470 0,470', 'blk'], ['222,298 452,298 452,470 222,470', 'blk'], ['488,298 600,298 600,470 488,470', 'blk']].forEach(function (b) { el('polygon', { points: b[0], class: b[1] }, g); });
  el('rect', { x: 196, y: 70, width: 150, height: 104, rx: 4, class: 'green' }, g);
  el('rect', { x: 0, y: 0, width: 66, height: 34, class: 'blk' }, g);
  // roads
  [['M40 20L330 280', 26], ['M0 280H600', 30], ['M470 280V470', 22], ['M522 0L470 280', 16]].forEach(function (r) { el('path', { d: r[0], class: 'road', 'stroke-width': r[1] }, g); });
  // the yard: a gap under the arch and a courtyard cut out of the block
  el('rect', { x: 278, y: 294, width: 22, height: 40, fill: '#f4ece4' }, g);
  el('rect', { x: 240, y: 330, width: 120, height: 92, rx: 3, fill: '#f4ece4', stroke: 'rgba(42,28,27,.25)', 'stroke-dasharray': '3 3' }, g);
  el('rect', { x: 502, y: 322, width: 86, height: 104, rx: 3, fill: '#e6dbcf', stroke: 'rgba(42,28,27,.2)' }, g);
  text(545, 384, 'P', 'big', 'middle');
  // the market cross
  el('circle', { cx: 330, cy: 280, r: 10, fill: '#fbf6f1', stroke: '#2a1c1b', 'stroke-width': 1.4 }, g);
  el('path', { d: 'M330 273V287M323 280H337', stroke: '#2a1c1b', 'stroke-width': 1.4 }, g);
  // labels
  text(8, 60, 'Stannard station'); text(372, 20, 'Church Lane', 'txt minor'); text(12, 274, 'Market Street', 'txt minor');
  text(270, 132, 'The green', 'txt minor', 'middle'); el('text', { x: 168, y: 128, class: 'txt minor', transform: 'rotate(41.9 168 128)' }).textContent = 'Station Road'; text(394, 254, 'Bus 4, 12'); text(476, 460, 'Tanner St', 'txt minor');
  text(222, 316, 'Bakery', 'txt', 'start'); text(345, 304, 'Market cross'); text(545, 442, 'Car park', 'txt', 'middle');
  text(300, 446, 'Bellfounder\u2019s Yard', 'txt minor', 'middle');
  // the salon
  el('circle', { cx: 262, cy: 372, r: 9, class: 'us' }, g);
  text(276, 370, 'Oriel', 'big'); text(277, 386, 'Green door', 'txt minor');

  var ROWS = [
    { id: 'station', what: 'Stannard station', note: 'Trains every 20 minutes', mins: 9, dist: '700 m', pin: [44, 34], route: 'M44 34L330 280L289 280L289 352L262 372',
      steps: ['Leave by the town exit and turn left onto Station Road.', 'Walk downhill for about 600 m to the market cross.', 'Turn right onto Market Street. The arch is beside the bakery, 40 m on the left.', 'Through the arch, our green door is on the left of the yard.'] },
    { id: 'bus', what: 'Market cross bus stop', note: 'Lines 4 and 12', mins: 2, dist: '150 m', pin: [384, 262], route: 'M384 262L384 280L289 280L289 352L262 372',
      steps: ['Get off at Market Cross and walk west, past the cross.', 'The arch is beside the bakery, on your left.', 'Through the arch, our green door is on the left of the yard.'] },
    { id: 'car', what: 'Tanner Street car park', note: '\u00a31.40 an hour, free after 6pm', mins: 4, dist: '300 m', pin: [502, 330], route: 'M502 330L470 330L470 280L289 280L289 352L262 372',
      steps: ['Walk up Tanner Street to Market Street and turn left.', 'Pass the market cross; the arch is beside the bakery.', 'Two blue-badge spaces are in the yard itself: call ahead and we\u2019ll keep one.'] }
  ];
  var defs = el('defs', {}), routes = el('g', {}), pins = el('g', {});
  ROWS.forEach(function (r) {
    var m = el('mask', { id: 'm-' + r.id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 600, height: 470 }, defs);
    r.mask = el('path', { d: r.route, fill: 'none', stroke: '#fff', 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, m);
    el('path', { d: r.route, class: 'route', mask: 'url(#m-' + r.id + ')' }, routes);
    r.pinEl = el('circle', { cx: r.pin[0], cy: r.pin[1], r: 8, class: 'pin' }, pins);
  });

  // ---- the card of distances: each row opens its way and draws its route
  var open = null;
  ROWS.forEach(function (r, k) {
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" aria-expanded="false" aria-controls="way-' + r.id + '"><span class="what">From ' + r.what + '<small>' + r.note + ' \u00b7 ' + r.dist + '</small></span>' +
      '<span class="mins">' + r.mins + '<small>MIN WALK</small></span><svg class="arr" viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5"/></svg></button>' +
      '<div class="way" id="way-' + r.id + '"><ol>' + r.steps.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol></div>';
    var b = li.firstChild, way = li.lastChild; r.btn = b; r.way = way;
    b.addEventListener('click', function () { choose(open === r ? null : r); });
    b.addEventListener('pointerenter', function () { r.pinEl.classList.add('on'); });
    b.addEventListener('pointerleave', function () { if (open !== r) r.pinEl.classList.remove('on'); });
    list.appendChild(li);
  });
  function choose(r) {
    ROWS.forEach(function (x) {
      var on = x === r;
      x.btn.setAttribute('aria-expanded', on ? 'true' : 'false'); x.way.classList.toggle('show', on); x.pinEl.classList.toggle('on', on);
      x.mask.style.transition = on && !reduce ? 'stroke-dashoffset 1.1s cubic-bezier(.45,0,.2,1)' : 'none';
      x.mask.setAttribute('stroke-dashoffset', on ? 0 : 1); x.mask.style.strokeDashoffset = on ? '0' : '1';
    });
    open = r;
  }

  // ---- copy the address, or select it where copying is blocked
  var copy = document.getElementById('copy'), msg = document.getElementById('copied'), addr = document.getElementById('addr');
  copy.addEventListener('click', function () {
    var t = addr.innerText.replace(/\n+/g, ', ');
    function select() { var rg = document.createRange(); rg.selectNodeContents(addr); var s = getSelection(); s.removeAllRanges(); s.addRange(rg); msg.textContent = 'Address selected: press Ctrl+C (or \u2318C) to copy it.'; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { msg.textContent = 'Address copied.'; }, select); else select(); } catch (e) { select(); }
  });
})();
