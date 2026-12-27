/**
 * The whole wall, seen from as near or as far as the visitor has scrolled. A curved wall of prints drawn with plain
 * WebGL, no library: one quad for a print, one for the light it throws on the wall. It draws only while something is
 * changing, and everything that changes answers the visitor: scrolling steps back, dragging turns the room, pointing
 * lifts a print off the wall, and choosing an order hangs them all again.
 */
import { colourOf } from './colour.ts';

export interface Hung { key: string; small: string; sharp?: string; group?: string }
export type Order = 'hung' | 'colour' | 'motion';
export interface Tag { index: number; x: number; y: number; w: number; h: number }
export interface GroupLabel { id: string; x: number; y: number }
export interface Scene {
  /** 0 is close up on one print, 1 is far enough back to see them all. */
  step(p: number): void;
  order(o: Order): void;
  point(x: number, y: number, touch?: boolean): number;
  leave(): void;
  turn(px: number): void; letGo(): void;
  /** Move the lifted print with the keyboard. */
  walk(dx: number, dy: number): void;
  theme(): void; resize(): void; show(on: boolean): void; end(): void;
}

const PH = 1, PW = 1.6, GX = 0.2, GY = 0.2, F = 1 / Math.tan((36 * Math.PI) / 360);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

const VS = `#version 300 es
in vec2 q; uniform vec2 pos, off, cam; uniform float turn, R, D, asp, f, s, k, pad; out vec2 uv; out vec2 ndc;
vec3 bend(vec2 p){ float a=(p.x+turn)/R; return vec3(R*sin(a), p.y, R-R*cos(a)); }
void main(){
  vec2 half_=vec2(${PW / 2}, ${PH / 2}); uv=q*(1.+pad/half_)*.5+.5; uv.y=1.-uv.y;
  vec2 c=q*(half_*s+pad); vec3 w=mix(bend(pos+c), bend(pos)+vec3(c+off, 0.), k);
  float d=D-w.z; gl_Position=vec4((w.x-cam.x)*f/asp, (w.y-cam.y)*f, 0., d); ndc=gl_Position.xy/max(d,.01);
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DArray;
in vec2 uv; in vec2 ndc; out vec4 o;
uniform sampler2DArray lo, hi; uniform float layer, sharp, ready, wash, pad, asp, s, k; uniform vec3 tint, room; uniform vec2 lamp; uniform bool thrown, dark;
void main(){
  float r=length((ndc-lamp)*vec2(asp,1.)); float lit=mix(1., 1.-smoothstep(.15,1.35,r), wash);
  if(thrown){
    vec2 d=(abs(uv-.5)-.5)*vec2(${PW},${PH})*s; float e=length(max(d,0.)); float a=1.-smoothstep(0.,pad,e); a*=a;
    o=dark ? vec4(tint,1.)*a*mix(.16,.5,lit)*(1.+k*.4) : vec4(mix(vec3(.05),tint*.75,.7),1.)*a*mix(.16,.3,lit)*(1.+k*.8);
    o*=ready; return;
  }
  vec3 c=texture(lo, vec3(uv,layer)).rgb;
  if(sharp>=0.) c=texture(hi, vec3(uv,sharp)).rgb;
  c=mix(room, c, ready);
  c=dark ? c*mix(.5,1.,max(lit,k)) : mix(c, room, (1.-max(lit,k))*.16);
  o=vec4(c,1.);
}`;

interface Item extends Hung { x: number; y: number; fx: number; fy: number; tx: number; ty: number; at: number; k: number; s: number; ox: number; oy: number; ready: number; got: boolean; sharpLayer: number; rgb: [number, number, number]; hue: number; vivid: number; light: number }

interface Plan { at: [number, number][]; w: number; h: number; labels: { id: string; x: number; y: number }[] }

