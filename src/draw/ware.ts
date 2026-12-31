import { along, FORMS, openShape, packShape, WARE, type Shape } from '../data/clay';
import type { FurnId } from '../data/furniture';
import { HH } from './iso';
import { dark, dot, flower, light, line, oval, type Ctx } from './pen';

/** Glazed pottery in the shape it was cut to: the vase for the table, the tea set and the big water jar. Every piece also gets a glaze of its own, picked by its shape. */
const GLAZE = ['#7fb7b2', '#e6a08a', '#8fa9d6', '#d9b45c', '#9dbb7a', '#c79ac4'], JAR = ['#9a5a38', '#7d5a44', '#8a6a3a', '#6d6a4c', '#a3604a', '#5f6470'], CREAM = '#fff0d8';
/** How each one stands in its cell: how far 1 on the wheel reaches, how high it is, and where its middle is. */
const STAND: Partial<Record<FurnId, { r: number; h: number; x: number; y: number }>> = { vased: { r: 13, h: 33, x: 0, y: HH + 5 }, teaset: { r: 13, h: 17, x: -3, y: HH + 1 }, jar: { r: 30, h: 50, x: 0, y: HH + 9 } };
const sum = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const isWare = (id: FurnId) => id in STAND;

function turned(g: Ctx, cut: readonly number[], cx: number, foot: number, r: number, h: number, c: string, stars: number, open: boolean, seed: number) {
  const n = 40, tilt = 0.32, at = (t: number) => along(cut, t) * r, Y = (t: number) => foot - h * (1 - t), a = at(0), b = at(1);
  const side = () => { g.beginPath(); g.ellipse(cx, Y(0), a, a * tilt, 0, Math.PI, 0); for (let i = 1; i <= n; i++) g.lineTo(cx + at(i / n), Y(i / n)); g.ellipse(cx, foot, b, b * tilt, 0, 0, Math.PI); for (let i = n; i >= 0; i--) g.lineTo(cx - at(i / n), Y(i / n)); g.closePath(); };
  const q = g.createLinearGradient(cx - r, 0, cx + r, 0); q.addColorStop(0, dark(c, 0.12)); q.addColorStop(0.3, light(c, 0.42)); q.addColorStop(0.55, c); q.addColorStop(1, dark(c, 0.36));
  side(); g.fillStyle = q; g.fill(); g.save(); side(); g.clip();
  const ring = (t: number, col: string, w: number) => { const k = at(t); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(cx, Y(t), k, k * tilt, 0, 0, Math.PI); g.stroke(); };
  ring(0.94, dark(c, 0.3) + '90', h * 0.09); // bare clay near the foot
  if (stars > 1) for (const t of [0.24, 0.72]) ring(t, CREAM, h * 0.045);
  if (stars > 2) { ring(0.17, '#e0b040', h * 0.035); for (let i = -2; i <= 2; i++) { const k = at(0.48) * Math.sin(i * 0.62), y = Y(0.48) + at(0.48) * tilt * Math.cos(i * 0.62); if (seed % 2) flower(g, cx + k, y, h * 0.085, CREAM, '#e0b040'); else { dot(g, CREAM, cx + k, y, h * 0.055); dot(g, '#e0b040', cx + k, y, h * 0.025); } } }
  g.restore(); side(); g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = dark(c, 0.6); g.stroke();
  if (open) { oval(g, light(c, 0.25), cx, Y(0), a, a * tilt, 0, 1.4); g.fillStyle = dark(c, 0.72); g.beginPath(); g.ellipse(cx, Y(0) + 0.6, a * 0.8, a * tilt * 0.72, 0, 0, 7); g.fill(); }
}
/** Draws one with its corner cell at the origin, like every other piece of furniture. */
export function drawWare(g: Ctx, id: FurnId, r: number, stars: number, shape?: Shape) {
  const S = STAND[id]!, plain = FORMS[WARE[id]!][0].r, s = shape ?? packShape((t) => along(plain, t)), cut = openShape(s), seed = shape ? sum(shape) : 0, c = (id === 'jar' ? JAR : GLAZE)[seed % 6];
  g.save(); if (r % 2) g.scale(-1, 1); const { x, y } = S; g.fillStyle = '#5a331830'; g.beginPath(); g.ellipse(x, y + 2, id === 'teaset' ? 30 : along(cut, 1) * S.r + 4, id === 'teaset' ? 13 : (along(cut, 1) * S.r + 4) * 0.42, 0, 0, 7); g.fill();
  if (id === 'teaset') {
    oval(g, '#b9783c', 0, HH + 3, 30, 12.5, 0, 1.6); oval(g, '#d9a05c', 0, HH + 1.5, 27, 10.5, 0, 0);
    const w = (t: number) => along(cut, t) * S.r, Y = (t: number) => y - S.h * (1 - t);
    const bow = () => { g.moveTo(x - w(0.25) + 1, Y(0.22)); g.bezierCurveTo(x - w(0.25) - 11, Y(0), x - w(0.7) - 11, Y(0.85), x - w(0.72) + 1, Y(0.74)); }; line(g, dark(c, 0.6), 5.4, bow); line(g, c, 2.8, bow);
    const nose = () => { g.moveTo(x + w(0.62) - 2, Y(0.66)); g.quadraticCurveTo(x + w(0.5) + 7, Y(0.62), x + w(0.4) + 10, Y(0.02)); }; line(g, dark(c, 0.6), 6.6, nose); line(g, light(c, 0.12), 3.8, nose);
    turned(g, cut, x, y, S.r, S.h, c, stars, false, seed); const a = w(0); oval(g, light(c, 0.2), x, Y(0) - 0.5, a * 0.94, a * 0.36, 0, 1.4); oval(g, stars > 2 ? '#e0b040' : light(c, 0.35), x, Y(0) - a * 0.36 - 1.4, 2.6, 2.4, 0, 1.2);
    for (const [u, v] of [[20, 8], [9, 12.5]]) { oval(g, dark(c, 0.1), u, HH - 8 + v + 2, 4, 2, 0, 1.2); g.beginPath(); g.moveTo(u - 5.4, HH - 13 + v); g.quadraticCurveTo(u - 5, HH - 6 + v, u - 2.6, HH - 5.4 + v); g.lineTo(u + 2.6, HH - 5.4 + v); g.quadraticCurveTo(u + 5, HH - 6 + v, u + 5.4, HH - 13 + v); g.closePath(); g.fillStyle = light(c, 0.15); g.fill(); g.lineWidth = 1.3; g.strokeStyle = dark(c, 0.6); g.stroke(); oval(g, CREAM, u, HH - 13 + v, 5.4, 2.2, 0, 1.2); g.fillStyle = '#b5702e'; g.beginPath(); g.ellipse(u, HH - 12.7 + v, 3.8, 1.3, 0, 0, 7); g.fill(); }
  } else turned(g, cut, x, y, S.r, S.h, c, stars, true, seed);
  g.restore();
}
