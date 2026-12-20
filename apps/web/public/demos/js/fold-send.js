// Fold and send: a contact note in three parts. Press the button and the bottom folds up, the top folds down,
// a wax seal stamps it shut, and the packet flies off with a "sent" line. It's a demo: nothing is sent anywhere.
// Our own code; it moves only when you press the button.
(function () {
  var note = document.getElementById('note'), p1 = document.getElementById('p1'), p2 = document.getElementById('p2'), p3 = document.getElementById('p3');
  var seal = document.getElementById('seal'), shadow = document.getElementById('shadow'), done = document.getElementById('done'), send = document.getElementById('send');
  [].forEach.call(document.querySelectorAll('.chip'), function (ch) {
    function flip() { ch.setAttribute('aria-pressed', ch.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); }
    ch.addEventListener('click', flip); ch.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  });
  gsap.set(done, { xPercent: -50, yPercent: -50 }); gsap.set(seal, { z: 60 });
  var busy = false;
  function fold() {
    if (busy) return; busy = true; document.activeElement && document.activeElement.blur();
    var h1 = p1.offsetHeight, h3 = p3.offsetHeight, fast = DEMO.reduce ? .01 : 1;
    // the seal lands on the middle of the folded packet
    seal.style.top = (h1 + p2.offsetHeight / 2) + 'px';
    var tl = gsap.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: function () { busy = false; } });
    tl.to(note, { rotationX: 8, y: 10, duration: .35 * fast, ease: 'power2.out' })
      // bottom part folds up over the middle, then the top folds down over it
      .to(p3, { rotationX: 180, duration: .7 * fast }, '<.1')
      .to(p3, { y: 0, duration: .01 })
      .to(p1, { rotationX: -180, duration: .7 * fast }, '-=.25')
      .to(note, { scale: .78, duration: .45 * fast }, '-=.2')
      .to(seal, { opacity: 1, scale: 1.25, duration: .18 * fast, ease: 'power2.out' })
      .to(seal, { scale: 1, duration: .25 * fast, ease: 'back.out(3)' })
      .to(note, { rotationX: 0, rotationZ: -8, x: -20, duration: .3 * fast, ease: 'power2.in' }, '+=.15')
      .to(note, { x: innerWidth * .7, y: -innerHeight * .8, rotationZ: 24, scale: .3, opacity: 0, duration: .8 * fast, ease: 'power3.in' })
      .to(shadow, { opacity: 0, duration: .3 * fast }, '<')
      .fromTo(done, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .6 * fast, ease: 'expo.out', onStart: function () { done.style.pointerEvents = 'auto'; } }, '-=.2');
  }
  function reset() {
    gsap.to(done, { opacity: 0, duration: .25, onComplete: function () { done.style.pointerEvents = 'none'; } });
    gsap.set(note, { x: 0, y: 40, rotationZ: 0, rotationX: 0, scale: .96, opacity: 0 }); gsap.set([p1, p3], { rotationX: 0 }); gsap.set(seal, { opacity: 0, scale: 0 }); gsap.set(shadow, { opacity: 1 });
    gsap.to(note, { y: 0, scale: 1, opacity: 1, duration: .6, ease: 'expo.out', delay: .1 });
  }
  send.addEventListener('click', fold);
  document.getElementById('again').addEventListener('click', reset);
})();
