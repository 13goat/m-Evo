/** Small pictures for the interface: painted files where they exist, drawn by code otherwise. */
import { oldFile, drawIcon } from '../draw/icons';
import { drawCritter } from '../draw/critter';
import { drawDoll, FH, FW, FY, type Look } from '../draw/doll';
import { drawMoon, drawSky } from '../draw/sky';
import { EVENT_FACE, type Face } from '../data/day';
import { bedArt, BED_ART, FAIRY_CELL, has, PET_SHEET, put, putMid, putPiece, ratio, sheet } from '../draw/art';
import { box, canvas, dot, line, oval, poly, type Ctx } from '../draw/pen';
import { glint, type Shine } from '../draw/gloss';
import { drawMade } from '../draw/adorn';
import type { FurnId } from '../data/furniture';
import type { Shape } from '../data/clay';
import { DYES, SETS, setOf, slotOf, type Dye, type PieceId, type Slot } from '../data/costume';
import { FAIRIES, type CritterId, type SpotId } from '../data/places';
import { HEADS, type HeadId } from '../data/heads';
import type { PetId } from '../data/pets';
import type { GodFace } from '../data/god';
import { drawGod } from '../draw/god';

const cache = new Map<string, string>();
const made = (k: string, w: number, h: number, f: (g: Ctx) => void) => { let u = cache.get(k); if (!u) { const c = canvas(w, h); f(c.getContext('2d')!); cache.set(k, (u = c.toDataURL())); } return u; };
export const iconUrl = (id: string) => (oldFile(id) ? `./art/${oldFile(id)}.webp` : made('i' + id, 128, 128, (g) => drawIcon(g, id, 128)));
/** Any picture from the atlas, in a square. Empty when it is missing. */
export const cutUrl = (id: string, s = 96) => (has(id) ? made('x' + id, s, s, (g) => putMid(g, id, s / 2, s / 2, s)) : '');
/** The little sky god by the clock, in its event dress when there is one. */
export const skyUrl = (f: Face) => (EVENT_FACE && cutUrl(`sky_${EVENT_FACE}_${f}`, 200)) || cutUrl('sky_' + f, 200) || made('sky' + f, 200, 200, (g) => drawSky(g, f));
/** The god of art: painted once `god_<face>` is in the atlas, drawn by code until then. Feet at the bottom middle of 240 x 240. */
export function godInto(g: Ctx, f: GodFace) { const k = has('god_' + f) ? 'god_' + f : has('god_open') ? 'god_open' : ''; if (k) { const h = 232 / ratio(k); put(g, k, 4, 232 - h, 232, h); } else drawGod(g, f); }
export const godUrl = (f: GodFace = 'open') => made('god' + f, 240, 240, (g) => godInto(g, f));
/** What goes round the clock. */
export const ballUrl = (night: boolean) => cutUrl(night ? 'sky_moon' : 'sky_sun') || (night ? made('moonball', 96, 96, drawMoon) : iconUrl('w_sun'));
/** The bed with its rim; `fire` adds the flame pattern. */
export const bedUrl = (d: Dye, fire: boolean) => { const b = bedArt(d, 'back'), f = bedArt(d, 'fire_front'); return b && f ? made(`bed${d}${fire}`, 200, 137, (g) => { g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, 200, (200 * BED_ART.h) / BED_ART.w); if (fire) g.drawImage(f, 0, 0, 200, 137); }) : `./art/bed_${d}_${fire ? 'fire_' : ''}front.webp`; };
export const critterUrl = (id: CritterId) => made('c' + id, 144, 144, (g) => drawCritter(g, id, 144, true));
export const petUrl = (p: PetId, evo: boolean, face = false) => (sheet(`pet_${p}`) ? made(`pet${p}${evo}${face}`, 200, 200, (g) => { const k = `pet_${p}${evo ? '_evo' : ''}`, [w, h] = PET_SHEET[k], q = 196 / (face ? h : Math.max(w, h)); g.drawImage(sheet(k)!, w * 3, 0, w, h, 100 - (w * q) / 2, 198 - h * q, w * q, h * q); }) : p === 'slime' ? `./art/slime${evo ? 2 : 1}_happy.webp` : `./art/m_${{ mandro: 'mandro', purr: 'purrpost', loto: 'lotopus', potchomp: 'mandro', tapillow: 'mandro', pangem: 'mandro', axorain: 'mandro' }[p]}.webp`);
/** A fairy with its wings up. Its double is paler. */
export const fairyUrl = (k: SpotId, double = false) => made(`fairy${k}${double}`, 200, 200, (g) => { const m = sheet('fairies'); if (!m) { drawIcon(g, FAIRIES[k].icon, 200); return; } g.globalAlpha = double ? 0.72 : 1; g.drawImage(m, 0, FAIRIES[k].row * FAIRY_CELL.h, FAIRY_CELL.w, FAIRY_CELL.h, 0, 0, 200, 200); });
/** Which part of the character frame shows each slot. */
const CROP: Record<Slot, [x: number, y: number, s: number]> = { hat: [35, 0, 185], body: [55, 165, 130], hands: [55, 165, 130], legs: [70, 225, 100], feet: [70, 235, 95], wings: [0, 90, 215], tail: [0, 150, 180] };
/** Three-star work also carries a small glint, so it can be told apart in a list. */
const spark = (g: Ctx, s: Shine) => { if (s === 3) { g.setTransform(1, 0, 0, 1, 0, 0); glint(g, 112, 34, 15); glint(g, 34, 108, 9); } };
/** `boy` shows the cut he wears. */
export const pieceUrl = (p: PieceId, dye?: Dye, shine: Shine = 1, boy = false) => made(`p${p}${dye ?? ''}${shine}${boy}`, 144, 144, (g) => { if (putPiece(g, p, dye && dye !== 'own' ? DYES[dye].c : undefined, shine, boy)) { spark(g, shine); return; } const [x, y, s] = CROP[slotOf(p)]; g.scale(144 / s, 144 / s); g.translate(-x, -y); drawDoll(g, { worn: { [slotOf(p)]: p }, dyes: dye ? { [p]: dye } : {} }, 0); });
const trims = new Map<string, [HTMLCanvasElement, number, number, number, number]>();
/** Fits a piece of furniture into a picture, measured by what is really drawn, with a little room for soft edges. */
export function furnInto(g: Ctx, id: FurnId, r: number, w: number, h: number, shine: Shine = 1, shape?: Shape) {
  const key = id + r + shine + (shape ?? ''); let t = trims.get(key);
  if (!t) { const c = canvas(900, 900), q = c.getContext('2d', { willReadFrequently: true })!; q.translate(450, 480); q.scale(2, 2); drawMade(q, id, r, shine, shape); const d = q.getImageData(0, 0, 900, 900).data; let x0 = 900, y0 = 900, x1 = 0, y1 = 0; for (let y = 0; y < 900; y += 2) for (let x = 0; x < 900; x += 2) if (d[(y * 900 + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 2); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 2); } trims.set(key, (t = [c, x0 - 3, y0 - 3, Math.max(1, x1 - x0 + 6), Math.max(1, y1 - y0 + 6)])); }
  const [c, x, y, W, H] = t, k = Math.min((w * 0.9) / W, (h * 0.9) / H, shape ? 2.2 : 1.5); g.drawImage(c, x, y, W, H, (w - W * k) / 2, (h - H * k) / 2, W * k, H * k);
}
export const furnUrl = (id: FurnId, shine: Shine = 1, shape?: Shape) => made('f' + id + shine + (shape ?? ''), 144, 144, (g) => { furnInto(g, id, 0, 144, 144, shine, shape); });
/** The dressed character, standing in the middle of the canvas. */
export function dollInto(g: Ctx, look: Look, w: number, h: number, frame = 0, happy = true) {
  const k = (h * 0.94) / FH; g.save(); g.translate(w / 2 - (FW / 2) * k, h - FY * k - h * 0.05); g.scale(k, k); drawDoll(g, look, frame, happy); g.restore();
}
/** A head on its own, for the picker. */
export const headUrl = (id: HeadId) => made('head' + id, 144, 144, (g) => { const m = sheet('head'); g.imageSmoothingQuality = 'high'; if (m) g.drawImage(m, 45, HEADS[id].row * 230 + 10, 225, 200, 2, 10, 140, 124.4); });
export const setColor = (p: PieceId) => SETS[setOf(p)].main;

