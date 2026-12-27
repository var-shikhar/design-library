// Home page booking: a quick picker for guests, day and time. The rest (details, a summary and the confirmation)
// is on book.html, which this hands the choice to in its address. A sample: nothing is sent.
(function () {
  var S = window.SORREL, $ = function (id) { return document.getElementById(id); };
  var go = $('toDetails'); if (!go) return;
  var out = $('guests'), sum = $('summary'), date = $('date'), times = $('times'), guests = 2;
  date.min = S.iso(new Date());
  function time() { var t = document.querySelector('#times input:checked'); return t ? t.value : ''; }
  function update() {
    var s = S.slots(date.value);
    sum.textContent = s.open ? 'A table for ' + guests + (date.value ? ' on ' + S.nice(date.value) : '') + (time() ? ' at ' + time() : '') + '.' : 'We\'re closed on Mondays. Pick another night?';
  }
  function setG(n) { guests = Math.max(1, Math.min(8, n)); out.textContent = guests; update(); }
  $('gMinus').addEventListener('click', function () { setG(guests - 1); });
  $('gPlus').addEventListener('click', function () { setG(guests + 1); });
  date.addEventListener('change', function () { S.drawTimes(times, date.value, time()); S.err('date-err', '', date); update(); });
  times.addEventListener('change', update);
  S.drawTimes(times, '', '19:30'); update();
  go.addEventListener('click', function () {
    if (!date.value) { S.err('date-err', 'Please pick a date.', date); date.focus(); return; }
    if (!S.slots(date.value).open) { S.err('date-err', 'We are closed on Mondays; pick another day.', date); date.focus(); return; }
    location.href = 'book.html?g=' + guests + '&d=' + encodeURIComponent(date.value) + '&t=' + encodeURIComponent(time());
  });
})();
