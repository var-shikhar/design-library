/* Kanghi & Kainchi (sample) — home signature: "Comb and scissors".
   Thousands of hair strands drawn with our own WebGL shader (canvas 2D if WebGL is missing).
   The pointer (or a finger) combs through them; scrolling cuts them from waist length to a bob
   while the colour moves through five salon shades. Nothing moves on its own: the loop only runs
   while a comb stroke settles, a cut eases to the scroll position or snipped ends fall. Our own code. */
(function () {
  'use strict';
  var hero = document.getElementById('hair');
  if (!hero) return;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = hero.querySelector('.hair-stage');
  var cv = hero.querySelector('.hair-gl');
  var fx = hero.querySelector('.hair-fx');
  var shadeEls = [].slice.call(hero.querySelectorAll('.shades li'));
  var scis = hero.querySelector('.scissors');
  var bladeA = scis && scis.querySelector('.bl-a'), bladeB = scis && scis.querySelector('.bl-b');
  var lock = hero.querySelector('.lockup');
  var dim = hero.querySelector('.hair-dim');
  var bgA = hero.querySelector('.hbg-a'), bgB = hero.querySelector('.hbg-b');
  var front = hero.querySelector('.front');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- the five shades: length (cut line, share of the screen height), hair colour, backdrop ---------- */
  var STAGES = [
    { cut: 1.5,  col: [0.045, 0.038, 0.05], spec: [0.62, 0.66, 0.86], bg: '#ff2e7e', ink: '#170b33' }, // natural black
    { cut: 0.97, col: [0.30, 0.12, 0.05],  spec: [1.00, 0.70, 0.46], bg: '#ffb21a', ink: '#170b33' }, // chestnut
    { cut: 0.80, col: [0.66, 0.42, 0.17],  spec: [1.00, 0.92, 0.70], bg: '#2a3bff', ink: '#ffb21a' }, // honey
    { cut: 0.62, col: [0.34, 0.035, 0.10], spec: [1.00, 0.52, 0.62], bg: '#00a99d', ink: '#170b33' }, // burgundy
    { cut: 0.40, col: [0.62, 0.22, 0.07],  spec: [1.00, 0.74, 0.50], bg: '#170b33', ink: '#ff2e7e' }  // copper bob
  ];
  var STOPS = [0.03, 0.26, 0.49, 0.72, 0.95];

  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mixA(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(a) { return 'rgb(' + Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]) + ')'; }
  function sstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  STAGES.forEach(function (s) { s.bgA = hex(s.bg); s.inkA = hex(s.ink); });

  /* where the scroll is in the cut: stage index, blend to the next, and the blended look */
  function lookAt(p) {
    var i = 0;
    while (i < STOPS.length - 2 && p > STOPS[i + 1]) i++;
    var u = (p - STOPS[i]) / (STOPS[i + 1] - STOPS[i]);
    var e = sstep(0.18, 0.82, u);
    if (p <= STOPS[0]) e = 0;
    var a = STAGES[i], b = STAGES[i + 1];
    var bob = narrow ? 0.38 : 0.41;
    var cb = i + 1 === 4 ? bob : b.cut, ca = i === 4 ? bob : a.cut;
    return {
      cut: ca + (cb - ca) * e,
      col: mixA(a.col, b.col, e), spec: mixA(a.spec, b.spec, e),
      bg: mixA(a.bgA, b.bgA, e), ink: mixA(a.inkA, b.inkA, sstep(0.35, 0.65, e)),
      idx: e < 0.5 ? i : i + 1, moving: e > 0.01 && e < 0.99,
      i: i, e: e, inkE: sstep(0.35, 0.65, e)
    };
  }

  /* ---------- sizes and strand set ---------- */
  var W = 0, H = 0, dpr = 1, narrow = window.innerWidth < 700;
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function buildStrands(nFront, nBack) {
    var out = [], i, rx, locks = narrow ? 46 : 110;
    for (i = 0; i < nBack; i++) {
      rx = -0.1 + 1.2 * (i + hash(i + 7)) / nBack;
      out.push([rx, lockOf(rx, locks), hash(i * 3.1), hash(i * 5.7), hash(i * 9.3), 1]);
    }
    for (i = 0; i < nFront; i++) {
      rx = -0.1 + 1.2 * hash(i * 1.37 + 0.5);
      out.push([rx, lockOf(rx, locks), hash(i * 2.3 + 1), hash(i * 4.9 + 2), hash(i * 7.7 + 3), 0]);
    }
    return out;
  }
  function lockOf(rx, n) { var k = Math.floor((rx + 0.1) / 1.2 * n); return -0.1 + 1.2 * (k + 0.5 + (hash(k) - 0.5) * 0.4) / n; }

  /* ---------- the comb: a coarse displacement field over the stage, sprung back to rest ---------- */
  var FW = 128, FH = 64, N = FW * FH;
  var fdx = new Float32Array(N), fdy = new Float32Array(N), fvx = new Float32Array(N), fvy = new Float32Array(N);
  var fbytes = new Uint8Array(N * 4);
  var fieldLive = false, fieldDirty = false, MAXD = 0.1;
  function partAt(px, py, ux, uy, power) {
    var rx = Math.max(46, W * 0.04), below = H * 0.3;
    var i0 = Math.max(0, Math.floor((px - rx * 2.2) / W * FW)), i1 = Math.min(FW - 1, Math.ceil((px + rx * 2.2) / W * FW));
    var j0 = Math.max(0, Math.floor((py - 40) / H * FH)), j1 = Math.min(FH - 1, Math.ceil((py + below * 3) / H * FH));
    for (var j = j0; j <= j1; j++) {
      var ey = (j + 0.5) / FH * H - py;
      var wy = ey < 0 ? Math.exp(-(ey * ey) / 900) : Math.exp(-ey / below);
      for (var i = i0; i <= i1; i++) {
        var ex = (i + 0.5) / FW * W - px;
        var wx = Math.exp(-(ex * ex) / (rx * rx));
        var w = wx * wy, k = j * FW + i;
        var side = ex === 0 ? 0 : ex > 0 ? 1 : -1;
        /* the teeth hold strands aside where the comb is now (set, not pushed), so a clear parting opens;
           once the comb has passed, the spring lets them fall back with a little sway */
        var tgt = side * MAXD * wx * wy * (1 - Math.exp(-Math.abs(ex) / 5));
        if (Math.abs(tgt) > Math.abs(fdx[k]) || (tgt > 0) !== (fdx[k] > 0)) { fdx[k] += (tgt - fdx[k]) * 0.55; fvx[k] *= 0.6; }
        fvx[k] += ux * 0.18 * w * power;
        fvy[k] += uy * 0.12 * w * power;
      }
    }
  }
  function comb(x0, y0, x1, y1) {
    if (reduce || !W) return;
    var mx = x1 - x0, my = y1 - y0, dist = Math.sqrt(mx * mx + my * my);
    if (dist < 0.5) return;
    var steps = Math.min(24, Math.ceil(dist / 14)), ux = mx / dist, uy = my / dist;
    var power = Math.min(1.4, 0.35 + dist / 40);
    for (var s = 1; s <= steps; s++) partAt(x0 + mx * s / steps, y0 + my * s / steps, ux, uy, power / steps);
    fieldLive = true; fieldDirty = true; lastComb = performance.now();
  }
  var lastComb = 0;
  function stepField(dt) {
    var live = false, K = 62, C = 7.2;
    var n = Math.max(1, Math.ceil(dt / (1 / 60)));
    var h = dt / n;
    for (var r = 0; r < n; r++) {
      for (var k = 0; k < N; k++) {
        var vx = fvx[k] + (-K * fdx[k] - C * fvx[k]) * h;
        var vy = fvy[k] + (-K * fdy[k] - C * fvy[k]) * h;
        var dx = fdx[k] + vx * h, dy = fdy[k] + vy * h;
        if (dx > MAXD) { dx = MAXD; vx *= 0.5; } else if (dx < -MAXD) { dx = -MAXD; vx *= 0.5; }
        if (dy > MAXD) dy = MAXD; else if (dy < -MAXD) dy = -MAXD;
        fvx[k] = vx; fvy[k] = vy; fdx[k] = dx; fdy[k] = dy;
      }
    }
    for (var q = 0; q < N; q++) {
      if (Math.abs(fdx[q]) > 0.0003 || Math.abs(fvx[q]) > 0.003 || Math.abs(fdy[q]) > 0.0003) { live = true; break; }
    }
    if (!live) { fdx.fill(0); fdy.fill(0); fvx.fill(0); fvy.fill(0); }
    return live;
  }
  function packField() {
    for (var k = 0; k < N; k++) {
      fbytes[k * 4] = Math.max(0, Math.min(255, Math.round(128 + fdx[k] / MAXD * 127)));
      fbytes[k * 4 + 1] = Math.max(0, Math.min(255, Math.round(128 + fdy[k] / MAXD * 127)));
      fbytes[k * 4 + 2] = 128; fbytes[k * 4 + 3] = 255;
    }
  }
  function sampleField(x, y) {
    var fx2 = Math.min(FW - 1.001, Math.max(0, x * FW - 0.5)), fy2 = Math.min(FH - 1.001, Math.max(0, y * FH - 0.5));
    var i = Math.floor(fx2), j = Math.floor(fy2), a = fx2 - i, b = fy2 - j, k = j * FW + i;
    return [
      (fdx[k] * (1 - a) + fdx[k + 1] * a) * (1 - b) + (fdx[k + FW] * (1 - a) + fdx[k + FW + 1] * a) * b,
      (fdy[k] * (1 - a) + fdy[k + 1] * a) * (1 - b) + (fdy[k + FW] * (1 - a) + fdy[k + FW + 1] * a) * b
    ];
  }

  /* ---------- the strand path (kept identical to the shader below) ---------- */
  function rootY(rx) { var c = (rx - 0.5) / 0.6; return -0.05 - 0.12 * (1 - Math.min(1, c * c)); }
  function pathX(rx, dy, phase) {
    var dp = Math.abs(rx - 0.5), side = rx < 0.5 ? -1 : 1;
    var x = rx + side * 0.075 * sstep(0, 0.28, dp) * (1 - dp) * sstep(0, 0.45, dy);
    return x + 0.008 * Math.sin(dy * 9 + phase) * sstep(0.12, 0.9, dy);
  }
  function strandAt(s, t, cut) {
    var rx = s[0], lx = s[1], ry = rootY(rx);
    var c2 = (rx - 0.5) * 2;
    var tip = cut + 0.05 * c2 * c2 + (s[3] - 0.5) * 0.008 - s[5] * 0.004;
    var yEnd = Math.min(ry + 1.35 + 0.2 * s[2], tip);
    var y = ry + (yEnd - ry) * t, dy = y - ry;
    var ph = lx * 14 + hash(lx * 91.7) * 1.2;
    var own = pathX(rx, dy, ph + s[3] * 0.7);
    var lk = pathX(lx, dy, ph) + (rx - lx) * 0.35;
    var x = own + (lk - own) * (s[5] > 0.5 ? 0.15 : 0.45) * sstep(0.25, 1.1, dy);
    var d = sampleField(x, y), w = sstep(0, 0.3, dy);
    return [x + d[0] * w, y + d[1] * w, dy];
  }

  /* ---------- WebGL renderer ---------- */
  var VS = [
    'precision highp float;',
    'attribute vec4 a_s; attribute vec4 a_q;',
    'uniform vec2 u_res; uniform float u_cut, u_dpr, u_ring; uniform vec3 u_col, u_spec; uniform sampler2D u_field;',
    'varying vec3 v_col; varying float v_v, v_a;',
    'float h1(float n){ return fract(sin(n*127.1+311.7)*43758.5453); }',
    'float ss(float a,float b,float x){ float t=clamp((x-a)/(b-a),0.0,1.0); return t*t*(3.0-2.0*t); }',
    'float rootY(float rx){ float c=(rx-0.5)/0.6; return -0.05-0.12*(1.0-min(1.0,c*c)); }',
    'float pathX(float rx,float dy,float ph){ float dp=abs(rx-0.5); float sd=rx<0.5?-1.0:1.0;',
    '  float x=rx+sd*0.075*ss(0.0,0.28,dp)*(1.0-dp)*ss(0.0,0.45,dy); return x+0.008*sin(dy*9.0+ph)*ss(0.12,0.9,dy); }',
    'vec3 at(float t){ float rx=a_s.x, lx=a_s.y, ry=rootY(rx); float c2=(rx-0.5)*2.0;',
    '  float tip=u_cut+0.05*c2*c2+(a_s.w-0.5)*0.008-a_q.y*0.004;',
    '  float yE=min(ry+1.35+0.2*a_s.z,tip); float y=ry+(yE-ry)*t; float dy=y-ry;',
    '  float ph=lx*14.0+h1(lx*91.7)*1.2; float own=pathX(rx,dy,ph+a_s.w*0.7); float lk=pathX(lx,dy,ph)+(rx-lx)*0.35;',
    '  float x=mix(own,lk,(a_q.y>0.5?0.15:0.45)*ss(0.25,1.1,dy));',
    '  vec2 d=(texture2D(u_field,vec2(x,y)).rg-0.5)*2.0*0.1; float w=ss(0.0,0.3,dy);',
    '  return vec3(x+d.x*w,y+d.y*w,dy); }',
    'void main(){',
    '  float t=a_q.z, back=a_q.y;',
    '  vec3 p=at(t); vec3 p2=at(min(1.0,t+0.02)); vec3 p0=at(max(0.0,t-0.02));',
    '  vec2 P=p.xy*u_res; vec2 T=normalize((p2.xy-p0.xy)*u_res+vec2(0.0,1e-4)); vec2 Nn=vec2(-T.y,T.x);',
    '  float wpx=(back>0.5?5.5:0.7+1.1*a_q.x)*u_dpr*(1.0-0.55*pow(t,6.0));',
    '  P+=Nn*a_q.w*wpx;',
    '  vec2 c=P/u_res*2.0-1.0; gl_Position=vec4(c.x,-c.y,0.0,1.0);',
    '  float lockS=0.78+0.44*h1(a_s.y*53.3);',
    '  float b=back>0.5?0.42:(0.62+0.6*a_s.z);',
    '  float xr=(p.x-0.5)*2.0; float ring=u_ring+0.075*xr*xr;',
    '  float spec=exp(-pow((p.y-ring)/0.028,2.0))*(0.3+0.7*a_s.w)*lockS;',
    '  float sheen=exp(-pow((p.y-ring-0.07)/0.1,2.0));',
    '  float ph=a_s.y*14.0+h1(a_s.y*91.7)*1.2; float catchL=pow(max(0.0,cos(p.z*9.0+ph+a_s.w*0.7)),8.0)*ss(0.15,0.6,p.z);',
    '  float shade=(0.5+0.5*ss(0.0,0.22,p.z))*(0.82+0.18*cos(xr*1.4));',
    '  vec3 col=u_col*b*lockS*shade*(0.75+0.7*sheen)+u_spec*(spec*0.95+catchL*0.32*b*lockS)*(back>0.5?0.25:1.0);',
    '  float comb=abs(texture2D(u_field,p.xy).r-0.5)*2.0; col+=u_spec*comb*(back>0.5?0.1:0.75)*b;',
    '  v_col=col; v_v=a_q.w; v_a=back>0.5?1.0:(0.86*(1.0-0.45*ss(0.88,1.0,t)));',
    '}'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 v_col; varying float v_v, v_a;',
    'void main(){ float a=(1.0-smoothstep(0.3,1.0,abs(v_v)))*v_a; gl_FragColor=vec4(v_col*a,a); }'
  ].join('\n');

  var gl = null, prog = null, loc = {}, vbo = null, ibo = null, tex = null, chunks = [], SEG = 22, strands = [];
  function initGL() {
    if (window.__KK_NO_WEBGL) return false;
    try { gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) { gl = null; return false; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { gl = null; return false; }
    gl.useProgram(prog);
    ['a_s', 'a_q'].forEach(function (n) { loc[n] = gl.getAttribLocation(prog, n); });
    ['u_res', 'u_cut', 'u_dpr', 'u_ring', 'u_col', 'u_spec', 'u_field'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    packField();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, fbytes);
    gl.uniform1i(loc.u_field, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; fallback2D(); draw(); }, false);
    return true;
  }
  function buildGeometry() {
    var vps = (SEG + 1) * 2, perChunk = Math.floor(65535 / vps);
    var data = new Float32Array(strands.length * vps * 8), o = 0;
    strands.forEach(function (s) {
      for (var k = 0; k <= SEG; k++) {
        var t = k / SEG;
        for (var side = -1; side <= 1; side += 2) {
          data[o++] = s[0]; data[o++] = s[1]; data[o++] = s[2]; data[o++] = s[3];
          data[o++] = s[4]; data[o++] = s[5]; data[o++] = t; data[o++] = side;
        }
      }
    });
    var idx = new Uint16Array(perChunk * SEG * 6), q = 0;
    for (var st = 0; st < perChunk; st++) {
      var b = st * vps;
      for (var k2 = 0; k2 < SEG; k2++) {
        var a = b + k2 * 2;
        idx[q++] = a; idx[q++] = a + 1; idx[q++] = a + 2; idx[q++] = a + 1; idx[q++] = a + 3; idx[q++] = a + 2;
      }
    }
    if (!vbo) vbo = gl.createBuffer();
    if (!ibo) ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    chunks = [];
    for (var c = 0; c < strands.length; c += perChunk) chunks.push([c * vps, Math.min(perChunk, strands.length - c)]);
    gl.enableVertexAttribArray(loc.a_s); gl.enableVertexAttribArray(loc.a_q);
  }
  function drawGL(L) {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(loc.u_res, cv.width, cv.height);
    gl.uniform1f(loc.u_cut, L.cut); gl.uniform1f(loc.u_dpr, dpr); gl.uniform1f(loc.u_ring, ring);
    gl.uniform3fv(loc.u_col, L.col); gl.uniform3fv(loc.u_spec, L.spec);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    if (fieldDirty) { packField(); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, fbytes); fieldDirty = fieldLive; }
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    chunks.forEach(function (ch) {
      var off = ch[0] * 32;
      gl.vertexAttribPointer(loc.a_s, 4, gl.FLOAT, false, 32, off);
      gl.vertexAttribPointer(loc.a_q, 4, gl.FLOAT, false, 32, off + 16);
      gl.drawElements(gl.TRIANGLES, ch[1] * SEG * 6, gl.UNSIGNED_SHORT, 0);
    });
  }

  /* ---------- canvas 2D renderer (no WebGL) ---------- */
  var c2 = null, use2D = false;
  function fallback2D() { use2D = true; c2 = cv.getContext('2d'); if (!c2) { cv.style.display = 'none'; c2 = null; } hero.classList.add('hair-2d'); resize(); }
  function draw2D(L) {
    if (!c2) return;
    var w = cv.width, h = cv.height, seg = narrow ? 12 : 16;
    c2.setTransform(1, 0, 0, 1, 0, 0);
    c2.clearRect(0, 0, w, h);
    c2.lineCap = 'round';
    for (var n = 0; n < strands.length; n++) {
      var s = strands[n], back = s[5] > 0.5;
      var lockS = 0.78 + 0.44 * hash(s[1] * 53.3), b = back ? 0.42 : 0.62 + 0.6 * s[2];
      var cc = [L.col[0] * b * lockS * 255, L.col[1] * b * lockS * 255, L.col[2] * b * lockS * 255];
      c2.strokeStyle = rgb(cc);
      c2.globalAlpha = back ? 1 : 0.85;
      c2.lineWidth = (back ? 6 : 0.8 + 1.2 * s[4]) * dpr;
      c2.beginPath();
      var ringPts = [];
      for (var k = 0; k <= seg; k++) {
        var p = strandAt(s, k / seg, L.cut);
        if (k === 0) c2.moveTo(p[0] * w, p[1] * h); else c2.lineTo(p[0] * w, p[1] * h);
        var xr = (p[0] - 0.5) * 2, rg = ring + 0.075 * xr * xr;
        if (Math.abs(p[1] - rg) < 0.035) ringPts.push(p);
      }
      c2.stroke();
      if (false && !back && ringPts.length) {
        c2.strokeStyle = rgb([L.spec[0] * 255, L.spec[1] * 255, L.spec[2] * 255]);
        c2.globalAlpha = (0.25 + 0.6 * s[3]) * lockS * 0.8;
        c2.beginPath();
        ringPts.forEach(function (p, i) { if (i === 0) c2.moveTo(p[0] * w, p[1] * h); else c2.lineTo(p[0] * w, p[1] * h); });
        if (ringPts.length === 1) c2.lineTo(ringPts[0][0] * w, ringPts[0][1] * h + 4 * dpr);
        c2.stroke();
      }
    }
    /* gloss: light bands painted only where there is hair (source-atop), curved like a head */
    c2.globalAlpha = 1;
    c2.globalCompositeOperation = 'source-atop';
    var sp = 'rgba(' + Math.round(L.spec[0] * 255) + ',' + Math.round(L.spec[1] * 255) + ',' + Math.round(L.spec[2] * 255) + ',';
    for (var bx = 0; bx < 24; bx++) {
      var x0 = bx / 24, xr2 = (x0 + 1 / 48 - 0.5) * 2, ry2 = (ring + 0.075 * xr2 * xr2) * h;
      var g = c2.createLinearGradient(0, ry2 - 0.06 * h, 0, ry2 + 0.16 * h);
      g.addColorStop(0, sp + '0)'); g.addColorStop(0.27, sp + '0.55)'); g.addColorStop(0.4, sp + '0.12)'); g.addColorStop(1, sp + '0)');
      c2.fillStyle = g; c2.fillRect(x0 * w, ry2 - 0.06 * h, w / 24 + 1, 0.22 * h);
    }
    c2.globalCompositeOperation = 'source-over';
  }

  /* ---------- snipped ends that fall when the cut moves up (2D overlay) ---------- */
  var fxc = fx ? fx.getContext('2d') : null, bits = [];
  function snip(fromCut, toCut, L) {
    if (!fxc || reduce) return;
    var n = Math.min(18, Math.round((fromCut - toCut) * (narrow ? 160 : 360)));
    for (var i = 0; i < n; i++) {
      var x = Math.random(), c2x = (x - 0.5) * 2;
      var y = Math.min(1.02, toCut + 0.05 * c2x * c2x);
      if (y > 1.02) continue;
      bits.push({ x: x * W, y: y * H + Math.random() * 6, vx: (Math.random() - 0.5) * 60, vy: 20 + Math.random() * 80, a: Math.PI / 2 + (Math.random() - 0.5) * 0.6, va: (Math.random() - 0.5) * 6, len: 6 + Math.random() * (narrow ? 14 : 22), life: 1, col: L.col, k: 0.5 + Math.random() * 0.9 });
    }
    if (bits.length > 160) bits.splice(0, bits.length - 160);
  }
  function stepBits(dt) {
    if (!fxc) return false;
    fxc.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxc.clearRect(0, 0, W, H);
    if (!bits.length) return false;
    fxc.lineCap = 'round';
    for (var i = bits.length - 1; i >= 0; i--) {
      var b = bits[i];
      b.vy += 900 * dt; b.vx *= 0.98; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt * 1.25;
      if (b.life <= 0 || b.y > H + 30) { bits.splice(i, 1); continue; }
      var c = b.col;
      fxc.strokeStyle = 'rgba(' + Math.round(Math.min(255, c[0] * 255 * b.k + 20)) + ',' + Math.round(Math.min(255, c[1] * 255 * b.k + 14)) + ',' + Math.round(Math.min(255, c[2] * 255 * b.k + 14)) + ',' + Math.min(1, b.life * 1.4).toFixed(2) + ')';
      fxc.lineWidth = 1.2;
      fxc.beginPath();
      fxc.moveTo(b.x, b.y); fxc.lineTo(b.x + Math.cos(b.a) * b.len, b.y + Math.sin(b.a) * b.len);
      fxc.stroke();
    }
    return bits.length > 0;
  }

  /* ---------- scroll position, look and DOM ---------- */
  var live = !reduce;
  var cutTarget = 0, cutNow = 0, overlap = 0, look = null, ring = 0.15, ringTarget = 0.15, lastIdx = -1;
  function progress() {
    if (!live) return { p: 1, q: 0 };
    var r = hero.getBoundingClientRect(), vh = window.innerHeight;
    var cutLen = hero.offsetHeight - vh * 2;
    var y = -r.top;
    return { p: Math.min(1, Math.max(0, y / Math.max(1, cutLen))), q: Math.min(1, Math.max(0, (y - cutLen) / vh)) };
  }
  function applyDOM(L, p, q) {
    hero.style.setProperty('--hbg', rgb(L.bg));
    hero.style.setProperty('--hink', rgb(L.ink));
    if (bgA && bgB) {
      bgA.style.background = STAGES[L.i].bg; bgB.style.background = STAGES[Math.min(4, L.i + 1)].bg;
      bgB.style.clipPath = 'inset(' + ((1 - L.e) * 100).toFixed(2) + '% 0 0 0)';
    }
    if (L.idx !== lastIdx) {
      shadeEls.forEach(function (li, i) { li.classList.toggle('on', i === L.idx); li.classList.toggle('past', i < L.idx); });
      hero.setAttribute('data-shade', String(L.idx));
      lastIdx = L.idx;
    }
    if (!live) return;
    if (lock) lock.style.transform = 'translate3d(0,' + ((1 - p) * 7).toFixed(2) + 'vh,0) scale(' + (1.1 - 0.1 * p).toFixed(4) + ')';
    if (front) { var fp = Math.min(1, p / 0.16); front.style.transform = 'translate3d(0,' + (-fp * 38).toFixed(2) + 'vh,0)'; front.style.opacity = (1 - fp).toFixed(3); front.style.visibility = fp >= 1 ? 'hidden' : ''; }
    if (stage) stage.style.transform = q > 0 ? 'scale(' + (1 - 0.07 * q).toFixed(4) + ')' : '';
    if (dim) dim.style.opacity = (q * 0.65).toFixed(3);
    hero.classList.toggle('is-end', p > 0.9);
    hero.classList.toggle('is-start', p < 0.02);
    if (scis) {
      var cutting = L.moving && p > 0.02 && p < 0.97;
      scis.classList.toggle('on', cutting);
      if (cutting) {
        var sx = fine && px > 0 ? px : W * 0.7, c2x = (sx / W - 0.5) * 2;
        var sy = (cutNow + 0.05 * c2x * c2x) * H;
        var open = Math.abs(Math.sin(p * 70)) * 22;
        scis.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
        if (bladeA) bladeA.setAttribute('transform', 'rotate(' + (-open).toFixed(1) + ' 50 50)');
        if (bladeB) bladeB.setAttribute('transform', 'rotate(' + open.toFixed(1) + ' 50 50)');
      }
    }
  }

  function draw() {
    if (!look) return;
    if (gl) drawGL(look); else if (use2D) draw2D(look);
  }

  var raf = 0, last = 0, visible = true, quality = 1, slow = 0;
  function frame(now) {
    raf = 0;
    var rawDt = now - last;
    var dt = Math.min(0.05, Math.max(0.001, rawDt / 1000)); last = now;
    /* a slow device gets fewer pixels: after a run of long frames, render the canvas smaller */
    if (rawDt > 40 && rawDt < 400) slow++; else if (rawDt < 25) slow = 0;
    if (slow > 12 && quality > 0.56) { quality *= 0.75; slow = 0; resize(); }
    var pq = progress();
    var target = lookAt(pq.p);
    var prevCut = cutNow;
    cutNow += (target.cut - cutNow) * Math.min(1, dt * 9);
    if (Math.abs(target.cut - cutNow) < 0.0006) cutNow = target.cut;
    ring += (ringTarget - ring) * Math.min(1, dt * 6);
    if (Math.abs(ringTarget - ring) < 0.0005) ring = ringTarget;
    look = target; look.cut = cutNow;
    if (cutNow < prevCut - 0.0005) snip(prevCut, cutNow, look);
    var fl = fieldLive ? stepField(dt) : false; fieldLive = fl;
    /* a comb that has just stopped still holds its parting for a moment */
    if (px >= 0 && now - lastComb < 260) { partAt(px, py, 0, 0, 0); fieldLive = fl = true; }
    if (fl) fieldDirty = true;
    var bl = stepBits(dt);
    applyDOM(look, pq.p, pq.q);
    draw();
    var more = fl || bl || cutNow !== target.cut || ring !== ringTarget;
    if (more && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function resize() {
    narrow = window.innerWidth < 700;
    var r = stage.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, narrow ? 1.25 : 1.75) * quality;
    if (use2D) dpr = Math.min(dpr, 1.25);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (fx) { fx.width = cv.width; fx.height = cv.height; }
    var want = use2D ? (narrow ? [560, 260] : [1300, 640]) : (narrow ? [1100, 320] : [3200, 900]);
    SEG = narrow ? 14 : 22;
    if (strands.length !== want[0] + want[1]) {
      strands = buildStrands(want[0], want[1]);
      if (gl) buildGeometry();
    }
  }

  /* ---------- start ---------- */
  hero.classList.add('hair-js');
  if (live) hero.classList.add('hair-live'); else hero.classList.add('hair-still');
  if (!initGL()) fallback2D(); else resize();
  hero.classList.add(gl ? 'hair-gl-on' : 'hair-2d');
  var first = progress();
  look = lookAt(first.p); cutNow = look.cut;
  applyDOM(look, first.p, first.q);
  draw();
  stepBits(0);

  window.addEventListener('scroll', kick, { passive: true });
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); var pq = progress(); look = lookAt(pq.p); cutNow = look.cut; applyDOM(look, pq.p, pq.q); draw(); }, 120);
  });

  /* combing: mouse anywhere over the hair; a finger combs while it moves (page scroll is never blocked) */
  var px = -1, py = -1;
  function toStage(cx, cy) { var r = stage.getBoundingClientRect(); return [cx - r.left, cy - r.top]; }
  function moveTo(cx, cy, fresh) {
    var s = toStage(cx, cy);
    if (s[1] < 0 || s[1] > H) { px = -1; return; }
    if (px < 0 || fresh) { px = s[0]; py = s[1]; return; }
    comb(px, py, s[0], s[1]);
    px = s[0]; py = s[1];
    ringTarget = 0.15 + 0.07 * (py / H - 0.5);
    kick();
  }
  if (!reduce) {
    stage.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') moveTo(e.clientX, e.clientY, false); }, { passive: true });
    stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') px = -1; }, { passive: true });
    stage.addEventListener('touchstart', function (e) { var t = e.touches[0]; moveTo(t.clientX, t.clientY, true); }, { passive: true });
    stage.addEventListener('touchmove', function (e) { var t = e.touches[0]; moveTo(t.clientX, t.clientY, false); }, { passive: true });
    stage.addEventListener('touchend', function () { px = -1; }, { passive: true });
  }

  /* pause when off screen or hidden */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) kick(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });

  /* test hook: numbers only, no behaviour */
  window.__KK_HAIR = { mode: function () { return gl ? 'webgl' : use2D ? '2d' : 'none'; }, strands: function () { return strands.length; }, row: function (y) { var j = Math.min(FH - 1, Math.floor(y * FH)), o = []; for (var i = 0; i < FW; i += 2) o.push(Math.round(fdx[j * FW + i] * 1000)); return o.join(' '); }, busy: function () { var m = 0; for (var k = 0; k < N; k++) m = Math.max(m, Math.abs(fdx[k])); return { raf: !!raf, field: m, bits: bits.length, cut: cutNow, ring: ring, ringT: ringTarget }; } };
  root.classList.add('hair-ready');
})();
