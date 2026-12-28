/* Gift vouchers (sample): live card, checks, confirmation. Nothing is charged or sent. */
(function () {
  'use strict';
  var f = document.getElementById('vf'); if (!f) return;
  var $ = function (s) { return document.querySelector(s); };
  function amount() {
    var r = f.querySelector('input[name=amount]:checked'); if (!r) return null;
    if (r.value !== 'other') return +r.value;
    var v = parseInt(f.other.value, 10); return isNaN(v) ? null : v;
  }
  function post() { return f.querySelector('input[name=how]:checked').value === 'post'; }
  function update() {
    var a = amount(), card = $('#vc-a');
    var t = a ? '£' + a : '£–';
    if (card.textContent !== t) card.textContent = t;
    $('#vc-to').textContent = f.to.value.trim() ? 'For ' + f.to.value.trim() : 'For someone';
    $('#vc-n').textContent = f.note.value.trim() || 'Your note appears here.';
    var tot = $('#v-total'), tt = a ? '£' + (a + (post() ? 2 : 0)) : '–';
    if (tot.textContent !== tt) { tot.textContent = tt; tot.classList.remove('tick'); void tot.offsetWidth; tot.classList.add('tick'); }
    $('#other-f').hidden = !(f.querySelector('input[name=amount]:checked') || {}).value || f.querySelector('input[name=amount]:checked').value !== 'other';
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
    chk(err('e-amount', !sel ? 'Choose an amount.' : (a == null || a < 20 || a > 300) ? 'Enter an amount from £20 to £300.' : '', sel && sel.value === 'other' ? f.other : null), sel && sel.value === 'other' ? f.other : f.querySelector('input[name=amount]'));
    chk(err('e-to', f.to.value.trim().length < 2 ? 'Who is the voucher for?' : '', f.to), f.to);
    var d = f.dest.value.trim();
    chk(err('e-dest', post() ? (d.length < 10 ? 'Enter the full postal address.' : '') : (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d) ? 'Enter their email, for example name@example.com.' : ''), f.dest), f.dest);
    chk(err('e-from', f.from.value.trim().length < 2 ? 'Tell us your name.' : '', f.from), f.from);
    chk(err('e-vemail', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()) ? 'Enter your email for the receipt.' : '', f.email), f.email);
    if (first) { first.focus(); return; }
    $('#v-ref').textContent = 'GV-' + (10000 + Math.floor(Math.random() * 89999));
    var dl = $('#v-dl'); dl.innerHTML = '';
    [['Amount', '£' + a], ['For', f.to.value.trim()], ['Note', f.note.value.trim() || '(none)'], ['Arrives by', post() ? 'Posted card to ' + d : 'Email to ' + d], ['From', f.from.value.trim()], ['Total', $('#v-total').textContent]].forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd);
    });
    f.hidden = true; document.querySelector('.summary').hidden = true;
    var c = $('#vconfirm'); c.hidden = false; c.focus(); c.scrollIntoView({ block: 'start' });
  });
  update();
})();
