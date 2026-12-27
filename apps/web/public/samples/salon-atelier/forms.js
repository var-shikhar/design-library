// Oriel (sample): the message form on Visit and the gift-voucher form. Both check what they need, say what is
// missing next to the field, then show what a real salon would do next. Nothing is sent, charged or stored.
(function () {
  function $(id) { return document.getElementById(id); }
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function mark(boxId, ok, msg) {
    var box = $(boxId); if (!box) return ok;
    var inp = box.querySelector('input,textarea,select');
    box.classList.toggle('bad', !ok);
    box.querySelector('.err').textContent = ok ? '' : msg;
    if (inp) inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
    return ok;
  }
  function firstBad(ids) { for (var i = 0; i < ids.length; i++) { var b = $(ids[i]); if (b && b.classList.contains('bad') && !b.hidden) return b.querySelector('input,textarea,select'); } return null; }

  // ---------- Visit: send us a message ----------
  var cSend = $('cSend');
  if (cSend) cSend.addEventListener('click', function () {
    var name = $('cName').value.trim(), reply = $('cReply').value.trim(), msg = $('cMsg').value.trim();
    var replyOk = EMAIL.test(reply) || reply.replace(/\D/g, '').length >= 10;
    mark('cfName', name.length > 1, 'Add your name.');
    mark('cfReply', replyOk, 'Add an email address or a mobile number.');
    mark('cfMsg', msg.length >= 10, 'Write a few words so we can help.');
    var bad = firstBad(['cfName', 'cfReply', 'cfMsg']);
    var done = $('cDone');
    if (bad) { done.classList.remove('show'); bad.focus(); return; }
    $('cDoneText').textContent = 'In a real salon, a stylist would reply to ' + reply + ' within one working day about \u201c' + $('cTopic').value.toLowerCase() + '\u201d. This is a sample site, so your message was not sent or kept.';
    done.classList.add('show'); done.focus();
  });

  // ---------- Gift vouchers ----------
  var go = $('vGo'); if (!go) return;
  var KINDS = [
    { id: 'a25', label: '\u00a325', val: 25 }, { id: 'a50', label: '\u00a350', val: 50 }, { id: 'a75', label: '\u00a375', val: 75 },
    { id: 'a100', label: '\u00a3100', val: 100 }, { id: 'own', label: 'Your amount', val: null },
    { id: 's-cut', label: 'Cut and finish', val: 68, svc: 'Cut and finish with a senior' },
    { id: 's-blow', label: 'Blow-dry and scalp ritual', val: 70, svc: 'Wash, blow-dry and scalp ritual with a senior' },
    { id: 's-bal', label: 'Balayage', val: 165, svc: 'Hand-painted balayage with a senior' }
  ];
  var CARDS = [{ id: 'oat', label: 'Oat' }, { id: 'mulberry', label: 'Mulberry' }, { id: 'espresso', label: 'Espresso' }];
  var SENDS = [{ id: 'email', label: 'By email, free' }, { id: 'post', label: 'Printed card by post, \u00a32' }];
  var st = { kind: 'a50', card: 'oat', send: 'email' };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function radios(el, items, cur, pick) {
    el.innerHTML = '';
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', it.id === cur ? 'true' : 'false'); b.tabIndex = it.id === cur ? 0 : -1; b.textContent = it.label;
      if (it.swatch) { var sw = document.createElement('i'); sw.className = 'swatch-dot sw-' + it.id; b.insertBefore(sw, b.firstChild); }
      b.addEventListener('click', function () { pick(it.id); radios(el, items, it.id, pick); el.querySelector('[aria-checked="true"]').focus(); });
      b.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault();
        var i = items.findIndex(function (x) { return x.id === cur; }); var n = items[(i + step + items.length) % items.length];
        pick(n.id); radios(el, items, n.id, pick); el.querySelector('[aria-checked="true"]').focus();
      });
      el.appendChild(b);
    });
  }
  var when = $('vWhen'), today = new Date(); today.setHours(0, 0, 0, 0);
  for (var i = 0; i <= 30; i++) {
    var d = new Date(today); d.setDate(today.getDate() + i);
    var op = document.createElement('option'); op.value = String(i);
    op.textContent = (i === 0 ? 'Today, ' : i === 1 ? 'Tomorrow, ' : '') + DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()];
    when.appendChild(op);
  }
  function kind() { return KINDS.filter(function (k) { return k.id === st.kind; })[0]; }
  function amount() { var k = kind(); if (k.val !== null) return k.val; var v = parseInt($('vAmount').value.replace(/\D/g, ''), 10); return v >= 20 && v <= 300 ? v : null; }
  function refresh() {
    var k = kind(), a = amount();
    $('fCustom').hidden = k.val !== null;
    var post = st.send === 'post';
    $('fAddr').hidden = !post; $('fToEmail').hidden = post;
    $('fWhen').querySelector('label').textContent = post ? 'Post it on' : 'Send it on';
    $('vPreview').setAttribute('data-card', st.card);
    $('pVal').textContent = k.svc ? k.label : (a ? '\u00a3' + a : '\u00a3\u2014');
    var to = $('vTo').value.trim();
    $('pFor').textContent = to ? 'For ' + to : 'For someone lovely';
    $('pMsg').textContent = $('vMsg').value.trim();
    $('vLeft').textContent = String(140 - $('vMsg').value.length);
    $('sKind').textContent = k.svc ? k.svc : (a ? '\u00a3' + a + ' to spend' : 'Choose an amount');
    $('sTo').textContent = to || '\u2014';
    $('sSend').textContent = (post ? 'By post, from ' : 'By email, ') + when.options[when.selectedIndex].textContent.replace(/^(Today|Tomorrow), /, '');
    $('sTotal').textContent = a ? '\u00a3' + (a + (post ? 2 : 0)) : '\u2014';
  }
  radios($('vKind'), KINDS, st.kind, function (id) { st.kind = id; refresh(); });
  radios($('vCard'), CARDS.map(function (c) { return { id: c.id, label: c.label, swatch: true }; }), st.card, function (id) { st.card = id; refresh(); });
  radios($('vSend'), SENDS, st.send, function (id) { st.send = id; refresh(); });
  ['vAmount', 'vTo', 'vMsg', 'vWhen'].forEach(function (id) { $(id).addEventListener('input', refresh); $(id).addEventListener('change', refresh); });

  go.addEventListener('click', function () {
    var k = kind(), post = st.send === 'post';
    if (k.val === null) mark('fCustom', amount() !== null, 'Choose an amount from \u00a320 to \u00a3300.'); else mark('fCustom', true, '');
    mark('fTo', $('vTo').value.trim().length > 1, 'Add the name to print on the voucher.');
    mark('fToEmail', post || EMAIL.test($('vToEmail').value.trim()), 'Add their email address.');
    mark('fAddr', !post || $('vAddr').value.trim().length > 10, 'Add the full postal address.');
    mark('fFrom', $('vFrom').value.trim().length > 1, 'Add your name.');
    mark('fEmail', EMAIL.test($('vEmail').value.trim()), 'Add your email for the receipt.');
    var bad = firstBad(['fCustom', 'fTo', 'fToEmail', 'fAddr', 'fFrom', 'fEmail']), done = $('vDone');
    if (bad) { done.classList.remove('show'); bad.focus(); return; }
    var dest = post ? 'post a printed card' : 'email it to ' + $('vToEmail').value.trim();
    $('vDoneText').textContent = 'In a real salon, the next step would be paying ' + $('sTotal').textContent + ' by card on a secure page; we would then ' + dest + ' on ' + when.options[when.selectedIndex].textContent.replace(/^(Today|Tomorrow), /, '') + ' and send your receipt to ' + $('vEmail').value.trim() + '. This is a sample site: there is no payment step, nothing was charged and nothing was sent.';
    done.classList.add('show'); done.focus();
  });
  $('vAgain').addEventListener('click', function () {
    ['vAmount', 'vTo', 'vMsg', 'vToEmail', 'vAddr'].forEach(function (id) { $(id).value = ''; });
    $('vDone').classList.remove('show'); refresh(); $('vTo').focus();
  });
  refresh();
})();
