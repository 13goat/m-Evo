import type { ItemId } from './items';

/** What goes into a dish by hand. The seasonings are always in the kitchen and cost nothing. */
export type Spice = 'salt' | 'herb' | 'milk';
export type Food = ItemId | Spice;
/** How a dish is made before or after the fire: stirred in a pot, mixed in a bowl, or turned on the grill. */
export type Dish = { way: 'pot' | 'bowl'; put: readonly Food[]; /** What it looks like. */ c: string } | { way: 'grill'; item: ItemId };
export const DISH: Partial<Record<ItemId, Dish>> = {
  soup: { way: 'pot', put: ['carrot', 'salt', 'herb'], c: '#f0a24a' }, stew: { way: 'pot', put: ['mushroom', 'carrot', 'herb'], c: '#b8763f' }, jam: { way: 'pot', put: ['berry', 'salt'], c: '#c93f6a' },
  bread: { way: 'bowl', put: ['wheat', 'milk', 'salt'], c: '#f0d9a8' }, pie: { way: 'bowl', put: ['pumpkin', 'wheat', 'milk'], c: '#eeb368' },
  grill: { way: 'grill', item: 'fish' },
};
/** What may stand on the table without belonging to the dish. */
export const PANTRY: readonly Food[] = ['carrot', 'mushroom', 'berry', 'wheat', 'pumpkin', 'salt', 'herb', 'milk'];

/** Embroidery: the holes in the order the needle goes through them, from the middle of the hoop, -1 to 1. The first hole is where the thread comes up. */
const round = (n: number, r: (i: number) => number, turn = -Math.PI / 2): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = turn + (i / n) * Math.PI * 2, d = r(i % n); return [Math.cos(a) * d, Math.sin(a) * d]; });
export const STITCHES: readonly (readonly [number, number][])[] = [
  [[0, 0.72], [-0.5, 0.25], [-0.48, -0.3], [0, -0.75], [0.48, -0.3], [0.5, 0.25], [0, 0.72]], // leaf
  [[0, 0.72], [-0.62, 0.1], [-0.6, -0.42], [-0.2, -0.6], [0, -0.25], [0.2, -0.6], [0.6, -0.42], [0.62, 0.1], [0, 0.72]], // heart
  [[0.75, -0.45], [0.35, 0], [0.75, 0.45], [0.2, 0.3], [-0.35, 0.42], [-0.78, 0], [-0.35, -0.42], [0.2, -0.3], [0.75, -0.45]], // fish
  round(10, (i) => (i % 2 ? 0.36 : 0.78)), // star
  [[-0.6, -0.72], [-0.68, 0.1], [-0.35, 0.58], [0.35, 0.58], [0.68, 0.1], [0.6, -0.72], [0.22, -0.38], [-0.22, -0.38], [-0.6, -0.72]], // cat
  round(12, (i) => (i % 2 ? 0.42 : 0.78)), // flower
];
