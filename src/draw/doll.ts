import type { Shine } from './gloss';
import { DYES, setOf, SETS, type Dye, type PieceId, type SetId, type Slot, type Worn } from '../data/costume';
import type { HeadId } from '../data/heads';
import { painted, putNaru } from './art';
import { at, box, canvas, dark, dot, flower, light, line, mix, oval, poly, shape, type Ctx } from './pen';

export interface Look { head?: HeadId; worn: Worn; dyes?: Partial<Record<PieceId, Dye>>; /** Pieces made well enough to gleam. */ shine?: Partial<Record<PieceId, Shine>>; hair?: string; skin?: string; eyes?: string; style?: 0 | 1 | 2 }
/** One drawn frame. Feet stand at (FX, FY). The character faces right; flip it to face left. */
export const FW = 256, FH = 384, FX = 130, FY = 374;
/** The code-drawn doll was made for a 260x330 frame with its feet at (126, 314). */
const OX = 126, OY = 314;
export const FRAMES = 8;
interface Pose { bob: number; legA: number; legB: number; armA: number; armB: number; blink: boolean; sway: number; happy?: boolean }
/** 0-3 stand (3 blinks), 4-7 run. */
export function pose(f: number): Pose {
  if (f < 4) { const p = Math.sin((f / 3) * Math.PI) ; return { bob: p * 2.5, legA: 0, legB: 0, armA: 0.12 + p * 0.03, armB: -0.12 - p * 0.03, blink: f === 3, sway: p * 0.05 }; }
  const a = ((f - 4) / 4) * Math.PI * 2 + 0.8; return { bob: -Math.abs(Math.sin(a)) * 7 + 2, legA: Math.sin(a) * 0.62, legB: -Math.sin(a) * 0.62, armA: -Math.sin(a) * 0.7, armB: Math.sin(a) * 0.7, blink: false, sway: Math.sin(a) * 0.12 };
}

interface Tone { id: SetId; c: string; trim: string; soft: string }
function tone(l: Look, k: Slot): Tone | null {
  const p = l.worn[k]; if (!p) return null;
  const id = setOf(p), s = SETS[id], d = l.dyes?.[p] ?? 'own';
  return { id, c: d === 'own' ? s.main : DYES[d].c, trim: d === 'flame' ? '#ffd24a' : s.trim, soft: d === 'flame' ? '#ffe9a8' : s.soft };
}

