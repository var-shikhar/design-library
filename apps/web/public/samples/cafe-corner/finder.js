// The bean finder (shop): our café version of the library's Window match. One question, "How do you make coffee at
// home?". The visitor types in their own words or taps an example; a small matcher (keywords only, no network)
// underlines the words it understood, picks one of the five coffees, draws that bag beside the brewer they named,
// and fills in the grind and recipe for that brewer. Everything answers typing or a tap; nothing plays by itself.
(function () {
  var q = document.getElementById('q'); if (!q) return;
  var NS = 'http://www.w3.org/2000/svg';
  var mirror = document.getElementById('mirror'), heard = document.getElementById('heard'), scene = document.getElementById('scene');
  var nameEl = document.getElementById('ans-name'), fromEl, priceEl = document.getElementById('ans-price'), whyEl = document.getElementById('ans-why');
  var brewEl = document.getElementById('brew'), sizeEl = document.getElementById('ans-size'), addEl = document.getElementById('ans-add'), bagline = document.getElementById('bagline');

  // ---- what we listen for (colours mark the kind of thing heard)
  var C = { method: '#1e5a48', milk: '#a8642c', fruity: '#7a2f45', classic: '#9a5a26', decaf: '#3b4a6b', who: '#6b5a4c' };
  var NEEDS = [
    { id: 'espresso', cat: 'method', label: 'Espresso machine', re: /\b(espresso(?: machine)?|bean[- ]to[- ]cup|gaggia|portafilter|coffee machine)\b/gi },
    { id: 'moka', cat: 'method', label: 'Moka pot', re: /\b(moka(?: pot)?|stove[- ]?top|bialetti|percolator)\b/gi },
    { id: 'cafetiere', cat: 'method', label: 'Cafetière', re: /\b(cafeti[eè]re|french press|plunger|press pot)\b/gi },
    { id: 'v60', cat: 'method', label: 'Pour-over', re: /\b(v60|pour[- ]?over|chemex|kalita|filter cone|dripper|hario)\b/gi },
    { id: 'aeropress', cat: 'method', label: 'AeroPress', re: /\b(aero ?press)\b/gi },
    { id: 'machine', cat: 'method', label: 'Filter machine', re: /\b(filter machine|drip machine|batch brew(?:er)?|moccamaster|coffee maker)\b/gi },
    { id: 'cold', cat: 'method', label: 'Cold brew', re: /\b(cold[- ]?brew|iced coffee|over ice)\b/gi },
    { id: 'milk', cat: 'milk', label: 'With milk', re: /\b(milk|milky|flat whites?|lattes?|cappuccinos?|cortados?|oat|frothy)\b/gi },
    { id: 'fruity', cat: 'fruity', label: 'Fruity', re: /\b(fruity|fruit|bright|berry|berries|floral|juicy|light roast|acidic|tea[- ]like|black)\b/gi },
    { id: 'classic', cat: 'classic', label: 'Chocolatey', re: /\b(chocolat(?:e|ey|y)|nutty|classic|strong|dark|bold|smooth|rich|not sour|not too acidic)\b/gi },
    { id: 'decaf', cat: 'decaf', label: 'Decaf', re: /\b(decaf(?:feinated)?|after (?:4|four|lunch|dinner)(?:\s?pm)?|afternoons?|evenings?|at night|late|no caffeine|less caffeine)\b/gi },
    { id: 'two', cat: 'who', label: 'For a few', re: /\b(for two|for three|for four|family|guests|sundays?|weekends?|a big pot)\b/gi },
    { id: 'quick', cat: 'who', label: 'In a hurry', re: /\b(before work|quick|rush|morning|mornings|commute)\b/gi },
  ];

  // ---- the five coffees
  var BEANS = [
    { id: 'blend', n: 'Fennick Blend', from: 'Brazil & Guatemala · natural & honey', p: [8.5, 28], label: '#1e5a48', dot: '#c58a52', base: .4, fit: { espresso: 4, moka: 4, milk: 4, classic: 3, fruity: -3, cafetiere: 1, quick: 1 } },
    { id: 'arcos', n: 'Los Arcos', from: 'Guatemala · honey process', p: [9.5, 32], label: '#a8642c', dot: '#f3e9d8', base: .5, fit: { cafetiere: 4, aeropress: 3, machine: 4, classic: 2, milk: 1, two: 1 } },
    { id: 'kiriga', n: 'Kiriga', from: 'Kenya · washed', p: [11, 38], label: '#7a2f45', dot: '#e3a64e', base: .2, fit: { v60: 4, machine: 2, aeropress: 2, fruity: 4, milk: -3, classic: -2 } },
    { id: 'dimtu', n: 'Dimtu Hill', from: 'Ethiopia · natural', p: [10.5, 36], label: '#c0563e', dot: '#f3e9d8', base: .1, fit: { v60: 3, aeropress: 3, cold: 5, fruity: 4, milk: -2, classic: -2 } },
    { id: 'decaf', n: 'Sugarcane Decaf', from: 'Colombia · sugarcane decaffeinated', p: [9, 30], label: '#3b4a6b', dot: '#e3a64e', base: 0, fit: { decaf: 12, milk: 1, classic: 1, fruity: -1 } },
  ];
  var RECIPE = {
    espresso: ['Fine', '18 g', '36 g out', '28–32 s'], moka: ['Fine-medium', 'Level basket', 'To the valve', '~5 min'],
    cafetiere: ['Coarse', '30 g', '500 g, 94 °C', '4 + 5 min'], v60: ['Medium-fine', '15 g', '250 g, 94 °C', '3 min'],
    aeropress: ['Medium-fine', '15 g', '220 g, 90 °C', '2 min'], machine: ['Medium', '60 g', '1 litre', 'Its own'],
    cold: ['Coarse', '100 g', '1 litre, cold', '14 h, fridge'],
  };
  var REASON = { espresso: 'pulls a sweet espresso', moka: 'stays sweet in a moka pot', milk: 'made to sit under milk', classic: 'chocolatey, as you asked', fruity: 'bright and fruity, as you asked',
    cafetiere: 'rounded in a cafetière', v60: 'clear and juicy on a pour-over', aeropress: 'easy in an AeroPress', machine: 'forgiving in a filter machine', cold: 'turns jammy as cold brew',
    decaf: 'all the taste, none of the buzz', two: 'we can send a 1 kg bag for a big pot', quick: 'no fuss on a busy morning' };

  function read(text) {
    var spans = [], need = {}, used = [];
    NEEDS.forEach(function (nd) {
      nd.re.lastIndex = 0; var m;
      while ((m = nd.re.exec(text))) {
        var a = m.index, b = a + m[0].length;
        if (used.some(function (u) { return a < u[1] && b > u[0]; })) continue;
        used.push([a, b]); spans.push({ a: a, b: b, cat: nd.cat }); need[nd.id] = true;
      }
    });
    spans.sort(function (x, y) { return x.a - y.a; });
    var method = ['espresso', 'moka', 'cafetiere', 'v60', 'aeropress', 'machine', 'cold'].filter(function (k) { return need[k]; })[0] || (need.milk ? 'espresso' : null);
    return { spans: spans, need: need, method: method };
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var PH = 'e.g. a cafetière, chocolatey';
  function paint() {
    var t = q.value, r = read(t);
    if (!t) mirror.innerHTML = '<span class="ph">' + PH + '</span>';
    else {
      var out = '', at = 0;
      r.spans.forEach(function (s) { out += esc(t.slice(at, s.a)) + '<mark style="--k:' + C[s.cat] + '">' + esc(t.slice(s.a, s.b)) + '</mark>'; at = s.b; });
      mirror.innerHTML = out + esc(t.slice(at));
    }
    mirror.style.transform = 'translateX(' + (-q.scrollLeft) + 'px)';
    var ids = Object.keys(r.need), html = '<span>We heard</span>';
    if (!ids.length) html += '<em>' + (t ? 'tell us your brewer, or how you take it' : 'nothing yet') + '</em>';
    else ids.forEach(function (id) { var nd = NEEDS.filter(function (x) { return x.id === id; })[0]; html += '<i style="--k:' + C[nd.cat] + '">' + nd.label + '</i>'; });
    if (heard.innerHTML !== html) heard.innerHTML = html;
    return r;
  }

  // ---- the drawn answer: a shelf, the bag and the brewer they named
  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || scene).appendChild(e); return e; }
  var BREW = {};
  (function build() {
    el('rect', { x: 0, y: 0, width: 400, height: 280, fill: '#efe6d6' });
    el('rect', { x: 0, y: 214, width: 400, height: 66, fill: '#e2d4bd' });
    el('rect', { x: 0, y: 212, width: 400, height: 4, fill: '#d2c0a2' });
    el('circle', { cx: 330, cy: 70, r: 46, fill: '#f6ecdc', opacity: .7 });
    // the bag
    var bag = el('g', { id: 'bag' });
    el('ellipse', { cx: 128, cy: 218, rx: 74, ry: 7, fill: '#2a1f18', opacity: .12 }, bag);
    el('path', { d: 'M70 70h116l12 146H58z', fill: '#ead9bd' }, bag);
    el('path', { d: 'M70 70h116l3 26H67z', fill: '#d9c4a2' }, bag);
    el('path', { d: 'M80 60h96l10 10H70z', fill: '#c9b08a' }, bag);
    el('rect', { id: 'bagLabel', x: 82, y: 112, width: 92, height: 84, rx: 6, fill: '#1e5a48', style: 'transition:fill .5s' }, bag);
    el('circle', { id: 'bagDot', cx: 128, cy: 140, r: 15, fill: '#c58a52', style: 'transition:fill .5s' }, bag);
    el('path', { d: 'M128 127c5 4 5 22 0 26c-5-4-5-22 0-26z', fill: '#f3e9d8' }, bag);
    var tx = el('text', { id: 'bagName', x: 128, y: 178, 'text-anchor': 'middle', 'font-family': 'Space Grotesk, sans-serif', 'font-size': 9.5, 'font-weight': 600, 'letter-spacing': '1', fill: '#f3e9d8' }, bag);
    tx.textContent = 'FIVE COFFEES';
    el('rect', { x: 104, y: 184, width: 48, height: 4, rx: 2, fill: '#e3a64e' }, bag);
    // beans in front
    [[40, 232, -20], [200, 240, 30], [214, 228, -10], [60, 246, 15]].forEach(function (b) { var g = el('g', { transform: 'translate(' + b[0] + ',' + b[1] + ') rotate(' + b[2] + ')' }); el('ellipse', { rx: 8, ry: 5.5, fill: '#5a3a24' }, g); el('path', { d: 'M-7 0c4-1 10 1 14 0', stroke: '#e2d4bd', 'stroke-width': 1.6, fill: 'none' }, g); });
    // brewers (each centred about x 300, standing on the shelf at y 214)
    function brewer(id, inner) { var g = el('g', { class: 'brewer', 'data-b': id }); g.innerHTML = inner; BREW[id] = g; }
    var shadow = '<ellipse cx="300" cy="216" rx="58" ry="6" fill="#2a1f18" opacity=".12"/>';
    brewer('none', shadow + '<path d="M262 150h76v52a12 12 0 0 1-12 12h-52a12 12 0 0 1-12-12z" fill="#f8f3ea"/><path d="M338 162h10a14 14 0 0 1 0 28h-10" fill="none" stroke="#f8f3ea" stroke-width="9"/><ellipse cx="300" cy="150" rx="38" ry="7" fill="#6b3a1e"/><path d="M286 136c-6-10 6-14 0-24M304 136c-6-10 6-14 0-24" fill="none" stroke="#6b5a4c" stroke-width="3" stroke-linecap="round" opacity=".45"/>');
    brewer('espresso', shadow + '<rect x="246" y="92" width="108" height="122" rx="10" fill="#2a1f18"/><rect x="246" y="92" width="108" height="26" rx="10" fill="#6b5a4c"/><rect x="256" y="128" width="88" height="10" rx="5" fill="#1a130f"/><rect x="278" y="138" width="44" height="12" rx="3" fill="#8a7a6c"/><rect x="296" y="150" width="8" height="10" fill="#8a7a6c"/><path d="M282 176h36v20a8 8 0 0 1-8 8h-20a8 8 0 0 1-8-8z" fill="#f8f3ea"/><ellipse cx="300" cy="176" rx="18" ry="4" fill="#c58a52"/><rect x="250" y="204" width="100" height="10" rx="2" fill="#6b5a4c"/><circle cx="336" cy="105" r="5" fill="#e3a64e"/>');
    brewer('moka', shadow + '<path d="M270 214l8-60h44l8 60z" fill="#9aa0a6"/><path d="M278 154h44l-6-12h-32z" fill="#7c8288"/><path d="M276 142l6-50h36l6 50z" fill="#b3b8bd"/><path d="M282 92h36l-4-10h-28z" fill="#7c8288"/><circle cx="300" cy="78" r="5" fill="#2a1f18"/><path d="M324 100h14l-8 34h-8" fill="none" stroke="#2a1f18" stroke-width="7" stroke-linejoin="round"/><path d="M276 96l-14-8" stroke="#7c8288" stroke-width="5" stroke-linecap="round"/>');
    brewer('cafetiere', shadow + '<rect x="268" y="96" width="60" height="114" rx="6" fill="#f8f3ea" opacity=".85"/><rect x="273" y="128" width="50" height="78" rx="3" fill="#6b3a1e"/><rect x="273" y="122" width="50" height="7" fill="#c58a52"/><rect x="262" y="88" width="72" height="10" rx="4" fill="#2a1f18"/><rect x="296" y="64" width="5" height="26" fill="#2a1f18"/><circle cx="298.5" cy="62" r="7" fill="#2a1f18"/><path d="M328 112h10a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8h-10" fill="none" stroke="#2a1f18" stroke-width="6"/><rect x="264" y="208" width="68" height="7" rx="3" fill="#2a1f18"/>');
    brewer('v60', shadow + '<path d="M262 92h76l-26 58h-24z" fill="#f8f3ea"/><path d="M262 92h76l-4 9h-68z" fill="#d9c4a2"/><path d="M276 104h48l-17 34h-14z" fill="#9a5a26"/><rect x="282" y="150" width="36" height="7" rx="2" fill="#d9c4a2"/><path d="M270 160h60v42a12 12 0 0 1-12 12h-36a12 12 0 0 1-12-12z" fill="#1e5a48"/><path d="M276 176h48v24a6 6 0 0 1-6 6h-36a6 6 0 0 1-6-6z" fill="#6b3a1e"/><path d="M300 157v12" stroke="#6b3a1e" stroke-width="3" stroke-linecap="round"/>');
    brewer('aeropress', shadow + '<rect x="278" y="70" width="44" height="64" rx="4" fill="#4a4f55"/><rect x="282" y="58" width="36" height="16" rx="3" fill="#2a1f18"/><rect x="274" y="128" width="52" height="10" rx="3" fill="#2a1f18"/><path d="M270 144h60v58a12 12 0 0 1-12 12h-36a12 12 0 0 1-12-12z" fill="#a8642c"/><path d="M276 160h48v40a6 6 0 0 1-6 6h-36a6 6 0 0 1-6-6z" fill="#6b3a1e" opacity=".85"/><rect x="284" y="86" width="32" height="40" fill="#6b3a1e" opacity=".55"/>');
    brewer('machine', shadow + '<rect x="250" y="70" width="100" height="144" rx="10" fill="#2a1f18"/><rect x="262" y="82" width="60" height="30" rx="4" fill="#6b5a4c"/><path d="M268 140h64l-6 64h-52z" fill="#f8f3ea" opacity=".85"/><path d="M272 168h56l-4 34h-48z" fill="#6b3a1e"/><rect x="262" y="128" width="76" height="8" rx="3" fill="#1a130f"/><circle cx="334" cy="94" r="5" fill="#e3a64e"/>');
    brewer('cold', shadow + '<rect x="266" y="92" width="68" height="122" rx="10" fill="#f8f3ea" opacity=".75"/><rect x="272" y="112" width="56" height="96" rx="6" fill="#4b2216"/><rect x="262" y="82" width="76" height="14" rx="4" fill="#9aa0a6"/><g fill="#f8f3ea" opacity=".75"><rect x="280" y="120" width="16" height="14" rx="3" transform="rotate(12 288 127)"/><rect x="302" y="128" width="16" height="14" rx="3" transform="rotate(-10 310 135)"/><rect x="286" y="148" width="15" height="13" rx="3"/></g>');
  })();
  var curBrew = null;
  function showBrew(id) { if (curBrew === id) return; curBrew = id; Object.keys(BREW).forEach(function (k) { BREW[k].classList.toggle('on', k === id); }); }
  showBrew('none');

  // ---- choosing
  var cur = null, bag = 0;
  function pick(r) {
    var ids = Object.keys(r.need);
    if (!ids.length) return null;
    var best = null, bs = -1e9;
    BEANS.forEach(function (b) { var s = b.base; ids.forEach(function (k) { s += b.fit[k] || 0; }); if (s > bs) { bs = s; best = b; } });
    return best;
  }
  function reasons(b, r) {
    var out = [];
    ['decaf', r.method, 'milk', 'classic', 'fruity', 'two', 'quick'].forEach(function (k) { if (k && r.need[k] !== undefined && (b.fit[k] || 0) >= 0 && REASON[k] && out.length < 3) out.push(REASON[k]); });
    if (r.method && !r.need[r.method] && r.need.milk && out.indexOf(REASON.espresso) < 0 && b.id === 'blend') out.unshift(REASON.espresso);
    if (!out.length) out.push('an easy all-rounder');
    out = out.slice(0, 3); out[0] = out[0].charAt(0).toUpperCase() + out[0].slice(1);
    return out.join(' · ') + '.';
  }
  function setBrew(m) {
    var rec = m ? RECIPE[m] : ['–', '–', '–', '–'];
    [].forEach.call(brewEl.querySelectorAll('dd'), function (dd, i) { dd.textContent = rec[i]; });
  }
  function swap(fn) {
    var els = [nameEl, priceEl, whyEl];
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { fn(); return; }
    els.forEach(function (e) { e.classList.add('out'); });
    setTimeout(function () { fn(); els.forEach(function (e) { e.classList.remove('out'); }); }, 200);
  }
  function price() { if (!cur) return; var p = cur.p[+sizeEl.value]; priceEl.textContent = '£' + p.toFixed(2); }
  var lastKey = '';
  function decide() {
    var r = paint(), b = pick(r);
    showBrew(r.method || 'none');
    setBrew(r.method);
    var key = (b ? b.id : '') + '|' + reasons(b || BEANS[0], r);
    if (key === lastKey) return; lastKey = key;
    [].forEach.call(document.querySelectorAll('.bean'), function (li) { li.classList.toggle('is-match', !!b && li.getAttribute('data-id') === b.id); });
    swap(function () {
      cur = b;
      if (!b) {
        nameEl.innerHTML = 'One of five<small>Tell us how you brew</small>'; priceEl.textContent = 'from £8.50';
        whyEl.textContent = 'Type, or tap an example, and the right bag and brewer appear here.';
        sizeEl.disabled = true; addEl.disabled = true;
        document.getElementById('bagLabel').setAttribute('fill', '#1e5a48'); document.getElementById('bagDot').setAttribute('fill', '#c58a52'); document.getElementById('bagName').textContent = 'FIVE COFFEES';
        return;
      }
      nameEl.innerHTML = esc(b.n) + '<small>' + esc(b.from) + '</small>';
      whyEl.textContent = reasons(b, r) + (r.method ? '' : ' Tell us your brewer for a recipe.');
      sizeEl.disabled = false; addEl.disabled = false; price();
      document.getElementById('bagLabel').setAttribute('fill', b.label); document.getElementById('bagDot').setAttribute('fill', b.dot);
      document.getElementById('bagName').textContent = b.n.toUpperCase();
    });
  }
  q.addEventListener('input', decide);
  q.addEventListener('scroll', function () { mirror.style.transform = 'translateX(' + (-q.scrollLeft) + 'px)'; });
  q.addEventListener('keyup', function () { mirror.style.transform = 'translateX(' + (-q.scrollLeft) + 'px)'; });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); decide(); } });
  document.getElementById('go').addEventListener('click', function () { decide(); q.focus(); });
  var chips = [].slice.call(document.querySelectorAll('#chips .chip'));
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      q.value = c.textContent; decide();
    });
    c.setAttribute('aria-pressed', 'false');
  });
  q.addEventListener('input', function () { chips.forEach(function (x) { if (x.textContent !== q.value) x.setAttribute('aria-pressed', 'false'); }); });
  sizeEl.addEventListener('change', price);
  // hands the bag to bag.js (the checkout under the list); the line here only confirms what was added
  function added(name, size) {
    bag++;
    var b = BEANS.filter(function (x) { return x.n === name; })[0], p = b ? b.p[size === '1 kg' ? 1 : 0] : 0;
    if (window.FennickBag) window.FennickBag.add(name, size, p);
    bagline.innerHTML = '';
    bagline.appendChild(document.createTextNode('Added ' + size + ' of ' + name + '. '));
    var a = document.createElement('a'); a.href = '#bag'; a.textContent = 'Go to your bag'; bagline.appendChild(a);
  }
  addEl.addEventListener('click', function () { if (cur) added(cur.n, sizeEl.value === '1' ? '1 kg' : '250 g'); });
  [].forEach.call(document.querySelectorAll('[data-add]'), function (b) {
    b.addEventListener('click', function () { added(b.getAttribute('data-add'), '250 g'); b.textContent = 'Added ✓'; });
  });
  document.getElementById('ans-again').addEventListener('click', function () { q.value = ''; chips.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); decide(); q.focus(); });
  paint();
})();
