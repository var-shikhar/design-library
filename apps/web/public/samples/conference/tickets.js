// tickets.html: registration in three steps (ticket, who is coming, check) and a confirmation. A ticket can be
// picked from the home page's table (?t=standard|public|student|team). A sample: no payment is taken, nothing is sent.
(function () {
  var S = window.SHADE, $ = function (id) { return document.getElementById(id); };
  var form = $('reg'); if (!form) return;
  var panes = [$('s1'), $('s2'), $('s3')], steps = [].slice.call(document.querySelectorAll('#steps li')), qty = 1;
  var m = /[?&]t=([a-z]+)/.exec(location.search);
  if (m) { var pre = document.querySelector('input[name=tk][value="' + m[1] + '"]'); if (pre) pre.checked = true; }
  function tk() { return document.querySelector('input[name=tk]:checked'); }
  function pay() { return document.querySelector('input[name=pay]:checked').value; }
  function isTeam() { return tk().value === 'team'; }
  function n() { return isTeam() ? 1 : qty; }
  function total() { return n() * +tk().getAttribute('data-price'); }
  function money(v) { return '£' + v.toLocaleString('en-GB'); }
  function update() {
    $('qty-field').hidden = isTeam(); $('qty').textContent = qty;
    $('sum-line').textContent = n() + ' × ' + tk().getAttribute('data-label') + (isTeam() ? ' (five people)' : '');
    $('sum-total').textContent = money(total());
  }
  [].forEach.call(document.querySelectorAll('input[name=tk]'), function (r) { r.addEventListener('change', update); });
  $('q-minus').addEventListener('click', function () { qty = Math.max(1, qty - 1); update(); });
  $('q-plus').addEventListener('click', function () { qty = Math.min(4, qty + 1); update(); });
  [].forEach.call(document.querySelectorAll('input[name=pay]'), function (r) { r.addEventListener('change', function () { $('po-field').hidden = pay() !== 'invoice'; }); });
  update();

  function show(i) {
    panes.forEach(function (p, k) { p.hidden = k !== i; }); $('done').hidden = true;
    steps.forEach(function (li, k) { if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('past', k < i); });
    form.scrollIntoView({ block: 'start' });
    var f = panes[i].querySelector('input:not([type=radio]), select, button'); if (f) f.focus({ preventScroll: true });
  }
  $('next1').addEventListener('click', function () { $('others-hint').hidden = n() < 2 && !isTeam(); show(1); });
  $('back2').addEventListener('click', function () { show(0); });
  $('next2').addEventListener('click', function () {
    var nm = $('r-name'), em = $('r-email'), org = $('r-org');
    var needOrg = tk().value === 'public' || isTeam() || pay() === 'invoice';
    var checks = [[nm, S.err('r-name-err', nm.value.trim() ? '' : 'Please add your full name, as it should appear on your badge.', nm)],
      [em, S.err('r-email-err', S.EMAIL.test(em.value.trim()) ? '' : 'Please add an email for your ticket.', em)],
      [org, S.err('r-org-err', !needOrg || org.value.trim() ? '' : 'Please add your organisation (needed for this ticket or an invoice).', org)]];
    var bad = checks.filter(function (c) { return !c[1]; });
    if (bad.length) { bad[0][0].focus(); return; }
    var rows = [['Tickets', n() + ' × ' + tk().getAttribute('data-label') + (isTeam() ? ' (five people)' : '')], ['Name', nm.value.trim()], ['Email', em.value.trim()]];
    if (org.value.trim()) rows.push(['Organisation', org.value.trim() + ($('r-role').value.trim() ? ', ' + $('r-role').value.trim() : '')]);
    rows.push(['Lunch', $('r-diet').value]);
    rows.push(['Payment', pay() === 'invoice' ? 'Invoice' + ($('r-po').value.trim() ? ', PO ' + $('r-po').value.trim() : '') : 'Card']);
    if ($('r-access').value.trim()) rows.push(['Access and notes', $('r-access').value.trim()]);
    rows.push(['Total', money(total()) + ' including VAT']);
    var dl = $('review'); dl.textContent = '';
    rows.forEach(function (r) { var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1]; d.appendChild(t); d.appendChild(v); dl.appendChild(d); });
    $('pay-note').textContent = pay() === 'invoice' ? 'In a real registration, the invoice would be emailed within two working days. This sample sends nothing.' : 'In a real registration, card payment would come next. This sample takes no payment.';
    show(2);
  });
  $('back3').addEventListener('click', function () { show(1); });
  $('confirm').addEventListener('click', function () {
    var t = $('r-terms');
    if (!S.err('r-terms-err', t.checked ? '' : 'Please accept the ticket terms and the code of conduct.', t)) { t.focus(); return; }
    panes.forEach(function (p) { p.hidden = true; });
    steps.forEach(function (li) { li.removeAttribute('aria-current'); li.classList.add('past'); });
    $('ref').textContent = 'S27-' + String(1000 + Math.floor(Math.random() * 9000));
    $('done-sum').textContent = n() + ' × ' + tk().getAttribute('data-label') + ' for ' + $('r-name').value.trim() + ', ' + money(total()) + '.';
    $('done-pay').textContent = pay() === 'invoice' ? 'A real registration would email the invoice within two working days, payable in 30 days.' : 'A real registration would take card payment and email a receipt straight away.';
    var d = $('done'); d.hidden = false; d.scrollIntoView({ block: 'start' }); d.focus({ preventScroll: true });
  });
})();
