// Fennick Corner shop (sample): the bag and a three-step checkout (bag, delivery and details, check) ending in a
// confirmation. The finder and the bean list add to it through window.FennickBag. The bag lives only on this page:
// nothing is stored, no payment is taken and nothing is sent.
window.FennickBag = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var lines = [], POST = 3.5, FREE = 30, SUBS = { 'Fennick Blend, every two weeks': true };
  var steps = [].slice.call(document.querySelectorAll('#co-steps li')), panes = [$('co-1'), $('co-2'), $('co-3')];
  function money(v) { return '£' + v.toFixed(2); }
  function ship() { return document.querySelector('input[name=ship]:checked').value; }
  function sub() { return lines.reduce(function (s, l) { return s + l.p * l.q; }, 0); }
  function postage() { return ship() === 'post' && sub() > 0 && sub() < FREE ? POST : 0; }
  function err(id, msg, field) { $(id).textContent = msg || ''; if (field) { if (msg) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid'); } return !msg; }

  function totals() {
    $('co-sub').textContent = money(sub());
    $('co-ship').textContent = ship() === 'collect' ? 'Collect, free' : (postage() ? money(POST) : 'Post, free');
    $('co-tot').textContent = money(sub() + postage());
  }
  function draw() {
    var ul = $('co-lines'); ul.textContent = '';
    $('co-empty').hidden = lines.length > 0;
    lines.forEach(function (l, i) {
      var li = document.createElement('li');
      var name = document.createElement('span'); name.className = 'co-name'; name.textContent = l.n; var sm = document.createElement('small'); sm.textContent = l.size + ' · ' + money(l.p) + (l.sub ? ' each delivery, 10% off' : ' each'); name.appendChild(sm);
      var q = document.createElement('span'); q.className = 'co-qty'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', 'Quantity of ' + l.n);
      var minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'One fewer ' + l.n);
      var out = document.createElement('output'); out.textContent = l.q;
      var plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'One more ' + l.n);
      minus.addEventListener('click', function () { l.q--; if (l.q < 1) lines.splice(i, 1); draw(); });
      plus.addEventListener('click', function () { l.q = Math.min(9, l.q + 1); draw(); });
      q.appendChild(minus); q.appendChild(out); q.appendChild(plus);
      var pr = document.createElement('span'); pr.className = 'price'; pr.textContent = money(l.p * l.q);
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'co-rm'; rm.textContent = 'Remove'; rm.setAttribute('aria-label', 'Remove ' + l.n);
      rm.addEventListener('click', function () { lines.splice(i, 1); draw(); });
      li.appendChild(name); li.appendChild(q); li.appendChild(pr); li.appendChild(rm); ul.appendChild(li);
    });
    totals();
  }
  function add(n, size, p, isSub) {
    var key = n + '|' + size;
    var l = lines.filter(function (x) { return x.key === key; })[0];
    if (l) l.q = Math.min(9, l.q + 1); else lines.push({ key: key, n: n, size: size, p: p, q: 1, sub: !!isSub });
    show(0, true); draw(); err('co1-err', '');
  }
  function show(i, quiet) {
    panes.forEach(function (p, k) { p.hidden = k !== i; });
    $('co-done').hidden = true;
    steps.forEach(function (li, k) { if (k === i) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('past', k < i); });
    if (!quiet) { $('checkout').scrollIntoView({ block: 'start' }); var f = panes[i].querySelector('input, select, button'); if (f) f.focus({ preventScroll: true }); }
  }
  [].forEach.call(document.querySelectorAll('input[name=ship]'), function (r) { r.addEventListener('change', totals); });
  var subBtn = $('sub-add');
  if (subBtn) subBtn.addEventListener('click', function () { add('Fennick Blend, every two weeks', '250 g', 7.65, true); subBtn.textContent = 'Added to your bag ✓'; });

  $('co-next1').addEventListener('click', function () {
    if (!lines.length) { err('co1-err', 'Your bag is empty: add a coffee first.'); return; }
    $('co-addr').hidden = ship() !== 'post'; show(1);
  });
  $('co-back2').addEventListener('click', function () { show(0); });
  $('co-next2').addEventListener('click', function () {
    var post = ship() === 'post', f = {};
    ['co-name', 'co-email', 'co-a1', 'co-town', 'co-pc', 'co-terms'].forEach(function (id) { f[id] = $(id); });
    var checks = [
      ['co-name', f['co-name'].value.trim() ? '' : 'Please add your name.'],
      ['co-email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f['co-email'].value.trim()) ? '' : 'Please add an email for the receipt.'],
      ['co-a1', !post || f['co-a1'].value.trim() ? '' : 'Please add the first line of your address.'],
      ['co-town', !post || f['co-town'].value.trim() ? '' : 'Please add a town or city.'],
      ['co-pc', !post || /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/.test(f['co-pc'].value.trim()) ? '' : 'Please add a UK postcode, like N1 7GU.'],
      ['co-terms', f['co-terms'].checked ? '' : 'Please confirm you have read the terms.']
    ];
    var bad = checks.filter(function (c) { return !err(c[0] + '-err', c[1], f[c[0]]); });
    if (bad.length) { f[bad[0][0]].focus(); return; }
    var rows = [['Coffee', lines.map(function (l) { return l.q + ' × ' + l.n + ' (' + l.size + ')'; }).join(', ')], ['Grind', $('co-grind').value],
      ['Delivery', post ? 'Post to ' + f['co-a1'].value.trim() + ', ' + f['co-town'].value.trim() + ' ' + f['co-pc'].value.trim().toUpperCase() : 'Collect from the café, from Tuesday 10:00'],
      ['Name', f['co-name'].value.trim()], ['Email', f['co-email'].value.trim()], ['Total', money(sub() + postage())]];
    var dl = $('co-review'); dl.textContent = '';
    rows.forEach(function (r) { var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1]; d.appendChild(t); d.appendChild(v); dl.appendChild(d); });
    show(2);
  });
  $('co-back3').addEventListener('click', function () { show(1); });
  $('co-place').addEventListener('click', function () {
    panes.forEach(function (p) { p.hidden = true; });
    steps.forEach(function (li) { li.removeAttribute('aria-current'); li.classList.add('past'); });
    $('co-ref').textContent = 'FC-' + String(10000 + Math.floor(Math.random() * 90000));
    $('co-done-sum').textContent = 'For ' + $('co-name').value.trim().split(' ')[0] + ': ' + lines.map(function (l) { return l.q + ' × ' + l.n; }).join(', ') + ', ' + money(sub() + postage()) + ' in all.';
    $('co-next-ship').textContent = ship() === 'post' ? 'We would roast on Monday and post it on Tuesday, with a tracking link.' : 'We would roast on Monday; collect it from the counter from Tuesday 10:00.';
    var d = $('co-done'); d.hidden = false; d.scrollIntoView({ block: 'start' }); d.focus({ preventScroll: true });
  });
  draw();
  return { add: add };
})();
