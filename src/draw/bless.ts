import { canvas } from './pen';

/** Four golds from shade to shine, in the order of BLESSINGS: bright, green, white and rose. */
const GOLD: [string, string, string, string][] = [['#7a4a0c', '#e3a52c', '#ffdf78', '#fffbe0'], ['#575a18', '#bfac38', '#efe080', '#fdfbd8'], ['#7b7078', '#cdc2bf', '#f6efe8', '#ffffff'], ['#94483a', '#e4967a', '#ffccb6', '#fff2ea']];
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const step = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Turns brightness into metal. */
function metal(n: number) { const s = GOLD[n].map(rgb), at = [0, 0.42, 0.74, 1]; return (v: number) => { v = Math.max(0, Math.min(1, v)); let i = 0; while (i < 2 && v > at[i + 1]) i++; const t = (v - at[i]) / (at[i + 1] - at[i]); return [0, 1, 2].map((k) => s[i][k] + (s[i + 1][k] - s[i][k]) * t); }; }

/** Gold for the ornament already painted on a piece: lines, rims and carved edges, never the flat parts or the soft shadow. `u` is how many pixels one drawing unit takes, `top` the row under which the work begins when a plant grows out of it. */
export function gild(work: HTMLCanvasElement, n: number, u: number, top: number, strong = 1): HTMLCanvasElement | null {
  const W = work.width, H = work.height, from = Math.max(0, Math.floor(top)), all = H > from ? work.getContext('2d')!.getImageData(0, from, W, H - from).data : null; let x0 = W, y0 = H, x1 = 0, y1 = 0; if (!all) return null;
  for (let y = from; y < H; y++) for (let x = 0; x < W; x++) if (all[((y - from) * W + x) * 4 + 3] > 190) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } if (x1 <= x0) return null;
  const w = x1 - x0, h = y1 - y0, out = canvas(W, H), src = work.getContext('2d')!.getImageData(x0, y0, w, h), d = src.data, N = w * h, Y = new Float32Array(N), M = new Float32Array(N), m = metal(n);
  for (let i = 0; i < N; i++) { M[i] = d[i * 4 + 3] > 190 ? 1 : 0; Y[i] = M[i] * (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11); }
  const blur = (a: Float32Array, r: number) => { let o = a; for (const [s, len, lines, gap] of [[1, w, h, w], [w, h, w, 1]]) { const q = new Float32Array(N); for (let l = 0; l < lines; l++) { let sum = 0; for (let k = -r; k < len; k++) { if (k + r < len) sum += o[l * gap + (k + r) * s]; if (k - r - 1 >= 0) sum -= o[l * gap + (k - r - 1) * s]; if (k >= 0) q[l * gap + k * s] = sum; } } o = q; } return o; };
  const R = Math.max(2, Math.round(3.2 * u)), A = blur(Y, R), B = blur(M, R), e = new Float32Array(N); for (let i = 0; i < N; i++) if (M[i]) e[i] = step(7, 26, Math.abs(Y[i] - A[i] / B[i])) * 255;
  const r1 = Math.max(1, Math.round(0.35 * u)), soft = blur(e, r1), area = (2 * r1 + 1) ** 2; for (let i = 0; i < N; i++) { const a = soft[i] / area, v = m(0.5 + (Y[i] - A[i] / Math.max(1, B[i])) / 110 + (Y[i] - 128) / 620); for (let k = 0; k < 3; k++) d[i * 4 + k] = v[k]; d[i * 4 + 3] = M[i] * Math.min(235, a * 1.25) * strong; }
  out.getContext('2d')!.putImageData(src, x0, y0); return out;
}
