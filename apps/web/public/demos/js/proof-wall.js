// Proof wall: short praise in large type, one quote at a time. Scrolling moves the column of quotes past a
// reading line in the middle; the quote on the line is full strength and the rest fade back, and a rail shows
// where you are. The buy button stays pinned at the top, so the decision is always one tap away. Names, roles
// and quotes are our own placeholders. Nothing moves until you scroll (or press a dot on the rail).
(function () {
  var QUOTES = [
    ['Lorem made the dullest corner of my desk the one I look at most.', 'Ada Moreno', 'Type designer at Lorem Foundry'],
    ['I bought it for the look and kept it for the care in every detail.', 'Felix Okafor', 'Founder of Ipsum Studio'],
    ['Quiet, exact and somehow warm. Rare in anything I own.', 'Mina Laurent', 'Product lead at Dolor Labs'],
    ['It does one thing and does it beautifully.', 'Jonas Berg', 'Creator of Sit Amet'],
    ['People ask about it every time they visit.', 'Priya Nair', 'Architect at Consectetur'],
    ['The first thing I show anyone who cares about craft.', 'Theo Grant', 'Designer engineer at Adipiscing'],
    ['Worth more than it costs, and it costs very little.', 'Lena Vos', 'Editor of Elit Journal'],
  ];
  var track = document.getElementById('track'), rail = document.getElementById('rail'), count = document.getElementById('count');
  var HUES = [12, 160, 220, 40, 300, 190, 95], GAP = 0;
  count.textContent = QUOTES.length + ' notes from makers, designers and editors';
  var items = QUOTES.map(function (q, i) {
    var el = document.createElement('figure'); el.className = 'q';
    var initials = q[1].split(' ').map(function (w) { return w[0]; }).join('');
    el.innerHTML = '<blockquote></blockquote><figcaption class="who"><span class="av"></span><span><b></b><span></span></span></figcaption>';
    el.querySelector('blockquote').textContent = '\u201c' + q[0] + '\u201d';
    var av = el.querySelector('.av'); av.textContent = initials; av.style.background = 'hsl(' + HUES[i % HUES.length] + ' 38% 42%)';
    el.querySelector('b').textContent = q[1]; el.querySelector('.who > span:last-child > span').textContent = q[2];
    track.appendChild(el);
    var dot = document.createElement('button'); dot.type = 'button'; dot.setAttribute('aria-label', 'Quote ' + (i + 1) + ' of ' + QUOTES.length);
    dot.addEventListener('click', function () { sc.target = i; sc.last = performance.now(); });
    rail.appendChild(dot);
    return el;
  });
  // one quote per step of scroll
  var sc = DEMO.vscroll({ max: QUOTES.length - 1, wheel: .00028, touch: .0011, ease: .09 });
  function layout() {
    GAP = Math.max(170, Math.min(innerHeight * .34, 280));
  }
  var lastCur = null, current = -1;
  function frame() {
    var cur = sc.cur;
    if (lastCur === null || Math.abs(cur - lastCur) > .0004) {
      lastCur = cur;
      track.style.transform = 'translateY(' + (-cur * GAP) + 'px)';
      items.forEach(function (el, i) {
        var d = i - cur, a = Math.abs(d);
        var h = el.offsetHeight;
        el.style.top = (i * GAP - h / 2) + 'px';
        el.style.opacity = String(Math.max(.12, 1 - a * .72));
        el.style.transform = 'scale(' + (1 - Math.min(a, 1.5) * .1) + ')';
        el.style.filter = a > .55 ? 'blur(' + Math.min(2.2, (a - .55) * 2.4) + 'px)' : 'none';
      });
      var n = Math.round(cur);
      if (n !== current) {
        current = n;
        [].forEach.call(rail.children, function (b, j) { b.setAttribute('aria-current', j === n ? 'true' : 'false'); });
      }
    }
    requestAnimationFrame(frame);
  }
  layout(); addEventListener('resize', function () { layout(); lastCur = null; });
  DEMO.fonts().then(function () { lastCur = null; });
  requestAnimationFrame(frame);
})();
