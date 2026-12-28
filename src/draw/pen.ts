export type Ctx = CanvasRenderingContext2D;
const hex = (c: string) => { const h = c.length < 7 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1, 7); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
/** Mixes two #rrggbb colours. */
export const mix = (a: string, b: string, k: number) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const dark = (c: string, k = 0.35) => mix(c, '#4a2412', k);
export const light = (c: string, k = 0.35) => mix(c, '#fffaf0', k);

/** Soft-shaded filled path with an outline in a darker tone of the same colour: the look of every code-drawn thing. */
export function shape(g: Ctx, c: string, path: () => void, o: { line?: number; box?: [number, number, number, number]; flat?: boolean } = {}) {
  g.beginPath(); path();
  if (o.flat || !o.box) g.fillStyle = c;
  else { const [x, y, w, h] = o.box, q = g.createRadialGradient(x + w * 0.35, y + h * 0.25, 1, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.75); q.addColorStop(0, light(c, 0.42)); q.addColorStop(0.5, c); q.addColorStop(1, dark(c, 0.22)); g.fillStyle = q; }
  g.fill(); const l = o.line ?? 2.6; if (l) { g.lineWidth = l; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = dark(c, 0.55); g.stroke(); }
}
export const oval = (g: Ctx, c: string, x: number, y: number, rx: number, ry: number, rot = 0, line?: number) => shape(g, c, () => g.ellipse(x, y, rx, ry, rot, 0, 7), { box: [x - rx, y - ry, rx * 2, ry * 2], line });
export const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number, r = 8, line?: number) => shape(g, c, () => g.roundRect(x, y, w, h, r), { box: [x, y, w, h], line });
export const poly = (g: Ctx, c: string, p: number[], line?: number) => shape(g, c, () => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }, { flat: true, line });
export const dot = (g: Ctx, c: string, x: number, y: number, r: number) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const line = (g: Ctx, c: string, w: number, path: () => void) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); path(); g.stroke(); };
export function flower(g: Ctx, x: number, y: number, r: number, c = '#ffffff', mid = '#ffc83a') { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 - 1.57; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 1; g.strokeStyle = dark(c, 0.3); g.stroke(); } dot(g, mid, x, y, r * 0.38); }
export const at = (g: Ctx, x: number, y: number, rot: number, f: () => void, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy); f(); g.restore(); };
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
