// Elastic scroll: a column of project cards stretches and leans with the speed of your scroll, each card a moment
// behind the one before, and they all snap back with a spring when you stop. Our own code with our own smooth scroll.
// The look: warm paper cards with layered shadows on a dark, softly lit field with grain; each card has its own CSS-drawn
// artwork, an index, a discipline and year, and a counter and progress line show where you are in the list.
(function () {
  var col = document.getElementById('col'), now = document.getElementById('now'), tot = document.getElementById('tot'), bar = document.getElementById('bar');
  // title, italic line, discipline, year, art, paper, ink, deep, soft, three art colours
  var P = [
    ['Playful', 'Collective', 'Brand identity', '2027', 'sun', '#efe8dc', '#16130f', '#8a4b2a', '#6f665a', '#2b2432', '#ffb86b', '#5a3a4a'],
    ['Forner', 'Studio', 'Spatial design', '2027', 'arch', '#e6ded0', '#17140f', '#5d6b4a', '#6d6557', '#c9b79b', '#a8553a', '#7a3826'],
    ['Lorem', 'Ipsum', 'Digital product', '2026', 'orbit', '#ece6dc', '#121212', '#3a4bb0', '#686258', '#151a3a', '#9fb3ff', '#3346c8'],
    ['Dolor', 'Sit Amet', 'Editorial', '2026', 'stack', '#e9e2d6', '#18130e', '#9b3b2d', '#6e665a', '#d8cbb4', '#c4492f', '#2f3a34'],
    ['Tempor', 'Labore', 'Motion system', '2026', 'grid', '#e4e3dc', '#111312', '#2e6b5a', '#646860', '#1c2b27', '#e0a060', '#58b39a'],
    ['Magna', 'Aliqua', 'Packaging', '2025', 'wave', '#efe4d8', '#1a120d', '#a04a26', '#6f6256', '#f0c9a0', '#d9643a', '#7b2f22'],
    ['Veniam', 'Nostrud', 'Art direction', '2025', 'bloom', '#e7e0d8', '#151214', '#7a3f6a', '#6a6260', '#2a1f2b', '#e58fb0', '#9a5cc7'],
  ];
  function two(n) { return (n < 10 ? '0' : '') + n; }
  tot.textContent = two(P.length);
  var cards = P.map(function (p, i) {
    var el = document.createElement('article'); el.className = 'card';
    el.style.cssText = '--paper:' + p[5] + ';--ink:' + p[6] + ';--deep:' + p[7] + ';--soft:' + p[8] + ';--a1:' + p[9] + ';--a2:' + p[10] + ';--a3:' + p[11];
    el.innerHTML = '<div class="meta"><b>' + two(i + 1) + '<sup>/' + two(P.length) + '</sup></b><span>' + p[2] + '</span></div>' +
      '<div class="ph ' + p[4] + '"><div class="in"><i></i><s></s><u></u></div><em>Case ' + two(i + 1) + '</em></div>' +
      '<h2>' + p[0] + '<em>' + p[1] + '</em></h2>' +
      '<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.</p>' +
      '<div class="foot"><span>' + p[3] + ' · Lorem client</span><span>View case →</span></div>';
    col.appendChild(el); return { el: el, art: el.querySelector('.in'), k: 0, kv: 0 };
  });
  var sc = null, damp = DEMO.reduce ? .3 : 1, lastIdx = -1;
  function setup() { var h = col.scrollHeight - innerHeight * .7; if (!sc) sc = DEMO.vscroll({ max: Math.max(400, h), speed: .05, wheel: .0004 }); else sc.max = Math.max(400, h); }
  function frame() {
    var v = sc.v;
    col.style.transform = 'translateY(' + (-sc.cur + innerHeight * .16) + 'px)';
    cards.forEach(function (c, i) {
      // each card chases the scroll speed through a spring, a little later than the one above it
      var target = Math.max(-1, Math.min(1, v / 26));
      c.kv += (target - c.k) * (.16 - i * .008); c.kv *= .78; c.k += c.kv;
      var k = c.k * damp;
      c.el.style.transform = 'skewY(' + (k * 7).toFixed(2) + 'deg) scaleY(' + (1 + Math.abs(k) * .18).toFixed(3) + ') scaleX(' + (1 - Math.abs(k) * .05).toFixed(3) + ')';
      // the artwork lags inside its frame by the same spring, which adds depth to the stretch
      c.art.style.transform = 'translateY(' + (k * -14).toFixed(2) + 'px)';
    });
    // the counter shows the card nearest the middle of the screen; the line shows how far down the list you are
    var mid = sc.cur + innerHeight * .34, idx = 0;
    for (var i = 0; i < cards.length; i++) if (cards[i].el.offsetTop <= mid) idx = i;
    if (idx !== lastIdx) { now.textContent = two(idx + 1); lastIdx = idx; }
    bar.style.transform = 'scaleY(' + Math.max(0, Math.min(1, sc.cur / sc.max)).toFixed(4) + ')';
    requestAnimationFrame(frame);
  }
  addEventListener('resize', setup); setup(); requestAnimationFrame(frame);
})();
