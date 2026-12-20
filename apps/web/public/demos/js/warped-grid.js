// warped-grid: our own code for this Premium demo.
(function () {
  var c = document.getElementById('c'), P = DEMO.pointer;
  var gl = c.getContext('webgl', { antialias: true });
  if (!gl) return;
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  var prog = gl.createProgram();
  // Each vertex sits on a flat grid; the shader lifts it into waves and pushes a dent where the cursor is.
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, [
    'attribute vec2 a;uniform float uT;uniform vec2 uM;uniform float uAsp;varying float vH;varying float vD;',
    'void main(){',
    ' vec3 p=vec3(a.x,0.,a.y);',
    ' p.z=mod(p.z+uT*.35,8.)-4.;',
    ' float w=sin(p.x*1.3+uT*.8)*.08+sin(p.z*1.7-uT*.6)*.08;',
    ' vec2 m=vec2(uM.x*4.,uM.y*3.-1.); float d=length(p.xz-m);',
    ' float dent=-.9*exp(-d*d*1.4);',
    ' p.y=w+dent;',
    ' vec3 cam=vec3(0.,1.05,4.4); vec3 q=p-cam;',
    ' float ca=cos(.2),sa=sin(.2); q=vec3(q.x,q.y*ca-q.z*sa,q.y*sa+q.z*ca);',
    ' float f=1.6; gl_Position=vec4(q.x*f/uAsp,q.y*f,q.z*.1,-q.z);',
    ' vH=dent; vD=clamp((p.z+4.)/8.,0.,1.);',
    '}'].join('\n')));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, [
    'precision highp float;varying float vH;varying float vD;',
    'void main(){',
    ' vec3 a=vec3(.48,.36,1.), b=vec3(.49,.94,1.);',
    ' vec3 col=mix(a,b,clamp(-vH*1.4,0.,1.));',
    ' float fade=smoothstep(0.,.55,vD);',
    ' gl_FragColor=vec4(col*(.35+fade*1.1),fade*.9);',
    '}'].join('\n')));
  gl.linkProgram(prog); gl.useProgram(prog);
  // Lines along X and along Z, as many short segments so the surface can bend.
  var v = [], N = innerWidth < 700 ? 36 : 56, S = 140, X = 6, Z = 8;
  for (var i = 0; i <= N; i++) {
    var x = -X + 2 * X * i / N;
    for (var k = 0; k < S; k++) { v.push(x, -Z / 2 + Z * k / S, x, -Z / 2 + Z * (k + 1) / S); }
  }
  for (var j = 0; j <= N; j++) {
    var z = -Z / 2 + Z * j / N;
    for (var m = 0; m < S; m++) { v.push(-X + 2 * X * m / S, z, -X + 2 * X * (m + 1) / S, z); }
  }
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uT = gl.getUniformLocation(prog, 'uT'), uM = gl.getUniformLocation(prog, 'uM'), uAsp = gl.getUniformLocation(prog, 'uAsp');
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  function resize() { DEMO.fitCanvas(c); gl.viewport(0, 0, c.width, c.height); gl.uniform1f(uAsp, c.width / c.height); }
  resize(); addEventListener('resize', resize);
  function frame(t) {
    gl.clearColor(.027, .024, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uT, DEMO.reduce ? 0 : DEMO.time() / 1000);
    gl.uniform2f(uM, (P.sx / innerWidth - .5) * 2, 1 - P.sy / innerHeight);
    gl.drawArrays(gl.LINES, 0, v.length / 2);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
