import type { ItemId } from '../data/items';
import type { Food } from '../data/steps';
import { has, put, putMid, ratio } from './art';
import { drawIcon } from './icons';
import { box, dark, dot, light, line, oval, poly } from './pen';

type Ctx = CanvasRenderingContext2D;
/** Pictures of the tools and the table of woodwork, sewing and cooking. What has no painting yet is drawn by code. */

/** Where the older pictures come from, those that are not in the atlas. */
export const larder: { img: (k: string) => CanvasImageSource | null } = { img: () => null };
/** Something to put in a dish, centred on (x, y). */
export function food(g: Ctx, f: Food, x: number, y: number, s: number) {
  if (putMid(g, 'ic_' + f, x, y, s)) return;
  if (f !== 'salt' && f !== 'herb' && f !== 'milk') { { const m = larder.img(f) as HTMLImageElement | null; if (m?.width) { const k = s / Math.max(m.width, m.height); g.drawImage(m, x - (m.width * k) / 2, y - (m.height * k) / 2, m.width * k, m.height * k); } else { g.save(); g.translate(x - s / 2, y - s / 2); drawIcon(g, f as ItemId, s); g.restore(); } } return; }
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
  if (f === 'salt') { poly(g, '#f7fbff', [-20, -18, 20, -18, 27, 40, -27, 40], 4); box(g, '#b9c3d2', -22, -40, 44, 24, 10, 4); for (const a of [-10, 0, 10]) dot(g, '#5b6577', a, -30, 2.6); for (let i = 0; i < 9; i++) dot(g, '#d5deea', -14 + (i % 3) * 14, 8 + Math.floor(i / 3) * 11, 4); }
  else if (f === 'milk') { oval(g, '#00000000', 30, 6, 15, 18, 0, 6); g.beginPath(); poly(g, '#cfe8f5', [-22, -38, 18, -38, 30, 30, 20, 42, -24, 42, -32, 30], 4); poly(g, '#fffefa', [-27, -12, 23, -12, 30, 30, 20, 42, -24, 42, -32, 30], 0); oval(g, '#e6f4fb', -2, -38, 21, 7, 0, 4); }
  else { line(g, '#4f8a35', 5, () => { g.moveTo(0, 44); g.quadraticCurveTo(-4, 0, 2, -34); }); for (const [a, b, r] of [[-18, 18, -0.7], [18, 10, 0.7], [-17, -10, -0.6], [18, -16, 0.6], [2, -36, 0]] as const) oval(g, '#78b84c', a, b, 11, 19, r, 3.5); }
  g.restore();
}
/** A hand saw with the working tooth at the origin. The blade lies back over the cut. */
export function saw(g: Ctx, L: number) {
  const H = L / ratio('p_saw'); if (put(g, 'p_saw', -L, -H * (148 / 152), L, H)) return; const b = L * 0.72, t = Math.max(6, L / 22), p: number[] = [0, 0]; for (let x = 0; x > -b; x -= t) p.push(x - t / 2, 6, x - t, 0);
  poly(g, '#cfd8e4', [...p, -b, -L * 0.17, -6, -L * 0.07], 2); line(g, '#ffffffb0', 2.5, () => { g.moveTo(-10, -L * 0.055); g.lineTo(-b, -L * 0.13); });
  g.save(); g.translate(-b - L * 0.1, -L * 0.07); g.lineWidth = 2.5; g.beginPath(); g.roundRect(-L * 0.17, -L * 0.15, L * 0.31, L * 0.3, L * 0.1); g.roundRect(-L * 0.085, -L * 0.07, L * 0.12, L * 0.14, L * 0.05); g.fillStyle = '#b8703a'; g.fill('evenodd'); g.strokeStyle = '#5a3318'; g.stroke(); for (const y of [-0.08, 0.08]) dot(g, '#f0d080', L * 0.09, L * y, 3); g.restore();
}
/** A plank seen from above, in its own box. */
export function plank(g: Ctx, x: number, y: number, w: number, h: number) {
  if (put(g, 'p_board', x, y, w, h)) return;
  const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#f0c888'); q.addColorStop(0.5, '#e3b06a'); q.addColorStop(1, '#cf9450'); g.fillStyle = q; g.fillRect(x, y, w, h); g.lineCap = 'round';
  for (let i = 0; i < 11; i++) { const Y = y + ((i + 0.5) / 11) * h; g.strokeStyle = i % 3 ? '#b87c3c40' : '#9a602c55'; g.lineWidth = i % 2 ? 1.5 : 2.5; g.beginPath(); g.moveTo(x, Y); for (let k = 1; k <= 12; k++) g.lineTo(x + (k / 12) * w, Y + Math.sin(k * 0.9 + i * 1.7) * h * 0.016); g.stroke(); }
  for (const [a, b] of [[0.24, 0.26], [0.72, 0.74]]) for (let r = 3; r > 0; r--) { g.strokeStyle = '#8f562a70'; g.lineWidth = 2; g.beginPath(); g.ellipse(x + a * w, y + b * h, r * 7, r * 3.2, 0, 0, 7); g.stroke(); }
}
/** The wooden ring with cloth in it, around the origin. */
export function hoop(g: Ctx, R: number, cloth: string) {
  g.fillStyle = '#3a1d1040'; g.beginPath(); g.ellipse(0, R * 0.1, R * 1.13, R * 1.1, 0, 0, 7); g.fill(); const ring = has('p_hoop'); if (ring) dot(g, cloth, 0, 0, R * 1.03); else { box(g, '#e0b040', -R * 0.07, -R * 1.25, R * 0.14, R * 0.17, 4, 2.5); dot(g, '#7a4a22', 0, 0, R * 1.12); dot(g, '#d9a05c', 0, 0, R * 1.1); dot(g, '#a9713f', 0, 0, R * 1.02); dot(g, cloth, 0, 0, R); }
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.lineWidth = 1; for (let i = -18; i <= 18; i++) { const a = (i / 18) * R; g.strokeStyle = i % 2 ? '#ffffff38' : '#5a331814'; g.beginPath(); g.moveTo(a, -R); g.lineTo(a, R); g.moveTo(-R, a); g.lineTo(R, a); g.stroke(); }
  const q = g.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.2, 0, 0, R); q.addColorStop(0, '#ffffff50'); q.addColorStop(0.6, '#ffffff00'); q.addColorStop(1, '#4a241230'); g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); const k = R / 195; if (!put(g, 'p_hoop', -220 * k, -264 * k, 440 * k, 484 * k)) line(g, '#ffe0a880', R * 0.025, () => g.arc(0, 0, R * 1.07, 3.5, 5.2));
}
/** How much the round things on the table are seen from the side. */
export const TILT = 0.66;
/** A pot or a bowl around the origin, `a` the spoon's place, `c` what is in it. */
export function vessel(g: Ctx, way: 'pot' | 'bowl', R: number, c: string, a: number, fast: number, things: readonly Food[], t: number) {
  const pot = way === 'pot', wall = pot ? '#5f7f95' : '#f4e6cf', deep = R * (pot ? 0.62 : 0.5); g.fillStyle = '#3a1d1040'; g.beginPath(); g.ellipse(0, deep + R * 0.34, R * (pot ? 1.08 : 0.8), R * 0.4, 0, 0, 7); g.fill(); const k = R / 190, painted = put(g, pot ? 'p_cook_pot' : 'p_bowl', -250 * k, -148 * k, 500 * k, 452 * k);
  if (!painted) {
  if (pot) for (const s of [-1, 1]) line(g, dark(wall, 0.4), R * 0.1, () => g.ellipse(s * R * 1.06, R * 0.16, R * 0.16, R * 0.13, 0, 0, 7));
  const body = g.createLinearGradient(-R, 0, R, 0); body.addColorStop(0, dark(wall, 0.15)); body.addColorStop(0.3, light(wall, 0.4)); body.addColorStop(1, dark(wall, 0.35)); g.beginPath(); g.moveTo(-R * 1.05, 0); if (pot) { g.lineTo(-R * 0.98, deep); g.ellipse(0, deep, R * 0.98, R * 0.98 * TILT * 0.7, 0, Math.PI, 0, true); g.lineTo(R * 1.05, 0); } else g.bezierCurveTo(-R, deep * 1.7, -R * 0.5, deep + R * 0.4, 0, deep + R * 0.4), g.bezierCurveTo(R * 0.5, deep + R * 0.4, R, deep * 1.7, R * 1.05, 0); g.closePath(); g.fillStyle = body; g.fill(); g.lineWidth = 3; g.strokeStyle = dark(wall, 0.65); g.stroke();
  }
  g.save(); if (painted) { g.beginPath(); g.ellipse(0, 0, R * 0.985, R * 0.985 * TILT, 0, 0, 7); g.clip(); } g.scale(1, TILT); if (painted) { dot(g, dark(c, 0.3), 0, R * 0.1, R * 0.94); dot(g, c, 0, R * 0.115, R * 0.92); } else { dot(g, dark(wall, 0.65), 0, 0, R * 1.08); dot(g, light(wall, 0.3), 0, 0, R * 1.05); dot(g, dark(wall, 0.4), 0, 0, R * 0.95); dot(g, c, 0, R * 0.04, R * 0.9); }
  g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.strokeStyle = i % 2 ? dark(c, 0.16) : light(c, 0.35); g.lineWidth = R * 0.06; g.beginPath(); g.arc(0, R * 0.04, R * (0.24 + i * 0.17), a - 2.2 - i * 0.2, a - 0.25 - i * 0.2); g.stroke(); } g.restore();
  things.forEach((f, i) => { if (f === 'salt' || f === 'milk') return; // these dissolve
    const b = a * (0.55 + (i % 3) * 0.1) + i * 2.1, d = R * (0.36 + (i % 2) * 0.24); food(g, f, Math.cos(b) * d, (Math.sin(b) * d + R * 0.04) * TILT + Math.sin(t * 3 + i) * 1.5, R * 0.36); });
  if (pot) for (let i = 0; i < 5; i++) { const p = (t * 0.7 + i * 0.37) % 1, b = i * 2.4; g.globalAlpha = 1 - p; oval(g, light(c, 0.5), Math.cos(b) * R * 0.6, Math.sin(b) * R * 0.6 * TILT, R * 0.05 * (0.4 + p), R * 0.04 * (0.4 + p), 0, 0); g.globalAlpha = 1; }
  // the wooden spoon stands in it and leans outwards
  const x = Math.cos(a) * R * 0.62, y = Math.sin(a) * R * 0.62 * TILT; g.save(); g.translate(x, y); oval(g, '#ffffff50', 0, 2, R * 0.17, R * 0.1, 0, 0); g.rotate(0.3 + Math.cos(a) * 0.35);
  const L = R * 1.6, W = L * ratio('p_spoon'), dip = (show: number, y0: number, y1: number) => { g.save(); g.globalAlpha = show; g.beginPath(); g.rect(-W, y0, W * 2, y1 - y0); g.clip(); put(g, 'p_spoon', -W / 2, -L * 0.8, W, L); g.restore(); };
  if (has('p_spoon')) { dip(0.3, 0, L); dip(1, -L, 0); } else { box(g, '#c48a4e', -R * 0.055, -R * 1.25, R * 0.11, R * 1.25, R * 0.05, 2.5); oval(g, '#b87a40', 0, 0, R * 0.13, R * 0.08, 0, 2.5); } g.restore();
  if (fast > 0) for (let i = 0; i < 6; i++) { const b = i * 1.05 + t * 4, p = (t * 2.2 + i * 0.3) % 1; dot(g, c, Math.cos(b) * R * (1 + p * 0.35), Math.sin(b) * R * TILT - Math.sin(p * 3.14) * R * 0.35, R * 0.05 * fast); }
}
/** Coals and bars, filling a box. */
export function grate(g: Ctx, x: number, y: number, w: number, h: number, t: number) {
  g.fillStyle = '#3a1d1050'; g.beginPath(); g.ellipse(x + w / 2, y + h, w * 0.54, h * 0.16, 0, 0, 7); g.fill();
  if (put(g, 'p_grill', x, y, w, h)) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28 + 0.2 * Math.sin(t * 2.4); put(g, 'p_grill', x, y, w, h); g.restore(); return; } // the coals breathe
  box(g, '#4b4450', x - 10, y - 10, w + 20, h + 20, 22, 4); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip(); g.fillStyle = '#2a1a1c'; g.fillRect(x, y, w, h);
  for (let i = 0; i < 40; i++) { const a = x + ((i * 61) % 100) / 100 * w, b = y + ((i * 37) % 100) / 100 * h, hot = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3); oval(g, i % 3 ? '#57383a' : '#6b4540', a, b, 17, 12, i, 0); g.globalAlpha = 0.35 + hot * 0.5; oval(g, i % 2 ? '#ff6a24' : '#ffb04a', a, b, 9, 6, i, 0); g.globalAlpha = 1; } g.restore();
  for (let i = 0; i <= 12; i++) { const a = x + (i / 12) * w; line(g, '#2f2a33', 7, () => { g.moveTo(a, y); g.lineTo(a, y + h); }); line(g, '#a7adba', 3, () => { g.moveTo(a - 1, y); g.lineTo(a - 1, y + h); }); }
}
