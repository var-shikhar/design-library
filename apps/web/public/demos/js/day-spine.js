// Day spine: a made-up bread school weekend's programme, set as a timetable made only of alignment and type
// weight. Each day's name hangs in a left spine and stays pinned while its rows scroll by, until the next day
// pushes it up. Times sit in a narrow muted column; sessions are a bold host over an italic title, and pauses are
// set lighter with a dotted leader to their end time, so the busy hours look busy and the rests look like rests.
// A "pretend it's" clock moves a thin Now line through the day: earlier rows step back and the row in progress is
// underlined. A session opens in place for two lines of detail. Our own code and words; nothing moves until input.
(function () {
  var reduce = DEMO.reduce;
  if (DEMO.v && DEMO.v.mode === 'dark') document.documentElement.classList.add('dark');
  // a fine flour grain for the band, drawn once from a seeded noise so it is the same on every visit
  (function () {
    var c = document.createElement('canvas'), n = 140, g; c.width = c.height = n; g = c.getContext('2d');
    var img = g.createImageData(n, n), seed = 7;
    for (var i = 0; i < img.data.length; i += 4) { seed = (seed * 16807) % 2147483647; var v = seed % 255; img.data[i] = 115; img.data[i + 1] = 92; img.data[i + 2] = 64; img.data[i + 3] = v < 70 ? v : 0; }
    g.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--grain', 'url(' + c.toDataURL() + ')');
  })();
  // kind: t = session (host, title, tag, detail), r = pause, p = plain line
  var DAYS = [
    { name: 'Friday', date: '24 Apr', part: 'evening', base: 0, rows: [
      ['17:00', '17:30', 'p', 'Doors open, starter jars on the bench'],
      ['17:30', '18:15', 't', 'Maren Holt', 'Why we start with flour, water and patience', '', 'A short welcome at the long table: how the weekend runs, and why a slow dough is the kind one.', 'Main floor · no booking needed'],
      ['18:15', '19:30', 't', 'Tomás Ferrer', 'Shaping class: your first batard', 'hands-on', 'Pre-shape, rest, shape and basket a loaf you will bake on Saturday morning.', 'Bench 2 · bring an apron · twelve places'],
      ['19:30', '20:15', 'r', 'Supper at the long table'],
      ['20:15', '21:00', 't', 'Ines Achterberg', 'The oven-door talk: reading a crust', 'drop-in', 'What colour, blistering and the sound of a tapped base tell you about the bake.', 'By the big oven · standing room'],
      ['21:00', '21:30', 'p', 'Doughs to bed in the cold room'],
    ] },
    { name: 'Saturday', date: '25 Apr', part: 'full day', base: 1440, rows: [
      ['08:30', '09:00', 'r', 'Coffee and last night’s loaves'],
      ['09:00', '10:30', 't', 'Tomás Ferrer', 'Morning bake: scoring and steam', 'hands-on', 'Your Friday loaf goes in. Blade angles, steam trays and when to vent the oven.', 'Bench 2 · for Friday’s shaping class'],
      ['10:30', '10:45', 'r', 'Short break'],
      ['10:45', '12:00', 't', 'Ade Okonjo', 'Rye, without fear', '', 'A sticky, sour, dense and very good bread, made start to finish at the demo bench.', 'Demo bench · seats for forty'],
      ['12:00', '13:00', 't', 'Sun-hee Park', 'Laminated by hand: a croissant in a weekend', 'hands-on', 'Butter block, three folds and the patience between them. Baked on Sunday.', 'Bench 4 · cool hands welcome · twelve places'],
      ['13:00', '14:15', 'r', 'Long lunch in the hall'],
      ['14:15', '15:30', 't', 'Lotte Brandt', 'Six flours, one butter: a grain tasting', 'drop-in', 'Plain slices of six loaves from six flours, side by side, with notes to take home.', 'Tasting table · no booking needed'],
      ['15:30', '16:45', 't', 'Maren Holt', 'Keeping a starter for life', '', 'Feeding, resting, reviving and sharing. Everyone leaves with a jar of ours.', 'Main floor · jars provided'],
      ['16:45', '17:15', 'r', 'Tea'],
      ['17:15', '18:30', 't', 'Everyone', 'Bake-off, round one', '', 'Two loaves per baker, judged blind on crumb, crust and a third thing the judges keep secret.', 'All benches · entry at the desk'],
      ['18:30', '21:00', 'r', 'Pizza from the big oven'],
    ] },
    { name: 'Sunday', date: '26 Apr', part: 'until five', base: 2880, rows: [
      ['09:00', '09:30', 'r', 'Coffee'],
      ['09:30', '11:00', 't', 'Ade Okonjo', 'Enriched doughs: brioche and buns', 'hands-on', 'Eggs, butter and sugar change everything. A tray of buns each, glazed while warm.', 'Bench 3 · twelve places'],
      ['11:00', '12:15', 't', 'Sun-hee Park', 'Good bread from a small kitchen', '', 'One bowl, one tin, a domestic oven and a tea towel. No special kit at all.', 'Demo bench · seats for forty'],
      ['12:15', '13:15', 'r', 'Lunch'],
      ['13:15', '14:30', 't', 'Ines Achterberg', 'Judging the final', 'drop-in', 'Watch the judges cut, smell and argue. Crumbs passed round afterwards.', 'Main floor · standing room'],
      ['14:30', '15:00', 'p', 'Prizes, and the crumbs'],
      ['15:00', '17:30', 't', 'You', 'The take-home bake', 'hands-on', 'One last loaf from your own starter, baked in the big oven and wrapped for the journey.', 'All benches · for every ticket holder'],
    ] },
  ];
  var OPEN = [[1020, 1290], [1440 + 510, 1440 + 1260], [2880 + 540, 2880 + 1050]]; // the hours the slider runs over
  var STEP = 5, TOTAL = OPEN.reduce(function (n, s) { return n + (s[1] - s[0]); }, 0) / STEP;
  var DN = ['Fri', 'Sat', 'Sun'];
  function mins(s) { var p = s.split(':'); return +p[0] * 60 + +p[1]; }
  function fmt(m) { var d = Math.floor(m / 1440), r = m % 1440; return DN[d] + ' ' + ('0' + Math.floor(r / 60)).slice(-2) + ':' + ('0' + r % 60).slice(-2); }
  function toTime(v) { var m = v * STEP; for (var i = 0; i < OPEN.length; i++) { var len = OPEN[i][1] - OPEN[i][0]; if (m <= len) return OPEN[i][0] + m; m -= len; } return OPEN[OPEN.length - 1][1]; }

  var sc = document.getElementById('sc'), wrap = document.getElementById('days'), slider = document.getElementById('t'), out = document.getElementById('tv');
  slider.max = TOTAL;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var all = [], openRow = null;
  DAYS.forEach(function (d, di) {
    var sec = el('section', 'day'); sec.setAttribute('aria-label', d.name + ' ' + d.date);
    var sp = el('div', 'spine');
    var talks = d.rows.filter(function (r) { return r[2] === 't'; }).length;
    sp.innerHTML = '<h2>' + d.name + '</h2><div class="d">' + d.date + ' · ' + d.part + '</div><div class="prog" aria-hidden="true"></div><div class="left"></div>';
    var prog = sp.querySelector('.prog'), left = sp.querySelector('.left');
    d.rows.forEach(function () { prog.appendChild(el('i')); });
    var list = el('ol', 'rows'); var line = el('div', 'nl off', '<span></span><i></i>'); list.appendChild(line);
    d.rows.forEach(function (r, ri) {
      var li = el('li', 'r ' + (r[2] === 't' ? 'talk' : r[2] === 'r' ? 'rest' : 'plain'));
      var s = d.base + mins(r[0]), e = d.base + mins(r[1]);
      li.appendChild(el('span', 'tm', r[0]));
      if (r[2] === 't') {
        var id = 'm' + di + '-' + ri;
        var b = el('button', 'it'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id);
        b.innerHTML = '<span class="who">' + esc(r[3]) + '</span><span class="ti">' + esc(r[4]) + '</span>' + (r[5] ? '<span class="tag">' + r[5] + '</span>' : '') + '<span class="plus" aria-hidden="true"></span>';
        var box = el('div'); box.appendChild(b);
        var more = el('div', 'more'); more.id = id; more.innerHTML = '<div><p>' + esc(r[6]) + '</p><p>' + esc(r[0] + '–' + r[1] + ' · ' + r[7]) + '</p></div>';
        box.appendChild(more); li.appendChild(box);
        b.addEventListener('click', function () { toggle(li, b); });
      } else if (r[2] === 'r') {
        li.appendChild(el('div', 'it', '<span>' + esc(r[3]) + '</span><span class="ld"></span><span class="end">' + r[1] + '</span>'));
      } else li.appendChild(el('div', 'it', esc(r[3])));
      list.appendChild(li);
      all.push({ li: li, s: s, e: e, day: di, i: ri });
    });
    var body = el('div'); body.appendChild(list);
    sec.appendChild(sp); sec.appendChild(body); wrap.appendChild(sec);
    d.el = { prog: prog, left: left, list: list, line: line, talks: talks };
  });
  var end = el('div', 'end-note', '<span></span><div><b>Doors close at half past five.</b>Take your loaf, your jar and your apron home. The oven stays warm for next spring.</div>');
  wrap.appendChild(end);

  function toggle(li, b) {
    var on = !li.classList.contains('open');
    if (openRow && openRow !== li) { openRow.classList.remove('open'); openRow.querySelector('.it').setAttribute('aria-expanded', 'false'); }
    li.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
    openRow = on ? li : null;
    requestAnimationFrame(place); setTimeout(place, 260);
  }

  var now = 0;
  function render() {
    var p = slider.value / slider.max * 100;
    slider.style.setProperty('--p', p + '%');
    out.textContent = fmt(now);
    all.forEach(function (a) {
      var past = a.e <= now, cur = a.s <= now && now < a.e;
      a.li.classList.toggle('past', past); a.li.classList.toggle('now', cur);
    });
    DAYS.forEach(function (d, di) {
      var dots = d.el.prog.children, done = 0, rows = all.filter(function (a) { return a.day === di; });
      rows.forEach(function (a, i) { var past = a.e <= now, cur = a.s <= now && now < a.e; dots[i].className = past ? 'done' : cur ? 'on' : ''; if (past) done++; });
      var leftN = rows.filter(function (a) { return a.e > now; }).length;
      d.el.left.textContent = leftN === rows.length ? rows.length + ' on the programme' : leftN === 0 ? 'Done for the day' : leftN + ' still to come';
    });
    place();
  }
  // Put each day's Now line in the gap above the row in progress; its left bar shows how far through that row the clock is.
  function place() {
    DAYS.forEach(function (d, di) {
      var line = d.el.line, rows = all.filter(function (a) { return a.day === di; });
      var first = rows[0], last = rows[rows.length - 1];
      if (now < first.s || now >= last.e) { line.classList.add('off'); return; }
      var cur = rows.filter(function (a) { return a.s <= now && now < a.e; })[0];
      if (!cur) { line.classList.add('off'); return; }
      var top = cur.li.offsetTop, h = cur.li.offsetHeight, k = (now - cur.s) / (cur.e - cur.s);
      line.style.top = top + 'px'; line.style.setProperty('--h', Math.round(h * k) + 'px');
      line.querySelector('span').textContent = 'Now ' + fmt(now).slice(4);
      line.classList.remove('off');
    });
  }
  function set(v) { slider.value = Math.max(0, Math.min(TOTAL, v)); now = toTime(+slider.value); render(); }
  slider.addEventListener('input', function () { set(+slider.value); });
  addEventListener('keydown', function (e) {
    if (e.target === slider || e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); set(+slider.value + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 6 : 1)); }
  });
  document.getElementById('go').addEventListener('click', function () {
    var cur = all.filter(function (a) { return a.s <= now && now < a.e; })[0]; if (!cur) return;
    var r = cur.li.getBoundingClientRect();
    sc.scrollTo({ top: sc.scrollTop + r.top - innerHeight * .38, behavior: reduce ? 'auto' : 'smooth' });
  });
  addEventListener('resize', place);
  set(+slider.value);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
})();
