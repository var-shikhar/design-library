// Elastic scroll: a column of project cards stretches and leans with the speed of your scroll, each card a moment
// behind the one before, and they all snap back with a spring when you stop. Our own code with our own smooth scroll.
(function () {
  var col = document.getElementById('col');
  var P = [['Playful', 'Collective', '#ece8df'], ['Forner', 'Studio', '#e3ddd1'], ['Lorem', 'Ipsum', '#ece8df'], ['Dolor', 'Sit Amet', '#e3ddd1'], ['Tempor', 'Labore', '#ece8df'], ['Magna', 'Aliqua', '#e3ddd1'], ['Veniam', 'Nostrud', '#ece8df']];
  var cards = P.map(function (p, i) {
    var el = document.createElement('article'); el.className = 'card'; el.style.background = p[2];
    el.innerHTML = '<span class="no">' + (i + 1) + '</span><div class="ph" style="--h:' + (i * 47 % 360) + '"><i></i><b></b></div><h2>' + p[0] + '<br><em>' + p[1] + '</em></h2><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt.</p>';
    col.appendChild(el); return { el: el, k: 0, kv: 0 };
  });
  var sc = null;
  function setup() { var h = col.scrollHeight - innerHeight * .7; if (!sc) sc = DEMO.vscroll({ max: Math.max(400, h), speed: .05, wheel: .0004 }); else sc.max = Math.max(400, h); }
  function frame() {
    var v = sc.v;
    col.style.transform = 'translateY(' + (-sc.cur + innerHeight * .16) + 'px)';
    cards.forEach(function (c, i) {
      // each card chases the scroll speed through a spring, a little later than the one above it
      var target = Math.max(-1, Math.min(1, v / 26));
      c.kv += (target - c.k) * (.16 - i * .008); c.kv *= .78; c.k += c.kv;
      var k = c.k;
      c.el.style.transform = 'skewY(' + (k * 7).toFixed(2) + 'deg) scaleY(' + (1 + Math.abs(k) * .18).toFixed(3) + ') scaleX(' + (1 - Math.abs(k) * .05).toFixed(3) + ')';
    });
    requestAnimationFrame(frame);
  }
  addEventListener('resize', setup); setup(); requestAnimationFrame(frame);
})();
