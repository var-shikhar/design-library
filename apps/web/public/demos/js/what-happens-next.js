// What happens next: an architecture practice's "Start a project" section. Four numbered steps sit between
// hairlines beside the brief they explain, and every field in the brief is tagged with the step it feeds. Focus or
// change a field and its step lights up (numeral, a hairline that draws across, a "you are here" line); click a
// step and its field takes the focus. Sending marks step 01 done with a tick and moves the light to step 02.
// Our own code, layout and words; nothing moves until you do.
(function () {
  var steps = [].slice.call(document.querySelectorAll('.step'));
  var fields = [].slice.call(document.querySelectorAll('.f'));
  var segs = [].slice.call(document.querySelectorAll('#span i'));
  var form = document.getElementById('brief'), send = document.getElementById('send'), sendl = document.getElementById('sendl');
  var msg = document.getElementById('msg'), tbp = document.getElementById('tbp'), tbs = document.getElementById('tbs');
  var range = document.getElementById('bd'), out = document.getElementById('bo');
  var BANDS = ['Under £100k', '£100k – 250k', '£250k – 500k', '£500k – 1m', '£1m and over'];
  var NAMES = { 'New home': 'A new home', 'Extension': 'An extension', 'Interior': 'An interior', 'Something else': 'Something else' };
  var NOTE2 = steps[1].querySelector('.hn').textContent, MSG0 = msg.textContent;
  var active = -1, done = false;

  function setActive(i) {
    if (i === active) return;
    active = i;
    steps.forEach(function (s, k) { s.classList.toggle('on', k === i); s.querySelector('.sbtn').setAttribute('aria-current', k === i ? 'step' : 'false'); });
    fields.forEach(function (f) { f.classList.toggle('on', +f.dataset.s === i); });
    segs.forEach(function (g, k) { g.classList.toggle('on', k === i); g.classList.toggle('done', done && k === 0 && i !== 0); });
    tbs.textContent = (i + 1) + ' of 4';
  }
  setActive(0);

  // a field lights the step it feeds
  fields.forEach(function (f) {
    var s = +f.dataset.s;
    f.addEventListener('focusin', function () { setActive(s); });
    f.addEventListener('pointerdown', function () { setActive(s); });
    f.addEventListener('input', function () { setActive(s); });
  });
  // a step hands the focus to its field
  steps.forEach(function (st, i) {
    st.querySelector('.sbtn').addEventListener('click', function () {
      setActive(i);
      var f = fields.filter(function (x) { return +x.dataset.s === i; })[0];
      var el = f.querySelector('[aria-checked=true]') || f.querySelector('input,.chip');
      if (el) { el.focus({ preventScroll: true }); if (innerWidth < 900) f.scrollIntoView({ block: 'center', behavior: DEMO.reduce ? 'auto' : 'smooth' }); }
    });
  });

  // chip groups behave like radio buttons (click, or arrow keys inside the group)
  [].forEach.call(document.querySelectorAll('.chips'), function (g) {
    var chips = [].slice.call(g.querySelectorAll('.chip'));
    function pick(c) {
      chips.forEach(function (x) { x.setAttribute('aria-checked', x === c ? 'true' : 'false'); x.tabIndex = x === c ? 0 : -1; });
      if (g.dataset.name === 'type') tbp.textContent = NAMES[c.textContent] || c.textContent;
    }
    chips.forEach(function (c, k) {
      c.tabIndex = k === 0 ? 0 : -1;
      c.addEventListener('click', function () { pick(c); });
      c.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return; e.preventDefault();
        var n = chips[(k + d + chips.length) % chips.length]; pick(n); n.focus();
      });
    });
  });

  function band() { out.textContent = BANDS[+range.value]; range.setAttribute('aria-valuetext', BANDS[+range.value]); }
  range.addEventListener('input', band);

  // sending marks step 01 done and moves the light to step 02 (demo: nothing leaves the page)
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (done) return;
    done = true;
    steps[0].classList.add('done');
    steps[1].querySelector('.hn').textContent = 'We will call within two working days to book the walk.';
    active = -1; setActive(1);
    send.disabled = true; sendl.textContent = 'Sent: see step 02';
    msg.innerHTML = 'Demo only, nothing was sent. In real life step 01 would now be done. ';
    var again = document.createElement('button'); again.type = 'button'; again.textContent = 'Start again';
    again.addEventListener('click', reset); msg.appendChild(again);
  });
  function reset() {
    done = false; steps[0].classList.remove('done');
    steps[1].querySelector('.hn').textContent = NOTE2;
    send.disabled = false; sendl.textContent = 'Request a call'; msg.textContent = MSG0;
    active = -1; setActive(0); send.focus();
  }
})();
