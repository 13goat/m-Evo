import { FURN, goes, SURFACE, type FurnId } from '../data/furniture';
import type { Shape } from '../data/clay';
import { BENCHES, benchSize } from '../data/workshop';
import { YARD_N, yardAt, yardOpen } from '../data/yard';
/** A placed thing. Floor: x,y is the corner cell. Wall: r 0 = left wall, 1 = right wall, x = cell along it. */
export interface Placed { id: FurnId; x: number; y: number; r: number; /** The shape it was cut to on the potter's wheel, if any. */ s?: Shape }

export const size = (id: FurnId, r: number) => { const f = FURN[id]; return f.layer === 'wall' ? { w: f.w, d: 1 } : r % 2 ? { w: f.d, d: f.w } : { w: f.w, d: f.d }; };
export const turn = (p: Placed): Placed => ({ ...p, r: FURN[p.id].layer === 'wall' ? 1 - (p.r % 2) : (p.r + 1) % 4 });
/** Does a thing on the floor stand where a bench of the workshop is? Rugs may lie under them. */
export const onBench = (p: Placed) => { const a = size(p.id, p.r); return ['floor', 'top'].includes(FURN[p.id].layer) && BENCHES.some((o) => { const b = benchSize(o); return p.x < o.x + b.w && o.x < p.x + a.w && p.y < o.y + b.d && o.y < p.y + a.d; }); };
/** Nearest position where the whole thing is inside the room. */
export function clampTo(p: Placed, n: number): Placed {
  const { w, d } = size(p.id, p.r), c = (v: number, k: number) => Math.max(0, Math.min(n - k, v));
  return { ...p, x: c(p.x, w), y: FURN[p.id].layer === 'wall' ? 0 : c(p.y, d) };
}
export function fits(items: readonly Placed[], p: Placed, n: number, skip = -1): boolean {
  const q = clampTo(p, n); return q.x === p.x && q.y === p.y && !clash(items, p, skip);
}
const meet = (p: Placed, o: Placed) => { const a = size(p.id, p.r), b = size(o.id, o.r); return p.x < o.x + b.w && o.x < p.x + a.w && p.y < o.y + b.d && o.y < p.y + a.d; };
/** Do these two never share a place? Small things share it with a table only. */
const rivals = (p: Placed, o: Placed) => { const a = FURN[p.id].layer, b = FURN[o.id].layer; return a === b || (a === 'top' && b === 'floor' && !SURFACE[o.id]) || (b === 'top' && a === 'floor' && !SURFACE[p.id]); };
/** The table a small thing stands on, if any. */
export const under = (items: readonly Placed[], p: Placed) => (FURN[p.id].layer === 'top' ? items.find((o) => SURFACE[o.id] && meet(p, o)) ?? null : null);
/** What stands on this table, by index. It goes along when the table is moved. */
export const riders = (items: readonly Placed[], i: number) => (items[i] && SURFACE[items[i].id] ? items.flatMap((o, k) => (FURN[o.id].layer === 'top' && meet(o, items[i]) ? [k] : [])) : []);
/** Is something that needs the same place already there? */
export function clash(items: readonly Placed[], p: Placed, skip: number): boolean {
  const layer = FURN[p.id].layer;
  return items.some((o, i) => {
    if (i === skip || !rivals(p, o) || (layer === 'wall' && o.r % 2 !== p.r % 2)) return false;
    return meet(p, o);
  });
}
/** First free position, searched from the middle outwards. */
export function freeSpot(items: readonly Placed[], id: FurnId, n: number, shut: (p: Placed) => boolean = () => false): Placed | null {
  const m = (n - 1) / 2, cells = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: Math.floor(i / n) })).sort((a, b) => Math.hypot(a.x - m, a.y - m) - Math.hypot(b.x - m, b.y - m));
  if (FURN[id].layer === 'top') { const on = (c: { x: number; y: number }) => +!under(items, { id, r: 0, ...c }); cells.sort((a, b) => on(a) - on(b)); } // a table first
  for (const r of [0, 1]) for (const c of cells) { const p = { id, r, x: c.x, y: FURN[id].layer === 'wall' ? 0 : c.y }; if (fits(items, p, n) && !shut(p)) return p; }
  return null;
}
/** The same question for the yard: open grass under every cell of it. `bed` is where the pets' bed stands. */
export function yardFits(items: readonly Placed[], p: Placed, bed?: [number, number], skip = -1, lamp?: [number, number] | null): boolean {
  if (!goes(p.id, 'yard')) return false; const { w, d } = size(p.id, p.r);
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (!yardOpen(p.x + i, p.y + j, bed, lamp)) return false;
  return !clash(items, p, skip);
}
/** The free place in the yard nearest to a point on the camp map. */
export function yardSpot(items: readonly Placed[], id: FurnId, px: number, py: number, bed?: [number, number], lamp?: [number, number] | null): Placed | null {
  let best: Placed | null = null, far = 1e9;
  for (const r of [0, 1]) { const { w, d } = size(id, r); for (let x = 0; x < YARD_N; x++) for (let y = 0; y < YARD_N; y++) { const [a, b] = yardAt(x + w / 2, y + d / 2), k = Math.hypot(a - px, b - py) + r; if (k < far && yardFits(items, { id, x, y, r }, bed, -1, lamp)) { far = k; best = { id, x, y, r }; } } }
  return best;
}
/** What one thing adds to the home. Better work is worth more: about a quarter extra for two stars, over half for three. */
export const cozyOf = (id: FurnId, stars: 1 | 2 | 3 = 1) => { const c = FURN[id].cozy; return c + (stars === 3 ? Math.max(2, Math.round(c * 0.6)) : stars === 2 ? Math.max(1, Math.round(c * 0.25)) : 0); };
/** Variety counts, copies do not. */
export const cozy = (items: readonly Placed[], stars: (id: FurnId) => 1 | 2 | 3 = () => 1) => [...new Set(items.map((i) => i.id))].reduce((a, id) => a + cozyOf(id, stars(id)), 0);
