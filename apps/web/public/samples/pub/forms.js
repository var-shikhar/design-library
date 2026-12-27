// The Lamplighter (sample): the table booking, the private-hire enquiry and the message form. Each checks what it
// needs, says what is missing beside the field, then shows what a real pub would do next. Nothing is sent or kept.
(function () {
  function $(id) { return document.getElementById(id); }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function mark(boxId, ok, msg) {
    var box = $(boxId); if (!box) return ok;
    var inp = box.querySelector('input,textarea,select');
    box.classList.toggle('bad', !ok); box.querySelector('.err').textContent = ok ? '' : msg;
    if (inp) inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  function firstBad(ids) { for (var i = 0; i < ids.length; i++) { var b = $(ids[i]); if (b && b.classList.contains('bad')) return b.querySelector('input,textarea,select'); } return null; }
  function show(doneId, textId, text) { var d = $(doneId); $(textId).textContent = text; d.classList.add('show'); d.focus(); }
  var today = new Date(); today.setHours(0, 0, 0, 0);
  function nice(d) { return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }

  // A radio group of buttons with arrow keys (the same pattern as the salon sample's booking).
  function radios(el, items, cur, pick) {
    el.innerHTML = '';
    items.forEach(function (it, k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = it.cls || 'chip'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', it.id === cur ? 'true' : 'false'); b.disabled = !!it.disabled; b.innerHTML = it.html;
      if (it.label) b.setAttribute('aria-label', it.label);
      b.tabIndex = it.id === cur || (cur === null && k === 0) ? 0 : -1;
      b.addEventListener('click', function () { pick(it.id); var c = el.querySelector('[aria-checked="true"]'); if (c) c.focus(); });
      b.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
        var all = [].slice.call(el.querySelectorAll('[role=radio]:not(:disabled)')), i = all.indexOf(b); all[(i + step + all.length) % all.length].click();
      });
      el.appendChild(b);
    });
  }

  // ---------- Book a table ----------
  var bGo = $('bGo');
  if (bGo) {
    // What's on each night: the next seven days follow "this week", the seven after "next week", then the regular week.
    var WK = [
      { 1: 'Pie & board games', 2: 'Quiz night', 3: 'Folk session', 4: 'Open mic', 5: 'Live: The Night Ferries', 6: 'Live: Copper & Coal', 0: 'Roast & slow records' },
      { 1: 'Pie & board games', 2: 'Quiz: music special', 3: 'Songwriters in the round', 4: 'Open mic', 5: 'Live: Paper Lanterns', 6: 'Live: The Low Tides', 0: 'Roast & slow records' },
      { 1: 'Pie & board games', 2: 'Quiz night', 3: 'Folk session', 4: 'Open mic', 5: 'Live music', 6: 'Live music', 0: 'Roast & slow records' }];
    var q = new URLSearchParams(location.search);
    var dates = []; for (var i = 0; i < 21; i++) { var d = new Date(today); d.setDate(today.getDate() + i); dates.push(d); }
    function eventOn(k) { return WK[Math.min(2, Math.floor(k / 7))][dates[k].getDay()]; }
    function gig(k) { var g = dates[k].getDay(); return g === 5 || g === 6; }
    var AREAS = [
      { id: 'any', name: 'Anywhere', note: '' }, { id: 'front', name: 'Front bar', note: 'The front bar is dog-friendly and closest to the door.' },
      { id: 'dining', name: 'Dining room', note: 'The quietest room, best for eating.' }, { id: 'fire', name: 'By the fire', note: 'Four tables for up to six; lit from October to April.' },
      { id: 'stage', name: 'Near the stage', note: 'Loud on gig nights and up close for the quiz; not for under-12s after 20:00.' }];
    var st = { size: 2, day: null, time: null, area: 'any' };
    var nightKey = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 }[(q.get('night') || '').toLowerCase()];
    if (nightKey !== undefined) {
      var occ = q.get('wk') === '1' ? 1 : 0, seen = -1;
      for (var k2 = 0; k2 < dates.length; k2++) if (dates[k2].getDay() === nightKey && ++seen === occ) { st.day = k2; break; }
    }
    function sizes() {
      var items = []; for (var n = 1; n <= 12; n++) items.push({ id: n, html: String(n), label: n + (n === 1 ? ' person' : ' people') });
      items.push({ id: 13, html: '13+', label: '13 or more people' });
      radios($('bSize'), items, st.size, function (id) { st.size = id; sizes(); times(); refresh(); });
    }
    function days() {
      radios($('bDays'), dates.map(function (d, k) {
        return { id: k, cls: 'day', html: '<span>' + (k === 0 ? 'Today' : DAYS[d.getDay()].slice(0, 3)) + '</span><b>' + d.getDate() + '</b><span>' + MON[d.getMonth()] + '</span><small>' + eventOn(k).replace('Live: ', '').replace('&', '&amp;') + '</small>', label: nice(d) + ', ' + eventOn(k) };
      }), st.day, function (k) { st.day = k; st.time = null; days(); times(); refresh(); });
    }
    function fmt(h) { var hh = Math.floor(h); return (hh < 10 ? '0' : '') + hh + ':' + (h % 1 ? '30' : '00'); }
    function times() {
      var el = $('bTimes');
      if (st.day === null) { el.innerHTML = '<p class="empty">Choose a day first.</p>'; return; }
      var dow = dates[st.day].getDay(), last = dow === 0 ? 20 : 21, slots = [], seed = dates[st.day].getDate() * 5 + st.size;
      var now = new Date(), minH = st.day === 0 ? now.getHours() + now.getMinutes() / 60 + 0.5 : 0;
      for (var h = 12; h <= last; h += 0.5) { seed = (seed * 37 + 11) % 101; slots.push({ id: h, cls: 'time', html: fmt(h), disabled: h < minH || (seed % 4 === 0) || (st.size > 8 && gig(st.day) && h >= 19), label: fmt(h) }); }
      if (st.time !== null && slots.some(function (s) { return s.id === st.time && s.disabled; })) st.time = null;
      if (!slots.some(function (s) { return !s.disabled; })) { el.innerHTML = '<p class="empty">No tables left today. Try another day, or just walk in: we keep the front bar for walk-ins.</p>'; return; }
      radios(el, slots, st.time, function (h) { st.time = h; times(); refresh(); });
    }
    function areas() {
      radios($('bArea'), AREAS.map(function (a) { return { id: a.id, html: a.name }; }), st.area, function (id) { st.area = id; areas(); refresh(); });
      $('areaNote').textContent = AREAS.filter(function (a) { return a.id === st.area; })[0].note;
    }
    function refresh() {
      var big = st.size >= 13;
      $('oSize').textContent = big ? '13 or more' : String(st.size);
      $('oDay').textContent = st.day === null ? '\u2014' : nice(dates[st.day]);
      $('oTime').textContent = st.time === null ? '\u2014' : fmt(st.time);
      $('oArea').textContent = AREAS.filter(function (a) { return a.id === st.area; })[0].name;
      $('oEvent').textContent = st.day === null ? '\u2014' : eventOn(st.day);
      $('oLen').textContent = st.day !== null && gig(st.day) && st.time !== null && st.time >= 20 ? 'Until close' : 'Two hours';
      var dep = $('oDeposit');
      dep.hidden = !(st.size >= 9 && !big);
      dep.textContent = 'Groups of 9 to 12: a deposit of \u00a3' + (st.size * 10) + ' (\u00a310 a head), taken off the bill on the night.';
      $('sizeNote').classList.toggle('warn', big);
      bGo.disabled = big;
      $('bNote').innerHTML = big ? 'For 13 or more, <a class="link" href="hire.html">hire the snug or the back room</a>.' : 'Free to book. Tell us by 16:00 on the day if plans change.';
    }
    bGo.addEventListener('click', function () {
      var phoneOk = $('bPhone').value.replace(/\D/g, '').length >= 10, em = $('bEmail').value.trim();
      mark('fbName', $('bName').value.trim().length > 1, 'Add your name.');
      mark('fbPhone', phoneOk, 'Add a mobile number (at least 10 digits) so we can confirm.');
      mark('fbEmail', !em || EMAIL.test(em), 'Check the email, or leave it empty.');
      if (st.day === null || st.time === null) {
        $('bNote').textContent = 'Choose a day and a time first.';
        var t = st.day === null ? $('bDays') : $('bTimes'); (t.querySelector('[tabindex="0"]:not(:disabled)') || t.querySelector('button:not(:disabled)') || t).focus(); return;
      }
      var bad = firstBad(['fbName', 'fbPhone', 'fbEmail']); if (bad) { bad.focus(); return; }
      refresh();
      show('bDone', 'bDoneText', 'In a real pub, we would now text ' + $('bPhone').value.trim() + ' to confirm a table for ' + st.size + ' on ' + nice(dates[st.day]) + ' at ' + fmt(st.time) + ' (' + $('oArea').textContent.toLowerCase() + ')' + (st.size >= 9 ? ', with a link to pay the \u00a3' + st.size * 10 + ' deposit' : '') + '. Nothing is booked until that text arrives. This is a sample site: nothing was sent, charged or kept.');
    });
    sizes(); days(); times(); areas(); refresh();
  }

  // ---------- Private hire enquiry ----------
  var hGo = $('hGo');
  if (hGo) {
    var sel = $('hDate'), o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Choose a date'; sel.appendChild(o0);
    for (var j = 7; j <= 180; j++) { var dd = new Date(today); dd.setDate(today.getDate() + j); var op = document.createElement('option'); op.value = String(j); op.textContent = nice(dd) + ' ' + dd.getFullYear(); sel.appendChild(op); }
    hGo.addEventListener('click', function () {
      var g = parseInt($('hGuests').value.replace(/\D/g, ''), 10), ph = $('hPhone').value.trim();
      mark('fhDate', !!sel.value, 'Choose a date, even a rough one.');
      mark('fhGuests', g >= 10 && g <= 120, 'Between 10 and 120 guests; for fewer, book a table.');
      mark('fhName', $('hName').value.trim().length > 1, 'Add your name.');
      mark('fhEmail', EMAIL.test($('hEmail').value.trim()), 'Add an email address so we can reply.');
      mark('fhPhone', !ph || ph.replace(/\D/g, '').length >= 10, 'Check the number, or leave it empty.');
      var bad = firstBad(['fhDate', 'fhGuests', 'fhName', 'fhEmail', 'fhPhone']); if (bad) { $('hDone').classList.remove('show'); bad.focus(); return; }
      show('hDone', 'hDoneText', 'In a real pub, the events team would reply to ' + $('hEmail').value.trim() + ' within two working days with availability for ' + g + ' guests on ' + sel.options[sel.selectedIndex].textContent + ', a plan and a price. Nothing is booked until you pay the deposit. This is a sample site: your enquiry was not sent or kept.');
    });
  }

  // ---------- Message form on Find us ----------
  var cGo = $('cGo');
  if (cGo) {
    var topic = new URLSearchParams(location.search).get('topic');
    if (topic && $('cTopic').querySelector('option[value="' + topic.replace(/[^a-z]/g, '') + '"]')) $('cTopic').value = topic;
    var hints = { band: 'Tell us your name, a link to your music, the dates you are free and how many of you there are.', mic: 'Ask away: sign-up is at the bar from 19:00 on Thursdays.', lost: 'What did you lose, and when were you in?' };
    function ph() { $('cMsg').placeholder = hints[$('cTopic').value] || ''; }
    $('cTopic').addEventListener('change', ph); ph();
    cGo.addEventListener('click', function () {
      mark('fcName', $('cName').value.trim().length > 1, 'Add your name.');
      mark('fcEmail', EMAIL.test($('cEmail').value.trim()), 'Add an email address so we can reply.');
      mark('fcMsg', $('cMsg').value.trim().length >= 10, 'Write a few words so we can help.');
      var bad = firstBad(['fcName', 'fcEmail', 'fcMsg']); if (bad) { $('cDone').classList.remove('show'); bad.focus(); return; }
      show('cDone', 'cDoneText', 'In a real pub, we would reply to ' + $('cEmail').value.trim() + ' within a day about \u201c' + $('cTopic').options[$('cTopic').selectedIndex].textContent.toLowerCase() + '\u201d. This is a sample site: your message was not sent or kept.');
    });
  }
})();
