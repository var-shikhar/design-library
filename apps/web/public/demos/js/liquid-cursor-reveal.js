// Liquid cursor reveal: the cursor leaves a fluid trail, and inside it a second version of the page shows through.
// Our own code. Two scenes are painted on canvases; a WebGL shader mixes them with a warped, fading trail mask.
(function () {
  var c = document.getElementById('c');
  var W = 0, H = 0, dpr = 1;
  var A = document.createElement('canvas'), B = document.createElement('canvas'), T = document.createElement('canvas');
  var tg = T.getContext('2d'); T.width = 256; T.height = 256;
  var trail = [], last = null;

  function scene(cv, alt) {
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var g = cv.getContext('2d'); g.scale(dpr, dpr);
    // background
    if (!alt) { var bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f4f1ea'); bg.addColorStop(1, '#e6e1d6'); g.fillStyle = bg; }
    else { g.fillStyle = '#0d0d0c'; }
    g.fillRect(0, 0, W, H);
    // topographic lines
    g.lineWidth = 1; g.strokeStyle = alt ? 'rgba(212,255,58,.22)' : 'rgba(40,36,30,.08)';
    for (var k = 0; k < 14; k++) { g.beginPath(); for (var x = 0; x <= W; x += 12) { var y = H * (.08 + k * .07) + Math.sin(x * .006 + k) * 22 + Math.sin(x * .013 + k * 2) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    var cx = W * .5, cy = H * .53, R = Math.min(W, H) * .3;
    // giant number behind
    g.font = '800 ' + (R * 2.3) + 'px Syne, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!alt) { g.strokeStyle = 'rgba(30,28,24,.12)'; g.lineWidth = 2; g.strokeText('04', cx, cy + R * .1); }
    else { g.fillStyle = '#d4ff3a'; g.fillText('04', cx, cy + R * .1); }
    // the "helmet": a sphere, plain on one side, in full livery on the other
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip();
    var sg = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R * 1.05);
    if (!alt) { sg.addColorStop(0, '#ffffff'); sg.addColorStop(.6, '#d9d4ca'); sg.addColorStop(1, '#9e978a'); g.fillStyle = sg; g.fillRect(cx - R, cy - R, R * 2, R * 2); }
    else {
      sg.addColorStop(0, '#2a2a27'); sg.addColorStop(1, '#050505'); g.fillStyle = sg; g.fillRect(cx - R, cy - R, R * 2, R * 2);
      // livery: lime blocks and stripes
      g.fillStyle = '#d4ff3a'; for (var i = 0; i < 9; i++) { g.save(); g.translate(cx, cy); g.rotate(-.5 + i * .13); g.fillRect(-R, -R * .9 + i * R * .22, R * 2, R * .07); g.restore(); }
      g.fillStyle = '#ff5b1f'; g.beginPath(); g.moveTo(cx - R, cy + R * .2); g.quadraticCurveTo(cx, cy - R * .1, cx + R, cy + R * .35); g.lineTo(cx + R, cy + R * .55); g.quadraticCurveTo(cx, cy + R * .15, cx - R, cy + R * .42); g.fill();
      var sh = g.createRadialGradient(cx - R * .4, cy - R * .45, 0, cx - R * .4, cy - R * .45, R * .9); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    // visor
    g.fillStyle = alt ? 'rgba(212,255,58,.9)' : 'rgba(30,28,24,.85)';
    g.beginPath(); g.ellipse(cx + R * .12, cy + R * .05, R * .78, R * .26, -.08, 0, Math.PI * 2); g.fill();
    var vg = g.createLinearGradient(cx - R * .6, cy - R * .2, cx + R * .8, cy + R * .3); vg.addColorStop(0, 'rgba(255,255,255,.55)'); vg.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = vg; g.beginPath(); g.ellipse(cx + R * .12, cy + R * .05, R * .78, R * .26, -.08, 0, Math.PI * 2); g.fill();
    g.restore();
    // headline
    g.fillStyle = alt ? '#f2f2ea' : '#1d1b17'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    var fs = Math.max(30, Math.min(W * .075, 96)); g.font = 'italic 400 ' + fs + 'px "Instrument Serif", serif';
    g.fillText(alt ? 'on the limit,' : DEMO.word('Lorem ipsum') + ',', W * .06, H * .86);
    g.font = '700 ' + fs * .98 + 'px Syne, sans-serif'; g.fillText(alt ? 'every lap.' : 'dolor sit.', W * .06, H * .86 + fs * .95);
    g.font = '500 11px "Space Grotesk", monospace'; g.fillStyle = alt ? '#d4ff3a' : '#6e675c';
    g.fillText(alt ? 'SEASON 27 · LIVERY REVEALED' : 'MOVE THE CURSOR TO REVEAL', W * .06, H * .86 - fs * 1.05);
  }

  var gl = GLQ(c, [
    'uniform sampler2D uA,uB,uT;uniform float uTime;uniform vec2 uRes;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'void main(){vec2 uv=vUv;',
    ' float w=n(uv*6.+uTime*.25)*.6+n(uv*14.-uTime*.4)*.4;',
    ' float m=texture2D(uT,uv+(w-.5)*.035).r;',
    ' float edge=smoothstep(.32,.5,m+ (w-.5)*.25);',
    ' float rim=smoothstep(.25,.4,m)*(1.-smoothstep(.4,.6,m));',
    ' vec2 off=(w-.5)*.02*rim*vec2(1.,-1.);',
    ' vec3 a=texture2D(uA,uv).rgb; vec3 b=vec3(texture2D(uB,uv+off).r,texture2D(uB,uv).g,texture2D(uB,uv-off).b);',
    ' vec3 col=mix(a,b,edge); col+=rim*vec3(.83,1.,.23)*.35;',
    ' gl_FragColor=vec4(col,1.);}'].join('\n'));
  var updA, updB, updT, uTime, uRes;

  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    scene(A, false); scene(B, true);
    if (gl) { if (!updA) { updA = gl.texture('uA', A); updB = gl.texture('uB', B); updT = gl.texture('uT', T); uTime = gl.u('uTime'); uRes = gl.u('uRes'); } else { updA(A); updB(B); } }
  }
  addEventListener('pointermove', function (e) { DEMO.pointer.active = true; });
  function frame(t) {
    var p = DEMO.pointer, x = p.x / W, y = p.y / H;
    // fade the trail, then add a blob where the pointer is (and blobs between frames so fast moves stay smooth)
    tg.globalCompositeOperation = 'source-over'; tg.fillStyle = 'rgba(0,0,0,.035)'; tg.fillRect(0, 0, 256, 256);
    tg.globalCompositeOperation = 'lighter';
    var pts = [], steps = last ? Math.min(12, Math.ceil(Math.hypot(x - last.x, y - last.y) * 60)) : 1;
    for (var i = 1; i <= steps; i++) pts.push(last ? { x: last.x + (x - last.x) * i / steps, y: last.y + (y - last.y) * i / steps } : { x: x, y: y });
    // Paint only where the person actually moves the pointer; untouched, the page stays as it is.
    if (!p.active) pts = [];
    pts.forEach(function (q) { var r = 26, gr = tg.createRadialGradient(q.x * 256, q.y * 256, 0, q.x * 256, q.y * 256, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); tg.fillStyle = gr; tg.fillRect(0, 0, 256, 256); });
    last = { x: x, y: y };
    if (gl) { updT(T); gl.gl.uniform1f(uTime, DEMO.time() / 1000); gl.gl.uniform2f(uRes, W, H); gl.draw(); }
    requestAnimationFrame(frame);
  }
  DEMO.fonts().then(function () {
    resize(); addEventListener('resize', resize);
    if (!gl) { c.replaceWith(A); A.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; return; }
    requestAnimationFrame(frame);
  });
})();
