import type { FurnId } from '../data/furniture';
import { has } from './art';
import { dot, line, oval, shape, type Ctx } from './pen';
import type { Shine } from './gloss';

/** Better work on furniture shows as craftsmanship, not gloss: two stars add detail, three make it a masterpiece.
 *  A painted `f_<id>_s2` or `f_<id>_s3` in the atlas will replace these. Drawn in the same space as the furniture at r = 0. */
const GOLD = '#e9b44c', PINK = '#f79ab8', CREAM = '#fff1d6', TEAL = '#4f9d97';
function bloom(g: Ctx, x: number, y: number, r: number, c: string) {
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57; oval(g, c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.58, r * 0.5, r * 0.42, a, 0.5); }
  dot(g, '#fff0a8', x, y, r * 0.32); dot(g, '#e8a02c', x, y + r * 0.08, r * 0.18);
}
const leaf = (g: Ctx, x: number, y: number, r: number, rot: number) => oval(g, '#6fae45', x, y, r, r * 0.45, rot, 0.6);
/** A band round something upright: `ry` is how much it bends towards the viewer. */
const band = (g: Ctx, c: string, x: number, y: number, rx: number, ry: number, h: number) => shape(g, c, () => { g.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); g.lineTo(x + rx, y + h); g.ellipse(x, y + h, rx, ry, 0, 0, Math.PI); g.closePath(); }, { line: 0.7, box: [x - rx, y, rx * 2, h + ry] });

const WORK: Partial<Record<FurnId, (g: Ctx, best: boolean) => void>> = {
  pot(g, best) {
    if (best) { // a glazed pot with a gold rim and a painted flower
      shape(g, TEAL, () => { g.moveTo(-13.4, 7); g.lineTo(-11.3, 24); g.ellipse(-0.2, 24, 11.1, 3.7, 0, Math.PI, 0, true); g.lineTo(13, 7); g.ellipse(-0.2, 7, 13.2, 3, 0, 0, Math.PI); g.closePath(); }, { line: 0.9, box: [-13, 4, 26, 24] });
      band(g, GOLD, -0.2, 3.2, 15.2, 3.4, 3.4); line(g, GOLD, 1.1, () => { g.ellipse(-0.2, 21.4, 11.4, 3.4, 0, 0.12, Math.PI - 0.12); });
      bloom(g, -0.2, 16, 4.4, CREAM); leaf(g, -7.2, 15.6, 2.6, 0.5); leaf(g, 6.8, 15.6, 2.6, -0.5);
    } else { band(g, CREAM, -0.2, 11.5, 12.2, 3.1, 3.4); for (const x of [-7.6, 0, 7.4]) dot(g, '#e8705a', x, 16 - Math.abs(x) * 0.1, 1.1); }
    const spots: [number, number, number, string][] = best ? [[-16, -9, 5.2, PINK], [-6.5, -20, 5.6, CREAM], [7, -23.5, 5, PINK], [15.5, -12, 5.6, '#ffc65a'], [3.5, -10.5, 6.4, PINK], [-8, -4.5, 4.8, '#ffc65a'], [13, -1.5, 4.6, CREAM], [-18.5, 0.5, 3.8, CREAM]] : [[-13, -8, 4.3, PINK], [2, -21, 4.3, PINK], [13, -9, 4.3, PINK], [0, -6, 4.3, CREAM]];
    for (const [x, y, r, c] of spots) { leaf(g, x + r * 0.9, y + r * 0.5, r * 0.6, 0.5); bloom(g, x, y, r, c); }
    if (best) { line(g, '#5a9a3c', 1.3, () => { g.moveTo(12.5, 2); g.quadraticCurveTo(18.5, 7, 15.4, 15); }); leaf(g, 17.6, 7.5, 2.5, 1); leaf(g, 14.6, 11.6, 2.3, 2.3); bloom(g, 15.2, 16.4, 2.9, PINK); }
  },
  lampf(g, best) {
    band(g, GOLD, -0.6, -23.6, best ? 9.5 : 7.6, 2.2, 3); band(g, GOLD, -0.6, 7.4, 6.6, 1.9, 2.2);
    if (!best) { line(g, CREAM, 1.5, () => { g.ellipse(-0.2, 18.4, 18.6, 7.2, 0, 0.35, Math.PI - 0.35); }); return; }
    // a carved base, a flowering vine up the post and a gold cradle for the flame
    line(g, GOLD, 1.7, () => { g.ellipse(-0.2, 12.8, 16.6, 6.4, 0, 0.1, Math.PI - 0.1); }); line(g, GOLD, 1.7, () => { g.ellipse(-0.2, 20.6, 18.8, 7, 0, 0.3, Math.PI - 0.3); });
    for (const a of [0.7, 1.15, 1.57, 2, 2.44]) dot(g, '#ff9a5a', Math.cos(a) * 17.6, 16.6 + Math.sin(a) * 6.8, 1.5);
    line(g, '#5a9a3c', 1.5, () => { g.moveTo(-6, 8); g.bezierCurveTo(9, 4, 8, -2, -1, -4); g.bezierCurveTo(-10, -7, -8, -13, 5, -18); });
    for (const [x, y, a] of [[5.6, 3.4, 0.6], [-7, -7.6, 2.6], [3.6, -15, -0.5]]) leaf(g, x, y, 3, a); bloom(g, 5.4, -1.2, 3.4, PINK); bloom(g, -6.2, -12, 3.2, CREAM);
    for (const [s, k] of [[-1, 1], [1, 1], [-1, 0.45], [1, 0.45]]) shape(g, GOLD, () => { g.moveTo(-0.6, -21); g.quadraticCurveTo(-0.6 + s * 17 * k, -22, -0.6 + s * 18.5 * k, -39 + (1 - k) * 8); g.quadraticCurveTo(-0.6 + s * 11 * k, -28, -0.6, -25.5); g.closePath(); }, { line: 0.7, box: [-19, -39, 38, 18] });
    bloom(g, -0.6, -23, 3.6, '#ff9a5a');
  },
};
/** Pieces whose better versions already look different. The others wait for their paintings. */
export const crafted = (id: FurnId) => id in WORK || has(`f_${id}_s3`);
export function adorn(g: Ctx, id: FurnId, stars: Shine) { if (stars > 1 && !has(`f_${id}_s${stars}`)) WORK[id]?.(g, stars === 3); }
