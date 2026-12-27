// Who's in which room: a made-up family law and mediation practice shows its people as one calm, uniform grid.
// The only colour is a small tag naming the room (office) each person works from. Choosing a room or a role
// re-flows the grid in place: people who leave fade, the rest glide to their new places, and a plain counter rolls
// to say how many are shown. Pointing at a card lifts it and shows two plain lines; opening it slides in a quiet
// side sheet with a short bio. Portraits are flat drawings made in code, and a card with no portrait yet shows the
// practice's monogram, so the grid never breaks. Our own code, drawings and words; nothing moves until input.
(function () {
  var reduce = DEMO.reduce;
  var ROOMS = [
    { k: 'harbour', n: 'Harbour St.', a: 'No. 14, by the old customs house', h: 'Mon–Fri' },
    { k: 'mill', n: 'Old Mill', a: 'Weir Lane, first floor, step-free', h: 'Tue–Sat' },
    { k: 'online', n: 'Online', a: 'Video rooms, evenings included', h: 'Every day' },
  ];
  var ROLES = [['', 'Everyone'], ['partner', 'Partners'], ['solicitor', 'Solicitors'], ['mediator', 'Mediators'], ['support', 'Support']];
  // name | role title | group | room | speaks | best for | bio | look: skin hair hairColour garment extras ('' = no portrait yet)
  var RAW = [
    'Helen Hale|Founding partner|partner|harbour|English, French|Complex finances|Helen set up the practice to keep families out of court where she can. She still takes the hardest money questions herself.|1 bob 3 0 g',
    'Daniel Marsh|Partner and mediator|partner|mill|English|First meetings|Daniel trained as a mediator after ten years in court. He believes most of the work is listening for what nobody has said yet.|0 side 1 2 b',
    'Ruth Okonkwo|Partner|partner|harbour|English, Igbo|Arrangements for children|Ruth leads our children work. She keeps every plan small enough to fit on a fridge door, and clear enough to follow.|3 wrap 4 3',
    'Aisha Rahman|Senior solicitor|solicitor|harbour|English, Bengali, Urdu|Divorce and finances|Aisha untangles pensions, houses and businesses, and writes the plain-English summary before anything else.|2 long 0 1',
    'Tomasz Nowak|Solicitor|solicitor|online|English, Polish|Evening calls|Tomasz works mostly by video, often after the children are asleep. He answers emails the same day.|0 short 2 4 g',
    'Grace Li|Solicitor|solicitor|mill|English, Cantonese|Agreements before marriage|Grace drafts agreements for couples before they marry or move in, and makes sure both of them understand every line.|1 bun 0 5',
    'Sam Ellery|Solicitor|solicitor|harbour|English|Urgent protection|Sam handles the urgent cases, the ones that cannot wait until Monday. Calm on the phone at any hour.|1 curly 1 0',
    'Priya Mistry|Associate solicitor|solicitor|online|English, Gujarati|Couples who live together|Priya helps couples who never married sort out a home, savings and children, without a fight.|2 bob 0 2 g',
    'Jamie Rowe|Trainee solicitor|solicitor|mill|English, Welsh|First questions|Jamie joined us this autumn and answers first questions with care, then finds the right person for the rest.|',
    'Lucia Moretti|Solicitor|solicitor|harbour|English, Italian|Families across borders|Lucia works with families who live in two countries, and with the courts and lawyers on the other side.|1 long 2 3',
    'Bridget Ahern|Mediator|mediator|mill|English, Irish|First meetings|Bridget runs most of our first joint meetings. She sets out the tea, the ground rules and an empty sheet of paper.|0 curly 3 1',
    'Kwame Mensah|Mediator|mediator|online|English, Twi|Separate-room mediation|Kwame mediates with each person in their own video room, carrying ideas between them until they can meet.|3 short 0 5 b',
    'Elsa Lindqvist|Child-inclusion specialist|mediator|mill|English, Swedish|Hearing children’s views|Elsa meets children on their own, in a room with crayons, and brings their wishes back to the table with permission.|0 bun 5 2',
    'Farid Haddad|Mediator|mediator|harbour|English, Arabic|Parenting plans|Farid helps parents build a week-by-week plan that works for school, work and both homes.|2 side 0 0 b',
    'Megan Price|Mediator|mediator|online|English|Grandparents and wider family|Megan works with grandparents, aunts and uncles who want to stay part of a child’s life.|0 long 5 4',
    'Noah Feld|Mediator|mediator|mill|English, German|Property and pensions|Noah mediates the money side: the house, the pensions and the spreadsheet everyone dreads.|1 bald 1 3 bg',
    'Carol Dunne|Practice manager|support|harbour|English|Fees and paperwork|Carol keeps the practice running and will tell you exactly what something costs before it starts.|0 bob 6 1',
    'Yusuf Kaya|Paralegal|support|harbour|English, Turkish|Court forms|Yusuf prepares the forms and bundles, and checks every date twice.|1 short 0 2',
    'Hannah Brooks|Paralegal|support|online|English|Documents by post or email|Hannah gathers documents from clients by post, email or photo, whichever is easiest.|0 bun 3 0',
    'Olu Bankole|Paralegal|support|mill|English, Yoruba|Disclosure and finances|Olu builds the financial picture from statements and payslips, line by line.|3 bald 0 4 b',
    'Maisie Turner|Reception|support|harbour|English|A first hello|Maisie answers the phone and the door at Harbour St., and knows where everyone is.|0 long 1 5',
    'Dev Patel|Accounts|support|online|English, Hindi|Payment plans|Dev sets up payment plans and answers billing questions in plain words.|2 short 0 1 g',
    'Iris Wood|Reception|support|mill|English|A first hello|Iris welcomes visitors at the Old Mill and keeps the quiet room ready.|',
    'Anton Petrov|IT and video rooms|support|online|English, Russian|Joining a video room|Anton gets everyone into their video room and stays on the line until it works.|',
  ];
  var SKIN = ['#ecd2bb', '#d3a684', '#a7765a', '#6e4a38'];
  var HAIR = ['#2b2420', '#5a3d2b', '#8b5a32', '#c8a06a', '#3a3a3a', '#b9b2a6', '#7b6f62'];
  var CLOTH = ['#6f8471', '#58687a', '#a8865a', '#a26a5a', '#3f4448', '#8b8f6a'];
  var STONE = ['#e6dfd3', '#e2dccd', '#e9e1d6', '#dfe1d6'];
  var people = RAW.map(function (l, i) {
    var p = l.split('|'), look = p[7] ? p[7].split(' ') : null;
    return { i: i, name: p[0], role: p[1], g: p[2], room: p[3], speaks: p[4], best: p[5], bio: p[6], look: look };
  });

  // A calm flat portrait: shoulders and collar, neck, head and a simple hair shape, on a stone ground. No face.
  function portrait(p, big) {
    var bg = STONE[p.i % STONE.length];
    var s = '<svg viewBox="0 0 100 125" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="100" height="125" fill="' + bg + '"/>';
    if (!p.look) {
      return s + '<circle cx="50" cy="58" r="22" fill="none" stroke="#9aa695" stroke-width="1.2"/><text x="50" y="64.5" text-anchor="middle" font-family="Fraunces, serif" font-size="17" font-style="italic" fill="#6f7f69">H&amp;M</text>' +
        '<text x="50" y="102" text-anchor="middle" font-family="Space Grotesk, monospace" font-size="5" letter-spacing="1.2" fill="#8d8a80">PORTRAIT TO COME</text></svg>';
    }
    var sk = SKIN[+p.look[0]], hs = p.look[1], hc = HAIR[+p.look[2]], cl = CLOTH[+p.look[3]], ex = p.look[4] || '';
    var hair = '', back = '';
    if (hs === 'long') back = '<path d="M30 52c0-20 9-31 20-31s20 11 20 31v34c-6 4-34 4-40 0z" fill="' + hc + '"/>';
    if (hs === 'bob') back = '<path d="M31 50c0-19 8-29 19-29s19 10 19 29v15c-4 4-34 4-38 0z" fill="' + hc + '"/>';
    if (hs === 'wrap') back = '';
    if (hs === 'short') hair = '<path d="M33 46c-1-14 7-23 17-23s18 9 17 23c-2-6-6-10-17-10s-15 4-17 10z" fill="' + hc + '"/>';
    if (hs === 'side') hair = '<path d="M33 47c-2-15 6-24 18-24 10 0 17 8 16 22-4-7-11-11-20-11-6 0-10 5-14 13z" fill="' + hc + '"/>';
    if (hs === 'bob' || hs === 'long') hair = '<path d="M33 48c0-14 7-23 17-23s17 9 17 23c-5-8-10-11-17-11-8 0-12 4-17 11z" fill="' + hc + '"/>';
    if (hs === 'bun') hair = '<circle cx="50" cy="20" r="7.5" fill="' + hc + '"/><path d="M33 47c-1-14 7-22 17-22s18 8 17 22c-3-7-8-10-17-10s-14 3-17 10z" fill="' + hc + '"/>';
    if (hs === 'curly') hair = '<path d="M31 47c-4-6-1-13 4-15-1-7 6-12 11-9 3-5 11-5 13 0 6-2 11 4 9 9 5 3 6 10 2 15-3-8-9-11-20-11s-16 3-19 11z" fill="' + hc + '"/>';
    if (hs === 'wrap') hair = '<path d="M31 50c-2-17 7-28 19-28s21 11 19 28c-3-5-6-8-19-8s-16 3-19 8z" fill="' + hc + '"/><path d="M58 24c8 2 12 8 10 14" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2.4" stroke-linecap="round"/>';
    s += back;
    s += '<path d="M14 125c1-20 13-31 36-31s35 11 36 31z" fill="' + cl + '"/>';
    s += '<path d="M43 76h14v14c0 4-3 7-7 7s-7-3-7-7z" fill="' + sk + '"/><path d="M43 84c4 3 10 3 14 0v-4H43z" fill="rgba(0,0,0,.08)"/>';
    s += '<path d="M40 95l10 10 10-10" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.6" stroke-linejoin="round"/>';
    s += '<ellipse cx="50" cy="55" rx="16" ry="20" fill="' + sk + '"/>';
    s += hair;
    if (ex.indexOf('b') >= 0) s += '<path d="M36.5 60c1.5 10 7 15.5 13.5 15.5S62 70 63.5 60c-2.5 3.5-7 5.5-13.5 5.5S39 63.5 36.5 60z" fill="' + hc + '"/>';
    if (ex.indexOf('g') >= 0) s += '<g fill="none" stroke="#2c2a27" stroke-width="1.1" opacity=".75"><circle cx="43.5" cy="55" r="4.4"/><circle cx="56.5" cy="55" r="4.4"/><path d="M47.9 55h4.2"/></g>';
    return s + '</svg>';
  }

  var grid = document.getElementById('grid'), roomsEl = document.getElementById('rooms'), rolesEl = document.getElementById('roles');
  var nEl = document.getElementById('n'), reset = document.getElementById('reset');
  var state = { room: '', role: '' };
  function roomOf(k) { return ROOMS.filter(function (r) { return r.k === k; })[0]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  people.forEach(function (p) {
    var li = document.createElement('li'); li.className = 'p';
    li.innerHTML = '<button class="card" type="button" aria-haspopup="dialog"><span class="pic">' + portrait(p) +
      '<span class="peek"><b>Speaks</b> ' + esc(p.speaks) + '<br><b>Best for</b> ' + esc(p.best.toLowerCase()) + '</span></span>' +
      '<span class="nm">' + esc(p.name) + '</span><span class="rl">' + esc(p.role) + '</span><span class="of">' + roomOf(p.room).n + '</span></button>';
    li.querySelector('.card').addEventListener('click', function (e) { openSheet(p, e.currentTarget); });
    grid.appendChild(li); p.li = li;
  });
  function addRoom(r) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'room'; b.dataset.k = r.k; b.setAttribute('aria-pressed', 'false');
    var n = people.filter(function (p) { return p.room === r.k; }).length;
    b.innerHTML = '<b>' + r.n + '</b><span>' + r.a + ' · ' + r.h + '</span><small>' + n + ' people</small>';
    b.addEventListener('click', function () { state.room = state.room === r.k ? '' : r.k; apply(); });
    roomsEl.appendChild(b);
  }
  ROOMS.forEach(addRoom);
  ROLES.forEach(function (r) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.g = r[0]; b.textContent = r[1];
    b.setAttribute('aria-pressed', r[0] === '' ? 'true' : 'false');
    b.addEventListener('click', function () { state.role = r[0]; apply(); });
    rolesEl.appendChild(b);
  });

  function fits(p) { return (!state.room || p.room === state.room) && (!state.role || p.g === state.role); }
  var shown = people.length, rollT = 0, busy = 0;
  function roll(to) {
    var from = shown; shown = to; cancelAnimationFrame(rollT);
    if (reduce || from === to) { nEl.textContent = to; return; }
    var t0 = performance.now();
    (function step(t) { var k = Math.min(1, (t - t0) / 360); k = 1 - Math.pow(1 - k, 3); nEl.textContent = Math.round(from + (to - from) * k); if (k < 1) rollT = requestAnimationFrame(step); })(t0);
  }
  // Re-flow with a FLIP: fade out who leaves, then let everyone who stays glide from their old place to the new one.
  function apply() {
    [].forEach.call(roomsEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.k === state.room ? 'true' : 'false'); });
    [].forEach.call(rolesEl.children, function (b) { b.setAttribute('aria-pressed', b.dataset.g === state.role ? 'true' : 'false'); });
    reset.classList.toggle('on', !!(state.room || state.role));
    var n = people.filter(fits).length; roll(n);
    var run = ++busy;
    var stay = people.filter(function (p) { return fits(p) && !p.li.classList.contains('hide'); });
    var go = people.filter(function (p) { return !fits(p) && !p.li.classList.contains('hide'); });
    var come = people.filter(function (p) { return fits(p) && p.li.classList.contains('hide'); });
    if (reduce) { people.forEach(function (p) { p.li.classList.toggle('hide', !fits(p)); p.li.classList.remove('leave', 'enter'); }); return; }
    go.forEach(function (p) { p.li.classList.add('leave'); });
    setTimeout(function () {
      if (run !== busy) return;
      var first = stay.map(function (p) { return p.li.getBoundingClientRect(); });
      go.forEach(function (p) { p.li.classList.add('hide'); p.li.classList.remove('leave'); });
      come.forEach(function (p) { p.li.classList.remove('hide'); p.li.classList.add('enter'); });
      stay.forEach(function (p, i) {
        var r = p.li.getBoundingClientRect(), dx = first[i].left - r.left, dy = first[i].top - r.top;
        p.li.style.transition = 'none'; p.li.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      grid.offsetWidth; // apply the inverted positions before releasing them
      stay.forEach(function (p) { p.li.style.transition = 'transform .24s cubic-bezier(.3,.7,.2,1), opacity .16s ease'; p.li.style.transform = ''; });
      requestAnimationFrame(function () { come.forEach(function (p) { p.li.classList.remove('enter'); }); });
      setTimeout(function () { stay.forEach(function (p) { p.li.style.transition = ''; }); }, 280);
    }, go.length ? 160 : 0);
  }
  reset.addEventListener('click', function () { state.room = ''; state.role = ''; apply(); });

  // the side sheet
  var sheet = document.getElementById('sheet'), veil = document.getElementById('veil'), said = document.getElementById('said'), back = null;
  function openSheet(p, from) {
    back = from;
    document.getElementById('sbig').innerHTML = portrait(p, true);
    document.getElementById('sname').textContent = p.name;
    document.getElementById('srole').textContent = p.role;
    document.getElementById('soff').textContent = roomOf(p.room).n;
    document.getElementById('sbio').textContent = p.bio;
    document.getElementById('sspk').textContent = p.speaks;
    document.getElementById('sbest').textContent = p.best;
    document.getElementById('sroom').textContent = roomOf(p.room).n + ' · ' + roomOf(p.room).a;
    document.getElementById('book').textContent = 'Book a first call with ' + p.name.split(' ')[0];
    said.textContent = '';
    sheet.classList.add('on'); veil.classList.add('on'); sheet.setAttribute('aria-hidden', 'false');
    setTimeout(function () { document.getElementById('x').focus({ preventScroll: true }); }, reduce ? 0 : 60);
  }
  function closeSheet() {
    if (!sheet.classList.contains('on')) return;
    sheet.classList.remove('on'); veil.classList.remove('on'); sheet.setAttribute('aria-hidden', 'true');
    if (back) back.focus({ preventScroll: true });
  }
  document.getElementById('x').addEventListener('click', closeSheet);
  veil.addEventListener('click', closeSheet);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  document.getElementById('book').addEventListener('click', function () { said.textContent = 'This is a demo, so no call is booked. On a real site this would open a calendar.'; });
})();
