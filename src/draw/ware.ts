import { along, FORMS, openShape, packShape, WARE, type Shape } from '../data/clay';
import type { FurnId } from '../data/furniture';
import { glazed } from './art';
import { HH } from './iso';
import { canvas, dark, light, type Ctx } from './pen';

/** Glazed pottery in the shape it was cut to: the vase for the table, the tea set and the big water jar. Every piece also gets a glaze of its own, picked by its shape. */
const GLAZE = ['#7fb7b2', '#e6a08a', '#8fa9d6', '#d9b45c', '#9dbb7a', '#c79ac4'], JAR = ['#b06a45', '#9a7560', '#a8854a', '#87875e', '#b87058', '#7a8296'];
/** How each one stands in its cell: how far 1 on the wheel reaches, how high it is, and where its middle is. `rim` is how much of its picture the far and near edge of the mouth take. */
const STAND: Partial<Record<FurnId, { r: number; h: number; x: number; y: number; rim: number }>> = { vased: { r: 13, h: 33, x: 0, y: HH + 5, rim: 0.118 }, teaset: { r: 12.5, h: 16, x: -10, y: HH + 1, rim: 0.27 }, jar: { r: 30, h: 50, x: 0, y: HH + 9, rim: 0.204 } };
const TILT = 0.27, Z = 5, sum = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const isWare = (id: FurnId) => id in STAND;

/** The body: the painted cylinder, squeezed row by row to what is left of the clay. */
const bodies = new Map<string, HTMLCanvasElement>();
function body(id: FurnId, stars: number, cut: readonly number[], c: string, key: string) {
  key += id + stars; let o = bodies.get(key); if (o) return o; const { r, h, rim } = STAND[id]!, m = glazed(`w_${id}_${stars}`, c), W = r * 2 + 8, H = h + r * TILT * 2 + 8, cx = W / 2, top = r * TILT + 4, foot = top + h;
  o = canvas(W * Z, H * Z); const g = o.getContext('2d')!; g.scale(Z, Z); g.imageSmoothingQuality = 'high'; const n = 40, at = (t: number) => along(cut, t) * r, Y = (t: number) => top + h * t, a = at(0), b = at(1), end = foot + b * TILT;
  const side = () => { g.beginPath(); g.ellipse(cx, top, a, a * TILT, 0, Math.PI, 0); for (let i = 1; i <= n; i++) g.lineTo(cx + at(i / n), Y(i / n)); g.ellipse(cx, foot, b, b * TILT, 0, 0, Math.PI); for (let i = n; i >= 0; i--) g.lineTo(cx - at(i / n), Y(i / n)); g.closePath(); };
  g.save(); side(); g.clip();
  if (m) {
    const from = m.height * rim, rows = m.height * (1 - rim * 1.5) - 2; for (let y = top; y < end; y += 0.2) { const k = at(Math.min(1, (y - top) / h)); g.drawImage(m, 1, from + (rows * (y - top)) / (end - top), m.width - 2, 1, cx - k, y, k * 2, 0.45); }
    g.restore(); g.save(); g.beginPath(); g.ellipse(cx, top, a, a * TILT, 0, 0, 7); g.clip(); g.drawImage(m, 0, 0, m.width, from, cx - a, top - a * TILT, a * 2, a * TILT * 2);
    if (id === 'jar') { g.beginPath(); g.ellipse(cx, top, a * 0.86, a * TILT * 0.76, 0, 0, 7); g.clip(); g.fillStyle = '#6fb6d6'; g.beginPath(); g.ellipse(cx, top + a * 0.13, a * 0.84, a * TILT * 0.76, 0, 0, 7); g.fill(); g.strokeStyle = '#d8f2fb'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(cx - a * 0.1, top + a * 0.1, a * 0.4, a * TILT * 0.26, 0, 3.4, 5.6); g.stroke(); } // rain water
  } else { const q = g.createLinearGradient(cx - r, 0, cx + r, 0); q.addColorStop(0, c); q.addColorStop(0.3, light(c, 0.42)); q.addColorStop(1, dark(c, 0.36)); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  g.restore();
  // round like the clay: light from the upper left, a darker foot, and a warm line round it
  g.save(); side(); g.clip(); const q = g.createLinearGradient(cx - r, 0, cx + r, 0); for (const [p, l] of [[0, '#4a241226'], [0.22, '#4a241200'], [0.55, '#4a241200'], [1, '#4a24124d']] as const) q.addColorStop(p, l); g.fillStyle = q; g.fillRect(0, top + a * TILT, W, H); const f = g.createLinearGradient(0, foot - h * 0.18, 0, end); f.addColorStop(0, '#4a241200'); f.addColorStop(1, '#4a24124d'); g.fillStyle = f; g.fillRect(0, foot - h * 0.18, W, H); g.restore();
  side(); g.lineJoin = 'round'; g.lineWidth = 1.1; g.strokeStyle = dark(c, 0.62); g.stroke();
  if (bodies.size > 60) bodies.delete(bodies.keys().next().value!); bodies.set(key, o); return o;
}
/** One of the painted parts, `w` wide, with the point (px, py) of it (as shares) at (x, y). */
function part(g: Ctx, id: string, c: string, x: number, y: number, w: number, px: number, py: number) { const m = glazed(id, c); if (!m) return; const h = (w * m.height) / m.width; g.drawImage(m, x - w * px, y - h * py, w, h); }

/** Draws one with its corner cell at the origin, like every other piece of furniture. */
export function drawWare(g: Ctx, id: FurnId, r: number, stars: number, shape?: Shape) {
  const S = STAND[id]!, plain = FORMS[WARE[id]!][0].r, s = shape ?? packShape((t) => along(plain, t)), cut = openShape(s), seed = shape ? sum(shape) : 0, c = (id === 'jar' ? JAR : GLAZE)[seed % 6], { x, y } = S, o = body(id, stars, cut, c, s), w = (t: number) => along(cut, t) * S.r, Y = (t: number) => y - S.h * (1 - t), tea = id === 'teaset';
  g.save(); g.imageSmoothingQuality = 'high'; if (r % 2) g.scale(-1, 1); g.fillStyle = '#5a331830'; g.beginPath(); g.ellipse(tea ? 0 : x, y + (tea ? 5 : 2), tea ? 35 : w(1) + 4, tea ? 14 : (w(1) + 4) * 0.42, 0, 0, 7); g.fill();
  if (tea) {
    part(g, 'w_tray', c, 0, HH + 3, 68, 0.5, 0.5);
    part(g, 'w_handle', c, x - w(0.45) + 2.2, Y(0.47), 9.5, 1, 0.5); part(g, 'w_spout', c, x + w(0.6) - 2.6, Y(0.62), 15, 0, 0.68);
  }
  g.drawImage(o, x - o.width / Z / 2, y - S.h - S.r * TILT - 4, o.width / Z, o.height / Z);
  if (tea) part(g, 'w_lid', c, x, Y(0) + w(0) * TILT * 0.75, w(0) * 2.02, 0.5, 1);
  g.restore();
}
