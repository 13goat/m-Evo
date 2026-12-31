import type { Ctx } from './pen';

/** Two stars give a soft gloss, three a bright one with light running over it. One star stays plain, never dirty. */
export type Shine = 1 | 2 | 3;
const step = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Polishes what is drawn on a canvas. `mask` holds how much of each pixel may shine, 0 to 1; without it everything does. */
export function gloss(c: HTMLCanvasElement, shine: Shine, mask?: Float32Array) {
  if (shine < 2) return; const g = c.getContext('2d', { willReadFrequently: true })!, W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), p = d.data, a = shine === 3 ? 1 : 0.5;
  let x0 = W, y0 = H, x1 = 0, y1 = 0; const on = (i: number) => (p[i * 4 + 3] > 30 ? (mask ? mask[i] : 1) : 0);
  for (let i = 0; i < W * H; i++) if (on(i) > 0.3) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 <= x0 || y1 <= y0) return; const bw = x1 - x0, bh = y1 - y0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x, m = on(i); if (!m) continue; const q = i * 4, l = (p[q] * 0.3 + p[q + 1] * 0.59 + p[q + 2] * 0.11) / 255;
    const u = (x - x0) / bw + ((y - y0) / bh) * 0.55, band = Math.exp(-(((u - 0.52) / 0.07) ** 2)) + 0.6 * Math.exp(-(((u - 0.72) / 0.025) ** 2)); // one broad and one thin streak of light
    const lit = Math.min(0.85, (step(0.5, 0.95, l) * 0.4 + band * (0.16 + l * 0.42)) * a * m), rich = 1 + 0.3 * a * m;
    for (let j = 0; j < 3; j++) { const v = l * 255 + (p[q + j] - l * 255) * rich; p[q + j] = v + ((j === 2 ? 240 : 255) - v) * lit; }
  }
  g.putImageData(d, 0, 0);
}
/** A four-pointed glint for small pictures. */
export function glint(g: Ctx, x: number, y: number, r: number) { g.fillStyle = '#ffffff'; g.strokeStyle = '#ffd24a'; g.lineWidth = r * 0.16; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, k = i % 2 ? r * 0.26 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); g.stroke(); g.fill(); }
