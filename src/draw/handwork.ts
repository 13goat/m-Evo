import { MOTIFS, openCarved, openPainted, PAINTS, SCENES, type Blob } from '../data/hand';
import type { Shape } from '../data/clay';
import { dark, light, type Ctx } from './pen';
/** Draws carved figures and painted pictures, in the games and on the finished furniture. */

export function trace(g: Ctx, b: Blob) { if ('e' in b) { const [x, y, a, c] = b.e; g.moveTo(x + a, y); g.ellipse(x, y, a, c, 0, 0, Math.PI * 2); } else { b.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } }
/** The outline of several blobs as one: a wide line first, everything else on top of its inner half. */
const fillAll = (g: Ctx, bs: Blob[], c: string) => { g.fillStyle = c; for (const b of bs) { g.beginPath(); trace(g, b); g.fill(); } };
const ringAll = (g: Ctx, bs: Blob[], c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; for (const b of bs) { g.beginPath(); trace(g, b); g.stroke(); } };
/** A raised figure, about 0.65 around the middle. */
export function figure(g: Ctx, motif: number, c: string) {
  const b = MOTIFS[motif].b; g.save(); g.translate(0.035, 0.05); fillAll(g, b, dark(c, 0.55) + '90'); ringAll(g, b, dark(c, 0.55) + '90', 0.05); g.restore(); ringAll(g, b, dark(c, 0.5), 0.075); fillAll(g, b, c);
  face(g, motif, c);
}
/** Only the bright top of a raised figure. Always drawn in full, whatever the alpha around it. */
export function face(g: Ctx, motif: number, c: string) { const b = MOTIFS[motif].b;
  g.save(); g.beginPath(); for (const q of b) trace(g, q); g.clip(); g.translate(-0.04, -0.05); g.globalAlpha = 0.75; ringAll(g, b, light(c, 0.75), 0.07); g.globalAlpha = 1; fillAll(g, b, light(c, 0.22)); g.restore();
}
/** A dashed line around the hidden figure. */
export function hint(g: Ctx, motif: number, w: number) { const b = MOTIFS[motif].b; g.save(); g.lineWidth = w; g.strokeStyle = '#fffbe8'; g.setLineDash([w * 3.2, w * 2.2]); for (const q of b) { g.beginPath(); trace(g, q); g.stroke(); } g.restore(); }
/** The stone left around the figure: a rough disc whose edge is the player's own. */
export function rough(g: Ctx, rim: readonly number[], c: string) {
  const n = rim.length, P = rim.map((v, k) => { const a = (k / n) * Math.PI * 2, r = 0.78 + v * 0.24; return [Math.cos(a) * r, Math.sin(a) * r]; }), path = () => { g.beginPath(); P.forEach(([x, y], i) => { const [u, v] = P[(i + 1) % n]; if (!i) g.moveTo((P[n - 1][0] + x) / 2, (P[n - 1][1] + y) / 2); g.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); }); g.closePath(); };
  path(); g.fillStyle = dark(c, 0.16); g.fill(); g.lineWidth = 0.07; g.strokeStyle = dark(c, 0.5); g.stroke(); g.save(); path(); g.clip(); g.translate(0.03, 0.05); g.lineWidth = 0.08; g.strokeStyle = light(c, 0.4) + 'b0'; path(); g.stroke(); g.restore();
}
/** A finished carving on something, in a circle of radius 1. */
export function carved(g: Ctx, s: Shape, c: string) { const { motif, rim } = openCarved(s); rough(g, rim, c); figure(g, motif, light(c, 0.25)); }

/** One painted area, with the grain of the brush in it. The picture is 1 by 1. */
export function area(g: Ctx, scene: number, i: number, c: string) {
  const b = SCENES[scene].areas[i].b; fillAll(g, b, c); g.save(); g.beginPath(); for (const q of b) trace(g, q); g.clip(); g.lineCap = 'round';
  for (let k = 0; k < 22; k++) { const y = ((k * 0.618 + i * 0.27) % 1) * 1.1, x = ((k * 0.382 + i * 0.41) % 1) * 1.2 - 0.3; g.strokeStyle = (k % 2 ? light(c, 0.45) : dark(c, 0.22)) + '48'; g.lineWidth = 0.018 + (k % 3) * 0.009; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 0.22, y - 0.035, x + 0.5, y + 0.015); g.stroke(); }
  g.restore(); if (i) ringAll(g, b.length > 1 ? [] : b, dark(c, 0.35) + '70', 0.008);
}
/** The whole picture in its colours, 1 by 1. */
export function painting(g: Ctx, s: Shape) { const { scene, cols } = openPainted(s); g.save(); g.beginPath(); g.rect(0, 0, 1, 1); g.clip(); cols.forEach((c, i) => area(g, scene, i, PAINTS[c])); g.restore(); }
