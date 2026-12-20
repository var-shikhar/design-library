// grid-collage: our own code for this Premium demo.
(function () {
  gsap.registerPlugin(Flip);
  var arts = [
    'radial-gradient(70% 90% at 30% 40%,#f2c38b,#b8562a 45%,#2a120a)', 'linear-gradient(160deg,#1c2b6b,#6f8dff 60%,#e3e9ff)',
    'radial-gradient(circle at 60% 35%,#ffe9c9 0 12%,#3f6b5a 13% 60%,#13241e)', 'conic-gradient(from 200deg at 40% 60%,#ff6b9a,#ffd36b,#6bffd0,#6b8bff,#ff6b9a)',
    'linear-gradient(0deg,#141414 0 40%,#d9d2c3 40% 41%,#39342c 41%)', 'radial-gradient(90% 70% at 70% 80%,#d4ff3a,#3b5a00 55%,#0d1400)',
    'repeating-linear-gradient(90deg,#efe9df 0 2px,#cfc6b6 2px 9px)', 'radial-gradient(120% 80% at 50% 0%,#a9c5ff,#5a3aa8 50%,#120a2a)',
  ];
  var caps = ['Lorem', 'Ipsum', 'Dolor', 'Sit amet', 'Tempor', 'Magna', 'Aliqua', 'Veniam'];
  // A few hand-made layouts on a 12 by 8 grid: [column, row, width, height] for the title and each tile.
  var layouts = [
    [[1, 1, 5, 3], [6, 1, 4, 5], [10, 1, 3, 3], [1, 4, 3, 5], [4, 4, 2, 3], [10, 4, 3, 5], [4, 7, 2, 2], [6, 6, 2, 3], [8, 6, 2, 3]],
    [[7, 6, 6, 3], [1, 1, 3, 4], [4, 1, 5, 3], [9, 1, 4, 5], [1, 5, 4, 4], [4, 4, 3, 2], [5, 6, 2, 3], [7, 4, 2, 2], [9, 6, 0, 0]],
    [[1, 6, 5, 3], [1, 1, 4, 5], [5, 1, 3, 3], [8, 1, 5, 4], [5, 4, 3, 5], [8, 5, 2, 4], [10, 5, 3, 2], [10, 7, 3, 2], [6, 6, 0, 0]],
  ];
  var s = document.getElementById('s');
  var title = document.createElement('div'); title.className = 'tile title'; title.innerHTML = '<h1>Lorem<br><em>ipsum</em> archive</h1>'; s.appendChild(title);
  var tiles = arts.map(function (a, i) {
    var t = document.createElement('div'); t.className = 'tile';
    t.innerHTML = '<div class="art" style="--bg:' + a + '"></div><div class="grain"></div><div class="cap"><span>' + caps[i] + '</span><span>' + String(i + 1).padStart(2, '0') + '</span></div>';
    s.appendChild(t); return t;
  });
  var all = [title].concat(tiles), li = 0;
  function place(L) {
    all.forEach(function (el, i) {
      var r = L[i] || [1, 1, 0, 0];
      el.style.display = r[2] ? '' : 'none';
      el.style.gridColumn = r[0] + ' / span ' + Math.max(1, r[2]); el.style.gridRow = r[1] + ' / span ' + Math.max(1, r[3]);
    });
  }
  place(layouts[0]);
  gsap.from(all, { opacity: 0, scale: .92, y: 30, duration: 1.2, stagger: .06, ease: 'expo.out' });
  function shuffle() {
    if (DEMO.reduce) return;
    var state = Flip.getState(all);
    li = (li + 1) % layouts.length; place(layouts[li]);
    Flip.from(state, { duration: 1.25, ease: 'expo.inOut', stagger: .03, absolute: true, onEnter: function (e) { return gsap.fromTo(e, { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .8 }); }, onLeave: function (e) { return gsap.to(e, { opacity: 0, scale: .8, duration: .5 }); } });
  }
  s.addEventListener('click', shuffle);
  if (!DEMO.reduce) setInterval(shuffle, 4200);
  // A gentle parallax inside each tile, following the pointer.
  var P = DEMO.pointer;
  gsap.ticker.add(function () {
    var nx = P.sx / innerWidth - .5, ny = P.sy / innerHeight - .5;
    tiles.forEach(function (t, i) { var a = t.firstChild; a.style.translate = (nx * (10 + i * 2)) + 'px ' + (ny * (10 + i * 2)) + 'px'; });
  });
})();
