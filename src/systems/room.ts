import { FURN, type FurnId } from '../data/furniture';
/** A placed thing. Floor: x,y is the corner cell. Wall: r 0 = left wall, 1 = right wall, x = cell along it. */
export interface Placed { id: FurnId; x: number; y: number; r: number }

export const size = (id: FurnId, r: number) => { const f = FURN[id]; return f.layer === 'wall' ? { w: f.w, d: 1 } : r % 2 ? { w: f.d, d: f.w } : { w: f.w, d: f.d }; };
export const turn = (p: Placed): Placed => ({ ...p, r: FURN[p.id].layer === 'wall' ? 1 - (p.r % 2) : (p.r + 1) % 4 });
/** Nearest position where the whole thing is inside the room. */
export function clampTo(p: Placed, n: number): Placed {
  const { w, d } = size(p.id, p.r), c = (v: number, k: number) => Math.max(0, Math.min(n - k, v));
  return { ...p, x: c(p.x, w), y: FURN[p.id].layer === 'wall' ? 0 : c(p.y, d) };
}
export function fits(items: readonly Placed[], p: Placed, n: number, skip = -1): boolean {
  const layer = FURN[p.id].layer, a = size(p.id, p.r), q = clampTo(p, n);
  if (q.x !== p.x || q.y !== p.y) return false;
  return !items.some((o, i) => {
    if (i === skip || FURN[o.id].layer !== layer || (layer === 'wall' && o.r % 2 !== p.r % 2)) return false;
    const b = size(o.id, o.r);
    return p.x < o.x + b.w && o.x < p.x + a.w && p.y < o.y + b.d && o.y < p.y + a.d;
  });
}
/** First free position, searched from the middle outwards. */
export function freeSpot(items: readonly Placed[], id: FurnId, n: number): Placed | null {
  const m = (n - 1) / 2, cells = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: Math.floor(i / n) })).sort((a, b) => Math.hypot(a.x - m, a.y - m) - Math.hypot(b.x - m, b.y - m));
  for (const r of [0, 1]) for (const c of cells) { const p = { id, r, x: c.x, y: FURN[id].layer === 'wall' ? 0 : c.y }; if (fits(items, p, n)) return p; }
  return null;
}
/** What one thing adds to the home. Better work is worth more: about a quarter extra for two stars, over half for three. */
export const cozyOf = (id: FurnId, stars: 1 | 2 | 3 = 1) => { const c = FURN[id].cozy; return c + (stars === 3 ? Math.max(2, Math.round(c * 0.6)) : stars === 2 ? Math.max(1, Math.round(c * 0.25)) : 0); };
/** Variety counts, copies do not. */
export const cozy = (items: readonly Placed[], stars: (id: FurnId) => 1 | 2 | 3 = () => 1) => [...new Set(items.map((i) => i.id))].reduce((a, id) => a + cozyOf(id, stars(id)), 0);
