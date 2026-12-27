// Shade 27 (sample). Our own code and words. Nothing moves by itself: every change below follows a click, a pointer,
// a key or the page's own scroll, and motion is dropped for reduced-motion users.
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  // ---- header: phone menu and the current section
  var menuBtn = document.querySelector('.menu-btn'), nav = $('nav');
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  });
  var navLinks = [].slice.call(nav.querySelectorAll('a'));
  var secs = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function markNav() {
    var y = window.scrollY + window.innerHeight * 0.35, cur = -1;
    secs.forEach(function (s, i) { if (s && s.offsetTop <= y) cur = i; });
    navLinks.forEach(function (a, i) { a.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
  }

  var STRANDS = {
    streets: { n: 'Streets', c: 'var(--st-streets)' },
    buildings: { n: 'Buildings', c: 'var(--st-buildings)' },
    health: { n: 'Health', c: 'var(--st-health)' },
    policy: { n: 'Policy', c: 'var(--st-policy)' },
  };
  // id | first | last | strand | role and organisation | talk | start | end | what it covers
  var RAW = [
    'arrieta|Tomás|Arrieta|buildings|Engineer, Coolhouse Lab|Night air: cooling homes without machines|11:10|11:35|How opening the right windows at the right hour cooled forty test flats by three degrees, and the simple controls tenants actually used.',
    'adebayo|Olu|Adebayo|policy|Risk analyst, Northmoor Mutual|What a hot summer costs a town|17:15|17:40|Lost working days, ambulance calls and spoiled stock: the bill for one heatwave, and the much smaller bill for getting ready.',
    'alrashid|Nadia|Al-Rashid|policy|Climate officer, Kestergate Council|Writing a heat plan people actually read|14:20|14:45|Why the first plan sat in a drawer, and how a two-page version with a map got used by schools, care homes and bus drivers.',
    'dekker|Bram|Dekker|streets|Landscape architect, Dekker & Roe|Trees first: planting streets for 2060|09:55|10:20|Which trees will still thrive in forty summers, how much soil they need under a pavement, and who pays for the watering.',
    'falk|Ingrid|Falk|health|Epidemiologist, Kestergate University|Who gets hottest: mapping risk street by street|09:30|09:55|Combining surface temperatures with age, housing and illness records to find the forty streets that need help first.',
    'halvorsen|Ruth|Halvorsen|policy|Director, Ashdale Homes|Retrofitting 4,000 flats on a budget|14:45|15:10|Shutters, pale roofs and better ventilation across a whole housing association, in the order that gave the most comfort per pound.',
    'ibanez|Carmen|Ibáñez|buildings|Architect, Patio Studio|The courtyard is not a luxury|10:20|10:45|Old courtyard houses and new ones: how a shaded, planted void in the middle of a block cools every flat around it.',
    'karaca|Yusuf|Karaca|streets|Urban designer, Open Ground|Water in the square|11:35|12:00|Fountains people can sit beside, splash pads for children and rain gardens: what each cools, and what each costs to keep running.',
    'lindqvist|Hugo|Lindqvist|policy|Planner, Region of Vellmark|Making shade the default in planning rules|17:40|18:30|Hugo chairs the closing panel with Nadia Al-Rashid, Amaka Obi and Bram Dekker: what each of us would change on Monday.',
    'mensah|Kofi|Mensah-Bonsu|streets|Street designer, Kestergate Council|Shade on the walk to school|15:35|16:00|Mapping the routes children walk at 15:30 in June, and the cheap canopies and trees that made them bearable.',
    'moreau|Lena|Moreau|buildings|Materials researcher, Institut Clair|Pale roofs, dark facts|13:55|14:20|What reflective roofs and pavements really do over a summer, where they help and where they only move the heat next door.',
    'nair|Sanjay|Nair|health|Estates manager, Riverside Hospital|Keeping a hospital cool in a heatwave|16:25|16:50|Ward by ward: blinds, night purging and moving the most fragile patients, and the one fan rule nobody wants to break.',
    'obi|Amaka|Obi|health|GP and public health lead|What heat does in a waiting room|13:30|13:55|Who arrives unwell on the third hot day, the signs staff miss, and the cool room and water rule that changed her clinic.',
    'petrov|Mira|Petrov|buildings|Architect, Petrov Lane|Shutters, awnings and other old ideas|12:00|12:25|A short history of keeping the sun off, and how to fit old ideas onto new buildings without the planners saying no.',
    'sahin|Elif|Şahin|streets|Bus network planner, Kestergate Transport|A shaded bus stop is a public health tool|16:00|16:25|Waiting times, shelter design and the stops where older passengers simply stopped travelling in July.',
    'tan|Grace|Tan|health|Community nurse, Kestergate Care|Checking on neighbours: the cheapest cooling|16:50|17:15|How a phone tree of neighbours reached two thousand people living alone during last summer’s hottest week.',
  ];
  var PEOPLE = RAW.map(function (r) {
    var p = r.split('|');
    return { id: p[0], first: p[1], last: p[2], strand: p[3], org: p[4], talk: p[5], start: p[6], end: p[7], more: p[8] };
  });
  var sortKey = function (p) { return p.last.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase(); };
  var AZ = PEOPLE.slice().sort(function (a, b) { return sortKey(a) < sortKey(b) ? -1 : 1; });

  // =====================================================================================================
  // Speakers: "Strands", changed for a one-day conference. One honest A to Z order; each row carries its
  // strand's colour as a thin edge. Pointing at a strand in the pinned key dims everyone else; choosing it keeps
  // only that strand and the count says how many are left. A row opens for its talk and a link into the programme.
  // =====================================================================================================
  var namesEl = $('names'), keyEl = $('key'), spN = $('spN'), spWord = $('spWord');
  var chosen = '';
  Object.keys(STRANDS).forEach(function (k) {
    var n = PEOPLE.filter(function (p) { return p.strand === k; }).length;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sk'; b.dataset.k = k;
    b.style.setProperty('--c', STRANDS[k].c); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<i aria-hidden="true"></i><span>' + STRANDS[k].n + '</span><small>' + n + ' talks</small>';
    keyEl.appendChild(b);
  });
  var lastIni = '';
  AZ.forEach(function (p, i) {
    var li = document.createElement('li'); li.className = 'nm'; li.dataset.k = p.strand;
    li.style.setProperty('--c', STRANDS[p.strand].c); li.style.setProperty('--c-text', STRANDS[p.strand].c);
    var ini = sortKey(p)[0].toUpperCase(), showIni = ini !== lastIni; lastIni = ini;
    li.innerHTML = (showIni ? '<span class="ini" aria-hidden="true">' + ini + '</span>' : '') +
      '<button class="nm-btn" type="button" aria-expanded="false" aria-controls="nm-' + p.id + '">' +
      '<span class="who"><span>' + p.first + '</span> <b>' + p.last + '</b></span><span class="at"><span class="vh">Talk at </span>' + p.start + '</span>' +
      '<span class="org"><em>' + STRANDS[p.strand].n + '</em>' + p.org + '</span></button>' +
      '<div class="nm-more" id="nm-' + p.id + '"><div><p><strong>' + p.talk + '</strong>' + p.more + '<br><a href="#t-' + p.id + '" data-go="' + p.id + '">See it in the programme, ' + p.start + '</a></p></div></div>';
    var btn = li.querySelector('.nm-btn'), more = li.querySelector('.nm-more');
    more.inert = true;
    btn.addEventListener('click', function () {
      var open = !li.classList.contains('open');
      [].forEach.call(namesEl.querySelectorAll('.nm.open'), function (o) { o.classList.remove('open'); o.querySelector('.nm-btn').setAttribute('aria-expanded', 'false'); o.querySelector('.nm-more').inert = true; });
      li.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); more.inert = !open;
    });
    p.li = li;
    namesEl.appendChild(li);
  });
  function peek(k) {
    namesEl.classList.toggle('peek', !!k);
    PEOPLE.forEach(function (p) { p.li.classList.toggle('match', p.strand === k); });
  }
  function choose(k) {
    chosen = chosen === k ? '' : k;
    [].forEach.call(keyEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.k === chosen ? 'true' : 'false'); });
    var n = 0;
    PEOPLE.forEach(function (p) { var on = !chosen || p.strand === chosen; p.li.classList.toggle('gone', !on); if (on) n++; });
    spN.textContent = n;
    spWord.textContent = chosen ? 'on ' + STRANDS[chosen].n + ', of 16' : 'speakers shown';
    peek('');
  }
  [].forEach.call(keyEl.children, function (b) {
    b.addEventListener('mouseenter', function () { if (!chosen) peek(b.dataset.k); });
    b.addEventListener('mouseleave', function () { peek(''); });
    b.addEventListener('focus', function () { if (!chosen) peek(b.dataset.k); });
    b.addEventListener('blur', function () { peek(''); });
    b.addEventListener('click', function () { choose(b.dataset.k); });
  });

  // =====================================================================================================
  // Programme: "Day spine", changed for one day. Parts of the day hang in a left spine, pinned while their rows
  // scroll past. A talk opens in place for two lines of detail; breaks are lighter with a dotted leader.
  // =====================================================================================================
  var byId = {}; PEOPLE.forEach(function (p) { byId[p.id] = p; });
  // kind t = talk (speaker id), h = hosted session (host | title | detail), r = break (label)
  var PARTS = [
    { name: 'Morning', note: '8:30 to 12:25', rows: [
      ['08:30', '09:15', 'r', 'Doors, badges and coffee in the courtyard'],
      ['09:15', '09:30', 'h', 'Petra Vance, programme chair', 'Welcome: why one day, and why one room', 'What the day is for, how questions work, and where the quiet room and the water are.'],
      ['t', 'falk'], ['t', 'dekker'], ['t', 'ibanez'],
      ['10:45', '11:10', 'r', 'Coffee'],
      ['t', 'arrieta'], ['t', 'karaca'], ['t', 'petrov'],
    ] },
    { name: 'Midday', note: '12:25 to 14:20', rows: [
      ['12:25', '13:30', 'r', 'Lunch under the plane trees in the courtyard'],
      ['t', 'obi'], ['t', 'moreau'],
    ] },
    { name: 'Afternoon', note: '14:20 to 18:30', rows: [
      ['t', 'alrashid'], ['t', 'halvorsen'],
      ['15:10', '15:35', 'r', 'Tea'],
      ['t', 'mensah'], ['t', 'sahin'], ['t', 'nair'], ['t', 'tan'], ['t', 'adebayo'],
      ['t', 'lindqvist', 'Closing panel'],
    ] },
    { name: 'Evening', note: 'from 18:30', rows: [
      ['18:30', '20:00', 'r', 'Drinks on the roof terrace, as the shade comes back'],
    ] },
  ];
  var dayEl = $('day');
  PARTS.forEach(function (part, pi) {
    var sec = document.createElement('div'); sec.className = 'part';
    sec.innerHTML = '<div class="spine"><h3>' + part.name + '<small>' + part.note + '</small></h3></div><ol class="rows"></ol>';
    var ol = sec.querySelector('.rows');
    part.rows.forEach(function (r, ri) {
      var li = document.createElement('li');
      if (r[2] === 'r') {
        li.className = 'pause';
        li.innerHTML = '<span class="tm">' + r[0] + '</span><span class="pause-l"><span>' + r[3] + '</span><b>' + r[1] + '</b></span>';
      } else {
        var t, id;
        if (r[0] === 't') { var p = byId[r[1]]; id = p.id; t = { s: p.start, e: p.end, who: p.first + ' ' + p.last, title: (r[2] ? r[2] + ': ' : '') + p.talk, more: p.more, strand: p.strand }; }
        else { id = 'host' + pi + ri; t = { s: r[0], e: r[1], who: r[3], title: r[4], more: r[5], strand: '' }; }
        li.className = 'row'; li.id = 't-' + id;
        if (t.strand) { li.style.setProperty('--c', STRANDS[t.strand].c); li.style.setProperty('--c-text', STRANDS[t.strand].c); }
        else li.style.setProperty('--c', 'var(--ink)');
        li.innerHTML = '<button class="row-btn" type="button" aria-expanded="false" aria-controls="tm-' + id + '">' +
          '<span class="tm">' + t.s + '<span>to ' + t.e + '</span></span>' +
          '<span><span class="t-who"><i aria-hidden="true"></i>' + t.who + '</span><span class="t-title">' + t.title + '</span></span>' +
          '<span class="t-tag">' + (t.strand ? STRANDS[t.strand].n : 'Host') + '</span></button>' +
          '<div class="t-more" id="tm-' + id + '"><div><p>' + t.more + '</p></div></div>';
        var btn = li.querySelector('.row-btn'), more = li.querySelector('.t-more');
        more.inert = true;
        btn.addEventListener('click', function () { setRow(li, !li.classList.contains('open')); });
      }
      ol.appendChild(li);
    });
    dayEl.appendChild(sec);
  });
  function setRow(li, open) {
    li.classList.toggle('open', open);
    li.querySelector('.row-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
    li.querySelector('.t-more').inert = !open;
  }
  // "See it in the programme": jump to the talk, open it and mark it briefly
  namesEl.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-go]'); if (!a) return;
    e.preventDefault();
    var row = $('t-' + a.dataset.go); if (!row) return;
    setRow(row, true);
    row.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    row.classList.add('hl');
    setTimeout(function () { row.classList.remove('hl'); }, 1600);
    row.querySelector('.row-btn').focus({ preventScroll: true });
  });

  // ---- tickets: a sample, so choosing a ticket only says so
  var tkMsg = $('tkMsg'), TK0 = tkMsg.textContent;
  [].forEach.call(document.querySelectorAll('.tk-btn'), function (b) {
    b.addEventListener('click', function () {
      var name = b.closest('tr').querySelector('th').textContent;
      tkMsg.textContent = 'A sample: ' + name + ' tickets are not on sale. In a real site this button would open the checkout.';
      setTimeout(function () { tkMsg.textContent = TK0; }, 6000);
    });
  });

  // =====================================================================================================
  // Venue: "Distance card", changed for a conference. A drawn plan with a card of distances under it. Choosing a
  // row opens the way to walk and draws that route on the plan to the hall's door.
  // =====================================================================================================
  var plan = $('plan'), dist = $('dist');
  var NS = 'http://www.w3.org/2000/svg';
  plan.innerHTML =
    '<path class="p-river" d="M-10 262C80 250 150 276 240 262S380 236 430 248"/>' +
    '<rect class="p-block" x="20" y="20" width="120" height="70" rx="2"/><rect class="p-block" x="164" y="20" width="96" height="70" rx="2"/>' +
    '<rect class="p-block" x="284" y="20" width="116" height="70" rx="2"/><rect class="p-block" x="20" y="114" width="120" height="96" rx="2"/>' +
    '<rect class="p-block" x="164" y="114" width="96" height="96" rx="2"/><rect class="p-block" x="284" y="114" width="116" height="96" rx="2"/>' +
    '<path class="p-road" d="M152 0V230M272 0V230M0 102H420M0 222H420"/>' +
    '<path class="p-rail" d="M0 8H420"/>' +
    '<rect class="p-hall" x="300" y="128" width="84" height="66" rx="1"/><path class="p-hall-roof" d="M308 150l10-10v10l10-10v10l10-10v10l10-10v10l10-10v10l10-10v10"/>' +
    '<text class="p-lbl" x="342" y="172" text-anchor="middle" style="fill:var(--paper)">WEAVERS’</text><text class="p-lbl" x="342" y="186" text-anchor="middle" style="fill:var(--paper)">HALL</text>' +
    '<text class="p-lbl" x="24" y="34">Kestergate station</text><text class="p-lbl" x="168" y="34">Mill Road</text><text class="p-lbl" x="24" y="128">Dyer’s Yard car park</text>' +
    '<text class="p-lbl" x="160" y="250">River Kester</text><text class="p-lbl" x="276" y="98" text-anchor="start">Dyer Street</text>';
  var ROUTES = [
    { id: 'station', lb: 'From Kestergate station', sm: 'Trains every 15 minutes', v: '750 m', t: '10 min', d: 'Leave by the main exit, turn left along Mill Road, then right into Dyer Street. The hall is on your left after the bakery.', path: 'M80 56C110 60 140 70 152 102C160 104 200 102 272 102C276 116 286 128 300 140', start: [80, 56] },
    { id: 'tram', lb: 'From the tram stop', sm: 'Line 2, Mill Road', v: '200 m', t: '3 min', d: 'Cross Mill Road at the lights and walk down Dyer Street. The door is under the saw-tooth roof.', path: 'M212 60C214 80 230 98 272 102C276 116 286 128 300 140', start: [212, 60] },
    { id: 'car', lb: 'From the car park', sm: 'Dyer’s Yard, pay by phone', v: '400 m', t: '5 min', d: 'Walk out of the yard onto the river path, then up the ramp beside the hall. Four blue-badge bays sit at the door.', path: 'M80 196C100 222 150 222 210 222C250 222 272 222 290 206C300 198 312 196 322 194', start: [80, 196] },
    { id: 'bike', lb: 'By bike', sm: '60 covered stands in the courtyard', v: 'At the door', t: '', d: 'Ride in from the river path. The courtyard gate opens at 8:15, and the stands are watched all day.', path: 'M180 236C230 236 266 230 284 222C300 214 330 206 350 194', start: [180, 236] },
  ];
  var routeEls = {}, startEls = {};
  ROUTES.forEach(function (r) {
    var path = document.createElementNS(NS, 'path'); path.setAttribute('d', r.path); path.setAttribute('class', 'p-route');
    plan.appendChild(path);
    var len = Math.ceil(path.getTotalLength()); path.style.setProperty('--len', len);
    var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', r.start[0]); c.setAttribute('cy', r.start[1]); c.setAttribute('r', 6); c.setAttribute('class', 'p-start');
    plan.appendChild(c);
    routeEls[r.id] = path; startEls[r.id] = c;
    var li = document.createElement('li');
    li.innerHTML = '<button class="d-btn" type="button" aria-expanded="false" aria-controls="way-' + r.id + '"><span class="d-lb">' + r.lb + '</span><span class="d-v">' + r.v + '</span><span class="d-t">' + r.t + '</span><span class="d-sm">' + r.sm + '</span></button>' +
      '<div class="d-way" id="way-' + r.id + '"><div><p>' + r.d + '</p></div></div>';
    var btn = li.querySelector('.d-btn'); li.querySelector('.d-way').inert = true;
    btn.addEventListener('click', function () { pickRoute(li.classList.contains('open') ? '' : r.id); });
    r.li = li;
    dist.appendChild(li);
  });
  function pickRoute(id) {
    ROUTES.forEach(function (r) {
      var on = r.id === id;
      r.li.classList.toggle('open', on); r.li.querySelector('.d-btn').setAttribute('aria-expanded', on ? 'true' : 'false'); r.li.querySelector('.d-way').inert = !on;
      startEls[r.id].classList.toggle('on', on);
      var p = routeEls[r.id];
      if (on) { p.classList.remove('off'); p.getBoundingClientRect(); p.classList.add('on'); }
      else { p.classList.add('off'); p.classList.remove('on'); }
    });
  }
  // copy the address
  $('copy').addEventListener('click', function () {
    var b = this, txt = $('addr').textContent;
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { b.textContent = 'Select and copy'; });
    else b.textContent = 'Select and copy';
  });

  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; markNav(); }); } }, { passive: true });
  window.addEventListener('resize', markNav);
  markNav();
})();
