/**
 * The colour a design leaves in the eye, read from its own picture, so a new piece needs no extra step: its light on the
 * wall and its place in the colour order both come from here.
 */
export interface Colour { rgb: [number, number, number]; /** 0 to 1 round the wheel. */ hue: number; /** How much of the picture is vivid, 0 to 1. */ vivid: number; light: number }

export function colourOf(img: CanvasImageSource): Colour {
  const c = document.createElement('canvas'); c.width = 32; c.height = 20;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, 32, 20);
  const d = g.getImageData(0, 0, 32, 20).data; const n = d.length / 4;
  const bins = new Float32Array(24); const px: [number, number, number, number, number][] = [];
  let light = 0, vivid = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]! / 255, gg = d[i + 1]! / 255, b = d[i + 2]! / 255; const max = Math.max(r, gg, b), ch = max - Math.min(r, gg, b);
    let h = ch < 0.004 ? 0 : max === r ? ((gg - b) / ch + 6) % 6 : max === gg ? (b - r) / ch + 2 : (r - gg) / ch + 4; h /= 6;
    light += 0.3 * r + 0.59 * gg + 0.11 * b; if (ch > 0.13) { vivid++; bins[Math.floor(h * 24) % 24]! += ch; }
    px.push([r, gg, b, h, ch]);
  }
  // The strongest hue, counting its neighbours, then the average of the pixels near it.
  let top = 0, most = -1; for (let i = 0; i < 24; i++) { const v = bins[i]! + 0.6 * (bins[(i + 1) % 24]! + bins[(i + 23) % 24]!); if (v > most) { most = v; top = i; } }
  const peak = (top + 0.5) / 24; let R = 0, G = 0, B = 0, W = 1e-6, H = 0;
  for (const [r, gg, b, h, ch] of px) { const off = ((h - peak + 1.5) % 1) - 0.5; const w = vivid ? (Math.abs(off) < 0.07 ? ch * ch : 0) : 1; R += r * w; G += gg * w; B += b * w; H += off * w; W += w; }
  return { rgb: [R / W, G / W, B / W], hue: vivid ? (peak + H / W + 1) % 1 : 0, vivid: vivid / n, light: light / n };
}
