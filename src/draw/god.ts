import type { GodFace } from '../data/god';
import { dark, dot, light, line, oval, shape, type Ctx } from './pen';
/** Stand-in for the god of art until it is painted: a little lyrebird whose tail is a lyre in the colours of the three arts. 240 x 240, feet at the bottom middle. */
export function drawGod(g: Ctx, f: GodFace) {
  const up = f === 'bless' ? 1 : f === 'happy' ? 0.5 : 0, B = '#8a6fc0', C = '#fff3da', GOLD = '#f2c14e';
  for (const s of [-1, 1]) {
    for (const [i, c] of ['#f0795a', '#8cc152', '#5aa9d6'].entries()) { const o = 30 + i * 15 + up * 8; line(g, dark(c, 0.45), 11, () => { g.moveTo(120 + s * 8, 168); g.bezierCurveTo(120 + s * (o + 48), 150, 120 + s * (o - 12), 84, 120 + s * (o + 28), 30 + i * 15); }); line(g, c, 7, () => { g.moveTo(120 + s * 8, 168); g.bezierCurveTo(120 + s * (o + 48), 150, 120 + s * (o - 12), 84, 120 + s * (o + 28), 30 + i * 15); }); dot(g, GOLD, 120 + s * (o + 28), 30 + i * 15, 8); }
  }
  for (const s of [-1, 1]) line(g, '#b9783c', 5, () => { g.moveTo(120 + s * 14, 208); g.lineTo(120 + s * 16, 228); g.moveTo(120 + s * 8, 229); g.lineTo(120 + s * 25, 229); });
  oval(g, B, 120, 164, 47, 50); oval(g, C, 120, 176, 30, 33, 0, 0);
  for (const s of [-1, 1]) { g.save(); g.translate(120 + s * 41, 150); g.rotate(s * (0.25 - up * 1.9)); shape(g, light(B, 0.18), () => g.ellipse(s * 4, 24, 15, 32, 0, 0, 7), { box: [-14, -8, 32, 64] }); g.restore(); }
  oval(g, B, 120, 104, 43, 39); oval(g, C, 120, 112, 32, 27, 0, 0);
  for (const s of [-1, 0, 1]) { line(g, GOLD, 4, () => { g.moveTo(120 + s * 5, 68); g.quadraticCurveTo(120 + s * 10, 52, 120 + s * 20, 44 - (s ? 0 : 8)); }); dot(g, ['#f0795a', '#8cc152', '#5aa9d6'][s + 1], 120 + s * 20, 43 - (s ? 0 : 8), 6); }
  for (const s of [-1, 1]) { const x = 120 + s * 17; oval(g, '#ffb9a8', 120 + s * 27, 121, 7, 4.5, 0, 0); if (f === 'open' || f === 'bless') { oval(g, '#3c2a5a', x, 107, 6.5, 9, 0, 0); dot(g, '#fff', x + 2, 103, 2.6); } else line(g, '#3c2a5a', 4, () => { if (f === 'happy') g.arc(x, 110, 7, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, 104, 7, Math.PI * 0.1, Math.PI * 0.9); }); }
  shape(g, GOLD, () => { g.moveTo(112, 117); g.lineTo(128, 117); g.lineTo(120, 128); g.closePath(); }, { flat: true, line: 2 });
}
