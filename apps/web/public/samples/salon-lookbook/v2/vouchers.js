/* Gift vouchers (sample): live card, checks, confirmation. Nothing is charged or sent. */
(function () {
  'use strict';
  var f = document.getElementById('vf'); if (!f) return;
  var $ = function (s) { return document.querySelector(s); };
  var rs = function (n) { return '\u20b9' + Number(n).toLocaleString('en-IN'); };
  function mobileOk(v) { var d = v.replace(/[\s\-()]/g, '').replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ''); return /^[6-9]\d{9}$/.test(d) ? d : null; }
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
  function amount() {
    var r = f.querySelector('input[name=amount]:checked'); if (!r) return null;
    if (r.value !== 'other') return +r.value;
    var v = parseInt(f.other.value.replace(/[^\d]/g, ''), 10); return isNaN(v) ? null : v;
  }
  function how() { return f.querySelector('input[name=how]:checked').value; }
  var LABEL = { wa: 'Their mobile number, for WhatsApp (10 digits)', email: 'Their email address' };
  function update() {
    var a = amount(), card = $('#vc-a');
    var t = a ? rs(a) : '\u20b9–';
    if (card.textContent !== t) card.textContent = t;
    $('#vc-to').textContent = f.to.value.trim() ? 'For ' + f.to.value.trim() : 'For someone';
    $('#vc-n').textContent = f.note.value.trim() || 'Your note appears here.';
    var tot = $('#v-total'), tt = a ? rs(a) : '–';
    if (tot.textContent !== tt) { tot.textContent = tt; tot.classList.remove('tick'); void tot.offsetWidth; tot.classList.add('tick'); }
    var sel = f.querySelector('input[name=amount]:checked');
    $('#other-f').hidden = !sel || sel.value !== 'other';
    var h = how();
    $('#dest-f').hidden = h === 'desk';
    if (LABEL[h]) { $('#vd-l').textContent = LABEL[h]; f.dest.setAttribute('inputmode', h === 'wa' ? 'numeric' : 'email'); f.dest.type = h === 'wa' ? 'tel' : 'email'; }
  }
  f.addEventListener('input', update); f.addEventListener('change', update);
  function err(id, msg, inp) {
    var el = document.getElementById(id); el.textContent = msg || '';
    if (inp) { if (msg) { inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', id); } else inp.removeAttribute('aria-invalid'); }
    return !!msg;
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null, a = amount(), sel = f.querySelector('input[name=amount]:checked');
    var chk = function (bad, focusEl) { if (bad && !first) first = focusEl; };
    chk(err('e-amount', !sel ? 'Choose an amount.' : (a == null || a < 500 || a > 25000) ? 'Enter an amount from \u20b9500 to \u20b925,000.' : '', sel && sel.value === 'other' ? f.other : null), sel && sel.value === 'other' ? f.other : f.querySelector('input[name=amount]'));
    chk(err('e-to', f.to.value.trim().length < 2 ? 'Who is the voucher for?' : '', f.to), f.to);
    var h = how(), d = f.dest.value.trim();
    chk(err('e-dest', h === 'wa' ? (!mobileOk(d) ? 'Enter their 10-digit mobile number, starting with 6, 7, 8 or 9.' : '') : h === 'email' ? (!emailOk(d) ? 'Enter their email, for example name@example.com.' : '') : '', f.dest), f.dest);
    chk(err('e-from', f.from.value.trim().length < 2 ? 'Tell us your name.' : '', f.from), f.from);
    chk(err('e-vmobile', !mobileOk(f.mobile.value) ? 'Enter your 10-digit mobile number for the receipt.' : '', f.mobile), f.mobile);
    if (first) { first.focus(); return; }
    $('#v-ref').textContent = 'KK-GV-' + (10000 + Math.floor(Math.random() * 89999));
    var m = mobileOk(f.mobile.value), dm = h === 'wa' ? mobileOk(d) : null;
    var arrive = h === 'wa' ? 'WhatsApp to +91 ' + dm.slice(0, 5) + ' ' + dm.slice(5) : h === 'email' ? 'Email to ' + d : 'Printed card, to collect at the salon desk';
    var dl = $('#v-dl'); dl.innerHTML = '';
    [['Amount', rs(a)], ['For', f.to.value.trim()], ['Note', f.note.value.trim() || '(none)'], ['Reaches them by', arrive], ['From', f.from.value.trim()], ['Receipt to', '+91 ' + m.slice(0, 5) + ' ' + m.slice(5)], ['Total', rs(a) + ', GST included']].forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd);
    });
    $('#v-next').textContent = h === 'desk' ? 'We print the card the same day; collect it at the desk any day we are open (not Tuesdays). Your receipt goes to your mobile.' : 'We send the voucher today, and your receipt to your mobile.';
    f.hidden = true; document.querySelector('.summary').hidden = true;
    var c = $('#vconfirm'); c.hidden = false; c.focus(); c.scrollIntoView({ block: 'start' });
  });
  update();
})();
