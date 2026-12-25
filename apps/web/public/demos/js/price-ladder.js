// Price ladder: four plans in calm columns split by hairlines, no boxes. Each plan lists only what it adds to the
// one before ("Everything in Lorem, plus"), so the eye reads the step up, not a wall of ticks. Tell it how many
// people will use it and it answers at once: prices roll like an odometer, the monthly total appears, and the plan
// that fits that team is lifted while the others step back. Plans, prices and features are placeholders.
// Nothing moves until you use the slider or the switch.
(function () {
  var PLANS = [
    { name: 'Free', price: 0, max: 3, line: 'For trying it out', feats: ['Up to 3 people', '2 projects', 'Lorem history for 30 days', 'Community help'] },
    { name: 'Lorem', price: 9, max: 20, line: 'Everything in Free, plus', feats: ['Up to 20 people', 'Unlimited projects', 'Full history', 'Guest access'] },
    { name: 'Ipsum', price: 16, max: 120, line: 'Everything in Lorem, plus', feats: ['Up to 120 people', 'Private spaces', 'Dolor insights', 'Admin roles', 'Priority help'] },
    { name: 'Dolor', price: null, max: Infinity, line: 'Everything in Ipsum, plus', feats: ['Any team size', 'Single sign-on', 'Audit trail', 'Custom terms', 'A named contact'] },
  ];
  var plansEl = document.getElementById('plans'), seats = document.getElementById('seats'), out = document.getElementById('seatsOut'), yearly = document.getElementById('yearly');
  // a rolling number: one column of digits per place
  function roller(el) {
    var cols = [];
    return function set(text) {
      while (cols.length < text.length) { var d = document.createElement('span'); d.className = 'd'; var s = document.createElement('span'); s.innerHTML = '0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9<br>$<br>,'; d.appendChild(s); el.appendChild(d); cols.push(s); }
      while (cols.length > text.length) { el.removeChild(cols.pop().parentNode); }
      for (var i = 0; i < text.length; i++) {
        var ch = text[i], idx = ch === '$' ? 10 : ch === ',' ? 11 : +ch;
        cols[i].style.transform = 'translateY(' + (-idx * 30) + 'px)';
      }
    };
  }
  var rows = PLANS.map(function (p, i) {
    var el = document.createElement('article'); el.className = 'plan';
    el.innerHTML = '<h2></h2><p class="price"></p><p class="total"></p><hr><ul></ul><div class="go"><button class="cta" type="button"></button></div>';
    el.querySelector('h2').textContent = p.name;
    var tag = document.createElement('small'); tag.textContent = 'Fits your team'; el.querySelector('h2').appendChild(tag);
    var ul = el.querySelector('ul');
    var plus = document.createElement('li'); plus.className = 'plus'; plus.textContent = p.line; ul.appendChild(plus);
    p.feats.forEach(function (f) { var li = document.createElement('li'); li.textContent = f; ul.appendChild(li); });
    el.querySelector('.cta').textContent = p.price === null ? 'Talk to us' : p.price === 0 ? 'Start free' : 'Choose ' + p.name;
    var pr = el.querySelector('.price'), set = null;
    if (p.price === null) pr.innerHTML = '<span class="n" style="overflow:visible">Custom</span>';
    else { var n = document.createElement('span'); n.className = 'n'; pr.appendChild(n); pr.appendChild(document.createTextNode(p.price ? ' per person / month' : '')); set = roller(n); }
    plansEl.appendChild(el);
    return { el: el, p: p, set: set, total: el.querySelector('.total') };
  });
  function fmt(n) { return '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function update() {
    var n = +seats.value, yr = yearly.getAttribute('aria-checked') === 'true';
    out.textContent = n + (n === 1 ? ' person' : ' people');
    var fit = PLANS.findIndex(function (p) { return n <= p.max; });
    rows.forEach(function (r, i) {
      var each = r.p.price === null ? null : r.p.price * (yr ? 1 : 1.25);
      if (r.set) r.set(fmt(each));
      r.total.textContent = each === null ? (i === fit ? 'Priced for ' + n + ' people on a call' : '') : each === 0 ? (n <= r.p.max ? 'Free for ' + n : 'Up to ' + r.p.max + ' people') : n <= r.p.max ? fmt(each * n) + ' a month for ' + n + (yr ? ', billed yearly' : '') : 'Up to ' + r.p.max + ' people';
      r.el.classList.toggle('fit', i === fit);
      r.el.classList.toggle('dim', i !== fit);
    });
  }
  seats.addEventListener('input', update);
  yearly.addEventListener('click', function () { yearly.setAttribute('aria-checked', yearly.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); update(); });
  // first paint without the roll animation
  document.body.classList.add('still'); update();
  requestAnimationFrame(function () { document.body.classList.remove('still'); });
})();
