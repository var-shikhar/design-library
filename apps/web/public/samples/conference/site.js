// Shade 27 (sample): what the inner pages share. The phone menu and the contact form. Nothing moves by itself and
// nothing is sent: the form checks its fields, then says what would happen.
window.SHADE = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var menuBtn = document.querySelector('.menu-btn'), nav = $('nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { var open = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); } });
  }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function err(id, msg, field) {
    $(id).textContent = msg || '';
    if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); }
    return !msg;
  }
  // open a question named in the address (faq.html#invoice)
  if (location.hash) { var d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; }

  var send = $('c-send');
  if (send) send.addEventListener('click', function () {
    var nm = $('c-name'), em = $('c-email'), msg = $('c-msg');
    var checks = [[nm, err('c-name-err', nm.value.trim() ? '' : 'Please add your name.', nm)], [em, err('c-email-err', EMAIL.test(em.value.trim()) ? '' : 'Please add an email we can reply to.', em)], [msg, err('c-msg-err', msg.value.trim() ? '' : 'Please write a message.', msg)]];
    var bad = checks.filter(function (c) { return !c[1]; });
    if (bad.length) { bad[0][0].focus(); return; }
    var out = $('c-done'); out.hidden = false; out.textContent = '';
    var b = document.createElement('b'); b.textContent = 'Thank you, ' + nm.value.trim().split(' ')[0] + '. ';
    out.appendChild(b);
    out.appendChild(document.createTextNode('Your message about ' + $('c-topic').value.toLowerCase() + ' would now reach Petra and Joe, who reply within two working days. This is a sample site, so nothing was sent.'));
    out.focus();
  });
  return { err: err, EMAIL: EMAIL };
})();
