import type { Face } from '../data/day';
import { dot, line, oval, type Ctx } from './pen';
/** Stand-in for the little sky god until its painted faces are in the atlas. 200 x 200. */
export function drawSky(g: Ctx, f: Face) {
  for (const s of [-1, 1]) { line(g, '#c98a2e', 9, () => { g.moveTo(100 + s * 34, 62); g.quadraticCurveTo(100 + s * 40, 34, 100 + s * 58, 22); g.moveTo(100 + s * 41, 40); g.lineTo(100 + s * 30, 24); }); oval(g, '#f2d5a4', 100 + s * 72, 86, 24, 13, s * 0.4); }
  oval(g, '#fff3da', 100, 112, 66, 60); oval(g, '#ffe39a', 100, 66, 13, 9);
  for (const s of [-1, 1]) { const x = 100 + s * 27; oval(g, '#ffb9a8', 100 + s * 44, 130, 11, 7, 0, 0); if (f === 'open') { oval(g, '#4a2c1a', x, 110, 9, 12, 0, 0); dot(g, '#fff', x + 3, 105, 3.5); } else line(g, '#4a2c1a', 5, () => { if (f === 'smile') g.arc(x, 114, 10, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, 106, 10, Math.PI * 0.1, Math.PI * 0.9); }); }
  line(g, '#4a2c1a', 4, () => { if (f === 'sleep') g.arc(100, 136, 4, 0, 7); else g.arc(100, f === 'smile' ? 126 : 128, f === 'smile' ? 13 : 8, 0.2, Math.PI - 0.2); });
}
/** A crescent moon, 96 x 96, also only until the painted one is there. */
export function drawMoon(g: Ctx) { g.beginPath(); g.arc(46, 48, 38, 0.75, 5.53); g.arc(62, 48, 29, 4.95, 1.33, true); g.closePath(); g.fillStyle = '#fff2b8'; g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#6a5a9c'; g.stroke(); }
