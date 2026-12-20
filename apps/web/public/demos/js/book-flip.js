// book-flip: our own code for this Premium demo.
(function () {
  var spreads = [
    ['01', 'Dolor sit amet', 'radial-gradient(80% 70% at 40% 30%,#f7c08a,#c4552a 55%,#3b170b)'],
    ['02', 'Consectetur', 'linear-gradient(170deg,#1f2f6e,#7c97ff 65%,#e8edff)'],
    ['03', 'Adipiscing elit', 'radial-gradient(circle at 60% 35%,#fff0d6 0 12%,#4a7a66 13% 62%,#122019)'],
    ['04', 'Sed do eiusmod', 'conic-gradient(from 210deg at 40% 60%,#ff7aa2,#ffd36b,#7affd8,#7a96ff,#ff7aa2)'],
  ];
  var book = document.getElementById('book'), leaves = [];
  spreads.forEach(function (s, i) {
    var next = spreads[i + 1];
    var leaf = document.createElement('div'); leaf.className = 'leaf'; leaf.style.zIndex = spreads.length - i;
    leaf.innerHTML =
      '<div class="page front"><div class="num">' + s[0] + '</div><h2>' + s[1] + '</h2><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.</p><div class="plate" style="--art:' + s[2] + '"></div><span class="folio">PAGE ' + (i * 2 + 1) + '</span><div class="shade"></div></div>' +
      '<div class="page back"><h2>Notes on ' + s[1].toLowerCase() + '</h2><p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>' + (next ? '' : '<p style="margin-top:1em">Fin.</p>') + '<span class="folio">PAGE ' + (i * 2 + 2) + '</span><div class="shade"></div></div>';
    book.appendChild(leaf); leaves.push(leaf);
  });
  var turned = 0, busy = false;
  function turn(dir) {
    if (busy) return;
    if (dir > 0 && turned >= leaves.length) dir = -1;
    var leaf = dir > 0 ? leaves[turned] : leaves[turned - 1]; if (!leaf) return;
    busy = true;
    var front = leaf.querySelector('.front .shade'), back = leaf.querySelector('.back .shade');
    gsap.timeline({ onComplete: function () { busy = false; turned += dir; leaf.style.zIndex = dir > 0 ? 10 + turned : leaves.length - turned + 1; } })
      .to(leaf, { rotationY: dir > 0 ? -180 : 0, duration: 1.3, ease: 'power3.inOut' }, 0)
      // The page lifts and bends a little at the middle of the turn, and its shadow moves with it.
      .to(leaf, { z: 60, duration: .65, ease: 'sine.out', yoyo: true, repeat: 1 }, 0)
      .to([front, back], { opacity: .8, duration: .65, ease: 'sine.in', yoyo: true, repeat: 1 }, 0);
  }
  var startX = null;
  book.addEventListener('pointerdown', function (e) { startX = e.clientX; });
  addEventListener('pointerup', function (e) { if (startX === null) return; var dx = e.clientX - startX; startX = null; turn(Math.abs(dx) < 10 ? 1 : dx < 0 ? 1 : -1); });
  // The book tilts toward the pointer.
  var P = DEMO.pointer;
  gsap.ticker.add(function () { gsap.set(book, { rotationX: 18 + (P.sy / innerHeight - .5) * -8, rotationY: (P.sx / innerWidth - .5) * 10 }); });
  gsap.from(book, { y: 80, rotationX: 50, opacity: 0, duration: 1.6, ease: 'expo.out' });
  if (!DEMO.reduce) setInterval(function () { turn(1); }, 2600);
})();
