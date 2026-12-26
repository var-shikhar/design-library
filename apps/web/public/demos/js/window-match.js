// Window match: a made-up plant shop asks one question, "Tell me about your window", and answers with one plant. The
// visitor types or taps an example chip; a small local matcher (keywords only, no network) picks the plant, underlines
// the words it understood in their own text, redraws the window to match (light, steam, frost, a cat on the sill) and
// grows the plant in the pot leaf by leaf. Our own code, drawings and words; the care notes are placeholders.
(function () {
  var reduce = DEMO.reduce, NS = 'http://www.w3.org/2000/svg';
  var q = document.getElementById('q'), mirror = document.getElementById('mirror'), scene = document.getElementById('scene');
  var heard = document.getElementById('heard'), care = document.getElementById('care'), add = document.getElementById('add');

  // ----- what we listen for -----
  var NEEDS = [
    { id: 'low', cat: 'light', label: 'Low light', re: /\b(north[- ]?facing|north|no sun|hardly any (?:sun|light)|little light|not much light|dark|dim|shad(?:e|y)|gloomy|basement|hallway|corridor|landing)\b/gi },
    { id: 'bright', cat: 'light', label: 'Bright sun', re: /\b(south[- ]?facing|south|sunny|full sun|bright|sunlit|conservatory|lots of light|sun all day)\b/gi },
    { id: 'medium', cat: 'light', label: 'Soft light', re: /\b(east[- ]?facing|west[- ]?facing|east|west|morning sun|afternoon sun|indirect|net curtain|bedroom|living room)\b/gi },
    { id: 'humid', cat: 'water', label: 'Steamy', re: /\b(bathroom|steamy|steam|shower|humid|damp)\b/gi },
    { id: 'cold', cat: 'cold', label: 'Cold', re: /\b(cold|chilly|draughty|drafty|winter|unheated|freezing)\b/gi },
    { id: 'forget', cat: 'care', label: 'Forgetful', re: /\b(forget|forgetful|busy|travel(?:s|ling)?|away a lot|lazy|never water|beginner|first plant|kill (?:every|all)|neglect)\b/gi },
    { id: 'pet', cat: 'pet', label: 'Pets', re: /\b(cats?|kittens?|dogs?|pupp(?:y|ies)|pets?|rabbit|toddlers?|kids|baby)\b/gi },
    { id: 'gift', cat: 'gift', label: 'A gift', re: /\b(gift|present|housewarming|new (?:flat|home|house|place)|birthday|for (?:my )?(?:mum|mom|dad|friend|sister|brother))\b/gi },
    { id: 'small', cat: 'size', label: 'Small space', re: /\b(small|tiny|narrow|desk|shelf|little sill)\b/gi },
    { id: 'big', cat: 'size', label: 'Room to fill', re: /\b(big|large|tall|corner|floor|statement|empty)\b/gi },
  ];
  var COL = { light: 'var(--c-light)', water: 'var(--c-water)', cold: '#5f9fb5', care: 'var(--c-care)', pet: 'var(--c-pet)', gift: 'var(--c-gift)', size: 'var(--c-size)' };

  // ----- the plants (care notes are placeholders, not advice) -----
  var P = [
    { n: 'Cast-iron plant', l: 'Aspidistra', low: 1, med: 1, bright: 0, humid: 0, cold: 1, hardy: 1, safe: 1, gift: 0, size: 'm', base: .3, price: 28, water: 'Every 2–3 weeks', draw: castIron },
    { n: 'Snake plant', l: 'Dracaena', low: 1, med: 1, bright: 1, humid: 0, cold: 0, hardy: 1, safe: 0, gift: 0, size: 'm', base: .3, price: 26, water: 'Once a month', draw: snake },
    { n: 'Boston fern', l: 'Nephrolepis', low: 1, med: 1, bright: 0, humid: 1, cold: 0, hardy: 0, safe: 1, gift: 0, size: 'm', base: .35, price: 24, water: 'Keep just moist', draw: fern },
    { n: 'Parlour palm', l: 'Chamaedorea', low: 1, med: 1, bright: 0, humid: 0, cold: 0, hardy: 1, safe: 1, gift: 0, size: 'm', base: .55, price: 30, water: 'A little, weekly', draw: palm },
    { n: 'ZZ plant', l: 'Zamioculcas', low: 1, med: 1, bright: 1, humid: 0, cold: 0, hardy: 1, safe: 0, gift: 0, size: 'm', base: .2, price: 32, water: 'Every 3 weeks', draw: zz },
    { n: 'Prayer plant', l: 'Goeppertia', low: 0, med: 1, bright: 0, humid: 1, cold: 0, hardy: 0, safe: 1, gift: 1, size: 'm', base: .25, price: 34, water: 'Keep moist', draw: prayer },
    { n: 'Jade plant', l: 'Crassula', low: 0, med: 1, bright: 1, humid: 0, cold: 0, hardy: 1, safe: 0, gift: 1, size: 's', base: .5, price: 22, water: 'When the soil is dry', draw: jade },
    { n: 'Spider plant', l: 'Chlorophytum', low: 0, med: 1, bright: 1, humid: 1, cold: 0, hardy: 1, safe: 1, gift: 1, size: 's', base: .45, price: 18, water: 'Weekly', draw: spider },
    { n: 'Baby rubber plant', l: 'Peperomia', low: 0, med: 1, bright: 0, humid: 0, cold: 0, hardy: 1, safe: 1, gift: 1, size: 's', base: .6, price: 20, water: 'Every 1–2 weeks', draw: pep },
    { n: "Bird's nest fern", l: 'Asplenium', low: 1, med: 1, bright: 0, humid: 1, cold: 0, hardy: 1, safe: 1, gift: 0, size: 'm', base: .4, price: 27, water: 'Keep lightly moist', draw: nest },
    { n: 'Rubber plant', l: 'Ficus elastica', low: 0, med: 1, bright: 1, humid: 0, cold: 0, hardy: 1, safe: 0, gift: 0, size: 'l', base: .3, price: 45, water: 'Every 1–2 weeks', draw: rubber },
  ];
  function score(p, need) {
    var s = p.base;
    if (need.low) s += p.low ? 4 : -5;
    if (need.medium) s += p.med ? 2 : -2;
    if (need.bright) s += p.bright ? 4 : -5;
    if (need.humid) s += p.humid ? 4 : 0;
    if (need.cold) s += p.cold ? 3 : -3;
    if (need.forget) s += p.hardy ? 3 : -4;
    if (need.pet) s += p.safe ? 3 : -9;
    if (need.gift) s += p.gift ? 3 : 0;
    if (need.small) s += p.size === 's' ? 2 : p.size === 'l' ? -2 : 0;
    if (need.big) s += p.size === 'l' ? 4 : p.size === 's' ? -2 : 0;
    return s;
  }
  function reasons(p, need) {
    var r = [];
    if (need.low && p.low) r.push('happy in low light'); if (need.bright && p.bright) r.push('loves the sun'); if (need.medium && p.med) r.push('likes soft light');
    if (need.humid && p.humid) r.push('drinks up the steam'); if (need.cold && p.cold) r.push('shrugs off a chill');
    if (need.forget && p.hardy) r.push('forgiving if you forget'); if (need.pet && p.safe) r.push(need.pet === 'cat' ? 'safe with cats' : need.pet === 'dog' ? 'safe with dogs' : 'safe with pets');
    if (need.gift && p.gift) r.push('arrives gift-wrapped'); if (need.small && p.size === 's') r.push('fits a narrow sill'); if (need.big && p.size === 'l') r.push('fills a corner');
    if (!r.length) r.push('easy going', 'happy on most sills');
    r = r.slice(0, 3); r[0] = r[0][0].toUpperCase() + r[0].slice(1);
    return r.join(' · ') + '.';
  }

  // ----- reading the text -----
  function read(text) {
    var spans = [], need = {}, used = [];
    NEEDS.forEach(function (nd) {
      nd.re.lastIndex = 0; var m;
      while ((m = nd.re.exec(text))) {
        var a = m.index, b = a + m[0].length;
        if (used.some(function (u) { return a < u[1] && b > u[0]; })) continue;
        used.push([a, b]); spans.push({ a: a, b: b, cat: nd.cat, id: nd.id });
        if (nd.id === 'pet') { var w = m[0].toLowerCase(); need.pet = /cat|kitten/.test(w) ? 'cat' : /dog|pupp/.test(w) ? 'dog' : (need.pet || 'pet'); }
        else need[nd.id] = true;
      }
    });
    if (need.low && need.bright) delete need.bright;
    spans.sort(function (x, y) { return x.a - y.a; });
    return { spans: spans, need: need };
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var PH = 'e.g. a small north-facing sill, I travel a lot';
  function paint() {
    var t = q.value, r = read(t);
    if (!t) mirror.innerHTML = '<span class="ph">' + PH + '</span>';
    else {
      var out = '', at = 0;
      r.spans.forEach(function (s) { out += esc(t.slice(at, s.a)) + '<mark style="--k:' + COL[s.cat] + '">' + esc(t.slice(s.a, s.b)) + '</mark>'; at = s.b; });
      mirror.innerHTML = out + esc(t.slice(at));
    }
    mirror.style.transform = 'translateX(' + (-q.scrollLeft) + 'px)';
    var ids = Object.keys(r.need);
    if (!ids.length) heard.innerHTML = '<span>We heard</span><em class="mono" style="font-style:normal;opacity:.45">' + (t ? 'tell me which way it faces' : 'nothing yet') + '</em>';
    else {
      var html = '<span>We heard</span>';
      ids.forEach(function (id) {
        var nd = NEEDS.filter(function (x) { return x.id === id; })[0];
        var lab = id === 'pet' ? (r.need.pet === 'cat' ? 'A cat' : r.need.pet === 'dog' ? 'A dog' : 'Pets') : nd.label;
        html += '<i style="--k:' + COL[nd.cat] + '">' + lab + '</i>';
      });
      if (heard.innerHTML !== html) heard.innerHTML = html;
    }
    return r;
  }

  // ----- the window scene -----
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); (parent || scene).appendChild(e); return e; }
  function rng(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  (function build() {
    var d = el('defs', {});
    d.innerHTML = '<linearGradient id="skL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9eabb8"/><stop offset="1" stop-color="#d2d9de"/></linearGradient>' +
      '<linearGradient id="skM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7cfe0"/><stop offset="1" stop-color="#eef1ee"/></linearGradient>' +
      '<linearGradient id="skB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb0e3"/><stop offset="1" stop-color="#dcefff"/></linearGradient>' +
      '<linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".75"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="pot" x1="0" x2="1"><stop offset="0" stop-color="#9e4f2c"/><stop offset=".35" stop-color="#d17a4c"/><stop offset=".6" stop-color="#c06a3f"/><stop offset="1" stop-color="#8c4325"/></linearGradient>' +
      '<clipPath id="gl"><rect x="104" y="54" width="192" height="232"/></clipPath>';
    el('rect', { class: 'wall', x: 0, y: 0, width: 400, height: 420 });
    el('polygon', { id: 'patch', class: 'patch', points: '296,60 400,150 400,420 250,420 296,300', fill: '#fff', opacity: .25 });
    var g = el('g', { 'clip-path': 'url(#gl)' });
    el('rect', { id: 'skyL', class: 'sky', x: 104, y: 54, width: 192, height: 232, fill: 'url(#skL)', opacity: 0 }, g);
    el('rect', { id: 'skyM', class: 'sky', x: 104, y: 54, width: 192, height: 232, fill: 'url(#skM)', opacity: 1 }, g);
    el('rect', { id: 'skyB', class: 'sky', x: 104, y: 54, width: 192, height: 232, fill: 'url(#skB)', opacity: 0 }, g);
    el('circle', { id: 'sun', class: 't', cx: 258, cy: 96, r: 18, fill: '#fff4c9', opacity: 0 }, g);
    el('path', { d: 'M104,250 h24 v-26 h18 v14 h22 v-34 l14,-12 l14,12 v26 h20 v-18 h26 v30 h18 v-16 h22 v24 h14 v46 h-192z', fill: '#8e9aa5', opacity: .55 }, g);
    el('circle', { cx: 266, cy: 222, r: 26, fill: '#7d9a7a', opacity: .55 }, g);
    el('circle', { cx: 284, cy: 236, r: 20, fill: '#6f8d6c', opacity: .55 }, g);
    var st = el('g', { class: 'steam' }, g);
    el('rect', { x: 104, y: 54, width: 192, height: 232, fill: '#f4f6f6', opacity: .62 }, st);
    var R = rng(7); for (var i = 0; i < 26; i++) { var x = 108 + R() * 184, y = 60 + R() * 210; el('ellipse', { cx: x, cy: y, rx: 2 + R() * 2.2, ry: 2.6 + R() * 2.4, fill: '#cfdbe0', stroke: '#fff', 'stroke-width': .8 }, st); if (R() > .6) el('path', { d: 'M' + x + ',' + (y + 3) + ' q1,12 0,' + (14 + R() * 20), stroke: '#dfe8ea', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, st); }
    var fr = el('g', { class: 'frost', fill: 'none', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: .9 }, g);
    [[104, 54, 1, 1], [296, 54, -1, 1], [104, 286, 1, -1], [296, 286, -1, -1]].forEach(function (c) {
      for (var k = 0; k < 5; k++) { var a = (k / 4) * Math.PI / 2, L = 26 + (k % 2) * 16, ex = c[0] + Math.cos(a) * L * c[2], ey = c[1] + Math.sin(a) * L * c[3]; el('path', { d: 'M' + c[0] + ',' + c[1] + ' L' + ex + ',' + ey + ' M' + (c[0] + (ex - c[0]) * .5) + ',' + (c[1] + (ey - c[1]) * .5) + ' l' + (6 * c[2]) + ',' + (-5 * c[3] * (k % 2 ? 1 : -1)) }, fr); }
    });
    // the frame and the sill
    el('rect', { x: 97, y: 47, width: 206, height: 246, fill: 'none', stroke: '#f6f2ea', 'stroke-width': 14 });
    el('rect', { x: 90, y: 40, width: 220, height: 260, fill: 'none', stroke: 'rgba(60,45,25,.18)', 'stroke-width': 1.5 });
    el('line', { x1: 200, y1: 54, x2: 200, y2: 286, stroke: '#f6f2ea', 'stroke-width': 8 });
    el('line', { x1: 104, y1: 170, x2: 296, y2: 170, stroke: '#f6f2ea', 'stroke-width': 10 });
    el('polygon', { class: 'beam', points: '110,60 200,60 330,420 120,420', fill: 'url(#bm)' });
    el('rect', { x: 66, y: 300, width: 268, height: 16, rx: 3, fill: '#f3eee4' });
    el('rect', { x: 72, y: 316, width: 256, height: 10, fill: 'rgba(60,45,25,.14)' });
    // the note for forgetful people
    var nt = el('g', { class: 'note', transform: 'rotate(-6 46 150)' });
    el('rect', { x: 18, y: 118, width: 62, height: 62, fill: '#fffaf0', stroke: 'rgba(60,45,25,.15)' }, nt);
    el('circle', { cx: 49, cy: 121, r: 3, fill: '#c4623a' }, nt);
    el('path', { d: 'M49,134 c6,8 8,12 8,16 a8,8 0 0 1 -16,0 c0,-4 2,-8 8,-16z', fill: '#4f86b8' }, nt);
    var tx = el('text', { x: 49, y: 172, 'text-anchor': 'middle', 'font-family': 'Space Grotesk, monospace', 'font-size': 7.5, 'letter-spacing': '.5', fill: '#5a4a35' }, nt); tx.textContent = 'EVERY 3 WKS';
    // the pot
    el('ellipse', { cx: 200, cy: 301, rx: 54, ry: 6, fill: 'rgba(60,40,20,.22)' });
    el('path', { d: 'M160,258 L240,258 L230,300 L170,300 Z', fill: 'url(#pot)' });
    el('rect', { x: 154, y: 248, width: 92, height: 14, rx: 3, fill: '#c9714a' });
    el('rect', { x: 154, y: 248, width: 92, height: 4, rx: 2, fill: '#e08b5e' });
    el('ellipse', { cx: 200, cy: 250, rx: 42, ry: 5, fill: '#4a3424' });
    var bw = el('g', { class: 'bow' });
    el('path', { d: 'M200,276 c-14,-14 -30,-6 -22,4 c6,6 14,2 22,-4 c8,6 16,10 22,4 c8,-10 -8,-18 -22,-4z', fill: '#b65c86' }, bw);
    el('path', { d: 'M196,278 l-8,18 M204,278 l8,18', stroke: '#b65c86', 'stroke-width': 4, 'stroke-linecap': 'round' }, bw);
    el('circle', { cx: 200, cy: 277, r: 4.5, fill: '#d47aa2' }, bw);
    el('g', { id: 'plant' });
    // a cat on the sill, a dog looking up from the floor
    var ct = el('g', { class: 'cat' });
    el('path', { d: 'M282,300 c-4,-22 0,-40 10,-48 l-2,-14 l8,9 l8,0 l8,-9 l-2,14 c10,8 14,26 10,48 z', fill: '#2c2a27' }, ct);
    el('path', { d: 'M318,296 c14,2 18,12 12,22 c-4,6 -2,14 4,16', stroke: '#2c2a27', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, ct);
    el('circle', { cx: 297, cy: 262, r: 1.8, fill: '#e6c45a' }); el('circle', { cx: 309, cy: 262, r: 1.8, fill: '#e6c45a' });
    var dg = el('g', { class: 'dog' }); dg = el('g', { transform: 'translate(-6,-66)' }, dg);
    el('path', { d: 'M60,420 c-2,-38 8,-60 36,-62 c28,2 38,24 36,62z', fill: '#a7764a' }, dg);
    el('path', { d: 'M64,372 c-14,4 -18,22 -12,34 c8,-4 14,-14 16,-26z M128,372 c14,4 18,22 12,34 c-8,-4 -14,-14 -16,-26z', fill: '#7a5232' }, dg);
    el('ellipse', { cx: 96, cy: 392, rx: 10, ry: 7, fill: '#2c2018' }, dg);
    el('circle', { cx: 84, cy: 378, r: 3, fill: '#2c2018' }, dg); el('circle', { cx: 108, cy: 378, r: 3, fill: '#2c2018' }, dg);
    // the cat's eyes sit in the cat group
    [].slice.call(scene.querySelectorAll('circle[fill="#e6c45a"]')).forEach(function (c) { ct.appendChild(c); });
  })();

  // ----- drawing the plants (base of every leaf at the pot) -----
  var BX = 200, BY = 250;
  function leafD(len, w) { return 'M0,0 C' + w + ',' + (-len * .25) + ' ' + w * .9 + ',' + (-len * .72) + ' 0,' + (-len) + ' C' + (-w * .9) + ',' + (-len * .72) + ' ' + (-w) + ',' + (-len * .25) + ' 0,0Z'; }
  function L(g, x, y, ang, inner, i) { var h = el('g', { transform: 'translate(' + x + ',' + y + ') rotate(' + ang + ')' }, g); var l = el('g', { class: 'lf', style: '--d:' + (i * .07).toFixed(2) + 's' }, h); l.innerHTML = inner; return l; }
  function castIron(g) { var R = rng(3); for (var i = 0; i < 8; i++) { var a = -38 + i * 11 + (R() - .5) * 6, len = 130 + R() * 50; L(g, BX + (i - 3.5) * 3, BY, a, '<path d="M0,0 L0,-30" stroke="#3d6b3c" stroke-width="3"/><path transform="translate(0,-28)" d="' + leafD(len, 20) + '" fill="' + (i % 2 ? '#2f5d37' : '#3a6d40') + '"/><path d="M0,-30 Q2,' + (-28 - len * .5) + ' 0,' + (-28 - len * .96) + '" stroke="#86ad7a" stroke-width="1.2" fill="none"/>', i); } }
  function snake(g) { var R = rng(5); for (var i = 0; i < 7; i++) { var a = -16 + i * 5.3 + (R() - .5) * 4, len = 120 + R() * 90, w = 13 + R() * 4; L(g, BX + (i - 3) * 6, BY + 2, a, '<path d="' + leafD(len, w) + '" fill="#2f5a34" stroke="#d6c35a" stroke-width="2"/><path d="M0,-6 L0,' + (-len * .9) + '" stroke="#86a96b" stroke-width="' + w * 1.1 + '" stroke-dasharray="3 9" opacity=".55"/>', i); } }
  function fern(g) { var R = rng(9); for (var i = 0; i < 11; i++) { var side = i % 2 ? 1 : -1, a = side * (8 + (i >> 1) * 13), len = 110 + R() * 40, s = '<path d="M0,0 Q' + (side * 10) + ',' + (-len * .6) + ' ' + (side * 34) + ',' + (-len) + '" stroke="#4f7d3a" stroke-width="2" fill="none"/>'; for (var k = 2; k < 16; k++) { var t = k / 16, x = 2 * (1 - t) * t * side * 10 + t * t * side * 34, y = 2 * (1 - t) * t * (-len * .6) + t * t * (-len); var sz = 11 * (1 - t * .6); s += '<ellipse cx="' + (x - 6) + '" cy="' + y + '" rx="' + sz * .55 + '" ry="2.6" fill="#5d9443" transform="rotate(' + (-25) + ' ' + (x - 6) + ' ' + y + ')"/><ellipse cx="' + (x + 6) + '" cy="' + y + '" rx="' + sz * .55 + '" ry="2.6" fill="#6aa34d" transform="rotate(25 ' + (x + 6) + ' ' + y + ')"/>'; } L(g, BX, BY, a, s, i); } }
  function palm(g) { var R = rng(11); for (var i = 0; i < 6; i++) { var a = -30 + i * 12, len = 120 + R() * 50, s = '<path d="M0,0 Q4,' + (-len * .5) + ' 0,' + (-len) + '" stroke="#5d8a3e" stroke-width="2.2" fill="none"/>'; for (var k = 3; k < 13; k++) { var y = -len * k / 13, ll = 26 * Math.sin(k / 13 * Math.PI) + 6; s += '<path d="M0,' + y + ' q' + (ll * .6) + ',-6 ' + ll + ',4" stroke="#4f8a3a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M0,' + y + ' q' + (-ll * .6) + ',-6 ' + (-ll) + ',4" stroke="#5f9a45" stroke-width="3.2" fill="none" stroke-linecap="round"/>'; } L(g, BX + (i - 2.5) * 4, BY, a, s, i); } }
  function zz(g) { var R = rng(13); for (var i = 0; i < 6; i++) { var a = -28 + i * 11 + (R() - .5) * 5, len = 110 + R() * 60, s = '<path d="M0,0 L0,' + (-len) + '" stroke="#3c5a2c" stroke-width="4"/>'; for (var k = 2; k < 10; k++) { var y = -len * k / 10, sd = k % 2 ? 1 : -1; s += '<ellipse cx="' + (sd * 11) + '" cy="' + y + '" rx="11" ry="6" transform="rotate(' + (sd * -35) + ' ' + (sd * 11) + ' ' + y + ')" fill="#1f4a2b"/><ellipse cx="' + (sd * 9) + '" cy="' + (y - 2) + '" rx="4" ry="1.6" transform="rotate(' + (sd * -35) + ' ' + (sd * 9) + ' ' + (y - 2) + ')" fill="#9fc28a" opacity=".6"/>'; } L(g, BX + (i - 2.5) * 5, BY, a, s, i); } }
  function prayer(g) { var R = rng(17); for (var i = 0; i < 7; i++) { var a = -42 + i * 14, st = 40 + R() * 40, len = 70 + R() * 20, s = '<path d="M0,0 L0,' + (-st) + '" stroke="#7a4a5a" stroke-width="2.4"/><g transform="translate(0,' + (-st + 2) + ')"><path d="' + leafD(len, 26) + '" fill="#7f9f55"/>'; for (var k = 1; k < 7; k++) { var y = -len * k / 7.5; s += '<path d="M0,' + y + ' q9,-6 16,-14 M0,' + y + ' q-9,-6 -16,-14" stroke="#3f5f2c" stroke-width="3" fill="none" stroke-linecap="round"/>'; } s += '<path d="M0,0 L0,' + (-len) + '" stroke="#d6e4b8" stroke-width="1"/></g>'; L(g, BX, BY, a, s, i); } }
  function jade(g) { var s = '<path d="M0,0 C-2,-30 -20,-50 -34,-80 M0,0 C2,-36 8,-60 30,-92 M-4,-34 C-30,-44 -46,-54 -58,-52 M6,-46 C26,-54 44,-48 54,-40" stroke="#7a5a3a" stroke-width="7" fill="none" stroke-linecap="round"/>'; L(g, BX, BY, 0, s, 0); var tips = [[-34, -80], [30, -92], [-58, -52], [54, -40], [-14, -62], [16, -70]], R = rng(19), n = 1; tips.forEach(function (t) { for (var k = 0; k < 5; k++) { var a = (k - 2) * 34 + (R() - .5) * 10; L(g, BX + t[0], BY + t[1], a, '<ellipse cx="0" cy="-11" rx="8" ry="12" fill="#6e9c4f" stroke="#b5503a" stroke-width="1.2"/><ellipse cx="-2" cy="-14" rx="2.5" ry="5" fill="#a9cc8a" opacity=".6"/>', n++); } }); }
  function spider(g) { var R = rng(23); for (var i = 0; i < 16; i++) { var side = i % 2 ? 1 : -1, a = side * (4 + (i >> 1) * 9), len = 80 + R() * 50, d = 'M0,0 Q' + (side * 8) + ',' + (-len * .8) + ' ' + (side * (30 + R() * 20)) + ',' + (-len * .55); L(g, BX, BY, a * .6, '<path d="' + d + '" stroke="#4f8a3a" stroke-width="7" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="#f1efd2" stroke-width="2" fill="none" stroke-linecap="round"/>', i); } L(g, BX + 20, BY, 0, '<path d="M0,0 C40,-20 70,10 74,60" stroke="#c9cf9a" stroke-width="2" fill="none"/><g transform="translate(74,58)"><path d="M0,0 q-10,-12 -14,-4 M0,0 q10,-14 14,-6 M0,0 q2,-16 -2,-18" stroke="#4f8a3a" stroke-width="4" fill="none" stroke-linecap="round"/></g>', 16); }
  function pep(g) { var R = rng(29), n = 0; for (var ring = 0; ring < 3; ring++) { var cnt = [6, 5, 2][ring]; for (var i = 0; i < cnt; i++) { var a = -60 + (120 / Math.max(1, cnt - 1)) * i + (R() - .5) * 8, st = [26, 44, 58][ring] + R() * 8, r = 17 - ring * 1.5; L(g, BX, BY, a * (1 - ring * .3), '<path d="M0,0 L0,' + (-st) + '" stroke="#5c7d3b" stroke-width="2.4"/><circle cx="0" cy="' + (-st - r + 3) + '" r="' + r + '" fill="' + (ring % 2 ? '#3f6e33' : '#4b7e3b') + '"/><ellipse cx="-5" cy="' + (-st - r - 2) + '" rx="5" ry="3" fill="#9fc48a" opacity=".5"/>', n++); } } }
  function nest(g) { var R = rng(31); for (var i = 0; i < 9; i++) { var a = -40 + i * 10, len = 100 + R() * 50, w = 20, d = 'M0,0 C' + w + ',' + (-len * .2) + ' ' + (w + 4) + ',' + (-len * .5) + ' ' + (w * .6) + ',' + (-len * .75) + ' Q4,' + (-len * 1.02) + ' 0,' + (-len) + ' Q-4,' + (-len * 1.02) + ' ' + (-w * .6) + ',' + (-len * .75) + ' C' + (-w - 4) + ',' + (-len * .5) + ' ' + (-w) + ',' + (-len * .2) + ' 0,0Z'; L(g, BX, BY, a, '<path d="' + d + '" fill="' + (i % 2 ? '#6aa043' : '#79b04e') + '"/><path d="M0,0 L0,' + (-len * .97) + '" stroke="#2f4a22" stroke-width="2"/>', i); } }
  function rubber(g) { L(g, BX, BY, 0, '<path d="M0,0 C-2,-60 4,-130 0,-196" stroke="#5a3b2a" stroke-width="5" fill="none"/>', 0); for (var i = 0; i < 9; i++) { var y = -26 - i * 19, sd = i % 2 ? 1 : -1; L(g, BX + sd * 2, BY + y, sd * (58 - i * 3), '<path d="' + leafD(56 - i * 2, 18) + '" fill="#2a3b26"/><path d="' + leafD(56 - i * 2, 18) + '" fill="#6b2a2e" opacity=".35"/><path d="M0,0 L0,' + (-(54 - i * 2)) + '" stroke="#c9775e" stroke-width="1.4"/><ellipse cx="-5" cy="' + (-(26 - i)) + '" rx="3" ry="11" fill="#fff" opacity=".18"/>', i + 1); } }
  function sprout(g) { L(g, BX, BY, -30, '<path d="' + leafD(20, 7) + '" fill="#6aa34d"/>', 0); L(g, BX, BY, 30, '<path d="' + leafD(16, 6) + '" fill="#5d9443"/>', 1); }

  // ----- answering -----
  var plantG = document.getElementById('plant'), cur = -1, swapT = 0;
  function grow(i) {
    var old = plantG.querySelector('.pl');
    var g = el('g', { class: 'pl' }, plantG);
    if (i < 0) sprout(g); else P[i].draw(g);
    if (old) { old.classList.add('gone'); old.classList.remove('grown'); setTimeout(function () { old.remove(); }, 260); }
    if (reduce || !old) g.classList.add('grown');
    else { g.getBoundingClientRect(); setTimeout(function () { g.classList.add('grown'); }, 200); }
  }
  var ICON = {
    light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    water: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="currentColor"/></svg>',
    pet: '<svg viewBox="0 0 24 24"><circle cx="6" cy="10" r="2.2" fill="currentColor"/><circle cx="10" cy="6" r="2.2" fill="currentColor"/><circle cx="14" cy="6" r="2.2" fill="currentColor"/><circle cx="18" cy="10" r="2.2" fill="currentColor"/><path d="M12 11c3 0 6 4 6 6.5S15 20 12 19s-6 1.5-6-1.5S9 11 12 11z" fill="currentColor"/></svg>',
    air: '<svg viewBox="0 0 24 24"><path d="M7 20c-2-3 2-5 0-8s2-5 0-8M12 20c-2-3 2-5 0-8s2-5 0-8M17 20c-2-3 2-5 0-8s2-5 0-8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  };
  function careRow(p, need) {
    var lightTxt = !p ? 'Light' : p.low && p.bright ? 'Low to bright' : p.low ? 'Low to soft light' : p.bright ? 'Soft to full sun' : 'Soft, no direct sun';
    var rows = [
      ['light', 'var(--c-light)', lightTxt, p && (need.low || need.bright || need.medium)],
      ['water', 'var(--c-water)', p ? p.water : 'Water', p && need.forget],
      ['pet', 'var(--c-pet)', p ? (p.safe ? (need.pet === 'dog' ? 'Dog-safe' : 'Cat-safe') : 'Keep from pets') : 'Pets', p && need.pet],
      ['air', '#5f9fb5', p ? (p.humid ? 'Loves steam' : p.cold ? 'Copes with cold' : 'Room air is fine') : 'Air', p && (need.humid || need.cold)],
    ];
    care.innerHTML = rows.map(function (r) { return '<span style="--k:' + r[1] + '" class="' + (r[3] ? 'lit' : '') + '">' + ICON[r[0]] + r[2] + '</span>'; }).join('');
  }
  function setScene(need) {
    var light = need.low ? 'L' : need.bright ? 'B' : 'M';
    document.getElementById('skyL').setAttribute('opacity', light === 'L' ? 1 : 0);
    document.getElementById('skyM').setAttribute('opacity', light === 'M' ? 1 : 0);
    document.getElementById('skyB').setAttribute('opacity', light === 'B' ? 1 : 0);
    document.getElementById('sun').setAttribute('opacity', light === 'B' ? 1 : 0);
    document.getElementById('patch').setAttribute('opacity', light === 'L' ? .08 : light === 'B' ? .5 : .25);
    scene.setAttribute('class', [light === 'B' ? 'bright' : '', need.humid ? 'humid' : '', need.cold ? 'cold' : '', need.pet === 'cat' || need.pet === 'pet' ? 'cat' : '', need.pet === 'dog' ? 'dog' : '', need.gift ? 'gift' : '', need.forget ? 'forget' : ''].join(' ').trim());
  }
  function swapText(fn) {
    var a = document.getElementById('name'), b = document.getElementById('why');
    if (reduce) { fn(); return; }
    a.classList.add('out'); b.classList.add('out'); clearTimeout(swapT);
    swapT = setTimeout(function () { fn(); a.classList.remove('out'); b.classList.remove('out'); }, 220);
  }
  function answer() {
    var r = paint(), need = r.need, ids = Object.keys(need);
    if (!ids.length) return;
    var best = 0, bs = -1e9;
    P.forEach(function (p, i) { var s = score(p, need); if (s > bs) { bs = s; best = i; } });
    setScene(need); careRow(P[best], need);
    var p = P[best];
    swapText(function () {
      document.getElementById('k').textContent = 'Your match · ' + (best + 1 < 10 ? '0' : '') + (best + 1) + ' of ' + P.length;
      document.getElementById('name').innerHTML = p.n + '<small>' + p.l + '</small>';
      document.getElementById('why').textContent = reasons(p, need);
      document.getElementById('price').textContent = p.price.toFixed(2);
    });
    add.disabled = false; add.textContent = 'Add to basket';
    if (best !== cur) { cur = best; grow(best); }
  }
  function reset() {
    clearTimeout(typing); clearTimeout(deb);
    q.value = ''; paint(); setScene({}); careRow(null, {}); cur = -1; grow(-1);
    [].forEach.call(document.querySelectorAll('.chip'), function (c) { c.classList.remove('on'); });
    swapText(function () { document.getElementById('k').textContent = 'Your match'; document.getElementById('name').textContent = 'A plant for your sill'; document.getElementById('why').textContent = 'Describe your window and it will grow here.'; document.getElementById('price').textContent = '–'; });
    add.disabled = true; q.focus({ preventScroll: true });
  }

  // ----- input -----
  var deb = 0, typing = 0;
  q.addEventListener('input', function () { paint(); clearTimeout(deb); deb = setTimeout(answer, 380); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(deb); answer(); } });
  ['keyup', 'scroll', 'click'].forEach(function (ev) { q.addEventListener(ev, function () { mirror.style.transform = 'translateX(' + (-q.scrollLeft) + 'px)'; }); });
  document.getElementById('go').addEventListener('click', function () { clearTimeout(deb); answer(); });
  document.getElementById('again').addEventListener('click', reset);
  [].forEach.call(document.querySelectorAll('.chip'), function (c) {
    c.addEventListener('click', function () {
      [].forEach.call(document.querySelectorAll('.chip'), function (o) { o.classList.toggle('on', o === c); });
      var text = c.textContent, n = 0; clearTimeout(typing); clearTimeout(deb);
      if (reduce) { q.value = text; answer(); return; }
      (function tick() { n += 2; q.value = text.slice(0, n); q.scrollLeft = q.scrollWidth; paint(); if (n < text.length) typing = setTimeout(tick, 22); else answer(); })();
    });
  });
  var bag = 0;
  add.addEventListener('click', function () { bag++; var b = document.getElementById('bagN'); b.textContent = bag; b.classList.add('pop'); setTimeout(function () { b.classList.remove('pop'); }, 300); add.textContent = 'Added ✓'; });

  paint(); careRow(null, {}); grow(-1);
  DEMO.fonts(['400 40px Fraunces', 'italic 400 40px Fraunces', '500 12px "Space Grotesk"', '400 20px "Inter Tight"']).then(paint);
})();
