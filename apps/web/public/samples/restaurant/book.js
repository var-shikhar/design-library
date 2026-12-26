// Booking: a plain form. The summary line repeats the choice as you make it. This is a sample: nothing is sent.
(function () {
  var form = document.getElementById('form'), out = document.getElementById('guests'), sum = document.getElementById('summary');
  var date = document.getElementById('date'), name = document.getElementById('name'), done = document.getElementById('done');
  var guests = 2;
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var today = new Date(); date.min = iso(today);
  function nice(v) { if (!v) return ''; var d = new Date(v + 'T12:00:00'); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function update() {
    var t = form.querySelector('input[name=time]:checked');
    var s = 'A table for ' + guests + (date.value ? ' on ' + nice(date.value) : '') + (t ? ' at ' + t.value : '') + '.';
    if (date.value && new Date(date.value + 'T12:00:00').getDay() === 1) s = 'We\'re closed on Mondays. Pick another night?';
    sum.textContent = s;
  }
  function setG(n) { guests = Math.max(1, Math.min(8, n)); out.textContent = guests; update(); }
  document.getElementById('gMinus').addEventListener('click', function () { setG(guests - 1); });
  document.getElementById('gPlus').addEventListener('click', function () { setG(guests + 1); });
  form.addEventListener('change', update); form.addEventListener('input', update);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!date.value) { done.hidden = false; done.textContent = 'Please pick a date.'; date.focus(); return; }
    if (!name.value.trim()) { done.hidden = false; done.textContent = 'Please add a name for the booking.'; name.focus(); return; }
    done.hidden = false;
    done.textContent = 'Thank you, ' + name.value.trim() + '. This is a sample site, so nothing was sent; a real booking would be confirmed by email.';
  });
  update();
})();
