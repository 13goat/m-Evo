import { FURN, type FurnId } from '../data/furniture';
import { size } from '../systems/room';
import type { CraftId } from '../data/crafts';
import { dark, dot, flower, light, line, mix, oval, poly, shape, type Ctx } from './pen';
import { putBench, putFurn, sheet } from './art';

/** One room cell on screen: a 2:1 diamond, and how tall one cell of height is. */
export const HW = 40, HH = 20, HZ = 40;
export const iso = (x: number, y: number, z = 0): [number, number] => [(x - y) * HW, (x + y) * HH - z * HZ];
export const unIso = (sx: number, sy: number): [number, number] => [(sx / HW + sy / HH) / 2, (sy / HH - sx / HW) / 2];

type Part = { x: number; y: number; z: number; w: number; d: number; h: number; c: string; k?: 'box' | 'cyl' | 'ball' | 'leaf' | 'glow' | 'flower' | 'water' };
const b = (x: number, y: number, z: number, w: number, d: number, h: number, c: string, k: Part['k'] = 'box'): Part => ({ x, y, z, w, d, h, c, k });
const legs = (w: number, d: number, h: number, c: string, i = 0.12, t = 0.14) => [[i, i], [w - i - t, i], [i, d - i - t], [w - i - t, d - i - t]].map(([x, y]) => b(x, y, 0, t, t, h, c));
const W = '#b9783c', W2 = '#d9a05c', RED = '#e8705a', CREAM = '#fff0d8', GREEN = '#6fae45';

