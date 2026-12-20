// liquid-distortion: our own code for this Premium demo.
(function () {
  var c = document.getElementById('c'), P = DEMO.pointer;
  var art = document.createElement('canvas'), a = art.getContext('2d');
  var q = GLQ(c, [
    'uniform sampler2D uTex;uniform vec2 uRes;uniform vec2 uMouse;uniform vec2 uVel;uniform float uTime;uniform float uAmp;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'void main(){',
    ' vec2 uv=vUv; vec2 asp=vec2(uRes.x/uRes.y,1.);',
    ' vec2 d=(uv-uMouse)*asp; float dist=length(d);',
    ' float speed=clamp(length(uVel)*.06,0.,1.)*uAmp;',
    ' float ripple=sin(dist*38.-uTime*7.)*exp(-dist*5.5)*(.012+.05*speed);',
    ' vec2 flow=vec2(n(uv*3.+uTime*.12),n(uv*3.-uTime*.1+7.))-.5;',
    ' vec2 o=normalize(d+1e-4)/asp*ripple+flow*.012*uAmp+uVel*exp(-dist*7.)*.0009*uAmp;',
    ' float ca=.004+.02*speed;',
    ' vec3 col=vec3(texture2D(uTex,uv+o*(1.+ca*40.)).r,texture2D(uTex,uv+o).g,texture2D(uTex,uv+o*(1.-ca*40.)).b);',
    ' float grain=(h(uv*uRes+uTime)-.5)*.05; col+=grain;',
    ' gl_FragColor=vec4(col,1.);',
    '}'].join('\n'));
  if (!q) { document.body.insertAdjacentHTML('beforeend', '<p style="position:fixed;inset:auto 26px 80px;font:600 9vw Fraunces,serif">Lorem ipsum</p>'); return; }
  var gl = q.gl, uRes = q.u('uRes'), uMouse = q.u('uMouse'), uVel = q.u('uVel'), uTime = q.u('uTime'), uAmp = q.u('uAmp'), update;
  function paint() {
    var w = art.width = Math.min(2048, c.width), h = art.height = Math.round(w * c.height / c.width);
    var bg = a.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#ece7dd'); bg.addColorStop(1, '#ddd6c8'); a.fillStyle = bg; a.fillRect(0, 0, w, h);
    // Colour fields, then the headline in big serif type.
    [[0.24, 0.42, 0.42, '#c9f24a'], [0.78, 0.62, 0.38, '#6a4cff'], [0.6, 0.18, 0.22, '#ff6b3d']].forEach(function (b) {
      var gr = a.createRadialGradient(b[0] * w, b[1] * h, 0, b[0] * w, b[1] * h, b[2] * w); gr.addColorStop(0, b[3]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      a.globalAlpha = 0.85; a.fillStyle = gr; a.fillRect(0, 0, w, h); a.globalAlpha = 1;
    });
    a.fillStyle = '#121212'; a.textBaseline = 'alphabetic';
    var s = Math.min(w * 0.19, h * 0.36);
    a.font = '300 ' + s + 'px Fraunces, serif'; a.fillText(DEMO.word('Lorem'), w * 0.05, h * 0.5);
    a.font = 'italic 300 ' + s + 'px Fraunces, serif'; a.fillText('ipsum,', w * 0.2, h * 0.5 + s * 0.92);
    a.font = '500 ' + Math.max(14, s * 0.11) + 'px "Space Grotesk", sans-serif'; a.fillText('DOLOR SIT AMET — CONSECTETUR ADIPISCING', w * 0.05, h * 0.9);
    if (update) update(art); else update = q.texture('uTex', art);
  }
  function resize() { DEMO.fitCanvas(c); gl.uniform2f(uRes, c.width, c.height); paint(); }
  var amp = DEMO.reduce ? 0 : 1;
  function frame(t) {
    gl.uniform2f(uMouse, P.sx / innerWidth, 1 - P.sy / innerHeight);
    gl.uniform2f(uVel, P.vx, -P.vy); gl.uniform1f(uTime, DEMO.time() / 1000); gl.uniform1f(uAmp, amp);
    q.draw(); if (!DEMO.reduce) requestAnimationFrame(frame);
  }
  Promise.all([document.fonts.load('300 100px Fraunces'), document.fonts.load('italic 300 100px Fraunces'), document.fonts.load('500 20px "Space Grotesk"')])
    .then(function () { resize(); requestAnimationFrame(frame); });
  addEventListener('resize', resize);
})();
