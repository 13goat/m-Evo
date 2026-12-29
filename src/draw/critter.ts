import type { CritterId } from '../data/places';
import { at, dark, dot, flower, light, line, oval, poly, shape, type Ctx } from './pen';
import { put } from './art';
interface Look { c: string; b: string; ear?: 'long' | 'round' | 'cat' | 'tuft' | 'none'; tail?: 'puff' | 'bush' | 'none'; extra?: (g: Ctx) => void; under?: (g: Ctx) => void; nose?: 'beak' | 'bill' | 'dot' | 'none' }
const wing = (g: Ctx, c: string, x: number, y: number, rx: number, ry: number, r: number) => { g.globalAlpha = 0.92; oval(g, c, x, y, rx, ry, r); g.globalAlpha = 1; };
/** They all share one round body, so they read as one family. Drawn in 100x100, feet at y = 92. */
const LOOK: Record<CritterId, Look> = {
  butterfly: { c: '#f7a8c4', b: '#fff0f5', ear: 'none', nose: 'none', under: (g) => { for (const s of [-1, 1]) { wing(g, '#ffc9dd', 50 + s * 31, 38, 21, 25, s * 0.5); wing(g, '#ffd98a', 50 + s * 28, 70, 15, 17, -s * 0.4); dot(g, '#fff', 50 + s * 33, 34, 6); } line(g, '#8a4f5a', 3, () => { g.moveTo(42, 34); g.quadraticCurveTo(38, 14, 28, 12); g.moveTo(58, 34); g.quadraticCurveTo(62, 14, 72, 12); }); } },
  ladybug: { c: '#e8483c', b: '#ffe3cc', ear: 'none', nose: 'none', extra: (g) => { for (const [x, y] of [[26, 48], [74, 48], [30, 72], [70, 72], [50, 33]]) dot(g, '#4a2412', x, y, 5.5); line(g, '#4a2412', 3, () => { g.moveTo(42, 30); g.lineTo(34, 14); g.moveTo(58, 30); g.lineTo(66, 14); }); } },
  bunny: { c: '#fffaf2', b: '#ffffff', ear: 'long', tail: 'puff', nose: 'dot' }, 
  beetle: { c: '#8a6a3a', b: '#e8cf9a', ear: 'none', nose: 'none', extra: (g) => { line(g, '#6b4a22', 6, () => { g.moveTo(50, 32); g.lineTo(50, 14); g.lineTo(38, 5); g.moveTo(50, 14); g.lineTo(62, 5); }); } },
  squirrel: { c: '#d9803c', b: '#fff0d8', ear: 'tuft', tail: 'bush', nose: 'dot' }, 
  owl: { c: '#a98058', b: '#f3e0bd', ear: 'tuft', nose: 'beak', extra: (g) => { for (const s of [-1, 1]) oval(g, '#8a6240', 50 + s * 34, 64, 9, 20, s * 0.2); } },
  frog: { c: '#7cc04a', b: '#eaf7c8', ear: 'none', nose: 'none', under: (g) => { for (const x of [32, 68]) oval(g, '#7cc04a', x, 32, 13, 13); }, extra: (g) => { at(g, 50, 26, 0, () => oval(g, '#4c9a4a', 0, 0, 22, 7)); flower(g, 58, 21, 7, '#ffd6e2'); } },
  duck: { c: '#ffd95a', b: '#fff3b8', ear: 'none', nose: 'bill', extra: (g) => at(g, 34, 26, -0.25, () => shape(g, '#6fae45', () => { g.moveTo(0, 6); g.quadraticCurveTo(18, -18, 38, 4); g.quadraticCurveTo(18, 12, 0, 6); }, { box: [0, -10, 38, 20] })) },
  turtle: { c: '#9fc96a', b: '#e8f3c0', ear: 'none', nose: 'dot', under: (g) => { oval(g, '#6b8a4a', 50, 52, 44, 40); for (const [x, y] of [[20, 34], [50, 18], [80, 34]]) flower(g, x, y, 6); } },
  bat: { c: '#7a6ab8', b: '#c9f7ea', ear: 'cat', nose: 'dot', under: (g) => { for (const s of [-1, 1]) at(g, 50 + s * 26, 56, 0, () => poly(g, '#5a4a98', [0, -12, 26, -26, 23, -6, 15, -6, 11, 8, 4, 2]), s, 1); } },
  snail: { c: '#d8c8f0', b: '#f6f0ff', ear: 'none', nose: 'none', under: (g) => { oval(g, '#8fd8e8', 28, 44, 26, 26); line(g, '#4f9ab0', 4, () => { g.arc(28, 44, 15, 0, 5); g.arc(28, 44, 7, 5, 9); }); poly(g, '#c9f4ff', [14, 24, 20, 2, 28, 20]); poly(g, '#c9f4ff', [30, 20, 40, 4, 42, 26]); } },
  mole: { c: '#7a6258', b: '#f7d0c0', ear: 'none', nose: 'dot', extra: (g) => { for (const s of [-1, 1]) oval(g, '#f7b8a8', 50 + s * 32, 80, 11, 8); shape(g, '#ffc83a', () => { g.moveTo(24, 38); g.bezierCurveTo(26, 12, 74, 12, 76, 38); g.closePath(); }, { box: [24, 16, 52, 22] }); dot(g, '#fffbe0', 50, 27, 6); } },
  firefly: { c: '#6a5a8a', b: '#fff39a', ear: 'none', nose: 'none', under: (g) => { const q = g.createRadialGradient(50, 74, 4, 50, 74, 48); q.addColorStop(0, '#fff6a0'); q.addColorStop(1, '#fff6a000'); g.fillStyle = q; g.fillRect(0, 20, 100, 80); for (const s of [-1, 1]) wing(g, '#dcefff', 50 + s * 30, 40, 13, 24, s * 0.7); line(g, '#4a3a68', 3, () => { g.moveTo(43, 32); g.lineTo(34, 14); g.moveTo(57, 32); g.lineTo(66, 14); }); } },
  hedgehog: { c: '#e8c9a0', b: '#fff3de', ear: 'round', nose: 'dot', under: (g) => { const p: number[] = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (0.92 + (i / 22) * 1.16), r = i % 2 ? 48 : 38; p.push(50 + Math.cos(a) * r, 58 + Math.sin(a) * r); } poly(g, '#5a5a98', p); for (const [x, y] of [[20, 34], [50, 17], [80, 34]]) dot(g, '#ffe27a', x, y, 3.4); } },
  sunchick: { c: '#ffd24a', b: '#fff6c8', ear: 'none', nose: 'beak', under: (g) => { for (let i = 0; i < 12; i++) at(g, 50, 58, (i / 12) * 6.283, () => poly(g, i % 2 ? '#ff9a3a' : '#ffbe4a', [-8, -32, 0, -50, 8, -32], 1.8)); } },
  dandelion: { c: '#f7f3e4', b: '#ffffff', ear: 'none', nose: 'none', under: (g) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, x = 50 + Math.cos(a) * 45, y = 52 + Math.sin(a) * 42; line(g, '#c9c2a4', 1.8, () => { g.moveTo(50, 54); g.lineTo(x, y); }); oval(g, '#ffffff', x, y, 5.5, 5.5, 0, 1.4); } }, extra: (g) => { for (const s of [-1, 1]) at(g, 50, 30, s * 0.9, () => shape(g, '#7fb84a', () => { g.moveTo(0, 0); g.quadraticCurveTo(-8, -14, 0, -24); g.quadraticCurveTo(8, -14, 0, 0); }, { box: [-6, -24, 12, 24], line: 2 })); } },
  mushling: { c: '#fff0d8', b: '#fffaf0', ear: 'none', nose: 'dot', extra: (g) => { shape(g, '#8a6ad0', () => { g.moveTo(8, 42); g.bezierCurveTo(8, 0, 92, 0, 92, 42); g.quadraticCurveTo(50, 54, 8, 42); }, { box: [8, 6, 84, 42] }); for (const [x, y, r] of [[30, 27, 6], [54, 18, 5], [73, 31, 6]]) dot(g, '#efe4ff', x, y, r); } },
  wisp: { c: '#c8d8ec', b: '#f4f9ff', ear: 'none', nose: 'none', under: (g) => { const q = g.createRadialGradient(50, 56, 20, 50, 56, 50); q.addColorStop(0, '#e4f0ff'); q.addColorStop(1, '#e4f0ff00'); g.fillStyle = q; g.fillRect(0, 0, 100, 100); shape(g, '#c8d8ec', () => { g.moveTo(28, 44); g.bezierCurveTo(28, 14, 52, 24, 54, 3); g.bezierCurveTo(78, 16, 76, 30, 74, 46); g.closePath(); }, { box: [28, 3, 48, 44] }); } },
  droplet: { c: '#6fc0ea', b: '#d8f4ff', ear: 'none', nose: 'none', under: (g) => shape(g, '#6fc0ea', () => { g.moveTo(20, 48); g.quadraticCurveTo(44, 28, 50, 4); g.quadraticCurveTo(56, 28, 80, 48); g.closePath(); }, { box: [20, 4, 60, 44] }), extra: (g) => { oval(g, '#ffffffd0', 36, 40, 6, 9, 0.5, 0); } },
  otter: { c: '#8f7a72', b: '#f0e4da', ear: 'round', tail: 'bush', nose: 'dot', extra: (g) => { oval(g, '#ffc2a8', 50, 84, 12, 9); line(g, '#e58a70', 2, () => { for (const x of [44, 50, 56]) { g.moveTo(50, 91); g.lineTo(x, 78); } }); } },
  gecko: { c: '#7fdcc0', b: '#f0fff6', ear: 'none', tail: 'bush', nose: 'none', extra: (g) => { for (const [x, y, c] of [[50, 32, '#ff9ad0'], [34, 37, '#ffd24a'], [66, 37, '#8fb0ff']] as const) poly(g, c, [x, y - 11, x + 7, y, x, y + 6, x - 7, y], 2); } },
  windcat: { c: '#a8e0d0', b: '#f0fffa', ear: 'cat', tail: 'bush', nose: 'dot', extra: (g) => line(g, '#5ab0a0', 3.4, () => { g.moveTo(38, 38); g.bezierCurveTo(44, 28, 58, 28, 57, 37); g.bezierCurveTo(56, 43, 48, 42, 50, 37); }) },
  cloudlamb: { c: '#fff4e6', b: '#fffaf4', ear: 'none', nose: 'dot', under: (g) => { for (const [x, y, r] of [[18, 62, 17], [24, 40, 17], [42, 26, 18], [62, 26, 18], [78, 42, 17], [82, 64, 17]]) oval(g, '#ffffff', x, y, r, r); }, extra: (g) => { for (const s of [-1, 1]) line(g, '#d9a85c', 6, () => g.arc(50 + s * 27, 44, 7, s > 0 ? 3.4 : -0.3, s > 0 ? 8.4 : 4.8)); } },
  zapmouse: { c: '#ffe27a', b: '#fffbe0', ear: 'round', nose: 'dot', under: (g) => { poly(g, '#ff9a2c', [72, 78, 90, 62, 82, 58, 98, 34, 74, 54, 82, 60, 66, 74]); }, extra: (g) => poly(g, '#ff9a2c', [54, 24, 42, 38, 50, 38, 46, 48, 60, 34, 52, 34], 2) },
  starfox: { c: '#8fa0e8', b: '#f2f4ff', ear: 'cat', tail: 'bush', nose: 'dot', extra: (g) => { dot(g, '#fff6b8', 50, 36, 6.5); dot(g, '#8fa0e8', 53, 34, 5.4); } },
};
export function drawCritter(g: Ctx, id: CritterId, s: number, happy = false, step = 0) { if (put(g, `cr_${id}_${happy ? 1 : step}`, 0, 0, s, s)) return;
  const l = LOOK[id]; g.save(); g.scale(s / 100, s / 100);
  if (l.tail === 'bush') shape(g, l.c, () => { g.moveTo(70, 84); g.bezierCurveTo(108, 86, 104, 30, 84, 24); g.bezierCurveTo(94, 48, 74, 48, 70, 84); }, { box: [70, 24, 32, 62] });
  if (l.tail === 'puff') oval(g, l.b, 84, 76, 10, 10);
  const ear = (x: number, y: number, r: number, w: number, h: number) => at(g, x, y, r, () => { oval(g, l.c, 0, -h / 2, w, h / 1.7); oval(g, '#ffb8b0', 0, -h / 2, w * 0.5, h / 2.8, 0, 0); });
  if (l.ear === 'long') { ear(36, 34, -0.18, 9, 36); ear(62, 34, 0.2, 9, 36); }
  if (l.ear === 'round') { ear(30, 36, -0.5, 9, 15); ear(70, 36, 0.5, 9, 15); }
  if (l.ear === 'cat' || l.ear === 'tuft') for (const s of [-1, 1]) at(g, 50 + s * 21, 38, s * 0.35, () => { poly(g, l.c, l.ear === 'cat' ? [-13, 2, 0, -29, 13, 2] : [-9, 2, 2 * s, -24, 9, 2]); poly(g, light(l.c, 0.5), [-6, 0, 0, -16, 6, 0], 0); });
  l.under?.(g);
  for (const x of [36, 64]) oval(g, dark(l.c, 0.12), x, 89, 10, 6); 
  oval(g, l.c, 50, 60, 36, 31); g.globalAlpha = 0.95; oval(g, l.b, 50, 72, 22, 17, 0, 0); g.globalAlpha = 1; l.extra?.(g);
  for (const x of [36, 64]) { if (happy) line(g, '#4a2412', 3.6, () => { g.moveTo(x - 7, 56); g.quadraticCurveTo(x, 47, x + 7, 56); }); else { oval(g, '#3a2018', x, 54, 6, 8, 0, 0); dot(g, '#fff', x - 2, 51, 2.6); } }
  g.globalAlpha = 0.6; dot(g, '#ff8f7a', 26, 65, 5); dot(g, '#ff8f7a', 74, 65, 5); g.globalAlpha = 1;
  if (l.nose === 'beak') poly(g, '#f5a63a', [44, 60, 56, 60, 50, 70], 2); else if (l.nose === 'bill') oval(g, '#f58a2c', 50, 65, 13, 6); else { if (l.nose === 'dot') oval(g, '#8a4a3a', 50, 61, 4, 3, 0, 0); line(g, '#5a3318', 2.4, () => { g.moveTo(44, 65); g.quadraticCurveTo(47, 70, 50, 65); g.quadraticCurveTo(53, 70, 56, 65); }); }
  g.restore();
}