/** The explorer's map. Drawn once; the buttons on top are ordinary HTML. */
export const mapUrl = () => (sheet('icons') ? './art/v4/map.webp' : made('map', 1200, 720, (g) => {
  const W = 1200, H = 720; g.fillStyle = '#8fd0e0'; g.fillRect(0, 0, W, H);
  const land = (c: string, l: number) => { g.beginPath(); g.moveTo(60, 120); g.bezierCurveTo(120, 20, 380, 20, 560, 40); g.bezierCurveTo(780, 10, 1060, 10, 1130, 120); g.bezierCurveTo(1190, 260, 1170, 460, 1120, 600); g.bezierCurveTo(1000, 710, 640, 690, 460, 690); g.bezierCurveTo(240, 720, 70, 680, 50, 540); g.bezierCurveTo(10, 400, 20, 220, 60, 120); g.closePath(); g.lineJoin = 'round'; g.lineWidth = l; g.strokeStyle = c; g.stroke(); };
  land('#b8e6ee', 60); land('#f3e0a8', 26); g.fillStyle = '#a8d46a'; g.fill(); g.save(); g.clip();
  for (const [x, y, r, c] of [[540, 170, 170, '#c6e27a'], [700, 370, 180, '#86b858'], [1010, 350, 170, '#b8b2a8'], [950, 130, 170, '#9aa8cc'], [160, 540, 190, '#c9d873'], [490, 550, 130, '#e8d9a0']] as const) { const q = g.createRadialGradient(x, y, r * 0.35, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  line(g, '#6fc0dc', 46, () => { g.moveTo(930, 0); g.bezierCurveTo(800, 200, 900, 330, 860, 440); g.bezierCurveTo(800, 560, 900, 620, 870, 740); }); line(g, '#a4e0ee', 24, () => { g.moveTo(930, 0); g.bezierCurveTo(800, 200, 900, 330, 860, 440); g.bezierCurveTo(800, 560, 900, 620, 870, 740); });
  g.setLineDash([4, 20]); line(g, '#b98a4a', 9, () => { g.moveTo(150, 170); g.quadraticCurveTo(230, 240, 290, 330); g.quadraticCurveTo(200, 450, 160, 530); g.moveTo(290, 330); g.quadraticCurveTo(420, 440, 490, 540); g.moveTo(290, 330); g.quadraticCurveTo(420, 200, 540, 175); g.quadraticCurveTo(620, 280, 700, 360); g.quadraticCurveTo(840, 430, 1010, 345); g.moveTo(700, 360); g.quadraticCurveTo(720, 500, 840, 560); g.moveTo(1010, 345); g.quadraticCurveTo(1030, 230, 950, 130); }); g.setLineDash([]); g.restore();
  const tree = (x: number, y: number, s = 1, c = '#5f9a48') => { box(g, '#8a5a34', x - 5 * s, y - 4 * s, 10 * s, 22 * s, 3); oval(g, c, x, y - 20 * s, 24 * s, 26 * s); };
  for (const [x, y, s] of [[610, 300, 1], [650, 270, 1.2], [760, 290, 1.1], [800, 340, 0.9], [640, 440, 1.1], [760, 450, 1], [380, 110, 0.8], [90, 300, 0.9], [60, 420, 1], [330, 620, 0.9], [650, 620, 1], [1090, 540, 1]] as const) tree(x, y, s);
  for (const [x, y, s] of [[940, 280, 1], [1090, 270, 1.3], [1130, 380, 1]] as const) { poly(g, '#8f8a9a', [x - 50 * s, y + 40 * s, x, y - 50 * s, x + 50 * s, y + 40 * s]); poly(g, '#f8f6ff', [x - 17 * s, y - 20 * s, x, y - 50 * s, x + 17 * s, y - 20 * s], 0); }
  for (let i = 0; i < 26; i++) dot(g, ['#ff9dba', '#fff', '#ffd24a'][i % 3], 440 + ((i * 47) % 220), 90 + ((i * 61) % 170), 5);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) oval(g, '#9a6a42', 70 + i * 40, 590 + j * 24, 15, 8);
}));
