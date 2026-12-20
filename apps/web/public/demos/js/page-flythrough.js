// 3D page flythrough: the page's sections hang in space one behind another, and scrolling flies the camera through them.
// Our own code: CSS 3D transforms and our own smooth scroll.
(function () {
  var world = document.getElementById('world'), stage = document.getElementById('stage');
  var PANELS = [
    { k: '01', t: 'Lorem ipsum', s: 'A studio for dolor sit amet and quiet, exact motion.', a: ['#ff7a45', '#ffd166'], x: -.18, y: -.04, w: .46 },
    { k: '02', t: 'Consectetur', s: 'Brand systems that adipiscing elit, sed do eiusmod.', a: ['#5b5bff', '#9ad1ff'], x: .2, y: .06, w: .4 },
    { k: '03', t: 'Tempor', s: 'Interfaces with incididunt ut labore et dolore.', a: ['#1fbf8f', '#d7ff6b'], x: -.22, y: .08, w: .42 },
    { k: '04', t: 'Magna aliqua', s: 'Ut enim ad minim veniam, quis nostrud.', a: ['#ff4f8b', '#ffc2d6'], x: .16, y: -.08, w: .44 },
    { k: '05', t: 'Exercitation', s: 'Ullamco laboris nisi ut aliquip ex ea commodo.', a: ['#2b2b2b', '#8f8f8f'], x: -.1, y: .02, w: .5 },
    { k: '06', t: 'Duis aute', s: 'Irure dolor in reprehenderit in voluptate.', a: ['#ffb000', '#ff5b1f'], x: .22, y: .05, w: .38 },
    { k: '07', t: 'Say hello', s: 'Lorem@ipsum.studio · Excepteur sint occaecat.', a: ['#111', '#555'], x: 0, y: 0, w: .52, end: true },
  ];
  var GAP = 1100, els = [];
  PANELS.forEach(function (p, i) {
    var el = document.createElement('article'); el.className = 'panel' + (p.end ? ' end' : '');
    el.innerHTML = '<div class="art" style="background:radial-gradient(120% 90% at 20% 10%,' + p.a[1] + ',' + p.a[0] + ')"><span class="blob"></span><span class="ring"></span></div>' +
      '<div class="meta mono"><span>(' + p.k + ')</span><span>Lorem studio</span></div><h2>' + p.t + '</h2><p>' + p.s + '</p>';
    world.appendChild(el); els.push({ el: el, p: p, z: -(i + 1) * GAP });
  });
  var max = (PANELS.length) * GAP + 200;
  var sc = DEMO.vscroll({ max: max, speed: .07, wheel: .0005 });
  var mx = 0, my = 0;
  function frame() {
    var W = innerWidth, H = innerHeight, cam = sc.cur;
    var p = DEMO.pointer; mx += ((p.sx / W - .5) - mx) * .06; my += ((p.sy / H - .5) - my) * .06;
    world.style.transform = 'translateZ(' + cam + 'px) rotateX(' + (my * -6) + 'deg) rotateY(' + (mx * 8) + 'deg)';
    els.forEach(function (o) {
      var rel = o.z + cam; // 0 means the panel sits at the camera
      var w = Math.min(W * o.p.w, 620);
      o.el.style.width = w + 'px';
      o.el.style.transform = 'translate3d(' + (o.p.x * W - w / 2) + 'px,' + (o.p.y * H) + 'px,' + o.z + 'px)';
      o.el.style.visibility = (rel > 320 || rel < -5600) ? 'hidden' : 'visible';
      var op = rel > 300 ? 0 : rel > -200 ? (300 - rel) / 500 : rel < -4200 ? Math.max(0, 1 - (-4200 - rel) / 1200) : 1;
      o.el.style.opacity = op.toFixed(3);
    });
    document.getElementById('bar').style.transform = 'scaleX(' + (cam / max).toFixed(4) + ')';
    document.getElementById('intro').style.opacity = Math.max(0, 1 - cam / 500).toFixed(3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
