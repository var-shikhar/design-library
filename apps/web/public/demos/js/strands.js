// Strands: a made-up autumn literature festival lists all sixty names in one honest order, A to Z by surname.
// Names that belong to one of five curated paths carry a coloured left edge and a faint wash in that path's colour,
// so the paths show through the alphabet as islands of colour without regrouping it. Day buttons filter in place
// (rows that leave fold shut and the rest close up); pointing at a path in the key dims everyone else, and clicking
// it keeps that filter. A live count says how many are shown, the letter index jumps through the alphabet, and a
// row opens for one line of detail. Our own code, drawn book spines and invented names; nothing moves until input.
(function () {
  var reduce = DEMO.reduce;
  var S = {
    night: { n: 'Night Readings', h: '#5a63b8', note: 'after dark' },
    trans: { n: 'Translated', h: '#21918b', note: 'two languages' },
    first: { n: 'First Books', h: '#d47f2f', note: 'debuts' },
    kids: { n: 'Kids’ Tent', h: '#cf5a85', note: 'ages 4 to 10' },
    walk: { n: 'Walk & Talk', h: '#6a9a3a', note: 'on the towpath' },
  };
  var V = { B: 'The Boathouse', C: 'Corn Exchange', S: 'St Brigid’s Hall', L: 'Library Garden', F: 'The Ferry Inn', K: 'Kids’ Tent', T: 'The lock gates' };
  // first | last | path | days | venue | time | kind | one line
  var RAW = [
    'Amara|Adeyemi|first|S|C|11:00|reading|A first novel about two sisters and a bakery that never closes.',
    'Jonas|Albrecht|trans|FS|S|19:30|reading|Reads his rain-soaked crime novel in German, his translator in English.',
    'Teodor|Banu|trans|S|L|14:00|conversation|On carrying jokes across from Romanian, and the ones that drown.',
    'Clara|Barrow|walk|U|T|10:00|walk|Two miles of towpath and the birds in her field guide, pointed out as they come.',
    'Hattie|Blake|kids|SU|K|10:30|storytime|A picture book about a heron who is afraid of water. Bring crayons.',
    'Rosa|Calloway|night|F|F|21:30|reading|Ghost stories from the marshes, read by a single lamp.',
    'Idris|Campbell||S|C|16:00|talk|How a lost letter became a whole history of the river trade.',
    'Mei|Chen|trans|U|S|12:00|reading|Poems in Mandarin and English, side by side on the page and in the room.',
    'Owen|Dacre|walk|S|T|09:30|walk|A walk to the old mill, talking about the book he wrote inside it.',
    'Noor|Darwish|first|F|C|18:00|reading|A debut memoir of a childhood spent between two kitchens.',
    'Pip|Dawlish|kids|U|K|11:30|storytime|Counting rhymes with a giant felt fish. For the very small.',
    'Elena|Duarte|night|S|F|22:00|reading|A late reading from her novel set on a night ferry.',
    'Femi|Eze||U|B|15:00|talk|On writing a biography of a rowing club, one regatta at a time.',
    'Saskia|Engel|trans|F|L|17:00|conversation|The Dutch author and her translator on getting the weather right.',
    'Martha|Fenn||S|S|13:00|talk|Recipes, rivers and the cookbook her grandmother never finished.',
    'Leo|Ferraro|night|U|F|20:30|reading|Short stories about the hour after the pubs close.',
    'Agnes|Fitch|walk|U|T|14:30|walk|Wild plants of the bank, and which ones made it into her novel.',
    'Ravi|Gill|first|S|C|15:00|reading|A first collection of stories about cricket, cousins and rain delays.',
    'Ottilie|Grey|kids|S|K|14:00|workshop|Make a tiny book with a stitched spine and a story of your own.',
    'Bea|Hallam||F|B|19:00|talk|On restoring narrowboats, and the diaries she found in one.',
    'Kenji|Hara|trans|S|S|11:00|reading|A quiet Japanese novel about a ferryman, read in both languages.',
    'Will|Harker|night|S|F|21:00|reading|His new thriller, read in the snug with the lights down.',
    'Ada|Holm||U|L|11:00|talk|The garden at the end of the world: a talk on her nature diary.',
    'Ines|Ibarra|first|U|C|13:30|reading|A debut novel told entirely in postcards from a river cruise.',
    'Mara|Jansen|walk|S|T|12:00|walk|A walk past the bridges in her history of the town, one by one.',
    'Tobias|Jory||S|B|17:30|talk|Why every good mystery needs a map, and how he draws his.',
    'Zainab|Kamara|night|F|F|22:30|reading|Poems for insomniacs, the last event of Friday night.',
    'Ellis|Kemp|kids|SU|K|12:30|storytime|A noisy story about a brass band of ducks. Join in.',
    'Hana|Kovač|trans|U|L|15:30|conversation|On translating Croatian folk tales without losing their teeth.',
    'Fern|Lacey||S|S|10:00|talk|Letters between two lock keepers, read aloud with music.',
    'Marcus|Lind|first|F|C|17:00|reading|A first novel about a summer job on a pleasure boat.',
    'Juno|Lowe|walk|U|T|16:00|walk|The poet walks the evening towpath and stops for each poem.',
    'Nell|Mabey|kids|U|K|14:30|workshop|Paper boats, a story about them, and a race on the pond.',
    'Dario|Marchetti|trans|S|S|16:30|reading|An Italian family saga, read with his English translator.',
    'Iris|Moody|night|S|F|20:00|reading|Stories of the river at night, from the boats that work it.',
    'Tom|Nash||F|B|18:00|talk|A history of the town told through its pub signs.',
    'Ama|Nkrumah|first|S|C|12:30|reading|A debut collection of essays on swimming in cold water.',
    'Siobhan|Oakes||U|S|14:00|talk|The life of a forgotten novelist who lived above the bridge.',
    'Chidi|Okafor|night|U|F|21:30|reading|A closing reading of new poems about leaving and coming home.',
    'Lars|Ottesen|trans|F|L|18:30|reading|A Norwegian novel of fjords and fishing, read in two voices.',
    'Grace|Pell|walk|S|T|15:30|walk|Herons, kingfishers and the essays she wrote about watching them.',
    'Yusuf|Pasha||S|B|14:30|talk|On writing for radio, with a short play performed live.',
    'Annie|Quill|kids|S|K|11:00|storytime|A bedtime story at eleven in the morning, pyjamas welcome.',
    'Beatrix|Rook||F|S|20:00|talk|The year she spent reading only books about rivers.',
    'Kit|Rennard|first|U|C|11:30|reading|A first novel set over one long weekend at a seaside hotel.',
    'Sofía|Ruiz|trans|S|L|12:30|reading|Her Spanish novel about a travelling cinema, read in both languages.',
    'Hugo|Salt|walk|S|T|13:30|walk|A walk to the weir, talking about the flood that shaped his book.',
    'Priya|Sen|night|S|F|23:00|reading|Midnight stories, the last event of Saturday night.',
    'Wren|Somers|kids|U|K|13:00|workshop|Draw a sea monster, then give it a name and a story.',
    'Matteo|Tasca||U|B|12:30|talk|A chef on writing a cookbook from a boat galley.',
    'Lily|Thorne|first|S|C|17:00|reading|A debut novel about three generations of a ferry family.',
    'Ruth|Tull||F|S|17:30|talk|On the craft of the short story, with three very short ones.',
    'Esme|Underhill||S|L|10:30|talk|A gardener’s year in sixty small essays.',
    'Viktor|Varga|trans|U|S|16:30|conversation|The Hungarian poet and his translator on rhyme and its costs.',
    'Joy|Vance|night|F|F|20:30|reading|Love stories set on the last bus out of town.',
    'Cassie|Webb|walk|U|T|11:00|walk|A walk through the water meadows and the novel set in them.',
    'Rhys|Whitlow||S|B|11:00|talk|Building a boat by hand, and writing the book about it at the same time.',
    'Ola|Wiśniewska|trans|S|L|17:30|reading|Polish stories of a river town, read in two languages.',
    'Tess|Yardley|kids|S|K|15:30|storytime|A story about a lost umbrella that floats all the way to the sea.',
    'Nadia|Yusuf|first|U|C|15:00|reading|A first novel about a lighthouse keeper’s daughter.',
  ];
  var DAY = { F: 'Fri', S: 'Sat', U: 'Sun' };
  var BOOK = ['#2f4858', '#8c3b2e', '#c49a2c', '#3e6b48', '#6b4e71', '#b5653b', '#1f3a5f', '#a23e48', '#56703a', '#cdb07e', '#355c7d', '#7a5c3e'];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // A small book spine drawn for each name: colour, bands and title marks from a hash of the name.
  function spine(name) {
    var h = hash(name), c = BOOK[h % BOOK.length], band = (h >>> 4) % 3, t1 = 8 + (h >>> 7) % 10, t2 = 4 + (h >>> 11) % 8, light = 'rgba(255,255,255,.55)';
    var s = '<svg class="bk" viewBox="0 0 20 32" aria-hidden="true"><rect x=".5" y=".5" width="19" height="31" rx="2" fill="' + c + '"/>';
    if (band === 0) s += '<rect x=".5" y="4" width="19" height="2" fill="' + light + '"/><rect x=".5" y="26" width="19" height="2" fill="' + light + '"/>';
    if (band === 1) s += '<rect x=".5" y="3" width="19" height="6" fill="rgba(255,255,255,.22)"/>';
    if (band === 2) s += '<rect x=".5" y="24" width="19" height="7.5" rx="0" fill="rgba(0,0,0,.18)"/>';
    s += '<rect x="8" y="' + (11) + '" width="1.6" height="' + t1 + '" rx=".8" fill="' + light + '"/><rect x="11" y="11" width="1.6" height="' + t2 + '" rx=".8" fill="' + light + '"/>';
    s += '<circle cx="10" cy="' + (band === 2 ? 28 : 29) + '" r="1.4" fill="' + light + '"/></svg>';
    return s;
  }
  var people = RAW.map(function (line, i) {
    var p = line.split('|');
    return { i: i, first: p[0], last: p[1], s: p[2], days: p[3].split(''), venue: V[p[4]], time: p[5], kind: p[6], line: p[7] };
  }).sort(function (a, b) { return a.last.localeCompare(b.last, 'en'); });
  function letter(p) { return p.last.normalize('NFD')[0].toUpperCase(); }

  var listEl = document.getElementById('list'), sc = document.getElementById('sc'), nEl = document.getElementById('n'), ntEl = document.getElementById('nt');
  var reset = document.getElementById('reset'), empty = document.getElementById('empty'), legend = document.getElementById('legend'), daysEl = document.getElementById('days'), azEl = document.getElementById('az');
  var state = { day: '', strand: '', preview: '' }, open = null;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  people.forEach(function (p, k) {
    var li = document.createElement('li'); li.className = 'r' + (p.s ? ' in' : ''); li.dataset.l = letter(p);
    if (p.s) li.style.setProperty('--h', S[p.s].h);
    var id = 'd' + k, days = p.days.map(function (d) { return DAY[d]; }).join(' · ');
    li.innerHTML = '<div><span class="lt" aria-hidden="true">' + letter(p) + '</span>' +
      '<button class="ent" type="button" aria-expanded="false" aria-controls="' + id + '">' + spine(p.first + p.last) +
      '<span><span class="nm"><i>' + esc(p.first) + '</i> <b>' + esc(p.last) + '</b></span><span class="sub">' + (p.s ? '<span class="st">' + S[p.s].n + '</span> · ' : 'Main programme · ') + p.kind + '</span></span>' +
      '<span class="dy">' + days + '</span></button>' +
      '<div class="more" id="' + id + '"><p><b>' + p.days.map(function (d) { return DAY[d]; }).join(' & ') + ' ' + p.time + ' · ' + esc(p.venue) + '.</b> ' + esc(p.line) + '</p></div></div>';
    var b = li.querySelector('.ent');
    b.addEventListener('click', function () {
      var on = !li.classList.contains('open');
      if (open && open !== li) { open.classList.remove('open'); open.querySelector('.ent').setAttribute('aria-expanded', 'false'); }
      li.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); open = on ? li : null;
    });
    listEl.appendChild(li); p.li = li;
  });

  // day buttons
  [['', 'All'], ['F', 'Fri'], ['S', 'Sat'], ['U', 'Sun']].forEach(function (d) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = d[1]; b.setAttribute('aria-pressed', d[0] === '' ? 'true' : 'false'); b.dataset.d = d[0];
    b.addEventListener('click', function () { state.day = d[0]; apply(); });
    daysEl.appendChild(b);
  });
  // the key of paths: point to preview, click to keep
  Object.keys(S).forEach(function (k) {
    var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.s = k; b.setAttribute('aria-pressed', 'false');
    b.style.setProperty('--h', S[k].h);
    var n = people.filter(function (p) { return p.s === k; }).length;
    b.innerHTML = '<i></i><span>' + S[k].n + '<em>' + S[k].note + '</em></span><small>' + n + '</small>';
    b.addEventListener('click', function () { state.strand = state.strand === k ? '' : k; state.preview = ''; apply(); });
    b.addEventListener('pointerenter', function () { state.preview = k; shade(); });
    b.addEventListener('pointerleave', function () { state.preview = ''; shade(); });
    b.addEventListener('focus', function () { state.preview = k; shade(); });
    b.addEventListener('blur', function () { state.preview = ''; shade(); });
    li.appendChild(b); legend.appendChild(li);
  });
  // A to Z
  var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), azBtn = {};
  letters.forEach(function (L) {
    var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = L; b.setAttribute('aria-label', 'Names under ' + L);
    b.addEventListener('click', function () {
      var t = people.filter(function (p) { return letter(p) === L && !p.li.classList.contains('gone'); })[0]; if (!t) return;
      var top = sc.scrollTop + t.li.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barh') || 56) - 14;
      sc.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    });
    li.appendChild(b); azEl.appendChild(li); azBtn[L] = b;
  });

  function visible(p) { return (!state.day || p.days.indexOf(state.day) >= 0) && (!state.strand || p.s === state.strand); }
  function shade() {
    var k = state.preview;
    people.forEach(function (p) { p.li.classList.toggle('dim', !!k && p.s !== k); });
  }
  var shownN = people.length, rollT = 0;
  function roll(to) {
    var from = shownN; shownN = to; cancelAnimationFrame(rollT);
    if (reduce || from === to) { nEl.textContent = to; return; }
    var t0 = performance.now();
    (function step(t) { var k = Math.min(1, (t - t0) / 320); k = 1 - Math.pow(1 - k, 3); nEl.textContent = Math.round(from + (to - from) * k); if (k < 1) rollT = requestAnimationFrame(step); })(t0);
  }
  function apply() {
    [].forEach.call(daysEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.d === state.day ? 'true' : 'false'); });
    [].forEach.call(legend.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.s === state.strand ? 'true' : 'false');
      b.querySelector('small').textContent = people.filter(function (p) { return p.s === b.dataset.s && (!state.day || p.days.indexOf(state.day) >= 0); }).length;
    });
    legend.classList.toggle('has-on', !!state.strand);
    var seen = {}, n = 0;
    people.forEach(function (p) {
      var v = visible(p), L = letter(p);
      p.li.classList.toggle('gone', !v); p.li.setAttribute('aria-hidden', v ? 'false' : 'true');
      p.li.querySelector('.ent').tabIndex = v ? 0 : -1;
      p.li.classList.toggle('first', v && !seen[L]); if (v) { seen[L] = 1; n++; }
      if (!v && p.li === open) { open.classList.remove('open'); open = null; }
    });
    letters.forEach(function (L) { azBtn[L].disabled = !seen[L]; });
    roll(n);
    ntEl.textContent = 'of ' + people.length + ' names';
    reset.classList.toggle('on', !!(state.day || state.strand));
    empty.classList.toggle('on', n === 0);
    shade(); setTimeout(cur, 340);
  }
  reset.addEventListener('click', function () { state.day = ''; state.strand = ''; apply(); });
  // the letter you are reading, lit in the index
  function cur() {
    var top = 56 + 30, L = null;
    for (var i = 0; i < people.length; i++) { var p = people[i]; if (p.li.classList.contains('gone')) continue; if (p.li.getBoundingClientRect().bottom > top) { L = letter(p); break; } }
    letters.forEach(function (x) { azBtn[x].classList.toggle('cur', x === L && sc.scrollTop > 4); });
  }
  sc.addEventListener('scroll', cur, { passive: true });
  apply();
})();
