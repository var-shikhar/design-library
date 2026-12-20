// rift-transition: our own code for this Premium demo.
(function () {
  var c = document.getElementById('c');
  var q = GLQ(c, [
    'uniform sampler2D uA;uniform sampler2D uB;uniform float uOpen;uniform float uTime;uniform vec2 uRes;',
    'float h(float x){return fract(sin(x*127.1)*43758.5453);}',
    'float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}',
    'float jag(float y){return .5+(n(y*7.)-.5)*.09+(n(y*23.+3.)-.5)*.035+(abs(fract(y*11.)-.5)-.25)*.05;}',
    'void main(){',
    ' vec2 uv=vUv; float x0=jag(uv.y+uTime*.02); float o=uOpen*.62;',
    ' float side=sign(uv.x-x0); float d=abs(uv.x-x0);',
    // The current scene splits: each half slides away from the rift and tilts a little.
    ' vec2 ua=uv; ua.x-=side*o*(1.+.15*uv.y); ua.y+=side*o*.05*(uv.x-.5);',
    ' vec3 a=texture2D(uA,ua).rgb; vec3 b=texture2D(uB,(uv-.5)*(1.-.08*(1.-uOpen))+.5).rgb;',
    ' float gap=o*(1.+.15*uv.y); float inGap=step(d,gap);',
    ' vec3 col=mix(a,b,inGap);',
    ' float edge=smoothstep(.03,0.,abs(d-gap))*smoothstep(0.,.08,uOpen)*(1.-smoothstep(.85,1.,uOpen));',
    ' float flick=.75+.25*n(uv.y*40.+uTime*30.);',
    ' col+=vec3(1.,.55,.16)*edge*1.6*flick+vec3(1.,.85,.6)*smoothstep(.006,0.,abs(d-gap))*edge;',
    ' float vig=smoothstep(1.3,.3,length((uv-.5)*vec2(1.2,1.)));col*=mix(.7,1.,vig);',
    ' gl_FragColor=vec4(col,1.);',
    '}'].join('\n'));
  if (!q) return;
  var gl = q.gl, uOpen = q.u('uOpen'), uTime = q.u('uTime'), uRes = q.u('uRes');
  var A = document.createElement('canvas'), B = document.createElement('canvas'), upA, upB;
  function scene(cv, dark, title, sub, num) {
    var w = cv.width = Math.min(2048, c.width), h = cv.height = Math.round(w * c.height / c.width), x = cv.getContext('2d');
    var bg = x.createLinearGradient(0, 0, w, h);
    if (dark) { bg.addColorStop(0, '#0d1018'); bg.addColorStop(1, '#232a3c'); }
    else { bg.addColorStop(0, '#2a0b00'); bg.addColorStop(1, '#05060a'); }
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    if (!dark) { var r = x.createRadialGradient(w * .55, h * .62, 0, w * .55, h * .62, w * .55); r.addColorStop(0, '#ff8a2a'); r.addColorStop(.45, 'rgba(160,40,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }
    else { for (var i = 0; i < 18; i++) { x.strokeStyle = 'rgba(255,255,255,0.05)'; x.beginPath(); x.moveTo(0, h * i / 18); x.lineTo(w, h * i / 18); x.stroke(); } }
    var s = Math.min(w * .15, h * .28);
    x.font = '800 ' + s + 'px Syne, sans-serif';
    while (x.measureText(title).width > w * .86 && s > 12) { s *= .95; x.font = '800 ' + s + 'px Syne, sans-serif'; }
    x.fillStyle = dark ? '#eef0f6' : '#fff4ea'; x.textBaseline = 'alphabetic';
    x.fillText(title, w * .05, h * .58);
    x.font = 'italic ' + s * .42 + 'px "Instrument Serif", serif'; x.fillStyle = dark ? '#9aa3ba' : '#ffcf9e'; x.fillText(sub, w * .05, h * .58 + s * .62);
    x.font = '500 ' + Math.max(12, s * .09) + 'px "Space Grotesk", sans-serif'; x.fillStyle = dark ? '#7f889e' : '#ffb980';
    x.fillText(num, w * .05, h * .2); x.fillText('LOREM IPSUM — 2027', w * .68, h * .9);
    return cv;
  }
  function paint() {
    var a = scene(A, true, DEMO.word('Lorem ipsum'), 'dolor sit amet, consectetur', '(01) — LOREM PROJECT'), b = scene(B, false, DEMO.word('Dolor sit', 1), 'sed do eiusmod tempor', '(02) — DOLOR PROJECT');
    if (upA) { upA(a); upB(b); } else { upA = q.texture('uA', a); upB = q.texture('uB', b); }
  }
  function resize() { DEMO.fitCanvas(c); gl.uniform2f(uRes, c.width, c.height); paint(); }
  var s = { open: 0 }, idx = document.getElementById('idx'), busy = false;
  function tear() {
    if (busy || DEMO.reduce) return; busy = true;
    gsap.timeline({ onComplete: function () { busy = false; } })
      .to(s, { open: 1, duration: 1.6, ease: 'expo.inOut', onComplete: function () { idx.textContent = '02 / 02'; } })
      .to(s, { open: 0, duration: 1.4, ease: 'expo.inOut', delay: 1.4, onStart: function () { idx.textContent = '01 / 02'; } });
  }
  function frame(t) { gl.uniform1f(uOpen, s.open); gl.uniform1f(uTime, t / 1000); q.draw(); requestAnimationFrame(frame); }
  Promise.all([document.fonts.load('800 100px Syne'), document.fonts.load('italic 40px "Instrument Serif"'), document.fonts.load('500 20px "Space Grotesk"')])
    .then(function () { resize(); requestAnimationFrame(frame); setTimeout(tear, 900); setInterval(tear, 6500); });
  addEventListener('resize', resize);
  c.addEventListener('click', tear);
})();
