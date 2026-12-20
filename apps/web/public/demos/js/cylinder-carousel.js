// Cylinder carousel: client marks sit on a slowly turning 3D cylinder. Drag to spin it with momentum; marks at the back
// fade away. Our own code and our own made-up marks, built with CSS 3D.
(function () {
  var cyl = document.getElementById('cyl');
  var MARKS = [
    ['lorem', 'Syne', 800, '#ff6b3d', '●'], ['ipsum.', 'Fraunces', 400, '#4d5bff', ''], ['DOLOR', 'Space Grotesk', 700, '#12a37b', '◆'], ['sit amet', 'Instrument Serif', 400, '#e8417c', ''],
    ['CONSEC', 'Syne', 700, '#262626', '▲'], ['adipi', 'Inter Tight', 600, '#ff9f1c', '✦'], ['elit/', 'Space Grotesk', 500, '#7c4dff', ''], ['Sed Do', 'Fraunces', 600, '#0f8b8d', '◐'],
    ['eiusmod', 'Inter Tight', 800, '#d7263d', ''], ['TEMPOR', 'Syne', 800, '#1b998b', '■'], ['incid.', 'Instrument Serif', 400, '#3d348b', '✺'], ['LABORE', 'Space Grotesk', 700, '#f46036', ''],
  ];
  var N = MARKS.length, cards = [];
  MARKS.forEach(function (m) {
    var el = document.createElement('div'); el.className = 'card';
    el.innerHTML = '<span class="m" style="font-family:\'' + m[1] + '\';font-weight:' + m[2] + ';color:' + m[3] + '">' + (m[4] ? '<i>' + m[4] + '</i>' : '') + m[0] + '</span>';
    cyl.appendChild(el); cards.push(el);
  });
  var R = 0, rot = 0, vel = 0, drag = null;
  function layout() {
    var w = Math.min(innerWidth * .22, 240); R = Math.max(220, Math.min(innerWidth * .3, 400));
    cards.forEach(function (el, i) { el.style.width = w + 'px'; el.style.height = w * .62 + 'px'; el.style.marginLeft = -w / 2 + 'px'; el.style.marginTop = -w * .31 + 'px'; el._a = i * 360 / N; });
  }
  addEventListener('pointerdown', function (e) { drag = { x: e.clientX, r: rot, t: performance.now(), lx: e.clientX }; vel = 0; });
  addEventListener('pointermove', function (e) { if (!drag) return; var now = performance.now(); vel = (e.clientX - drag.lx) * .25 / Math.max(1, (now - drag.t) / 16); drag.t = now; drag.lx = e.clientX; rot = drag.r + (e.clientX - drag.x) * .25; });
  addEventListener('pointerup', function () { drag = null; });
  function frame() {
    if (!drag) { rot += vel; vel *= .95; if (Math.abs(vel) < .002) vel = 0; }
    var tilt = (DEMO.pointer.sy / innerHeight - .5) * -8;
    cyl.style.transform = 'translateZ(' + (-R) + 'px) rotateX(' + tilt + 'deg) rotateY(' + rot + 'deg)';
    cards.forEach(function (el) {
      var a = ((el._a + rot) % 360 + 360) % 360, f = Math.cos(a * Math.PI / 180); // 1 at the front, -1 at the back
      el.style.transform = 'rotateY(' + el._a + 'deg) translateZ(' + R + 'px)';
      el.style.opacity = (.12 + .88 * Math.max(0, (f + .35) / 1.35)).toFixed(3);
    });
    requestAnimationFrame(frame);
  }
  layout(); addEventListener('resize', layout); requestAnimationFrame(frame);
})();
