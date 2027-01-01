import type { FurnId } from '../data/furniture';
import { canvas, type Ctx } from './pen';

/** What the god of art adds. `soft` is the finished piece, `hard` the same without its shadow, both as large as the target; `u` is how many pixels one drawing unit takes and `top` the row where clay begins under a plant. */
export interface Piece { id: FurnId; soft: HTMLCanvasElement; hard: HTMLCanvasElement; u: number; top: number; flip: boolean; back: boolean }
type Box = [x: number, y: number, w: number, h: number];
const sheet = (p: Piece) => canvas(p.soft.width, p.soft.height);
const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
function boxOf(p: Piece): Box {
  const W = p.hard.width, H = p.hard.height, d = ctx(p.hard).getImageData(0, 0, W, H).data; let a = W, b = H, c = 0, e = 0;
  for (let y = Math.max(0, Math.floor(p.top)); y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3]) { a = Math.min(a, x); c = Math.max(c, x + 1); b = Math.min(b, y); e = Math.max(e, y + 1); } return [a, b, c - a, e - b];
}
/** Four golds, from shade to shine: one for each pattern. */
const GOLD: [string, string, string, string][] = [['#7a4a0c', '#e3a52c', '#ffdf78', '#fffbe0'], ['#575a18', '#bfac38', '#efe080', '#fdfbd8'], ['#7b7078', '#cdc2bf', '#f6efe8', '#ffffff'], ['#94483a', '#e4967a', '#ffccb6', '#fff2ea']];
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const step = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Turns brightness into metal. */
function metal(n: number) { const s = GOLD[n].map(rgb), at = [0, 0.42, 0.74, 1]; return (v: number) => { v = Math.max(0, Math.min(1, v)); let i = 0; while (i < 2 && v > at[i + 1]) i++; const t = (v - at[i]) / (at[i + 1] - at[i]); return [0, 1, 2].map((k) => s[i][k] + (s[i + 1][k] - s[i][k]) * t); }; }

/** The ornament that is already painted on the piece turns to gold: lines, rims and carved edges, never the flat parts. */
export function gild(p: Piece, n: number, strong = 1): HTMLCanvasElement {
  const [x0, y0, w, h] = boxOf(p), out = sheet(p), g = ctx(out), src = ctx(p.soft).getImageData(x0, y0, w, h), mask = ctx(p.hard).getImageData(x0, y0, w, h).data, d = src.data, N = w * h, Y = new Float32Array(N), M = new Float32Array(N), m = metal(n);
  for (let i = 0; i < N; i++) { M[i] = mask[i * 4 + 3] ? 1 : 0; Y[i] = M[i] * (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11); }
  const blur = (a: Float32Array, r: number) => { let o = a; for (const [s, len, lines, gap] of [[1, w, h, w], [w, h, w, 1]]) { const q = new Float32Array(N); for (let l = 0; l < lines; l++) { let sum = 0; for (let k = -r; k < len; k++) { if (k + r < len) sum += o[l * gap + (k + r) * s]; if (k - r - 1 >= 0) sum -= o[l * gap + (k - r - 1) * s]; if (k >= 0) q[l * gap + k * s] = sum; } } o = q; } return o; };
  const R = Math.max(2, Math.round(3.2 * p.u)), A = blur(Y, R), B = blur(M, R), e = new Float32Array(N); for (let i = 0; i < N; i++) if (M[i]) e[i] = step(7, 26, Math.abs(Y[i] - A[i] / B[i])) * 255;
  const r1 = Math.max(1, Math.round(0.35 * p.u)), soft = blur(e, r1), area = (2 * r1 + 1) ** 2; for (let i = 0; i < N; i++) { const a = soft[i] / area, v = m(0.5 + (Y[i] - A[i] / Math.max(1, B[i])) / 110 + (Y[i] - 128) / 620); for (let k = 0; k < 3; k++) d[i * 4 + k] = v[k]; d[i * 4 + 3] = M[i] * Math.min(235, a * 1.25) * strong; }
  g.putImageData(src, x0, y0); return out;
}

