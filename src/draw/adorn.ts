import type { FurnId } from '../data/furniture';
import type { Shape } from '../data/clay';
import { has, putCrafted, putShaped } from './art';
import { drawFurn } from './iso';
import type { Ctx } from './pen';
import type { Shine } from './gloss';

/** Better work on furniture shows as craftsmanship, not gloss: a picture of its own for two and three stars, f_<id>_s2 and f_<id>_s3. */
export const crafted = (id: FurnId) => has(`f_${id}_s3`);
/** Furniture as it was made. Pieces without better paintings yet look the same at every star. */
export function drawMade(g: Ctx, id: FurnId, r: number, stars: Shine, shape?: Shape) { if (shape && putShaped(g, id, r, stars, shape)) return; if (stars === 1 || !putCrafted(g, id, r, stars)) drawFurn(g, id, r); }