/** Furniture as small coloured solids in cell units, facing the front-left wall (towards +y) at r = 0. */
const PARTS: Partial<Record<FurnId, Part[]>> = {
  cushion: [b(0.12, 0.12, 0, 0.76, 0.76, 0.24, '#f59ab0', 'cyl'), b(0.42, 0.42, 0.24, 0.16, 0.16, 0.05, CREAM, 'cyl')],
  stool: [...legs(1, 1, 0.42, W), b(0.08, 0.08, 0.42, 0.84, 0.84, 0.12, W2), b(0.08, 0.08, 0.54, 0.84, 0.13, 0.62, W2)],
  table: [...legs(2, 2, 0.6, W, 0.2, 0.18), b(0.06, 0.06, 0.6, 1.88, 1.88, 0.13, W2), b(0.7, 0.7, 0.73, 0.6, 0.6, 0.03, CREAM, 'cyl'), b(0.88, 0.88, 0.76, 0.24, 0.24, 0.24, '#5aa3a0', 'cyl'), b(0.86, 0.86, 0.98, 0.28, 0.28, 0.28, '#ffd6e2', 'flower')],
  shelf: [b(0.04, 0.08, 0, 1.92, 0.1, 1.9, dark(W, 0.2)), b(0.04, 0.18, 0, 0.1, 0.6, 1.9, W), ...[0, 0.62, 1.24].flatMap((z, i) => [b(0.14, 0.18, z, 1.72, 0.6, 0.1, W2), ...['#e8705a', '#5aa3a0', '#ffd24a', '#7a8ad0', '#8fcf6a'].slice(0, 5 - (i % 2)).map((c, j) => b(0.22 + j * 0.27 + (i % 2) * 0.2, 0.3, z + 0.1, 0.2, 0.4, 0.34 + ((j * 7 + i * 3) % 4) * 0.04, c))]), b(1.86, 0.18, 0, 0.1, 0.6, 1.9, W), b(0.04, 0.08, 1.9, 1.92, 0.74, 0.1, W2)],
  vase: [b(0.34, 0.34, 0, 0.32, 0.32, 0.1, '#b9583a', 'cyl'), b(0.2, 0.2, 0.1, 0.6, 0.6, 0.34, '#d9764a', 'cyl'), b(0.18, 0.18, 0.44, 0.64, 0.64, 0.14, CREAM, 'cyl'), b(0.26, 0.26, 0.58, 0.48, 0.48, 0.22, '#5aa3a0', 'cyl'), b(0.22, 0.22, 0.8, 0.56, 0.56, 0.56, '#ffb3c8', 'flower')],
  shelfc: [b(0.04, 0.08, 0, 1.92, 0.1, 1.9, dark(W, 0.35)), b(0.04, 0.18, 0, 0.14, 0.62, 1.9, dark(W, 0.1)), ...[0, 0.62, 1.24].flatMap((z, i) => [b(0.18, 0.18, z, 1.64, 0.6, 0.1, W2), ...['#7a8ad0', '#e8705a', '#8fcf6a', '#ffd24a'].slice(0, 4 - (i % 2)).map((c, j) => b(0.3 + j * 0.3 + (i % 2) * 0.2, 0.3, z + 0.1, 0.2, 0.4, 0.34 + ((j * 5 + i * 3) % 4) * 0.04, c))]), b(1.82, 0.18, 0, 0.14, 0.62, 1.9, dark(W, 0.1)), b(0, 0.04, 1.9, 2, 0.82, 0.14, W2), b(0.3, 0.3, 2.04, 1.4, 0.2, 0.18, W), b(0.8, 0.25, 2.04, 0.4, 0.3, 0.36, '#e3b04b')],
  screen: [0, 0.66, 1.32].flatMap((x, i) => [b(x + 0.02, 0.4, 0, 0.64, 0.12, 1.8, W), b(x + 0.1, 0.52, 0.18, 0.48, 0.03, 1.44, CREAM), b(x + 0.2, 0.55, 0.35 + i * 0.3, 0.28, 0.02, 0.4, ['#8fb7e0', '#f59ab0', '#8fcf6a'][i])]),
  sofa: [b(0.05, 0.05, 0, 1.9, 0.9, 0.34, RED), b(0.05, 0.05, 0.34, 1.9, 0.26, 0.56, RED), b(0.3, 0.32, 0.34, 0.68, 0.6, 0.13, light(RED, 0.4)), b(1.0, 0.32, 0.34, 0.68, 0.6, 0.13, light(RED, 0.4)), b(0.05, 0.3, 0.34, 0.24, 0.64, 0.24, RED), b(1.71, 0.3, 0.34, 0.24, 0.64, 0.24, RED)],
  bed: [b(0.05, 0.05, 0, 1.9, 0.14, 1.15, W), b(0.08, 0.2, 0, 1.84, 2.66, 0.28, W2), b(0.14, 0.24, 0.28, 1.72, 2.54, 0.2, CREAM), b(0.36, 0.32, 0.48, 1.26, 0.54, 0.17, '#ffffff'), b(0.1, 1.0, 0.34, 1.8, 1.82, 0.2, '#8fb7e0'), b(0.1, 1.0, 0.54, 1.8, 0.3, 0.05, CREAM), b(0.05, 2.84, 0, 1.9, 0.12, 0.62, W)],
  pot: [b(0.26, 0.26, 0, 0.48, 0.48, 0.36, '#d9764a', 'cyl'), b(0.1, 0.1, 0.36, 0.8, 0.8, 0.8, GREEN, 'leaf')],
  lampf: [b(0.24, 0.24, 0, 0.52, 0.52, 0.12, '#8a8a9a', 'cyl'), b(0.44, 0.44, 0.12, 0.12, 0.12, 0.9, W, 'cyl'), b(0.18, 0.18, 0.95, 0.64, 0.64, 0.64, '#ff9a3c', 'glow')],
  hearth: [b(0.05, 0.1, 0, 0.42, 0.8, 1.1, '#a7a9b8'), b(0.47, 0.1, 0, 1.06, 0.12, 1.1, '#5a4a4a'), b(0.7, 0.34, 0, 0.6, 0.6, 0.72, '#ff7a2c', 'glow'), b(1.53, 0.1, 0, 0.42, 0.8, 1.1, '#a7a9b8'), b(0, 0.05, 1.1, 2, 0.92, 0.16, W2), b(0.35, 0.12, 1.26, 1.3, 0.62, 0.7, '#b8bac8')],
  planter: [b(0.06, 0.14, 0, 1.88, 0.72, 0.4, W), b(0.14, 0.22, 0.4, 1.72, 0.56, 0.03, '#6b4630'), ...[0.2, 0.75, 1.3].flatMap((x) => [b(x + 0.1, 0.4, 0.4, 0.26, 0.26, 0.14, '#f08a35', 'cyl'), b(x, 0.3, 0.52, 0.46, 0.46, 0.46, GREEN, 'leaf')])],
  carrotc: [b(0.1, 0.1, 0, 0.8, 0.8, 0.42, '#f08a35', 'cyl'), b(0.16, 0.16, 0.42, 0.68, 0.68, 0.1, CREAM, 'cyl'), b(0.12, 0.02, 0.36, 0.76, 0.2, 0.62, '#f08a35'), b(0.24, -0.04, 0.95, 0.52, 0.34, 0.46, GREEN, 'leaf')],
  mailbox: [b(0.42, 0.42, 0, 0.16, 0.16, 0.8, W), b(0.16, 0.12, 0.8, 0.68, 0.76, 0.42, '#2f8f95'), b(0.16, 0.12, 1.22, 0.68, 0.76, 0.1, light('#2f8f95', 0.3)), b(0.84, 0.3, 0.98, 0.06, 0.1, 0.42, '#e3b04b'), b(0.3, 0.88, 0.93, 0.4, 0.03, 0.2, CREAM)],
  tank: [b(0.05, 0.1, 0, 1.9, 0.8, 0.4, W), b(0.12, 0.16, 0.4, 1.76, 0.68, 0.8, '#7fd0ea', 'water'), b(0.08, 0.12, 1.2, 1.84, 0.76, 0.08, W2)],
  fence: [b(0, 0.42, 0, 0.16, 0.16, 0.8, W), b(1.84, 0.42, 0, 0.16, 0.16, 0.8, W), b(0.16, 0.46, 0.2, 1.68, 0.08, 0.14, W2), b(0.16, 0.46, 0.52, 1.68, 0.08, 0.14, W2)],
  bench: [...legs(2, 1, 0.38, W), b(0.08, 0.1, 0.38, 1.84, 0.8, 0.1, W2), b(0.08, 0.1, 0.48, 1.84, 0.1, 0.6, W2)],
  campfire: [b(0.12, 0.12, 0, 0.76, 0.76, 0.16, '#a7a9b8', 'cyl'), b(0.24, 0.24, 0.14, 0.52, 0.52, 0.8, '#ff7a2c', 'glow')],
  birdhouse: [b(0.43, 0.43, 0, 0.14, 0.14, 1.2, W), b(0.24, 0.24, 1.2, 0.52, 0.52, 0.5, CREAM), b(0.16, 0.16, 1.7, 0.68, 0.68, 0.14, RED)],
  arch: [b(0.05, 0.4, 0, 0.18, 0.2, 2.1, W2), b(1.77, 0.4, 0, 0.18, 0.2, 2.1, W2), b(0, 0.32, 2.1, 2, 0.36, 0.14, W2), b(0.1, 0.25, 2.1, 0.6, 0.5, 0.45, GREEN, 'leaf'), b(1.2, 0.25, 2.1, 0.6, 0.5, 0.45, GREEN, 'leaf')],
  swing: [b(0.02, 0.4, 0, 0.14, 0.2, 1.8, W), b(1.84, 0.4, 0, 0.14, 0.2, 1.8, W), b(0.3, 0.2, 0.5, 1.4, 0.6, 0.12, W2), b(0.3, 0.2, 0.62, 1.4, 0.1, 0.5, W2), b(0, 0.36, 1.8, 2, 0.28, 0.14, W)],
  nestm: [b(0.06, 0.06, 0, 1.88, 1.88, 0.4, '#d9753a', 'cyl'), b(0.3, 0.3, 0.38, 1.4, 1.4, 0.04, '#5a3322', 'cyl')],
  nestp: [b(0.06, 0.06, 0, 1.88, 1.88, 0.4, W2, 'cyl'), b(0.3, 0.3, 0.38, 1.4, 1.4, 0.04, '#2f7f82', 'cyl')],
  nestl: [b(0.06, 0.06, 0, 1.88, 1.88, 0.34, '#d8cbb8', 'cyl'), b(0.3, 0.3, 0.32, 1.4, 1.4, 0.04, '#4fa0a8', 'cyl')],
  nestj: [b(0.06, 0.06, 0, 1.88, 1.88, 0.34, '#e6bd94', 'cyl'), b(0.3, 0.3, 0.32, 1.4, 1.4, 0.04, '#e0a83a', 'cyl')],
  nestt: [b(0.06, 0.06, 0, 1.88, 1.88, 0.34, '#5a5aa0', 'cyl'), b(0.3, 0.3, 0.32, 1.4, 1.4, 0.04, '#41598f', 'cyl')],
  nestg: [b(0.06, 0.06, 0, 1.88, 1.88, 0.36, '#a8998a', 'cyl'), b(0.3, 0.3, 0.34, 1.4, 1.4, 0.04, '#6b7020', 'cyl')],
  nestu: [b(0.06, 0.06, 0, 1.88, 1.88, 0.4, '#cf6a4a', 'cyl'), b(0.3, 0.3, 0.38, 1.4, 1.4, 0.04, '#7fb3a8', 'cyl')],
  fountain: [b(0.1, 0.1, 0, 1.8, 1.8, 0.4, '#a7a9b8', 'cyl'), b(0.3, 0.3, 0.38, 1.4, 1.4, 0.04, '#7fd0ea', 'cyl'), b(0.82, 0.82, 0.4, 0.36, 0.36, 0.7, '#b8bac8', 'cyl'), b(0.55, 0.55, 1.1, 0.9, 0.9, 0.14, '#7fd0ea', 'cyl')],
  altar: [b(0.02, 0.02, 0, 1.96, 1.96, 0.2, '#b8a8cc', 'cyl'), b(0.24, 0.24, 0.2, 1.52, 1.52, 0.22, '#efe2cf', 'cyl'), b(0.62, 0.62, 0.42, 0.76, 0.76, 0.5, '#d8c4e4', 'cyl'), b(0.52, 0.52, 0.92, 0.96, 0.96, 0.1, '#f2c14e', 'cyl')],
  lotusl: [b(0.16, 0.16, 0, 0.68, 0.68, 0.16, '#5a9a5a', 'cyl'), b(0.14, 0.14, 0.14, 0.72, 0.72, 0.6, '#ff9dba', 'flower')],
};
/** Turns a part a quarter step inside a footprint of w x d. */
const spin = (p: Part, w: number, d: number, r: number): Part => { for (let i = 0; i < r % 4; i++) { p = { ...p, x: d - p.y - p.d, y: p.x, w: p.d, d: p.w }; [w, d] = [d, w]; } return p; };