function wings(g: Ctx, w: Tone, sway: number) {
  for (const side of [-1, 1]) at(g, OX + side * 20, 196, side * (0.1 + sway), () => {
    g.scale(side, 1);
    if (w.id === 'slime') { shape(g, dark(w.trim, 0.05), () => { g.moveTo(0, 4); g.quadraticCurveTo(26, -46, 76, -44); g.quadraticCurveTo(62, -28, 72, -8); g.quadraticCurveTo(54, -14, 50, 8); g.quadraticCurveTo(36, -4, 28, 18); g.quadraticCurveTo(12, 8, 0, 16); }, { box: [0, -46, 76, 60] }); line(g, w.c, 4, () => { g.moveTo(4, 4); g.quadraticCurveTo(30, -34, 72, -42); g.moveTo(24, -18); g.lineTo(50, 4); }); }
    else if (w.id === 'fox') for (const [r, k, c] of [[0.5, 0.8, w.trim], [-0.15, 1, w.c], [-0.75, 0.85, mix(w.c, '#ffd24a', 0.45)]] as const) at(g, 2, 6, r, () => { shape(g, c, () => { g.moveTo(0, 0); g.quadraticCurveTo(30, -26, 70, 0); g.quadraticCurveTo(30, 22, 0, 0); }, { box: [0, -20, 70, 36] }); line(g, dark(c, 0.3), 2, () => { g.moveTo(6, 0); g.lineTo(58, 0); }); }, k);
    else if (w.id === 'garden') for (const [r, k] of [[0.45, 0.8], [-0.4, 1.05]] as const) at(g, 2, 6, r, () => { shape(g, r > 0 ? dark(w.c, 0.1) : w.c, () => { g.moveTo(0, 0); g.bezierCurveTo(20, -36, 60, -30, 78, -2); g.bezierCurveTo(56, 24, 20, 20, 0, 0); }, { box: [0, -32, 78, 50] }); line(g, light(w.c, 0.5), 2.4, () => { g.moveTo(6, 0); g.quadraticCurveTo(40, -8, 68, -2); for (const x of [24, 40, 54]) { g.moveTo(x, -4); g.lineTo(x + 8, -16); g.moveTo(x, -4); g.lineTo(x + 9, 7); } }); }, k);
    else if (w.id === 'post') for (let i = 0; i < 5; i++) at(g, 2, 4, 0.62 - i * 0.32, () => shape(g, i % 2 ? w.soft : light(w.c, 0.25 + i * 0.05), () => { g.moveTo(0, -5); g.quadraticCurveTo(44, -16, 66 + i * 4, -2); g.quadraticCurveTo(44, 14, 0, 7); }, { box: [0, -12, 70, 24] }));
    else for (const [r, k] of [[0.7, 0.75], [0.1, 0.95], [-0.55, 1.05]] as const) { g.globalAlpha = 0.9; at(g, 2, 6, r, () => { shape(g, light(w.c, 0.35), () => { g.moveTo(0, 0); g.bezierCurveTo(16, -34, 54, -28, 74, -4); g.bezierCurveTo(56, 18, 20, 22, 0, 0); }, { box: [0, -28, 74, 44] }); line(g, w.trim, 2, () => { g.moveTo(8, -1); g.quadraticCurveTo(36, -8, 60, -4); }); }, k); g.globalAlpha = 1; }
  });
}
function tail(g: Ctx, w: Tone, sway: number) {
  at(g, OX - 20, 246, -sway * 1.6, () => {
    if (w.id === 'fox') { shape(g, w.c, () => { g.moveTo(4, 2); g.bezierCurveTo(-30, 26, -74, 4, -70, -44); g.bezierCurveTo(-58, -30, -40, -36, -26, -28); g.bezierCurveTo(-10, -22, 0, -14, 4, 2); }, { box: [-72, -44, 76, 60] }); shape(g, w.soft, () => { g.moveTo(-70, -44); g.bezierCurveTo(-58, -30, -46, -35, -38, -32); g.lineTo(-46, -22); g.lineTo(-50, -14); g.lineTo(-58, -14); g.lineTo(-66, -8); g.bezierCurveTo(-72, -20, -72, -34, -70, -44); }, { flat: true, line: 1.6 }); }
    else if (w.id === 'slime') { line(g, dark(w.c, 0.55), 21, () => { g.moveTo(0, 0); g.bezierCurveTo(-30, 14, -58, 0, -50, -28); }); line(g, w.c, 16, () => { g.moveTo(0, 0); g.bezierCurveTo(-30, 14, -58, 0, -50, -28); }); shape(g, w.c, () => { g.moveTo(-48, -58); g.bezierCurveTo(-34, -40, -34, -22, -50, -20); g.bezierCurveTo(-66, -22, -64, -42, -48, -58); }, { box: [-66, -58, 34, 38] }); dot(g, '#ffffffb0', -54, -34, 4); }
    else if (w.id === 'garden') { line(g, dark(w.c, 0.5), 10, () => { g.moveTo(0, 0); g.bezierCurveTo(-34, 16, -60, -10, -42, -36); g.bezierCurveTo(-34, -48, -20, -40, -28, -28); }); line(g, w.c, 6, () => { g.moveTo(0, 0); g.bezierCurveTo(-34, 16, -60, -10, -42, -36); g.bezierCurveTo(-34, -48, -20, -40, -28, -28); }); for (const [x, y, r] of [[-26, 5, 2.4], [-49, -10, -2.8], [-44, -34, -1.9]] as const) at(g, x, y, r, () => shape(g, light(w.c, 0.2), () => { g.moveTo(0, 0); g.quadraticCurveTo(12, -11, 24, 0); g.quadraticCurveTo(12, 9, 0, 0); }, { flat: true, line: 1.8 })); flower(g, -28, -30, 8, w.trim, '#fff'); }
    else if (w.id === 'post') { const p = () => { g.moveTo(0, 0); g.bezierCurveTo(-34, 12, -64, 0, -56, -34); g.bezierCurveTo(-52, -50, -36, -52, -34, -42); }; line(g, dark(w.c, 0.55), 23, p); line(g, w.c, 18, p); g.setLineDash([9, 17]); g.lineCap = 'butt'; g.lineWidth = 18; g.strokeStyle = w.soft; g.beginPath(); p(); g.stroke(); g.setLineDash([]); }
    else { const p = () => { g.moveTo(0, 0); g.bezierCurveTo(-26, 22, -66, 10, -60, -18); g.bezierCurveTo(-56, -38, -34, -36, -36, -22); }; line(g, dark(w.c, 0.5), 18, p); line(g, w.c, 13, p); for (const [x, y] of [[-20, 9], [-36, 9], [-51, 0], [-58, -14]]) dot(g, w.soft, x, y, 3.2); }
  });
}
function leg(g: Ctx, x: number, a: number, skin: string, l: Tone | null, f: Tone | null, back: boolean) {
  at(g, x, 252, a, () => {
    const c = l ? l.c : skin, d = (k: string) => (back ? dark(k, 0.12) : k);
    if (l?.id === 'fox') { box(g, d(skin), -11, -6, 22, 44, 9); shape(g, d(l.soft), () => g.roundRect(-14, 14, 28, 30, 10), { box: [-14, 14, 28, 30] }); line(g, dark(l.soft, 0.25), 1.8, () => { for (const y of [22, 29, 36]) { g.moveTo(-9, y); g.quadraticCurveTo(0, y + 4, 9, y); } }); }
    else { box(g, d(c), -13, -8, 26, 50, 10); if (l?.id === 'slime') poly(g, l.trim, [-12, 34, -7, 22, -3, 33, 1, 18, 5, 33, 9, 24, 12, 34, 12, 40, -12, 40], 1.4); if (l?.id === 'garden') for (const [u, v] of [[-5, 8], [5, 18], [-4, 28]]) at(g, u, v, 0.7, () => oval(g, light(l.c, 0.45), 0, 0, 5, 2.6, 0, 1)); if (l?.id === 'post') { line(g, l.trim, 2.6, () => { g.moveTo(8, -4); g.lineTo(8, 36); }); } if (l?.id === 'lotus') line(g, l.soft, 2.6, () => { for (const y of [6, 16, 26, 36]) { g.moveTo(-11, y); g.quadraticCurveTo(-5, y - 6, 0, y); g.quadraticCurveTo(6, y + 6, 11, y); } }); }
    at(g, 0, 50, -a * 0.35, () => {
      if (!f) { oval(g, d(skin), 3, 4, 16, 9); return; }
      if (f.id === 'fox') { shape(g, d(f.trim), () => g.roundRect(-14, -9, 36, 21, [10, 14, 8, 8]), { box: [-14, -9, 36, 21] }); g.fillStyle = dark(f.trim, 0.5); g.fillRect(-12, 8, 32, 4); }
      else if (f.id === 'slime') { shape(g, d(f.c), () => { g.moveTo(-15, 11); g.bezierCurveTo(-20, -22, 14, -20, 16, -6); g.bezierCurveTo(28, -4, 26, 12, 20, 11); g.closePath(); }, { box: [-15, -16, 40, 28] }); dot(g, '#ffffffb0', -3, -8, 3.4); }
      else if (f.id === 'garden') { box(g, d(f.trim), -14, -20, 26, 30, 8); shape(g, d(f.trim), () => g.roundRect(-14, -4, 37, 16, [6, 12, 7, 7]), { box: [-14, -4, 37, 16] }); g.fillStyle = f.soft; g.fillRect(-12, -17, 22, 5); }
      else if (f.id === 'post') { box(g, d(dark(f.trim, 0.55)), -14, -22, 26, 32, 7); shape(g, d(dark(f.trim, 0.55)), () => g.roundRect(-14, -4, 37, 16, [6, 12, 6, 6]), { box: [-14, -4, 37, 16] }); g.fillStyle = f.trim; g.fillRect(-13, -12, 24, 5); }
      else { shape(g, d(f.c), () => g.ellipse(4, 3, 19, 10, 0, 0, 7), { box: [-15, -7, 38, 20] }); line(g, f.soft, 2, () => { for (const x of [-5, 3, 11]) { g.moveTo(4, 12); g.lineTo(x, -4); } }); dot(g, '#fff', 14, -4, 4.5); }
    });
  });
}
function arm(g: Ctx, x: number, a: number, skin: string, b: Tone | null, h: Tone | null, back: boolean) {
  at(g, x, 192, a, () => {
    const d = (k: string) => (back ? dark(k, 0.12) : k), sleeve = !b ? '#f7ead6' : b.id === 'fox' ? b.soft : b.id === 'garden' ? b.soft : b.id === 'post' ? b.c : b.c;
    box(g, d(skin), -8, 14, 16, 34, 8); shape(g, d(sleeve), () => g.roundRect(-12, -8, 24, 38, 12), { box: [-12, -8, 24, 38] });
    if (b?.id === 'lotus') oval(g, d(b.soft), 0, 26, 14, 6);
    if (!h) { oval(g, d(skin), 0, 48, 9, 9); return; }
    const c = h.id === 'fox' ? h.trim : h.id === 'garden' ? h.trim : h.id === 'post' ? dark(h.trim, 0.45) : h.c;
    oval(g, d(c), 0, 48, 11.5, 12); oval(g, d(c), 8, 43, 4.5, 6, 0.5, 2);
    if (h.id === 'lotus') { for (const x of [-9, -3, 3, 9]) dot(g, '#fff8f0', x, 35, 4); line(g, h.trim, 2, () => { g.moveTo(-10, 40); g.lineTo(10, 40); }); }
    else shape(g, d(h.id === 'slime' ? h.soft : h.id === 'post' ? h.c : h.soft), () => g.roundRect(-12, 31, 24, 10, 5), { flat: true, line: 2 });
    if (h.id === 'slime') dot(g, '#ffffffb0', -4, 45, 3);
  });
}
function body(g: Ctx, b: Tone | null, skin: string) {
  const L = OX - 31, R = OX + 31, T = 178;
  const trunk = (c: string, y0 = T, y1 = 262, flare = 4) => shape(g, c, () => { g.moveTo(L + 9, y0); g.quadraticCurveTo(OX, y0 - 8, R - 9, y0); g.quadraticCurveTo(R + 2, y0 + 20, R + flare, y1); g.quadraticCurveTo(OX, y1 + 9, L - flare, y1); g.quadraticCurveTo(L - 2, y0 + 20, L + 9, y0); }, { box: [L, y0, 62, y1 - y0] });
  if (!b) { trunk('#f7ead6', T, 240, 0); shape(g, '#cdb38c', () => { g.moveTo(L, 234); g.lineTo(R, 234); g.lineTo(R + 3, 264); g.lineTo(OX + 3, 264); g.lineTo(OX, 254); g.lineTo(OX - 3, 264); g.lineTo(L - 3, 264); g.closePath(); }, { box: [L, 234, 62, 30] }); dot(g, skin, OX + 4, T, 8); return; }
  if (b.id === 'fox') { trunk(b.soft, T, 236, 1); shape(g, b.trim, () => { g.moveTo(L - 1, 224); g.lineTo(OX - 17, 220); g.lineTo(OX - 17, 200); g.lineTo(OX + 23, 200); g.lineTo(OX + 23, 220); g.lineTo(R + 1, 224); g.lineTo(R + 5, 264); g.lineTo(OX + 5, 267); g.lineTo(OX + 1, 254); g.lineTo(OX - 3, 267); g.lineTo(L - 5, 264); g.closePath(); }, { box: [L, 200, 64, 66] }); line(g, b.trim, 6, () => { g.moveTo(OX - 14, 202); g.lineTo(OX - 18, 178); g.moveTo(OX + 20, 202); g.lineTo(OX + 23, 178); }); dot(g, '#ffc83a', OX - 14, 204, 4); dot(g, '#ffc83a', OX + 20, 204, 4); box(g, b.c, OX - 9, 210, 24, 14, 5, 2); }
  if (b.id === 'slime') { trunk(b.c, T, 264, 10); shape(g, b.soft, () => g.ellipse(OX + 6, 236, 23, 25, 0, 0, 7), { flat: true, line: 0 }); poly(g, b.trim, [L - 9, 263, L - 1, 248, L + 8, 261, L + 19, 244, L + 30, 263, L + 42, 246, L + 53, 261, L + 63, 247, R + 9, 263, R + 8, 270, OX, 275, L - 8, 270], 2); dot(g, '#ffffffb0', L + 13, 200, 5); dot(g, '#ffffff90', L + 11, 212, 3); }
  if (b.id === 'garden') { trunk(b.soft, T, 236, 1); shape(g, b.c, () => { g.moveTo(L + 1, 216); g.quadraticCurveTo(OX, 208, R - 1, 216); g.lineTo(R + 13, 264); g.quadraticCurveTo(OX, 276, L - 13, 264); g.closePath(); }, { box: [L - 10, 210, 84, 60] }); line(g, b.c, 8, () => { g.moveTo(OX - 16, 214); g.lineTo(OX - 18, 180); g.moveTo(OX + 20, 214); g.lineTo(OX + 22, 180); }); shape(g, light(b.c, 0.25), () => g.roundRect(OX - 14, 228, 34, 20, 8), { box: [OX - 14, 228, 34, 20], line: 2 }); at(g, OX + 5, 230, 0, () => { poly(g, b.trim, [-6, -5, 6, -5, 0, 12], 1.6); line(g, '#4c8a2c', 2.4, () => { g.moveTo(0, -5); g.lineTo(-4, -12); g.moveTo(0, -5); g.lineTo(4, -12); }); }); }
  if (b.id === 'post') { trunk(dark(b.c, 0.25), T, 262, 1); shape(g, b.c, () => { g.moveTo(L + 5, T - 2); g.quadraticCurveTo(OX, T - 12, R - 5, T - 2); g.quadraticCurveTo(R + 20, 214, R + 18, 252); g.quadraticCurveTo(OX + 34, 244, OX + 16, 256); g.quadraticCurveTo(OX, 240, OX - 14, 256); g.quadraticCurveTo(OX - 34, 244, L - 18, 252); g.quadraticCurveTo(L - 20, 214, L + 5, T - 2); }, { box: [L - 18, T, 98, 76] }); line(g, b.trim, 3, () => { g.moveTo(R + 17, 247); g.quadraticCurveTo(OX + 34, 239, OX + 16, 251); g.quadraticCurveTo(OX, 235, OX - 14, 251); g.quadraticCurveTo(OX - 34, 239, L - 17, 247); }); dot(g, b.trim, OX + 5, 190, 7); dot(g, light(b.trim, 0.6), OX + 3, 188, 2.4); line(g, dark(b.trim, 0.6), 5, () => { g.moveTo(OX - 24, 190); g.lineTo(OX + 26, 232); }); box(g, dark(b.trim, 0.45), OX + 12, 226, 28, 21, 6); dot(g, b.trim, OX + 26, 237, 3.4); }
  if (b.id === 'lotus') { trunk(b.c, T, 232, 0); for (const [y, w, c] of [[256, 45, b.c], [240, 38, light(b.c, 0.3)], [226, 32, b.c]] as const) shape(g, c, () => { g.moveTo(OX - w + 8, y - 24); g.lineTo(OX + w - 8, y - 24); g.lineTo(OX + w, y + 4); for (let i = 0; i < 5; i++) { const x = OX + w - ((i + 0.5) * w * 2) / 5; g.quadraticCurveTo(x, y + 18, OX + w - ((i + 1) * w * 2) / 5, y + 4); } g.closePath(); }, { box: [OX - w, y - 24, w * 2, 36] }); flower(g, OX + 5, 192, 11, b.soft, b.trim); }
}
function head(g: Ctx, l: Look, p: Pose, hat: Tone | null) {
  const skin = l.skin ?? '#ffe3cc', hair = l.hair ?? '#f3dcc0', eyes = l.eyes ?? '#b4602a', X = OX + 2, Y = 122, st = l.style ?? 0;
  // back hair
  shape(g, dark(hair, 0.08), () => { if (st === 1) g.ellipse(X - 2, Y + 4, 60, 58, 0, 0, 7); else if (st === 2) { g.ellipse(X - 2, Y, 58, 56, 0, 0, 7); g.moveTo(X - 40, Y + 20); g.ellipse(X - 56, Y + 40, 16, 24, 0.3, 0, 7); g.moveTo(X + 62, Y + 40); g.ellipse(X + 50, Y + 40, 14, 22, -0.3, 0, 7); } else { g.moveTo(X - 56, Y - 10); g.bezierCurveTo(X - 78, Y + 30, X - 62, Y + 62, X - 34, Y + 60); g.bezierCurveTo(X - 10, Y + 70, X + 20, Y + 70, X + 36, Y + 58); g.bezierCurveTo(X + 66, Y + 58, X + 70, Y + 20, X + 54, Y - 14); g.bezierCurveTo(X + 40, Y - 70, X - 46, Y - 70, X - 56, Y - 10); } }, { box: [X - 60, Y - 56, 120, 116] });
  shape(g, skin, () => { g.moveTo(X - 44, Y - 8); g.bezierCurveTo(X - 46, Y + 34, X - 18, Y + 50, X + 8, Y + 50); g.bezierCurveTo(X + 36, Y + 50, X + 54, Y + 32, X + 52, Y - 8); g.bezierCurveTo(X + 48, Y - 52, X - 40, Y - 52, X - 44, Y - 8); }, { box: [X - 44, Y - 44, 96, 94] });
  g.globalAlpha = 0.5; oval(g, '#ff8f7a', X - 23, Y + 25, 9.5, 6, 0, 0); oval(g, '#ff8f7a', X + 41, Y + 25, 8.5, 6, 0, 0); g.globalAlpha = 1;
  for (const [x, k] of [[X - 12, 1], [X + 31, 0.94]] as const) {
    if (p.blink || p.happy) { line(g, '#5a3318', 3.6, () => { g.moveTo(x - 10, Y + 11); g.quadraticCurveTo(x, p.happy ? Y - 1 : Y + 17, x + 10, Y + 11); }); continue; }
    g.fillStyle = '#4a2412'; g.beginPath(); g.ellipse(x, Y + 8, 10.5 * k, 14.5, 0, 0, 7); g.fill(); const q = g.createLinearGradient(0, Y - 4, 0, Y + 22); q.addColorStop(0, dark(eyes, 0.5)); q.addColorStop(1, light(eyes, 0.35)); g.fillStyle = q; g.beginPath(); g.ellipse(x, Y + 9.5, 8 * k, 11.5, 0, 0, 7); g.fill(); dot(g, '#fff', x - 3, Y + 2, 4); dot(g, '#ffffffd0', x + 3.5, Y + 14, 2.2);
    line(g, dark(hair, 0.55), 2.6, () => { g.moveTo(x - 7, Y - 13); g.quadraticCurveTo(x, Y - 17, x + 7, Y - 13); });
  }
  dot(g, dark(skin, 0.25), X + 10, Y + 20, 1.6);
  shape(g, '#d9544a', () => { g.moveTo(X + 2, Y + 27); g.quadraticCurveTo(X + 10, Y + 30, X + 18, Y + 27); g.quadraticCurveTo(X + 17, Y + 38, X + 10, Y + 38); g.quadraticCurveTo(X + 3, Y + 38, X + 2, Y + 27); }, { flat: true, line: 1.8 });
  // fringe
  shape(g, hair, () => { g.moveTo(X - 50, Y + 18); g.bezierCurveTo(X - 66, Y - 40, X - 30, Y - 66, X + 6, Y - 64); g.bezierCurveTo(X + 46, Y - 64, X + 66, Y - 30, X + 56, Y + 14); g.bezierCurveTo(X + 52, Y - 2, X + 48, Y - 10, X + 42, Y - 16); g.quadraticCurveTo(X + 38, Y - 8, X + 30, Y - 4); g.quadraticCurveTo(X + 30, Y - 14, X + 24, Y - 20); g.quadraticCurveTo(X + 12, Y - 4, X - 6, Y - 3); g.quadraticCurveTo(X + 0, Y - 12, X - 2, Y - 20); g.quadraticCurveTo(X - 18, Y - 2, X - 34, Y + 2); g.quadraticCurveTo(X - 44, Y + 6, X - 50, Y + 18); }, { box: [X - 56, Y - 64, 116, 82] });
  if (st === 0) for (const [x, r] of [[X - 52, 0.15], [X + 52, -0.15]] as const) at(g, x, Y + 26, r, () => shape(g, hair, () => { g.moveTo(-6, -24); g.bezierCurveTo(-18, 0, -14, 22, 2, 28); g.bezierCurveTo(14, 20, 10, -6, 6, -24); }, { box: [-14, -24, 26, 52] }));
  if (st === 2 && !hat) oval(g, hair, X - 6, Y - 66, 20, 17);
  if (hat) hats(g, hat, X, Y);
}
function hats(g: Ctx, h: Tone, X: number, Y: number) {
  const ear = (x: number, y: number, r: number, c: string, inn: string, w = 21, t = 46) => at(g, x, y, r, () => { shape(g, c, () => { g.moveTo(-w, 6); g.quadraticCurveTo(-w * 0.7, -t * 0.7, 0, -t); g.quadraticCurveTo(w * 0.7, -t * 0.7, w, 6); g.closePath(); }, { box: [-w, -t, w * 2, t] }); shape(g, inn, () => { g.moveTo(-w * 0.52, 2); g.quadraticCurveTo(-w * 0.36, -t * 0.5, 0, -t * 0.74); g.quadraticCurveTo(w * 0.36, -t * 0.5, w * 0.52, 2); g.closePath(); }, { flat: true, line: 0 }); });
  const cap = (c: string, low = 8) => shape(g, c, () => { g.moveTo(X - 60, Y - 18 + low); g.bezierCurveTo(X - 64, Y - 84, X + 66, Y - 84, X + 62, Y - 20 + low); g.quadraticCurveTo(X + 2, Y - 52 + low, X - 60, Y - 18 + low); }, { box: [X - 60, Y - 76, 122, 62] });
  if (h.id === 'fox') { ear(X - 32, Y - 56, -0.28, h.c, h.soft); ear(X + 32, Y - 58, 0.22, h.c, h.soft); cap(h.c, 2); line(g, dark(h.soft, 0.4), 13, () => { g.moveTo(X - 62, Y - 14); g.quadraticCurveTo(X, Y - 50, X + 64, Y - 16); }); line(g, h.soft, 9, () => { g.moveTo(X - 62, Y - 14); g.quadraticCurveTo(X, Y - 50, X + 64, Y - 16); }); flower(g, X - 34, Y - 46, 9); flower(g, X - 2, Y - 58, 10); flower(g, X + 34, Y - 50, 9); }
  if (h.id === 'slime') { ear(X - 34, Y - 58, -0.34, h.c, '#ffb0b8', 22, 44); ear(X + 34, Y - 60, 0.3, h.c, '#ffb0b8', 22, 44); cap(h.c, 14); for (const [x, r] of [[X - 11, -0.12], [X + 15, 0.12]] as const) at(g, x, Y - 68, r, () => poly(g, '#e8b04a', [-7, 6, 0, -16, 7, 6], 2)); line(g, '#5a3318', 3, () => { g.moveTo(X - 22, Y - 50); g.quadraticCurveTo(X - 15, Y - 57, X - 8, Y - 51); g.moveTo(X + 12, Y - 52); g.quadraticCurveTo(X + 19, Y - 58, X + 26, Y - 51); g.moveTo(X - 2, Y - 49); g.quadraticCurveTo(X + 1, Y - 45, X + 3, Y - 49); g.quadraticCurveTo(X + 6, Y - 45, X + 9, Y - 49); }); dot(g, '#ff8f9ac0', X - 28, Y - 43, 5); dot(g, '#ff8f9ac0', X + 33, Y - 45, 5); dot(g, '#ffffffb0', X - 38, Y - 54, 5); line(g, h.soft, 7, () => { g.moveTo(X - 59, Y - 5); g.quadraticCurveTo(X, Y - 40, X + 61, Y - 8); }); }
  if (h.id === 'garden') { for (const [r, k] of [[-0.75, 0.8], [0.75, 0.8], [-0.35, 1], [0.38, 1], [0, 1.02]] as const) at(g, X + 2, Y - 64, r, () => { shape(g, r ? h.c : light(h.c, 0.2), () => { g.moveTo(0, 6); g.bezierCurveTo(-22, -16, -14, -42, 0, -52); g.bezierCurveTo(14, -42, 22, -16, 0, 6); }, { box: [-16, -52, 32, 56] }); line(g, light(h.c, 0.5), 2, () => { g.moveTo(0, 0); g.lineTo(0, -40); }); }, k); cap(h.trim, 4); line(g, dark(h.trim, 0.35), 2.6, () => { g.moveTo(X - 34, Y - 56); g.quadraticCurveTo(X - 26, Y - 53, X - 20, Y - 57); g.moveTo(X + 20, Y - 62); g.quadraticCurveTo(X + 28, Y - 58, X + 36, Y - 60); g.moveTo(X - 4, Y - 50); g.quadraticCurveTo(X + 4, Y - 47, X + 10, Y - 51); }); line(g, h.soft, 8, () => { g.moveTo(X - 60, Y - 13); g.quadraticCurveTo(X, Y - 48, X + 62, Y - 15); }); }
  if (h.id === 'post') { ear(X - 34, Y - 56, -0.3, h.c, light(h.c, 0.45), 23, 50); ear(X + 34, Y - 58, 0.26, h.c, light(h.c, 0.45), 23, 50); shape(g, h.c, () => { g.moveTo(X - 62, Y + 34); g.bezierCurveTo(X - 84, Y - 92, X + 86, Y - 92, X + 66, Y + 32); g.bezierCurveTo(X + 60, Y - 6, X + 52, Y - 26, X + 4, Y - 32); g.bezierCurveTo(X - 40, Y - 28, X - 54, Y - 6, X - 62, Y + 34); }, { box: [X - 70, Y - 76, 144, 110] }); line(g, h.trim, 4, () => { g.moveTo(X - 59, Y + 24); g.bezierCurveTo(X - 52, Y - 8, X - 40, Y - 27, X + 4, Y - 30); g.bezierCurveTo(X + 50, Y - 26, X + 58, Y - 8, X + 63, Y + 22); }); at(g, X + 3, Y - 52, 0, () => { poly(g, h.trim, [0, -12, 8, 0, 0, 10, -8, 0], 2); }); }
  if (h.id === 'lotus') { cap(h.c, 6); for (const x of [X - 58, X + 62]) line(g, h.c, 10, () => { g.moveTo(x, Y - 14); g.bezierCurveTo(x - 6, Y + 10, x + 8, Y + 18, x, Y + 34); }); for (const [r, k] of [[-0.95, 0.85], [0.95, 0.85], [-0.45, 1], [0.45, 1], [0, 1.1]] as const) at(g, X + 2, Y - 62, r, () => shape(g, r ? light(h.c, 0.5) : h.soft, () => { g.moveTo(0, 6); g.bezierCurveTo(-18, -10, -10, -32, 0, -38); g.bezierCurveTo(10, -32, 18, -10, 0, 6); }, { box: [-14, -38, 28, 44] }), k); dot(g, h.trim, X + 2, Y - 62, 7); for (const [x, y] of [[X - 40, Y - 34], [X - 22, Y - 46], [X + 28, Y - 48], [X + 45, Y - 36]]) dot(g, h.soft, x, y, 4); line(g, h.trim, 4, () => { g.moveTo(X - 59, Y - 12); g.quadraticCurveTo(X, Y - 46, X + 61, Y - 14); }); }
}
export function drawDoll(g: Ctx, l: Look, frame = 0, happy = false, sharp = true) {
  if (painted()) { putNaru(g, l, frame, FX, FY, sharp); return; }
  const p = { ...pose(frame), happy }, skin = l.skin ?? '#ffe3cc', T = (k: Slot) => tone(l, k), w = T('wings'), tl = T('tail'), b = T('body');
  g.save(); g.translate(FX - OX, FY - OY); g.save(); g.translate(0, p.bob);
  if (w) wings(g, w, p.sway); if (tl) tail(g, tl, p.sway); g.restore();
  leg(g, OX - 13, p.legB, skin, T('legs'), T('feet'), true); leg(g, OX + 14, p.legA, skin, T('legs'), T('feet'), false);
  g.translate(0, p.bob); arm(g, OX + 33, p.armB - 0.2, skin, b, T('hands'), true); body(g, b, skin); 
  head(g, l, p, T('hat')); arm(g, OX - 30, p.armA + 0.16, skin, b, T('hands'), false); g.restore();
}
/** All frames side by side, ready to become a texture. */
export function bakeDoll(l: Look, k = 0.62): HTMLCanvasElement { const w = Math.ceil(FW * k), h = Math.ceil(FH * k), c = canvas(w * 6, h * 2), g = c.getContext('2d')!; for (let f = 0; f < FRAMES; f++) { g.setTransform(k, 0, 0, k, (f % 6) * w, Math.floor(f / 6) * h); drawDoll(g, l, f, false, false); } return c; }
