import { FURN, type FurnId } from '../data/furniture';
import type { Shape } from '../data/clay';
import { bare, blessOf, HANDMADE, isPainted } from '../data/hand';
import { has, plantEnd, putBare, putCrafted, putMark, putShaped } from './art';
import { drawFurn, HH } from './iso';
import { drawWare, isWare } from './ware';
import { carved } from './handwork';
import { canvas, type Ctx } from './pen';
import { gild, seal, spray, type Piece } from './bless';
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

/** Trial looks for the gold, 1 to 3; 0 is the one in the game. Only the comparison page sets it. */
export const trial = { look: 0 };
function drawTrial(g: Ctx, id: FurnId, r: number, stars: Shine, shape: Shape, n: number) {
  const W = g.canvas.width, H = g.canvas.height, t = g.getTransform(), soft = canvas(W, H), q = soft.getContext('2d')!, clay = HANDMADE[id] === 'clay' && !isPainted(shape); q.setTransform(t); drawMade(q, id, r, stars, trial.look === 3 || clay ? shape : undefined);
  const hard = canvas(W, H), e = hard.getContext('2d')!, px = q.getImageData(0, 0, W, H); for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] > 190 ? 255 : 0; e.putImageData(px, 0, 0); const plant = plantEnd(id, stars), p: Piece = { id, soft, hard, u: Math.hypot(t.a, t.b), top: plant === null ? 0 : t.f + plant * t.d, flip: r % 2 === 1, back: false };
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(soft, 0, 0); if (trial.look === 3) g.drawImage(spray(p, n), 0, 0); else g.drawImage(gild(p, n, id === 'shelfc' ? 0.7 : 1), 0, 0); g.restore();
  if (trial.look < 3 && !clay) mark(g, id, r, stars, shape); if (trial.look === 2) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(seal(p, n), 0, 0); g.restore(); }
}
/** A gift of the god of art: fine gold over the work and a thin gold line round it. The player's own carving, picture and shape stay as they were. */
function drawBlessed(g: Ctx, id: FurnId, r: number, stars: Shine, shape: Shape, n: number) {
  if (trial.look) return drawTrial(g, id, r, stars, shape, n);
  const W = g.canvas.width, H = g.canvas.height, t = g.getTransform(), clay = HANDMADE[id] === 'clay' && !isPainted(shape), sheet = () => canvas(W, H), c = sheet(), q = c.getContext('2d')!; q.setTransform(t); drawMade(q, id, r, stars, clay ? shape : undefined);
  const hard = sheet(), e = hard.getContext('2d')!, px = q.getImageData(0, 0, W, H); for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] > 190 ? 255 : 0; e.putImageData(px, 0, 0); // the work alone, without its soft shadow
  const gold = sheet(), o = gold.getContext('2d')!; o.save(); o.setTransform(t); const top = plantEnd(id, stars); if (top !== null) { o.beginPath(); o.rect(-200, top, 400, 400); o.clip(); } const k = Math.max(FURN[id].w, FURN[id].d) > 1 ? 1.6 : 1; o.scale(k, k); pattern(o, n, clay); o.restore(); o.globalCompositeOperation = 'destination-in'; o.drawImage(hard, 0, 0);
  q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(gold, 0, 0); q.restore(); if (!clay) mark(q, id, r, stars, shape);
  const ring = sheet(), l = ring.getContext('2d')!, w = Math.hypot(t.a, t.b) * 1.1; for (let i = 0; i < 16; i++) l.drawImage(hard, Math.cos((i * Math.PI) / 8) * w, Math.sin((i * Math.PI) / 8) * w); l.globalCompositeOperation = 'source-in'; l.fillStyle = '#ffd766'; l.fillRect(0, 0, W, H);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ring, 0, 0); g.drawImage(c, 0, 0); g.restore();
}
/** Rows of small gold motifs. On pottery the rows bend round the clay. */
function pattern(g: Ctx, n: number, round: boolean) {
  const STEP = 13, bend = (x: number) => (round ? 7 * Math.sqrt(Math.max(0, 1 - (x / 34) ** 2)) : 0); g.lineCap = g.lineJoin = 'round';
  for (const [c, w] of [['#7a4a18b0', 2.1], ['#ffe08a', 1.1]] as const) {
    g.strokeStyle = g.fillStyle = c; g.lineWidth = w;
    for (let j = -14; j < 16; j++) for (let i = -12; i <= 12; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * STEP, y = j * STEP * 0.85 + bend(x); g.save(); g.translate(x, y); MOTIF[n](g, w > 2 ? 0.5 : 0); g.restore(); }
  }
}
const MOTIF: ((g: Ctx, fat: number) => void)[] = [
  (g, f) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = (i % 2 ? 1 : 3.6) + f; g.lineTo(Math.sin(a) * k, -Math.cos(a) * k); } g.closePath(); g.fill(); g.beginPath(); g.arc(6.5, 0, 0.8 + f, 0, 7); g.fill(); },
  (g, f) => { g.beginPath(); g.moveTo(-6.5, 0); g.bezierCurveTo(-3, -5, 3, 5, 6.5, 0); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 2.6, s * -2.2, 2.3 + f, 1.1 + f, s * -0.7, 0, 7); g.fill(); } },
  (g) => { g.beginPath(); g.moveTo(-5, 2); g.lineTo(4, 2); g.arc(2.6, 0, 2.2, 0.9, -2.6, true); g.arc(-1, -0.8, 2.4, -0.4, -3.4, true); g.arc(-3.6, 0.6, 1.5, -1.6, 1.5, true); g.stroke(); },
  (g, f) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.ellipse(Math.sin(a) * 2.4, -Math.cos(a) * 2.4, 1 + f, 1.7 + f, a, 0, 7); g.fill(); } },
];
