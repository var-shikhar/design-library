// Shared helpers for the Premium demos. Our own code; no data leaves the page.
window.DEMO = (function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointer = { x: innerWidth / 2, y: innerHeight / 2, sx: innerWidth / 2, sy: innerHeight / 2, vx: 0, vy: 0, active: false };
  addEventListener('pointermove', function (e) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true; }, { passive: true });
  addEventListener('pointerleave', function () { pointer.active = false; });
  // When nobody moves the pointer (or in a small preview tile), drift it on a slow loop so the effect still shows.
  function tick(t) {
    if (!pointer.active) { pointer.x = innerWidth * (0.5 + 0.32 * Math.cos(t / 2100)); pointer.y = innerHeight * (0.5 + 0.22 * Math.sin(t / 1700)); }
    var nx = pointer.sx + (pointer.x - pointer.sx) * 0.12, ny = pointer.sy + (pointer.y - pointer.sy) * 0.12;
    pointer.vx = nx - pointer.sx; pointer.vy = ny - pointer.sy; pointer.sx = nx; pointer.sy = ny;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  function fitCanvas(c, ctx2d) {
    var dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = Math.round(c.clientWidth * dpr); c.height = Math.round(c.clientHeight * dpr);
    if (ctx2d) ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    return dpr;
  }
  // Points sampled from text drawn on a hidden canvas: the shape for particles and dot grids.
  function textPoints(text, w, h, step, font) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var size = h * 0.62; g.font = font.replace('{s}', size + 'px');
    while (g.measureText(text).width > w * 0.9 && size > 10) { size *= 0.94; g.font = font.replace('{s}', size + 'px'); }
    g.fillText(text, w / 2, h / 2);
    var d = g.getImageData(0, 0, w, h).data, pts = [];
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) pts.push([x, y]);
    return pts;
  }
  return { reduce: reduce, pointer: pointer, fitCanvas: fitCanvas, textPoints: textPoints };
})();
// A tiny WebGL helper: one full-screen quad and a fragment shader, plus textures drawn on 2D canvases.
window.GLQ = function (canvas, fragSrc) {
  var gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: false });
  if (!gl) return null;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  var p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 vUv;' + fragSrc));
  gl.linkProgram(p); gl.useProgram(p);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var units = 0;
  return {
    gl: gl,
    u: function (name) { return gl.getUniformLocation(p, name); },
    texture: function (name, source) {
      var unit = units++, t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(gl.getUniformLocation(p, name), unit);
      return function update(src) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src || source); };
    },
    draw: function () { gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 6); },
  };
};