function solid(g: Ctx, p: Part, t: number) {
  const P = (x: number, y: number, z: number) => iso(x, y, z), { x, y, z, w, d, h, c } = p, [cx, cy] = P(x + w / 2, y + d / 2, z), rx = ((w + d) / 2) * HW * 0.72, ry = rx / 2, H = h * HZ, l = 1.8;
  if (p.k === 'cyl') { shape(g, c, () => { g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); g.lineTo(cx - rx, cy - H); g.lineTo(cx + rx, cy - H); g.closePath(); }, { box: [cx - rx, cy - H, rx * 2, H + ry], line: l }); shape(g, light(c, 0.25), () => g.ellipse(cx, cy - H, rx, ry, 0, 0, 7), { flat: true, line: l }); return; }
  if (p.k === 'leaf') { const r = rx * 0.85; for (const [a, e, k] of [[-0.6, 0.25, 0.6], [0.6, 0.2, 0.6], [0, 0, 0.72], [-0.3, 0.75, 0.55], [0.35, 0.7, 0.55], [0, 1.1, 0.5]]) oval(g, mix(c, '#d8f08a', e * 0.3), cx + a * r, cy - H * 0.3 - e * H * 0.42, r * k, r * k * 0.95, 0, l); return; }
  if (p.k === 'flower') { const r = rx * 0.95; for (let i = 0; i < 7; i++) { g.save(); g.translate(cx, cy); g.rotate((i / 6 - 0.5) * 2.3); shape(g, i % 2 ? c : light(c, 0.4), () => { g.moveTo(0, 2); g.bezierCurveTo(-r * 0.5, -H * 0.5, -r * 0.28, -H * 0.95, 0, -H * 1.15); g.bezierCurveTo(r * 0.28, -H * 0.95, r * 0.5, -H * 0.5, 0, 2); }, { box: [-r / 2, -H, r, H], line: l }); g.restore(); } dot(g, '#fff0a0', cx, cy - H * 0.35, r * 0.26); return; }
  if (p.k === 'glow') { const f = 1 + Math.sin(t * 7 + x) * 0.05, r = rx * 0.8 * f; g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(cx, cy - H / 2, 2, cx, cy - H / 2, r * 2.6); q.addColorStop(0, '#ffb04888'); q.addColorStop(1, '#ff902000'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy - H / 2, r * 2.6, 0, 7); g.fill(); g.restore(); for (const [k, cc] of [[1, '#ff7a2c'], [0.66, '#ffb43c'], [0.36, '#fff0a0']] as const) shape(g, cc, () => { g.moveTo(cx, cy - H * 1.05 * k * f - (1 - k) * H * 0.1); g.bezierCurveTo(cx + r * k * 1.3, cy - H * 0.55 * k, cx + r * k, cy, cx, cy); g.bezierCurveTo(cx - r * k, cy, cx - r * k * 1.3, cy - H * 0.55 * k, cx, cy - H * 1.05 * k * f - (1 - k) * H * 0.1); }, { flat: true, line: k === 1 ? l : 0 }); return; }
  const A = P(x, y + d, z), B = P(x + w, y + d, z), C = P(x + w, y, z), up = (v: [number, number]): [number, number] => [v[0], v[1] - H], D = up(P(x, y, z)), glass = p.k === 'water';
  if (glass) g.globalAlpha = 0.78;
  poly(g, dark(c, 0.06), [...A, ...B, ...up(B), ...up(A)], l); poly(g, dark(c, 0.26), [...B, ...C, ...up(C), ...up(B)], l); poly(g, light(c, 0.28), [...up(A), ...up(B), ...up(C), ...D], l); g.globalAlpha = 1;
  if (glass) { const mx = (A[0] + C[0]) / 2, my = (A[1] + C[1]) / 2 - H / 2; for (let i = 0; i < 3; i++) { const fx = mx + Math.sin(t * 0.8 + i * 2) * 20, fy = my - 2 + i * 7; oval(g, ['#ff8a3c', '#ffd24a', '#f28aa5'][i], fx, fy, 6, 4, 0, 1.2); poly(g, ['#ff8a3c', '#ffd24a', '#f28aa5'][i], [fx - 5, fy, fx - 11, fy - 4, fx - 11, fy + 4], 1); } }
}
/** Draws one thing with its corner cell at the origin. Wall things hang on the left (r 0) or right (r 1) wall. */
export function drawFurn(g: Ctx, id: FurnId, r: number, t = 0) {
  if (putFurn(g, id, r)) return;
  const f = FURN[id];
  if (f.layer === 'wall') return onWall(g, id, r % 2, f.w, t);
  if (f.layer === 'rug') { const { w, d } = size(id, r), [cx, cy] = iso(w / 2, d / 2); if (id === 'stones') { for (const u of [0.18, 0.5, 0.82]) { const [x, y] = iso(w * (w > d ? u : 0.5), d * (d > w ? u : 0.5)); oval(g, '#a7a9b8', x, y, 21, 11, 0, 2); } return; } if (id === 'rug') for (const [k, c] of [[1, '#e8705a'], [0.82, '#fff0d8'], [0.62, '#f5b04a'], [0.36, '#e8705a']] as const) shape(g, c, () => g.ellipse(cx, cy, w * HW * 0.68 * k, w * HH * 0.68 * k, 0, 0, 7), { flat: true, line: k === 1 ? 2.4 : 1 }); else for (const [k, c] of [[0.08, '#5a7ab8'], [0.26, '#fff0d8'], [0.4, '#8fb7e0']] as const) poly(g, c, [...iso(k, k), ...iso(w - k, k), ...iso(w - k, d - k), ...iso(k, d - k)], k === 0.08 ? 2.4 : 1); return; }
  solids(g, PARTS[id]!.map((p) => spin(p, f.w, f.d, r)), t);
}
/** Draws the parts of one thing from back to front. */
function solids(g: Ctx, parts: Part[], t: number) {
  parts.sort((p, q) => { // p behind q when it ends before q starts on some axis
    const before = (a: Part, c: Part) => a.x + a.w <= c.x + 0.011 || a.y + a.d <= c.y + 0.011 || a.z + a.h <= c.z + 0.011, x = before(p, q), y = before(q, p);
    return x === y ? p.x + p.y + p.z + (p.w + p.d) / 2 - (q.x + q.y + q.z + (q.w + q.d) / 2) : x ? -1 : 1;
  });
  for (const p of parts) solid(g, p, t);
}
/** The benches of the workshop, two cells wide, facing +y. Code sketches until they are painted. */
const top = (c: string) => [...legs(2, 1, 0.6, W, 0.1, 0.16), b(0.02, 0.04, 0.6, 1.96, 0.92, 0.12, c)], S = '#8a8a9a', TEAL = '#5aa3a0', CLAY = '#d9764a';
const BENCH: Record<CraftId, Part[]> = {
  wood: [...top(W2), b(0.1, 0.04, 0.72, 1.8, 0.08, 0.8, W), b(0.3, 0.12, 1.0, 0.1, 0.04, 0.4, S), b(0.6, 0.12, 1.1, 0.34, 0.04, 0.12, S), b(1.2, 0.12, 0.95, 0.5, 0.04, 0.3, light(S, 0.4)), b(0.3, 0.42, 0.72, 1.1, 0.3, 0.1, light(W2, 0.4)), b(1.6, 0.4, 0.72, 0.24, 0.4, 0.24, S)],
  carve: [...top(dark(W2, 0.15)), b(0.14, 0.2, 0.72, 0.5, 0.5, 0.1, '#a7a9b8'), b(0.2, 0.26, 0.82, 0.38, 0.38, 0.5, light(W2, 0.3), 'cyl'), b(0.24, 0.3, 1.32, 0.3, 0.3, 0.3, light(W2, 0.3), 'cyl'), b(1.0, 0.16, 0.72, 0.8, 0.16, 0.3, W), ...[1.08, 1.28, 1.48, 1.66].map((x) => b(x, 0.2, 1.02, 0.07, 0.07, 0.3, S)), b(1.1, 0.55, 0.72, 0.5, 0.12, 0.08, RED)],
  paint: [b(0.12, 0.2, 0, 0.1, 0.12, 2, W), b(1.06, 0.2, 0, 0.1, 0.12, 2, W), b(0.04, 0.32, 0.7, 1.2, 0.08, 1.1, CREAM), b(0.14, 0.4, 0.8, 1, 0.02, 0.36, '#8fcf6a'), b(0.14, 0.4, 1.16, 1, 0.02, 0.54, '#8fb7e0'), b(0.7, 0.42, 1.36, 0.24, 0.02, 0.24, '#ffd24a'), b(1.36, 0.3, 0, 0.56, 0.56, 0.6, W2), ...[[1.42, 0.36, RED], [1.68, 0.36, '#ffd24a'], [1.42, 0.62, TEAL], [1.68, 0.62, '#7a8ad0']].map(([x, y, c]) => b(x as number, y as number, 0.6, 0.18, 0.18, 0.18, c as string, 'cyl'))],
  clay: [b(0.1, 0.1, 0, 0.84, 0.84, 0.5, W, 'cyl'), b(0.14, 0.14, 0.5, 0.76, 0.76, 0.08, '#b8bac8', 'cyl'), b(0.3, 0.3, 0.58, 0.44, 0.44, 0.42, CLAY, 'cyl'), b(0.36, 0.36, 1, 0.32, 0.32, 0.14, light(CLAY, 0.2), 'cyl'), b(1.1, 0.14, 0, 0.84, 0.6, 0.7, W2), b(1.16, 0.24, 0.7, 0.34, 0.34, 0.4, CLAY, 'cyl'), b(1.54, 0.24, 0.7, 0.34, 0.34, 0.26, CREAM, 'cyl')],
  sew: [...top(W2), b(0.3, 0.3, 0.72, 0.9, 0.34, 0.1, '#2f8f95'), b(1, 0.36, 0.82, 0.18, 0.22, 0.4, '#2f8f95'), b(0.34, 0.36, 1.22, 0.84, 0.22, 0.16, '#2f8f95'), b(0.38, 0.4, 0.92, 0.12, 0.14, 0.3, S), b(0.1, 0.66, 0.72, 0.8, 0.26, 0.04, '#f59ab0'), ...[[1.42, RED], [1.66, '#ffd24a']].map(([x, c]) => b(x as number, 0.3, 0.72, 0.22, 0.22, 0.6, c as string, 'cyl'))],
  cook: [b(0.04, 0.08, 0, 1.92, 0.84, 0.72, '#a7a9b8'), b(0.3, 0.9, 0.12, 0.6, 0.04, 0.4, '#ff9a3c'), b(0, 0.04, 0.72, 2, 0.92, 0.1, W2), b(0.2, 0.18, 0.82, 0.7, 0.7, 0.4, '#5a5a6a', 'cyl'), b(0.28, 0.26, 1.2, 0.54, 0.54, 0.04, '#f0a04a', 'cyl'), b(1.2, 0.36, 0.82, 0.6, 0.4, 0.08, light(W2, 0.4)), b(1.36, 0.44, 0.9, 0.28, 0.24, 0.16, '#f08a35', 'cyl')],
};
export function drawBench(g: Ctx, craft: CraftId, r: number, t = 0) { if (!putBench(g, craft, r)) solids(g, BENCH[craft].map((p) => spin(p, 2, 1, r)), t); }
function onWall(g: Ctx, id: FurnId, side: number, w: number, t: number) {
  // u runs along the wall in cells, v is height in cells
  const P = (u: number, v: number): [number, number] => (side ? iso(u, 0, v) : iso(0, u, v)), quad = (c: string, u0: number, v0: number, u1: number, v1: number, l = 2) => poly(g, c, [...P(u0, v0), ...P(u1, v0), ...P(u1, v1), ...P(u0, v1)], l);
  if (id === 'picture') { quad(W, 0.08, 1.3, 0.92, 2.2); quad('#bfe3f0', 0.18, 1.4, 0.82, 2.1, 1); poly(g, GREEN, [...P(0.18, 1.4), ...P(0.18, 1.62), ...P(0.42, 1.82), ...P(0.62, 1.6), ...P(0.82, 1.7), ...P(0.82, 1.4)], 1); dot(g, '#ffd24a', ...P(0.66, 1.95), 4); }
  if (id === 'window') { quad(W2, 0.1, 1.05, 1.9, 2.45); quad('#ffe9b0', 0.22, 1.17, 0.95, 2.33, 1); quad('#cdeaf7', 1.05, 1.17, 1.78, 2.33, 1); line(g, W2, 4, () => { g.moveTo(...P(0.22, 1.75)); g.lineTo(...P(1.78, 1.75)); }); quad('#f59ab0', 0.02, 1.2, 0.3, 2.5, 1.6); quad('#f59ab0', 1.7, 1.2, 1.98, 2.5, 1.6); quad(W, 0, 0.95, 2, 1.07); }
  if (id === 'garland') { const y = (u: number) => 2.3 - Math.sin((u / w) * Math.PI) * 0.4; line(g, '#8a6a3a', 3, () => { g.moveTo(...P(0.05, 2.3)); for (let u = 0.1; u <= w; u += 0.1) g.lineTo(...P(u, y(u))); }); ['#f28aa5', '#ffd24a', '#8fcf6a', '#8fb7e0', '#f28a6a'].forEach((c, i) => { const u = 0.22 + i * 0.34; poly(g, c, [...P(u, y(u)), ...P(u + 0.26, y(u + 0.26)), ...P(u + 0.13, y(u) - 0.38)], 1.6); }); flower(g, ...P(0.05, 2.3), 8); flower(g, ...P(1.95, 2.3), 8); }
  if (id === 'clock') { const [x, y] = P(0.5, 1.75); for (const s of [-1, 1]) poly(g, '#2f8f95', [x + s * 4, y - 15, x + s * 13, y - 29, x + s * 17, y - 8]); shape(g, '#2f8f95', () => g.ellipse(x, y, 18, 20, 0, 0, 7), { box: [x - 18, y - 20, 36, 40] }); dot(g, CREAM, x, y, 13); line(g, '#5a3318', 2.4, () => { g.moveTo(x, y - 8); g.lineTo(x, y); g.lineTo(x + 6, y + 3); }); const a = Math.sin(t * 3) * 6; line(g, '#e3b04b', 4, () => { g.moveTo(x, y + 20); g.quadraticCurveTo(x + a * 0.4, y + 30, x + a, y + 38); }); }
}
/** Floor and the two back walls of a room n cells wide. Origin = the back corner. */
export function drawRoom(g: Ctx, n: number, wall: string, floor: string, grid = false) {
  const H = 2.9, T = 0.22; poly(g, dark(floor, 0.4), [...iso(0, n), ...iso(n, n), ...iso(n, n, -0.3), ...iso(0, n, -0.3)], 2.4); poly(g, dark(floor, 0.55), [...iso(n, n), ...iso(n, 0), ...iso(n, 0, -0.3), ...iso(n, n, -0.3)], 2.4);
  const W = sheet('room_wall'), F = sheet('room_floor');
  /** Lays a painted square, `span` cells wide, over a wall or the floor and gives it the chosen colour. */
  const lay = (m: HTMLImageElement, c: string, corners: number[], span: number, tall: number, t: [number, number, number, number, number, number], line: number) => { g.save(); g.beginPath(); corners.forEach((_, i) => { if (i % 2 === 0) g.lineTo(corners[i], corners[i + 1]); }); g.closePath(); g.save(); g.clip(); g.save(); g.transform(...t); for (let u = 0; u < n; u += span) for (let v = 0; v < tall; v += span) g.drawImage(m, u, v, span + 0.02, span + 0.02); g.restore(); g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(-n * HW - 5, -4 * HZ, n * HW * 2 + 10, n * HH * 2 + 5 * HZ); g.restore(); if (line) { g.lineWidth = line; g.strokeStyle = dark(c, 0.5); g.stroke(); } g.restore(); };
  if (W) for (const [side, c] of [[0, wall], [1, dark(wall, 0.1)]] as const) { const P = (u: number, v: number) => (side ? iso(u, 0, v) : iso(0, u, v)); lay(W, light(c, 0.2), [...P(0, 0), ...P(n, 0), ...P(n, H), ...P(0, H)], H, H, [side ? HW : -HW, HH, 0, HZ, 0, -H * HZ], 2.4); }
  else for (const [side, c] of [[0, wall], [1, dark(wall, 0.1)]] as const) { const P = (u: number, v: number) => (side ? iso(u, 0, v) : iso(0, u, v)); poly(g, c, [...P(0, 0), ...P(n, 0), ...P(n, H), ...P(0, H)], 2.4); for (let u = 0.5; u < n; u++) poly(g, light(c, 0.3), [...P(u - 0.16, 0.7), ...P(u + 0.16, 0.7), ...P(u + 0.16, H), ...P(u - 0.16, H)], 0); poly(g, dark(floor, 0.12), [...P(0, 0), ...P(n, 0), ...P(n, 0.7), ...P(0, 0.7)], 2); poly(g, light(floor, 0.3), [...P(0, 0.62), ...P(n, 0.62), ...P(n, 0.74), ...P(0, 0.74)], 1.6); }
  poly(g, light(wall, 0.5), [...iso(-T, -T, H), ...iso(n, -T, H), ...iso(n, 0, H), ...iso(0, 0, H), ...iso(0, n, H), ...iso(-T, n, H)], 2.4);
  if (F) lay(F, light(floor, 0.12), [...iso(0, 0), ...iso(n, 0), ...iso(n, n), ...iso(0, n)], 5, n, [HW, HH, -HW, HH, 0, 0], 0);
  else { for (let y = 0; y < n; y++) poly(g, y % 2 ? floor : light(floor, 0.14), [...iso(0, y), ...iso(n, y), ...iso(n, y + 1), ...iso(0, y + 1)], 0);
  line(g, dark(floor, 0.22), 1.2, () => { for (let y = 0; y <= n; y++) { g.moveTo(...iso(0, y)); g.lineTo(...iso(n, y)); if (y < n) for (let x = (y % 2) * 1.5 + 1; x < n; x += 3) { g.moveTo(...iso(x, y)); g.lineTo(...iso(x, y + 1)); } } }); }
  if (grid) line(g, '#ffffff90', 1.4, () => { for (let i = 0; i <= n; i++) { g.moveTo(...iso(i, 0)); g.lineTo(...iso(i, n)); g.moveTo(...iso(0, i)); g.lineTo(...iso(n, i)); } });
}