/** Where every print hangs, for a room of this shape. */
function plan(items: Item[], order: Order, asp: number, groups: string[]): Plan {
  const n = items.length; const px = PW + GX, py = PH + GY;
  const at: [number, number][] = new Array(n);
  const size = (c: number, r: number) => Math.max((c * px) / asp, r * py);
  if (order === 'motion' && groups.length > 1) {
    const sets = groups.map((g) => items.map((it, i) => [it, i] as const).filter(([it]) => it.group === g).map(([, i]) => i));
    const tall = asp < 1; let bestLen = 1, best = Infinity;
    for (let len = 2; len <= 40; len++) { const lines = sets.reduce((t, s) => t + Math.ceil(s.length / len), 0); const rag = sets.reduce((t, s) => t + ((len - (s.length % len)) % len), 0) / items.length; const v = (tall ? size(len, lines + 3) : size(lines + 1.4, len)) * (1 + rag * 1.5); if (v < best) { best = v; bestLen = len; } }
    const labels: Plan['labels'] = []; const gap = tall ? 1.25 : 0.9; let line = 0;
    const lines = sets.map((s) => Math.ceil(s.length / bestLen)); const total = lines.reduce((a, b) => a + b, 0);
    const w = tall ? bestLen * px : total * px + gap * PW * (sets.length - 1), h = tall ? total * py + gap * PH * (sets.length - 1) : bestLen * py;
    sets.forEach((s, g) => {
      s.forEach((i, k) => {
        const a = Math.floor(k / bestLen), b = k % bestLen;
        at[i] = tall ? [(b + 0.5) * px - w / 2, h / 2 - (line + a + 0.5) * py - g * gap * PH] : [(line + a + 0.5) * px + g * gap * PW - w / 2, h / 2 - (b + 0.5) * py];
      });
      labels.push(tall ? { id: groups[g]!, x: -w / 2 + GX / 2, y: h / 2 - line * py - g * gap * PH } : { id: groups[g]!, x: line * px + g * gap * PW - w / 2 + GX / 2, y: h / 2 });
      line += lines[g]!;
    });
    return { at, w, h, labels };
  }
  let cols = 1, best = Infinity;
  for (let c = 3; c <= 40; c++) { const v = size(c, Math.ceil(n / c)); if (v < best) { best = v; cols = c; } }
  const rows = Math.ceil(n / cols); const w = cols * px, h = rows * py;
  const short = rows * cols - n;
  const cells: [number, number][] = [];
  // A last row that is not full hangs centred, like the end of a real hang.
  for (let r = 0; r < rows; r++) for (let c = 0; c < (r === rows - 1 ? cols - short : cols); c++) cells.push([(c + 0.5 + (r === rows - 1 ? short / 2 : 0)) * px - w / 2, h / 2 - (r + 0.5) * py]);
  const all = items.map((_, i) => i);
  if (order === 'colour') {
    // Colours run left to right round the wheel; greys, blacks and whites hang after them. Down a column, light to dark.
    const plain = (i: number) => items[i]!.vivid < 0.16;
    const turnOf = (i: number) => (items[i]!.hue + 0.06) % 1; // pinks and reds stay together at the start
    const line = [...all.filter((i) => !plain(i)).sort((a, b) => turnOf(a) - turnOf(b)), ...all.filter(plain).sort((a, b) => items[b]!.light - items[a]!.light)];
    // On a tall screen the colours run down the wall instead, and light to dark goes across.
    const tall = asp < 1, len = tall ? cols : rows;
    const spotsAll = [...cells].sort((a, b) => (tall ? b[1] - a[1] || a[0] - b[0] : a[0] - b[0] || b[1] - a[1]));
    for (let i = 0; i < n; i += len) { const part = line.slice(i, i + len).sort((a, b) => items[b]!.light - items[a]!.light); part.forEach((it, k) => { at[it] = spotsAll[i + k]!; }); }
  } else {
    // The opening pieces hang in the middle, the rest out from them.
    const out = [...cells].sort((a, b) => Math.hypot(a[0], a[1] * 1.6) - Math.hypot(b[0], b[1] * 1.6));
    all.forEach((i) => { at[i] = out[i]!; });
  }
  return { at, w, h, labels: [] };
}