/** Where a spray goes on each piece, as shares of its box: the middle, how large (of the smaller side), how it turns, and how the surface leans. */
const PLACE: Partial<Record<FurnId, [x: number, y: number, size: number, turn: number, lean: number]>> = {
  pot: [0.42, 0.52, 0.5, 0, 0], vase: [0.36, 0.64, 0.42, 0, 0], vased: [0.42, 0.62, 0.46, 0, 0], jar: [0.36, 0.63, 0.4, 0, 0], teaset: [0.27, 0.68, 0.36, 0.1, 0.12], mailbox: [0.73, 0.47, 0.24, 0, -0.5], clock: [0.3, 0.52, 0.26, 0, 0], fountain: [0.3, 0.8, 0.3, 0.15, 0.2], shelfc: [0.27, 0.7, 0.32, 0, 0.45], picture: [0.2, 0.74, 0.34, 0, -0.5], screen: [0.18, 0.66, 0.34, 0, 0.45],
};
/** A small seal for the gilded look: where, and how large. */
const SEAL: typeof PLACE = { pot: [0.24, 0.42, 0.19, -0.2, 0.1], vase: [0.27, 0.87, 0.15, 0, 0.1], vased: [0.3, 0.85, 0.2, 0, 0.1], jar: [0.24, 0.79, 0.15, 0, 0.12], teaset: [0.18, 0.66, 0.17, 0, 0.1], mailbox: [0.74, 0.5, 0.14, 0, -0.5], clock: [0.5, 0.17, 0.11, 0, 0], fountain: [0.24, 0.79, 0.15, 0, 0.25], shelfc: [0.25, 0.16, 0.12, 0, 0.45], picture: [0.1, 0.87, 0.13, 0, -0.5], screen: [0.1, 0.77, 0.13, 0, 0.45] };
/** One seal in the gold of its pattern: three stars, a sprig, a cloud or a blossom. */
export const seal = (p: Piece, n: number) => lay(p, n, SEAL[p.id] ?? [0.24, 0.8, 0.15, 0, 0], ([(g, t) => { star(g, t, -0.1, 0.1, 1); star(g, t, 0.75, -0.6, 0.5); star(g, t, 0.72, 0.62, 0.34); }, (g, t) => { vine(g, t, [-0.5, 1], [-0.3, 0.4], [0.1, 0.2], [0.15, -0.7], 0.07, 0.4); for (const [x, y, a] of [[-0.24, 0.5, -2.6], [-0.18, 0.4, -0.3], [0, 0.05, -2.5], [0.06, -0.05, -0.5], [0.15, -0.6, -1.4]]) leaf(g, t, x, y, a, 0.72); }, (g, t) => cloud(g, t, 0, 0, 0.85), (g, t) => flower(g, t, 0, 0, 1)] as ((g: Ctx, t: Tone) => void)[])[n]);
/** One picture in gold lacquer, set to one side as a painter would sign a piece, never repeated. */
export const spray = (p: Piece, n: number) => lay(p, n, PLACE[p.id] ?? [0.38, 0.62, 0.4, 0, 0], SPRAY[n]);
function lay(p: Piece, n: number, [fx, fy, k, turn, lean]: [number, number, number, number, number], draw: (g: Ctx, t: Tone) => void): HTMLCanvasElement {
  const [x0, y0, w, h] = boxOf(p), out = sheet(p), g = ctx(out), S = Math.min(w, h) * k, f = p.flip ? -1 : 1, cx = x0 + w * (p.flip ? 1 - fx : fx), cy = y0 + h * fy, art = (c: Ctx, tone: Tone) => { c.save(); c.translate(cx, cy); c.transform(f, lean, 0, 1, 0, 0); c.rotate(turn); c.scale(S, S); draw(c, tone); c.restore(); };
  const [a, b, c, d] = GOLD[n], shine = g.createLinearGradient(cx - S, cy - S, cx + S, cy + S); ([[0, c], [0.22, d], [0.4, b], [0.62, c], [0.78, d], [1, b]] as const).forEach(([t, q]) => shine.addColorStop(t, q));
  for (const [dx, dy] of [[0.7, 0.9], [-0.4, 0], [0.4, 0], [0, -0.4]]) { g.save(); g.globalAlpha = 0.5; g.translate(dx * p.u * 0.7, dy * p.u * 0.7); art(g, { fill: a, cut: a, fat: 0.02 }); g.restore(); }
  art(g, { fill: shine, cut: a + 'c0', fat: 0 }); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(p.hard, 0, 0); return out;
}
interface Tone { fill: string | CanvasGradient; cut: string; fat: number }
type Pt = [number, number];
/** A line that is thick in the middle and thin at its ends, along a curve. */
function vine(g: Ctx, t: Tone, a: Pt, b: Pt, c: Pt, d: Pt, w: number, from = 0.15) {
  const at = (u: number): Pt => { const v = 1 - u; return [0, 1].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]) as Pt; }, L: Pt[] = [], R: Pt[] = [];
  for (let i = 0; i <= 28; i++) { const u = i / 28, [x, y] = at(u), [x1, y1] = at(Math.min(1, u + 0.01)), [x2, y2] = at(Math.max(0, u - 0.01)), l = Math.hypot(x1 - x2, y1 - y2) || 1, k = w * (from + (1 - from) * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12))) + t.fat; L.push([x - ((y1 - y2) / l) * k, y + ((x1 - x2) / l) * k]); R.unshift([x + ((y1 - y2) / l) * k, y - ((x1 - x2) / l) * k]); }
  g.fillStyle = t.fill; g.beginPath(); for (const q of [...L, ...R]) g.lineTo(...q); g.closePath(); g.fill(); return at;
}
function leaf(g: Ctx, t: Tone, x: number, y: number, a: number, s: number) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = t.fill; const k = s + t.fat * 2; g.beginPath(); g.moveTo(-t.fat, 0); g.bezierCurveTo(k * 0.25, -k * 0.42, k * 0.7, -k * 0.34, k, 0); g.bezierCurveTo(k * 0.65, k * 0.2, k * 0.25, k * 0.26, -t.fat, 0); g.fill(); if (!t.fat) { g.strokeStyle = t.cut; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(s * 0.1, 0); g.quadraticCurveTo(s * 0.5, -s * 0.08, s * 0.85, 0); g.stroke(); } g.restore(); }
function star(g: Ctx, t: Tone, x: number, y: number, s: number) { const k = s + t.fat * 1.6; g.fillStyle = t.fill; g.beginPath(); g.moveTo(x, y - k); for (let i = 0; i < 4; i++) { const a = (i + 1) * (Math.PI / 2) - Math.PI / 2, m = a - Math.PI / 4; g.quadraticCurveTo(x + Math.cos(m) * k * 0.12, y + Math.sin(m) * k * 0.12, x + Math.cos(a) * k, y + Math.sin(a) * k); } g.fill(); }
function flower(g: Ctx, t: Tone, x: number, y: number, s: number, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(1, 0.94); g.fillStyle = t.fill; for (let i = 0; i < 5; i++) { g.save(); g.rotate((i * Math.PI * 2) / 5); const k = s + t.fat * 1.4; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-k * 0.75, -k * 0.35, -k * 0.5, -k * 1.1, 0, -k * 0.92); g.bezierCurveTo(k * 0.5, -k * 1.1, k * 0.75, -k * 0.35, 0, 0); g.fill(); g.restore(); }
  if (!t.fat) { g.strokeStyle = g.fillStyle = t.cut; g.lineWidth = s * 0.06; for (let i = 0; i < 5; i++) { g.save(); g.rotate(((i + 0.5) * Math.PI * 2) / 5); g.beginPath(); g.moveTo(0, -s * 0.12); g.lineTo(0, -s * 0.62); g.stroke(); g.rotate(-Math.PI / 5); g.beginPath(); g.moveTo(0, -s * 0.1); g.lineTo(0, -s * 0.38); g.stroke(); g.beginPath(); g.arc(0, -s * 0.43, s * 0.055, 0, 7); g.fill(); g.restore(); } } g.restore();
}
function cloud(g: Ctx, t: Tone, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); const f = t.fat / s; g.strokeStyle = t.fill; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 0.13 + f * 2;
  g.beginPath(); g.moveTo(-1.5, 0.5); g.quadraticCurveTo(-0.9, 0.36, -0.62, 0.42); g.bezierCurveTo(-1.02, 0.1, -0.72, -0.42, -0.28, -0.24); g.bezierCurveTo(-0.2, -0.86, 0.62, -0.84, 0.64, -0.2); g.bezierCurveTo(1.08, -0.34, 1.24, 0.3, 0.84, 0.44); g.quadraticCurveTo(1.3, 0.5, 1.75, 0.34); g.stroke();
  g.lineWidth = 0.09 + f * 2; g.beginPath(); g.arc(0.2, -0.22, 0.24, -0.2, 4.4); g.stroke(); g.beginPath(); g.arc(-0.42, 0.1, 0.16, 3.2, 7.6); g.stroke(); g.beginPath(); g.arc(0.72, 0.12, 0.15, 3.4, 7.9); g.stroke(); g.beginPath(); g.moveTo(-0.5, 0.66); g.quadraticCurveTo(0.3, 0.52, 1.1, 0.7); g.stroke(); g.restore();
}
const SPRAY: ((g: Ctx, t: Tone) => void)[] = [
  (g, t) => { // a thin moon with stars trailing from it
    g.fillStyle = t.fill; g.beginPath(); g.arc(-0.35, 0.25, 0.5 + t.fat, 0.5, 4.5); g.bezierCurveTo(-0.95, 0.05, -0.62, 0.72, -0.35 + Math.cos(0.5) * 0.5, 0.25 + Math.sin(0.5) * 0.5); g.fill();
    const S: [number, number, number][] = [[-0.18, 0.12, 0.3], [0.3, -0.18, 0.15], [0.52, -0.55, 0.24], [0.95, -0.72, 0.12], [0.42, 0.42, 0.11], [-0.2, -0.62, 0.13]]; g.strokeStyle = t.fill; g.lineWidth = 0.022 + t.fat; g.beginPath(); g.moveTo(S[0][0], S[0][1]); for (const q of S.slice(1, 4)) g.lineTo(q[0], q[1]); g.stroke(); for (const q of S) star(g, t, ...q); g.fillStyle = t.fill; for (const [x, y] of [[0.08, -0.45], [0.75, -0.25], [0.15, 0.62], [0.72, 0.2]]) { g.beginPath(); g.arc(x, y, 0.032 + t.fat, 0, 7); g.fill(); }
  },
  (g, t) => { // one vine climbing
    const at = vine(g, t, [-0.55, 1], [-1, 0.2], [0.55, 0.2], [0.35, -0.95], 0.035, 0.3); vine(g, t, at(0.45), [0.3, 0.45], [0.75, 0.4], [0.7, 0.02], 0.022); vine(g, t, at(0.72), [-0.1, -0.35], [-0.5, -0.3], [-0.42, -0.68], 0.02);
    for (const [u, a, s] of [[0.14, -2.5, 0.34], [0.2, 0.1, 0.36], [0.36, -2.2, 0.36], [0.55, -2.5, 0.3], [0.64, -0.3, 0.38], [0.84, -0.5, 0.3], [0.9, -2.4, 0.26], [1, -1.5, 0.24]]) leaf(g, t, ...at(u), a, s); leaf(g, t, 0.7, 0.05, -1.5, 0.26); leaf(g, t, 0.62, 0.3, 0.4, 0.22); leaf(g, t, -0.42, -0.65, -1.7, 0.22); g.fillStyle = t.fill; for (const [x, y] of [[0.02, 0.03], [0.1, -0.05], [0.1, 0.08]]) { g.beginPath(); g.arc(x - 0.28, y - 0.12, 0.05 + t.fat, 0, 7); g.fill(); }
  },
  (g, t) => { cloud(g, t, -0.1, 0.32, 0.56); cloud(g, t, 0.42, -0.5, 0.34); g.strokeStyle = t.fill; g.lineCap = 'round'; g.lineWidth = 0.035 + t.fat; for (const [x, y, l] of [[-0.75, -0.25, 0.4], [-0.5, -0.38, 0.5], [0.45, 0.86, 0.45]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 0.06, x + l, y); g.stroke(); } },
  (g, t) => { // a branch in bloom
    const at = vine(g, t, [-0.95, 0.85], [-0.35, 0.7], [-0.1, 0.05], [0.75, -0.75], 0.045, 0.25); vine(g, t, at(0.42), [0.1, 0.45], [0.35, 0.5], [0.72, 0.35], 0.025); vine(g, t, at(0.62), [-0.05, -0.3], [-0.2, -0.45], [-0.25, -0.72], 0.022);
    flower(g, t, -0.12, 0.12, 0.42, 0.3); flower(g, t, 0.5, -0.42, 0.28, -0.4); flower(g, t, 0.62, 0.36, 0.2, 0.8); for (const [x, y, s] of [[-0.25, -0.72, 0.085], [0.78, -0.78, 0.075], [0.12, -0.42, 0.06], [-0.62, 0.58, 0.07]]) { g.fillStyle = t.fill; g.beginPath(); g.arc(x, y, s + t.fat, 0, 7); g.fill(); } leaf(g, t, 0.92, -0.12, 2.2, 0.13); leaf(g, t, 0.1, 0.84, 0.6, 0.14);
  },
];
