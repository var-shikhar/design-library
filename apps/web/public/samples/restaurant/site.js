// Sorrel (sample): what every page shares. The phone menu, the booking times for a chosen day, and the group
// enquiry form. Nothing moves by itself and nothing is sent: forms check their fields, then say what would happen.
window.SORREL = (function () {
  var $ = function (id) { return document.getElementById(id); };

  // ---- phone menu
  var btn = document.querySelector('.menu-btn'), nav = $('nav');
  function closeNav() { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; }
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeNav(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeNav(); btn.focus(); } });
  }

  // ---- booking times: what can be booked on a given day (Monday closed; lunch on Saturday and Sunday)
  var DINNER = ['17:30', '18:30', '19:30', '20:30', '21:00'], LATE = ['17:30', '18:30', '19:30', '20:30', '21:15'];
  function slots(iso) {
    if (!iso) return { open: true, times: DINNER };
    var d = new Date(iso + 'T12:00:00').getDay();
    if (d === 1) return { open: false, times: [] };
    if (d === 0) return { open: true, times: ['12:00', '12:30', '13:30', '14:30', '15:30'] };
    if (d === 6) return { open: true, times: ['12:00', '12:30', '13:30', '14:00'].concat(LATE) };
    if (d === 5) return { open: true, times: LATE };
    return { open: true, times: DINNER };
  }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nice(v) { if (!v) return ''; return new Date(v + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
  // draws the time chips into a fieldset, keeping the chosen time when the new day has it
  function drawTimes(box, dateIso, keep) {
    var s = slots(dateIso);
    [].slice.call(box.querySelectorAll('label, .closed')).forEach(function (n) { n.remove(); });
    if (!s.open) { var p = document.createElement('p'); p.className = 'closed'; p.textContent = 'We are closed on Mondays. Pick another day.'; box.appendChild(p); return null; }
    var chosen = s.times.indexOf(keep) >= 0 ? keep : (s.times.indexOf('19:30') >= 0 ? '19:30' : s.times[0]);
    s.times.forEach(function (t) {
      var l = document.createElement('label'), i = document.createElement('input'), sp = document.createElement('span');
      i.type = 'radio'; i.name = 'time'; i.value = t; if (t === chosen) i.checked = true;
      sp.textContent = t; l.appendChild(i); l.appendChild(sp); box.appendChild(l);
    });
    return chosen;
  }
  function err(id, msg, field) {
    var e = $(id); if (e) e.textContent = msg || '';
    if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
    return !msg;
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // ---- group enquiry (private-dining.html)
  var send = $('e-send');
  if (send) {
    var ed = $('e-date'); ed.min = iso(new Date());
    send.addEventListener('click', function () {
      var n = $('e-n'), nm = $('e-name'), em = $('e-email'), num = +n.value;
      var ok = [
        err('e-date-err', ed.value ? (new Date(ed.value + 'T12:00:00').getDay() === 1 ? 'We are closed on Mondays; pick another day.' : '') : 'Please pick a date.', ed),
        err('e-n-err', num >= 9 && num <= 50 ? '' : (num && num < 9 ? 'For eight or fewer, book a table instead.' : 'Between 9 and 50 guests.'), n),
        err('e-name-err', nm.value.trim() ? '' : 'Please add your name.', nm),
        err('e-email-err', EMAIL.test(em.value.trim()) ? '' : 'Please add an email we can reply to.', em)
      ];
      var bad = [ed, n, nm, em].filter(function (f, i) { return !ok[i]; });
      if (bad.length) { bad[0].focus(); return; }
      var kind = document.querySelector('input[name=kind]:checked').value, done = $('e-done');
      done.hidden = false;
      done.innerHTML = '<b>Thank you, ' + nm.value.trim().split(' ')[0].replace(/[<>&]/g, '') + '.</b> Your enquiry for ' + kind + ', ' + num + ' guests on ' + nice(ed.value) +
        ', would now go to Mara, who replies within two working days with a menu and a price. <b>This is a sample site, so nothing was sent.</b>';
      done.focus();
    });
  }

  return { slots: slots, iso: iso, nice: nice, drawTimes: drawTimes, err: err, EMAIL: EMAIL };
})();
