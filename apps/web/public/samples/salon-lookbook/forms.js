/* Visit page message form (sample): checks and confirmation. Nothing is sent. */
(function () {
  'use strict';
  var f = document.getElementById('mf'); if (!f) return;
  function err(id, msg, inp) {
    document.getElementById(id).textContent = msg || '';
    if (msg) { inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', id); } else inp.removeAttribute('aria-invalid');
    return !!msg;
  }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var c = f.contact.value.trim(), dg = c.replace(/[\s\-()]/g, '').replace(/^(\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/, ''), okC = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) || /^[6-9]\d{9}$/.test(dg);
    var bad = [];
    if (err('e-mn', f.name.value.trim().length < 2 ? 'Tell us your name.' : '', f.name)) bad.push(f.name);
    if (err('e-mc', !okC ? 'Enter an email, or a 10-digit mobile number starting with 6, 7, 8 or 9.' : '', f.contact)) bad.push(f.contact);
    if (err('e-mm', f.msg.value.trim().length < 5 ? 'Write your question.' : '', f.msg)) bad.push(f.msg);
    if (bad.length) { bad[0].focus(); return; }
    var dl = document.getElementById('m-dl'); dl.innerHTML = '';
    [['Name', f.name.value.trim()], ['Reply to', c], ['Question', f.msg.value.trim()]].forEach(function (r) {
      var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = r[0]; dd.textContent = r[1]; dl.appendChild(dt); dl.appendChild(dd);
    });
    f.hidden = true;
    var box = document.getElementById('mconfirm'); box.hidden = false; box.focus();
  });
})();
