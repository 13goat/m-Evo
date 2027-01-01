import type { FurnId } from '../data/furniture';
import type { Shape } from '../data/clay';
import { bare, blessOf, HANDMADE, isPainted } from '../data/hand';
import { has, plantEnd, putBare, putCrafted, putMark, putShaped } from './art';
import { drawFurn, HH } from './iso';
import { drawWare, isWare } from './ware';
import { carved } from './handwork';
import { canvas, type Ctx } from './pen';
import { gild } from './bless';
import type { Shine } from './gloss';

/** Better work on furniture shows as craftsmanship, not gloss: a picture of its own for two and three stars, f_<id>_s2 and f_<id>_s3. */
export const crafted = (id: FurnId) => has(`f_${id}_s3`);
/** Furniture as it was made. Pieces without better paintings yet look the same at every star. */
export function drawMade(g: Ctx, id: FurnId, r: number, stars: Shine, shape?: Shape, laid = false) {
  const n = blessOf(shape); if (shape && n !== null) return drawBlessed(g, id, r, stars, bare(shape), n);
  if (laid && putBare(g, id, r, stars)) return; if (isWare(id)) return drawWare(g, id, r, stars, shape); const clay = HANDMADE[id] === 'clay' && !(shape && isPainted(shape)); // a vase may be cut on the wheel or painted
  if (shape && clay && putShaped(g, id, r, stars, shape)) return; if (stars === 1 || !putCrafted(g, id, r, stars)) drawFurn(g, id, r); if (shape && !clay) mark(g, id, r, stars, shape);
}
function mark(g: Ctx, id: FurnId, r: number, stars: Shine, shape: Shape) {
  if (id === 'altar' && !has('f_altar_r0')) { g.save(); g.translate(0, HH * 2 + 12); g.scale(12, 10); carved(g, shape, '#d8c4e4'); g.restore(); return; } // only until the altar is painted
  putMark(g, id, r, stars, shape);
}

/** A gift of the god of art: the ornament, rims and edges the piece already has turn to gold. The player's own carving, picture and shape stay as they were, and a plant stays a plant. */
function drawBlessed(g: Ctx, id: FurnId, r: number, stars: Shine, shape: Shape, n: number) {
  const W = g.canvas.width, H = g.canvas.height, t = g.getTransform(), clay = HANDMADE[id] === 'clay' && !isPainted(shape), work = canvas(W, H), q = work.getContext('2d', { willReadFrequently: true })!; q.setTransform(t); drawMade(q, id, r, stars, clay ? shape : undefined);
  const plant = plantEnd(id, stars), gold = gild(work, n, Math.hypot(t.a, t.b), plant === null ? 0 : t.f + plant * t.d, id === 'shelfc' ? 0.7 : 1); // books have many edges and need less
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(work, 0, 0); if (gold) g.drawImage(gold, 0, 0); g.restore(); if (!clay) mark(g, id, r, stars, shape);
}