export function makeScene(canvas: HTMLCanvasElement, hung: Hung[], opts: { groups: string[]; calm: boolean; reserve: () => { top: number; bottom: number }; onTag: (t: Tag | null) => void; onGroups: (g: GroupLabel[]) => void; /** Far enough back to use the room. */ onFar: (far: boolean) => void }): Scene | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const phone = matchMedia('(max-width: 760px)').matches;
  const LW = phone ? 288 : 400, LH = phone ? 180 : 250, NEAR = phone ? 5 : 15;

  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!; gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => { if (!U.has(name)) U.set(name, gl.getUniformLocation(prog, name)); return U.get(name)!; };
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'q'); const loc = gl.getAttribLocation(prog, 'q'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const array = (unit: number, w: number, h: number, n: number) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, n);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const texLo = array(0, LW, LH, hung.length), texHi = array(1, 800, 500, NEAR);
  gl.uniform1i(u('lo'), 0); gl.uniform1i(u('hi'), 1);

  const items: Item[] = hung.map((h) => ({ ...h, x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, at: 0, k: 0, s: 1, ox: 0, oy: 0, ready: 0, got: false, sharpLayer: -1, rgb: [0.5, 0.5, 0.5], hue: 0, vivid: 0, light: 0.5 }));

  /* ---- the pictures: loaded once the room is near, a few at a time ---- */
  const pads = [0, 1].map((i) => { const c = document.createElement('canvas'); [c.width, c.height] = i ? [800, 500] : [LW, LH]; return { c, g: c.getContext('2d')! }; });
  let ended = false, stale = [false, false];
  const put = (unit: 0 | 1, layer: number, img: HTMLImageElement) => {
    const { c, g } = pads[unit]!; g.drawImage(img, 0, 0, c.width, c.height);
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, unit ? texHi : texLo);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, c.width, c.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, c); stale[unit] = true;
  };
  const fetchImg = async (src: string) => { const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode(); return im; };
  let left = items.length;
  const load = async () => {
    const queue = items.map((_, i) => i);
    const worker = async () => {
      for (let i = queue.shift(); i !== undefined && !ended; i = queue.shift()) {
        try { const im = await fetchImg(items[i]!.small); if (ended) return; put(0, i, im); Object.assign(items[i]!, colourOf(im)); items[i]!.got = true; } catch { /* a missing picture leaves its place on the wall empty */ }
        left--; if (!left && order === 'colour') hang(false); wake();
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    // Then the ones seen close up, sharper.
    for (const [layer, i] of items.map((_, i) => i).filter((i) => items[i]!.sharp).slice(0, NEAR).entries()) {
      try { const im = await fetchImg(items[i]!.sharp!); if (ended) return; put(1, layer, im); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); stale[1] = false; items[i]!.sharpLayer = layer; wake(); } catch { /* the smaller picture stays */ }
    }
  };

  /* ---- the room ---- */
  let W = 1, H = 1, asp = 1, order: Order = 'hung', now: Plan = plan(items, 'hung', 1, opts.groups);
  let Dn = 3, Df = 20, R = 20, goal = opts.calm ? 1 : 0, p = goal, spin = 0, spinV = 0, holding = false;
  let lifted = -1, touchLift = false, lamp = [0, 0], lampTo = [0, 0], washTo = 0, wash = 0, dark = false, room: [number, number, number] = [0.9, 0.9, 0.9];
  let started = 0, visible = false, far = false, raf = 0, last = 0, fresh = true;

  /** What the bar and the group names need above and below the wall. */
  const edge = () => { const r = opts.reserve(); return { top: r.top + (now.labels.length ? 26 : 0), bottom: r.bottom }; };
  const place = (x: number, y: number) => { const a = (x + spin) / R; return [R * Math.sin(a), y, R - R * Math.cos(a)] as const; };
  const cam = () => {
    const e = smooth(p); const D = Dn * Math.pow(Df / Dn, e); const { top, bottom } = edge();
    const near = now.at.reduce((b, a) => (Math.hypot(...a) < Math.hypot(...b) ? a : b), now.at[0]!);
    const cy = mix(near[1], 0, e) - (((bottom - top) / H) * D) / F; const cx = mix(near[0], 0, e) + lamp[0]! * 0.35 * e;
    return { D, cx, cy, e };
  };
  type Cam = ReturnType<typeof cam>;
  const project = (x: number, y: number, c: Cam) => { const [wx, wy, wz] = place(x, y); const d = c.D - wz; return { x: (((wx - c.cx) * F) / asp / d) * 0.5 * W + W / 2, y: H / 2 - ((wy - c.cy) * F * 0.5 * H) / d, d }; };

  /** Far enough back that every print is in view, whatever shape the window is. */
  const fit = () => {
    const { top, bottom } = edge(); R = now.w * (asp < 1 ? 1.25 : 0.78);
    Dn = (0.8 * F) / (asp * (asp < 1 ? 0.8 : 0.5));
    const saved = spin; spin = 0;
    const okY = 1 - (top + bottom) / H - 0.02;
    for (Df = Dn; Df < 400; Df *= 1.02) {
      const [ex, , ez] = place(now.w / 2, 0); const d = Df - ez;
      if (d > 0.5 && (ex * F) / asp / d < 0.965 && ((now.h / 2) * F) / d < okY) break;
    }
    spin = saved;
  };
  const hang = (instant: boolean) => {
    now = plan(items, order, asp * (H / Math.max(1, H - edge().top - edge().bottom)), opts.groups); fit();
    const t = performance.now();
    items.forEach((it, i) => {
      [it.tx, it.ty] = now.at[i]!;
      if (instant || opts.calm) { it.x = it.fx = it.tx; it.y = it.fy = it.ty; it.at = 0; } else { it.fx = it.x; it.fy = it.y; it.at = t + (Math.hypot(it.tx, it.ty) / now.w) * 340; }
    });
    started = t; wake();
  };

  const draw = (c: Cam) => {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const n of [0, 1]) if (stale[n]) { gl.activeTexture(gl.TEXTURE0 + n); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); stale[n] = false; }
    gl.uniform1f(u('turn'), spin); gl.uniform1f(u('R'), R); gl.uniform1f(u('D'), c.D); gl.uniform1f(u('asp'), asp); gl.uniform1f(u('f'), F);
    gl.uniform2f(u('cam'), c.cx, c.cy); gl.uniform2f(u('lamp'), lamp[0]!, lamp[1]!); gl.uniform1f(u('wash'), wash * c.e); gl.uniform1i(u('dark'), dark ? 1 : 0); gl.uniform3f(u('room'), ...room);
    const one = (it: Item, i: number, cast: boolean) => {
      const pad = cast ? mix(0.11, 0.2, c.e) + it.k * 0.35 : 0;
      gl.uniform2f(u('pos'), it.x, it.y); gl.uniform2f(u('off'), it.ox * it.k, it.oy * it.k - (cast ? 0.07 + it.k * 0.12 : 0)); gl.uniform1f(u('s'), it.s); gl.uniform1f(u('k'), cast && !it.k ? 1e-4 : it.k); gl.uniform1f(u('pad'), pad);
      gl.uniform1f(u('layer'), i); gl.uniform1f(u('sharp'), it.sharpLayer); gl.uniform1f(u('ready'), it.ready); gl.uniform3f(u('tint'), ...it.rgb); gl.uniform1i(u('thrown'), cast ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const seen = items.map((it, i) => { const s = project(it.x, it.y, c); const half = ((PW / 2 + 0.3) * F * 0.5 * W) / asp / s.d; return { it, i, on: s.d > 0.2 && s.x + half > 0 && s.x - half < W && s.y + half > 0 && s.y - half < H }; }).filter((x) => x.on || x.it.k > 0.01);
    const flat = seen.filter((x) => x.it.k < 0.01), up = seen.filter((x) => x.it.k >= 0.01).sort((a, b) => a.it.k - b.it.k);
    for (const x of flat) one(x.it, x.i, true);
    for (const x of flat) one(x.it, x.i, false);
    for (const x of up) { one(x.it, x.i, true); one(x.it, x.i, false); }
  };

  const tick = (t: number) => {
    raf = 0; if (ended || !visible) return;
    const dt = Math.min(50, t - (last || t - 16)); last = t; let busy = false;
    const ease = (v: number, to: number, ms: number, eps = 0.0008) => { const n = opts.calm ? to : v + (to - v) * (1 - Math.exp(-dt / ms)); if (Math.abs(to - n) < eps) return to; busy = true; return n; };
    p = ease(p, goal, 90); lamp = [ease(lamp[0]!, lampTo[0]!, 130, 0.002), ease(lamp[1]!, lampTo[1]!, 130, 0.002)]; wash = ease(wash, washTo, 180, 0.004);
    if (!holding) {
      spin += spinV * dt; spinV *= Math.exp(-dt / 260); if (Math.abs(spinV) < 0.0002) spinV = 0; else busy = true;
      const lim = now.w * 0.32 * smooth(p) + now.w * 0.5 * (1 - smooth(p)); if (Math.abs(spin) > lim) spin = ease(spin, Math.sign(spin) * lim, 110);
    }
    for (const it of items) {
      if (it.at) { const q = clamp((t - it.at) / 760, 0, 1); const e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; it.x = mix(it.fx, it.tx, e); it.y = mix(it.fy, it.ty, e); it.s = 1 + Math.sin(Math.PI * q) * 0.12; if (q === 1) { it.at = 0; it.s = 1; } busy = true; }
      if (it.got && it.ready < 1) it.ready = ease(it.ready, 1, 120, 0.02);
    }
    const c = cam(); let tag: Tag | null = null;
    items.forEach((it, i) => {
      const up = i === lifted; if (!up && it.k === 0) return;
      it.k = ease(it.k, up ? 1 : 0, up ? 70 : 90, 0.004);
      const s = project(it.x, it.y, c); const flat = (PW * F * 0.5 * W) / asp / s.d; const flatH = (flat / PW) * PH;
      const want = Math.max(flat * 1.06, touchLift ? W * 0.66 : clamp(W * 0.2, 220, 330));
      it.s = mix(1, want / flat, it.k);
      const w = flat * it.s, h = flatH * it.s; const { top, bottom } = edge();
      const sx = clamp(s.x, want / 2 + 14, W - want / 2 - 14), sy = clamp(s.y, top + (want / PW) / 2 + 10, H - bottom - (want / PW) / 2 - (touchLift ? 74 : 62));
      it.ox = (((sx - s.x) / (0.5 * W)) * asp * s.d) / F; it.oy = ((s.y - sy) / (0.5 * H)) * s.d / F;
      if (up) tag = { index: i, x: mix(s.x, sx, it.k), y: mix(s.y, sy, it.k), w, h };
      if (it.k === 0) { it.s = 1; it.ox = it.oy = 0; }
    });
    opts.onTag(tag);
    opts.onGroups(now.labels.map((l) => { const s = project(l.x, l.y, c); return { id: l.id, x: s.x, y: s.y }; }));
    if (far !== p > 0.82) { far = !far; opts.onFar(far); }
    draw(c);
    if (busy || holding || fresh) { fresh = false; wake(); } else last = 0;
  };
  const wake = () => { if (!raf && visible && !ended) raf = requestAnimationFrame(tick); };

  const readTheme = () => {
    const s = getComputedStyle(document.documentElement); const hex = s.getPropertyValue('--bg').trim(); const n = parseInt(hex.slice(1), 16);
    room = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; dark = room[0] < 0.5; fresh = true; wake();
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect(); if (!r.width || (Math.round(r.width) === W && Math.round(r.height) === H)) return;
    W = Math.round(r.width); H = Math.round(r.height); asp = W / H; const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fresh = true; hang(true);
  };
  const lost = (e: Event) => { e.preventDefault(); ended = true; opts.onTag(null); canvas.dispatchEvent(new CustomEvent('room-lost')); };
  canvas.addEventListener('webglcontextlost', lost);
  readTheme(); resize(); void load();

  return {
    step(v) { goal = opts.calm ? 1 : clamp(v, 0, 1); if (goal < 0.55 && touchLift) lifted = -1; wake(); },
    order(o) { order = o; lifted = -1; spinV = 0; hang(false); },
    point(x, y, touch = false) {
      lampTo = [(x / W) * 2 - 1, 1 - (y / H) * 2]; washTo = 1; const c = cam();
      let hit = -1, best = Infinity;
      items.forEach((it, i) => { const s = project(it.x, it.y, c); const w = ((PW + GX) * F * 0.5 * W) / asp / s.d, h = (w / (PW + GX)) * (PH + GY); const dx = Math.abs(x - s.x) / w, dy = Math.abs(y - s.y) / h; if (dx < 0.5 && dy < 0.5 && dx + dy < best) { best = dx + dy; hit = i; } });
      if (performance.now() - started < 700) hit = -1;
      lifted = hit; touchLift = touch; wake(); return hit;
    },
    leave() { lifted = -1; washTo = 0; lampTo = [0, 0]; wake(); },
    turn(px) { holding = true; const c = cam(); const by = (px / (0.5 * W)) * asp * c.D / F; const lim = now.w * 0.4; spin = clamp(spin + by, -lim - 1, lim + 1); spinV = mix(spinV, by / 16, 0.5); if (!touchLift) lifted = -1; wake(); },
    letGo() { holding = false; if (opts.calm) spinV = 0; wake(); },
    walk(dx, dy) {
      const from = lifted < 0 ? { x: 0, y: 0 } : items[lifted]!; let hit = lifted, best = Infinity;
      items.forEach((it, i) => { if (i === lifted) return; const ax = it.x - from.x, ay = it.y - from.y; const along = ax * dx + ay * dy, across = Math.abs(ax * dy) + Math.abs(ay * dx); if (lifted >= 0 && along < 0.3) return; const v = lifted < 0 ? Math.hypot(ax, ay) : along + across * 3; if (v < best) { best = v; hit = i; } });
      lifted = hit; touchLift = false; washTo = 1; if (hit >= 0) { const s = project(items[hit]!.x, items[hit]!.y, cam()); lampTo = [(s.x / W) * 2 - 1, 1 - (s.y / H) * 2]; } wake();
    },
    theme: readTheme, resize,
    show(on) { visible = on; if (on) { fresh = true; last = 0; wake(); } },
    end() { ended = true; cancelAnimationFrame(raf); canvas.removeEventListener('webglcontextlost', lost); gl.deleteTexture(texLo); gl.deleteTexture(texHi); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
