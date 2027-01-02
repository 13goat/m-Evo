/** The painted pictures, cut into atlases by tools/build_art.py and tools/build_naru.py. Everything loads before the game starts; if a sheet is missing, the code-drawn picture is used instead. */
import atlas from '../data/atlas.json';
import fig from '../data/fig.json';
import { HEADS as LOOKS } from '../data/heads';
import { DYES, setOf, type Dye, type SetId, type Slot } from '../data/costume';
import type { FurnId } from '../data/furniture';
import type { Look } from './doll';
import { along, openShape, type Shape } from '../data/clay';
import { canvas, type Ctx } from './pen';
import { gloss, type Shine } from './gloss';
import { carved, painting } from './handwork';

const AT = atlas.at as unknown as Record<string, [string, number, number, number, number]>;
const FURN_AT = atlas.meta.furn as unknown as Record<string, [number, number, number, number]>;
export const PET_SHEET = atlas.meta as unknown as Record<string, [w: number, h: number, ox: number, oy: number, tall: number]>;
const SHEETS = ['icons', 'critters', 'furniture', 'crops', 'props', 'pieces', 'wear', 'room_wall', 'room_floor', 'head', 'fig_skin', 'fig_big', ...fig.who.map((s) => 'fig_' + s), 'pieces_boy', 'pieces_girl', 'pet_mandro', 'pet_mandro_evo', 'pet_purr', 'pet_purr_evo', 'pet_loto', 'pet_loto_evo', 'pet_slime', 'pet_slime_evo', 'pet_potchomp', 'pet_potchomp_evo', 'pet_tapillow', 'pet_tapillow_evo', 'pet_pangem', 'pet_pangem_evo', 'pet_axorain', 'pet_axorain_evo', 'extra', 'cloth', 'home', 'fairies', 'fairy_fx', 'guide_hand', 'rare', 'crafted', ...(AT.f_bench_r0 ? ['garden', 'benches'] : []), ...(AT.f_nestm_r0 ? ['nests'] : []), ...(AT.sky_open ? ['sky'] : []), 'skills', ...(AT.em_sulk ? ['small'] : []), ...(AT.p_clay ? ['clay'] : []), ...(AT.p_chisel ? ['handwork'] : []), ...(AT.p_saw ? ['crafts'] : []), ...(AT.f_table_r0_bare ? ['bare'] : []), ...(AT.w_lid ? ['pottery'] : []), ...(AT.god_open ? ['god'] : [])];
/** Cells of the fairy sheet (three across, one fairy a row) and of the trail strip; `tall` is how much of the cell a fairy fills. */
export const FAIRY_CELL = { w: 260, h: 260, tall: 240, fx: 64 };
const LATER = ['scene_meadow', 'scene_forest', 'scene_river', 'scene_cave', 'scene_hill', 'scene_sew', 'scene_cook', 'scene_wood', 'scene_clay', 'scene_carve', 'scene_paint'];
const img = new Map<string, HTMLImageElement>();
const fetchOne = async (k: string) => { const m = new Image(); m.src = `./art/v4/${k}.webp`; try { await m.decode(); img.set(k, m); } catch { console.warn('picture missing', k); } };
export async function loadArt(progress: (p: number) => void) { let n = 0; await Promise.all(SHEETS.map((k) => fetchOne(k).then(() => progress(++n / SHEETS.length)))); }
/** Fetched while the player is still at camp, so nothing has to wait for the network later: the explorer's map first, then the mini-game backgrounds, then the ground of every spot. */
export const loadLater = async () => { await fetchOne('map'); await Promise.all(LATER.map(fetchOne)); for (const k of ['meadow', 'forest', 'river', 'cave', 'hill']) await fetchOne('map_' + k); };
export const sheet = (k: string) => img.get(k);
export const has = (id: string) => !!AT[id] && img.has(AT[id][0]);
/** Draws one picture into a box. Returns false if it is not there. */
export function put(g: Ctx, id: string, x: number, y: number, w: number, h: number) { const a = AT[id], m = a && img.get(a[0]); if (!m) return false; g.drawImage(m, a[1], a[2], a[3], a[4], x, y, w, h); return true; }
/** Some rows of a picture, `from` and `rows` as shares of its height. */
export function putRows(g: Ctx, id: string, from: number, rows: number, x: number, y: number, w: number, h: number) { const a = AT[id], m = a && img.get(a[0]); if (!m) return false; g.drawImage(m, a[1], a[2] + a[4] * from, a[3], a[4] * rows, x, y, w, h); return true; }
/** Same, keeping its shape: as large as fits, centred on (x, y). */
export function putMid(g: Ctx, id: string, x: number, y: number, s: number) { const a = AT[id]; if (!a) return false; const k = s / Math.max(a[3], a[4]); return put(g, id, x - (a[3] * k) / 2, y - (a[4] * k) / 2, a[3] * k, a[4] * k); }
export const ratio = (id: string) => (AT[id] ? AT[id][3] / AT[id][4] : 1);

/** Stretches a framed picture without stretching its corners. `c` is the corner on the picture, `to` its size when drawn. */
export function putFrame(g: Ctx, id: string, x: number, y: number, w: number, h: number, c: number, to: number) {
  const a = AT[id], m = a && img.get(a[0]); if (!m) return false; const [, X, Y, W, H] = a, k = Math.min(to, w / 2, h / 2), sx = [0, c, W - c], sw = [c, W - c * 2, c], sy = [0, c, H - c], sh = [c, H - c * 2, c], dx = [0, k, w - k], dw = [k, w - k * 2, k], dy = [0, k, h - k], dh = [k, h - k * 2, k];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (dw[i] > 0 && dh[j] > 0) g.drawImage(m, X + sx[i], Y + sy[j], sw[i], sh[j], x + dx[i], y + dy[j], dw[i] + (i < 2 ? 0.4 : 0), dh[j] + (j < 2 ? 0.4 : 0)); return true;
}
/** A speech balloon whose tail points down at (w / 2, h + 8). `ok` turns the paper green. */
export function putBalloon(g: Ctx, x: number, y: number, w: number, h: number, ok = false) {
  if (!putFrame(g, 'ui_bubble', x, y, w, h, 30, 15)) return false; put(g, 'ui_tail', x + w / 2 - 8.5, y + h - 5, 17, 13.5);
  if (ok) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c9f59a'; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 10); g.fill(); g.restore(); } return true;
}
/** The soft bed in one of its colours: all of it, or only the front rim that goes over whoever lies in it. */
export function bedArt(dye: Dye, part: 'back' | 'front' | 'fire_front') { const id = part === 'fire_front' ? 'bed_fire_front' : 'bed_' + part; return has(id) ? tinted(id, 800, 548, (q) => put(q, id, 0, 0, 800, 548), DYES[dye].c, 'linen') : null; }
export const BED_ART = { w: 800, h: 548 };
/** The strip of cloth that runs under the needle. */
export const clothArt = (colour: string) => { const m = img.get('cloth'); return m ? tinted('cloth', m.width, m.height, (q) => q.drawImage(m, 0, 0), colour, 'linen') : null; };

/** Furniture was painted from the front (r0) and, where it matters, from behind (r1). The other two directions are mirror pictures. */
export function putFurn(g: Ctx, id: FurnId, r: number) {
  const back = !!FURN_AT[id + '_r1'], [k, flip] = back ? ([['_r0', 0], ['_r1', 0], ['_r1', 1], ['_r0', 1]] as const)[r] : ([['_r0', 0], ['_r0', 1], ['_r0', 0], ['_r0', 1]] as const)[r], a = FURN_AT[id + k]; if (!a || !has('f_' + id + k)) return false;
  g.save(); if (flip) g.scale(-1, 1); put(g, 'f_' + id + k, ...a); g.restore(); return true;
}
/** A painted bench of the workshop. It is painted facing the lower left and mirrored for the other wall. */
export function putBench(g: Ctx, craft: string, r: number) { const a = FURN_AT['bench_' + craft + '_at']; if (!a || !has('f_bench_' + craft)) return false; g.save(); if (r) g.scale(-1, 1); put(g, 'f_bench_' + craft, ...a); g.restore(); return true; }
/** Only the front rim of a pet's bed, to go over whoever lies in it. */
export function putRim(g: Ctx, id: FurnId, r: number, stars: number) { const k = `${id}_${stars > 1 ? 's' + stars : 'r0'}`, a = FURN_AT[k]; if (!a) return; g.save(); if (r % 2) g.scale(-1, 1); put(g, `f_${k}_rim`, ...a); g.restore(); }
/** A table without the little vase it is painted with, for when something else stands on it. */
export function putBare(g: Ctx, id: FurnId, r: number, stars: number) { const k = `${id}_${stars > 1 ? 's' + stars : 'r0'}`, a = FURN_AT[k]; if (!a || !has(`f_${k}_bare`)) return false; g.save(); if (r % 2) g.scale(-1, 1); put(g, `f_${k}_bare`, ...a); g.restore(); return true; }
/** The two and three star versions. They turn the way the plain piece does; `b` is the view from behind. */
export function putCrafted(g: Ctx, id: FurnId, r: number, stars: number) {
  const back = !!FURN_AT[id + '_r1'], k = `${id}_s${stars}${back && (r === 1 || r === 2) ? 'b' : ''}`, a = FURN_AT[k]; if (!a || !has('f_' + k)) return false; g.save(); if (back ? r > 1 : r % 2) g.scale(-1, 1); put(g, 'f_' + k, ...a); g.restore(); return true;
}

/** Which picture shows a piece at this turn and with these stars, where it goes and whether it is mirrored. */
function pose(id: FurnId, r: number, stars: number) { const back = !!FURN_AT[id + '_r1'], b = back && (r === 1 || r === 2), k = stars > 1 && FURN_AT[`${id}_s${stars}`] ? `s${stars}${b ? 'b' : ''}` : b ? 'r1' : 'r0', a = FURN_AT[`${id}_${k}`], m = AT[`f_${id}_${k}`]; return a && m ? { k, a, W: m[3], H: m[4], flip: back ? r > 1 : r % 2 === 1 } : null; }
/** Where a carving sits, in pixels of each picture: its middle, how wide and high it is, and how much it leans. */
const CARVED: Partial<Record<FurnId, { c: string; at: Record<string, [x: number, y: number, w: number, h: number, lean?: number]> }>> = {
  altar: { c: '#e8bd8c', at: { r0: [260, 120, 23, 20, -0.5] } },
  mailbox: { c: '#e8cfa0', at: { r0: [74, 40, 27, 16], r1: [82, 42, 27, 16], s2: [74, 40, 27, 16], s3: [76, 40, 26, 15], s2b: [82, 42, 27, 16], s3b: [86, 44, 26, 15] } },
  clock: { c: '#e3b56c', at: { r0: [49, 95, 13, 13], s2: [50, 95, 13, 13], s3: [50, 96, 12, 12] } },
  fountain: { c: '#d8c4ab', at: { r0: [194, 219, 25, 19], s2: [196, 220, 25, 19], s3: [194, 230, 25, 18] } },
  shelfc: { c: '#d9a263', at: { r0: [126, 121, 19, 20, 0.45], s2: [120, 104, 19, 20, 0.45], s3: [130, 86, 23, 25, 0.45], r1: [155, 205, 27, 30, -0.45], s2b: [155, 205, 27, 30, -0.45], s3b: [152, 212, 27, 30, -0.45] } },
};
type Pane = { /** The share of the picture that shows here. */ from: number; to: number; /** Top left, the way to the top right, and the height. */ q: [x: number, y: number, dx: number, dy: number, h: number]; /** What is not covered by the frame. */ cut: number[] };
const pane = (from: number, to: number, q: Pane['q'], cut?: number[]): Pane => ({ from, to, q, cut: cut ?? [q[0], q[1], q[0] + q[2], q[1] + q[3], q[0] + q[2], q[1] + q[3] + q[4], q[0], q[1] + q[4]] });
const PAINTED: Partial<Record<FurnId, Record<string, Pane[]>>> = {
  picture: { r0: [pane(0, 1, [14, 58, 69.5, -38.5, 67])], s2: [pane(0, 1, [14, 60, 69, -40, 65])], s3: [pane(0, 1, [15.7, 61, 65.6, -38.4, 62.5], [19.5, 59, 79.5, 23.7, 81.3, 25, 81.3, 82, 78, 87.5, 19, 121.5, 16, 122, 16, 66])] },
  screen: {
    r0: [pane(0, 0.36, [16, 23, 77.5, 46, 215]), pane(0.36, 0.7, [117.5, 77, 80, -5, 212]), pane(0.7, 1, [207, 79, 69.5, 40, 214])],
    s2: [pane(0, 0.36, [15, 26, 80, 40, 215], [15, 26, 30, 26, 45, 30, 60, 39, 75, 51, 95, 64, 95, 284, 15, 239]), pane(0.36, 0.7, [118.5, 77, 79.5, -4, 212], [118.5, 77, 140, 74, 160, 70, 180, 69, 198, 72, 198, 285, 118.5, 289]), pane(0.7, 1, [207, 80, 70, 40, 212], [207, 80, 225, 88, 245, 102, 260, 112, 277, 120, 277, 331, 207, 292])],
    s3: [pane(0, 0.36, [15, 32, 98, 53, 200], [15, 78, 57, 41, 72, 45, 88, 55, 103, 72, 113, 88, 113, 281, 15, 230]), pane(0.36, 0.7, [136, 84, 75, 0, 207], [136, 97, 155, 96, 172, 91, 190, 85, 211, 86, 211, 289, 136, 292]), pane(0.7, 1, [219, 86, 58, 36, 204], [219, 86, 236, 97, 252, 118, 266, 140, 277, 158, 277, 326, 219, 290])],
  },
};
/** What the player's own hand left on a carved or painted piece, over the picture of it. The back of a screen stays as it is. */
export function putMark(g: Ctx, id: FurnId, r: number, stars: number, s: Shape) {
  const o = pose(id, r, stars); if (!o) return; const { a, W, H, k, flip } = o, C = CARVED[id], c = C?.at[k], P = PAINTED[id]?.[k]; if (!c && !P && !BELLY[id]) return;
  g.save(); if (flip) g.scale(-1, 1); g.translate(a[0], a[1]); g.scale(a[2] / W, a[3] / H);
  if (c) { g.transform(c[2], c[2] * (c[4] ?? 0), 0, c[3], c[0], c[1]); carved(g, s, C!.c); }
  if (BELLY[id]) belly(g, id, stars, s);
  for (const { from, to, q, cut } of P ?? []) { g.save(); g.beginPath(); for (let i = 0; i < cut.length; i += 2) g.lineTo(cut[i], cut[i + 1]); g.closePath(); g.clip(); g.save(); g.transform(q[2] / (to - from), q[3] / (to - from), 0, q[4], q[0], q[1]); g.translate(-from, 0); painting(g, s); g.restore(); g.beginPath(); for (let i = 0; i < cut.length; i += 2) g.lineTo(cut[i], cut[i + 1]); g.closePath(); g.lineWidth = 5; g.strokeStyle = '#5a331830'; g.stroke(); g.restore(); }
  g.restore();
}

/** How the painted pot and vase are built, in pixels of their pictures: the middle line for each star, the rows from rim to foot, how wide the painted body is between them, and how far 1 on the potter's wheel reaches. The plant above the pot stays as painted. */
const THROWN: Partial<Record<FurnId, { mid: number[]; top: number; foot: number[]; unit: number; plant?: number; body: number[] }>> = {
  pot: { mid: [63.5, 64, 71], top: 97, foot: [150, 150, 150], unit: 47, plant: 30, body: [41.5, 38.5, 37, 36.5, 36, 35.5, 34.5] },
  vase: { mid: [60, 60, 60], top: 12, foot: [150, 152, 158], unit: 66, body: [26, 23, 25, 37, 46.5, 53, 57.5, 59.5, 60, 58, 55.5, 51.5, 46, 38.5, 36] },
};
/** Where a picture goes round a vase, for each star: its highest and lowest row in front. */
const BELLY: Partial<Record<FurnId, [number, number][]>> = { vase: [[54, 145], [63, 143], [72, 147]] };
/** A picture painted round the belly. Its edges bend with the vase, and light and shade lie over it. */
function belly(g: Ctx, id: FurnId, stars: number, s: Shape) {
  const T = THROWN[id]!, mid = T.mid[stars - 1], foot = T.foot[stars - 1], [a, b] = BELLY[id]![stars - 1], half = (y: number) => along(T.body, (y - T.top) / (foot - T.top)) - 1.5, A = half(a - 7), B = half(b - 7);
  const path = () => { g.beginPath(); g.ellipse(mid, a - 7, A, 7, 0, Math.PI, 0, true); for (let y = a - 7; y <= b - 7; y += 2) g.lineTo(mid + half(y), y); g.ellipse(mid, b - 7, B, 7, 0, 0, Math.PI); for (let y = b - 7; y >= a - 7; y -= 2) g.lineTo(mid - half(y), y); g.closePath(); };
  g.save(); path(); g.clip(); g.save(); g.translate(mid - 59, a - 8); g.scale(118, b - a + 9); painting(g, s); g.restore();
  const q = g.createLinearGradient(mid - 59, 0, mid + 59, 0); for (const [p, c] of [[0, '#4a241255'], [0.16, '#4a241210'], [0.3, '#fff4d84a'], [0.48, '#fff4d800'], [0.75, '#4a241218'], [1, '#4a241278']] as const) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(mid - 62, a - 10, 124, b - a + 14); g.restore();
  path(); g.lineWidth = 1.6; g.strokeStyle = '#5a331890'; g.stroke();
}
/** Where the plant ends and the clay begins, in the units a piece is drawn in. Null for pieces without a plant. */
export function plantEnd(id: FurnId, stars: number) { const T = THROWN[id], k = `${id}_${stars > 1 ? 's' + stars : 'r0'}`, box = FURN_AT[k], a = AT['f_' + k]; return T?.plant && box && a ? box[1] + ((T.top - 2) / a[4]) * box[3] : null; }
const POT_W = 176;
/** A pot or vase in the shape it was cut to: every row of the painting is made wider or narrower, so paint, light and pattern follow the clay. */
export function putShaped(g: Ctx, id: FurnId, r: number, stars: number, shape: Shape) {
  const T = THROWN[id], k = `${id}_${stars > 1 ? 's' + stars : 'r0'}`, box = FURN_AT[k], a = AT['f_' + k], m = a && img.get(a[0]); if (!T || !box || !m) return false;
  const [, X, Y, W, H] = a, mid = T.mid[stars - 1], foot = T.foot[stars - 1], key = `thrown${k}${shape}`; let c = scratch.get(key);
  if (!c) {
    c = canvas(POT_W * 3, H * 3); const q = c.getContext('2d')!, cut = openShape(shape), wide = (t: number) => (along(cut, t) * T.unit) / along(T.body, t); q.imageSmoothingQuality = 'high'; q.scale(3, 3);
    for (let y = 0; y < H; y += 0.25) { let s = wide((y - T.top) / (foot - T.top)); if (T.plant) s = 1 + (s - 1) * Math.max(0, Math.min(1, (y - T.top + 9 + T.plant) / T.plant)); q.drawImage(m, X, Y + Math.min(y, H - 1), W, 1, POT_W / 2 - mid * s, y, W * s, Math.min(0.5, H - y)); }
    if (scratch.size > 90) scratch.delete(scratch.keys().next().value!); scratch.set(key, c);
  }
  const u = box[2] / W; g.save(); if (r % 2) g.scale(-1, 1); g.drawImage(c, box[0] + (mid - POT_W / 2) * u, box[1], POT_W * u, box[3]); g.restore(); return true;
}

// ---- Naru
/** One frame of the old sheets is 313x418; it becomes this much of a doll unit. The head is still placed in it. */
export const Q = 0.78, CELL_W = 313, CELL_H = 418, FOOT_X = 165, FOOT_Y = 394;
/** The body sheets (tools/build_outfits.py): one cell in the wardrobe and in the world, one of the skin masks, and where a cell lies on the figure. */
const BIG = [384, 336], SMALL = [216, 189], MASK = [144, 126], CELL = [-10.43, 140, 333.9, 292.2] as const, HEAD_H = 230;
const PART: Slot[] = ['body', 'hands', 'legs', 'feet'], WHO: string[] = fig.who;
const HAT: Record<SetId, [number, number]> = { fox: [40, -12], slime: [40, -22], garden: [40, -80], post: [38, -24], lotus: [38, -34], potchomp: [20, -26], tapillow: [23, -25], pangem: [14, -18], axorain: [11, -35] };
/** One standing pose, then four running ones. Where wings (back) and tail (hip) join the body in each. Every piece has its own joint, `PIVOT`, and the two points meet. */
const BACK: [number, number][] = [[150, 212], [134, 212], [134, 210], [134, 212], [134, 210]];
const HIP: [number, number][] = [[122, 272], [116, 270], [114, 272], [116, 270], [114, 272]];
const PIVOT = atlas.meta.pivot as unknown as Record<string, [number, number]>;
/** Where the head sits in each pose, and its tilt. */
const HEADS: [number, number, number][] = [[156.3, 139.9, 0], [160.3, 144.3, 0], [159.5, 139.1, 0.016], [160.3, 144.3, 0], [159.5, 139.1, 0.016]];
export const painted = () => img.has('head') && img.has('fig_bare');

/** What takes the dye. Mostly the strong colours, so pale trim and skin stay. Leg warmers are pale next to bare skin, and two pairs of trousers are pale all over. */
const HOW: Record<string, Take> = { fox_legs: 'pale', post_legs: 'all', slime_legs: 'all', boy_slime_legs: 'all', boy_post_legs: 'all', boy_post_feet: 'all', boy_post_hands: 'all', post_feet: 'all', post_hands: 'all', fox_feet: 'all', fox_hands: 'all', boy_fox_hands: 'all', potchomp_legs: 'pale', boy_potchomp_legs: 'all', pangem_legs: 'all', boy_pangem_legs: 'all', tapillow_body: 'pale', boy_tapillow_body: 'pale',
  ...Object.fromEntries(['wings', 'tail', 'hands', 'legs', 'feet'].flatMap((k) => [[`tapillow_${k}`, 'lilac'], [`boy_tapillow_${k}`, 'lilac']])), tapillow_hat: 'plum', ...Object.fromEntries(['hat', 'wings', 'tail'].flatMap((k) => [[`pangem_${k}`, 'gold'], [`potchomp_${k}`, 'brick']])), potchomp_feet: 'brick', boy_potchomp_feet: 'brick' };
/** Is this colour away from the peach and gold of skin, cream and trim? */
const far = (r: number, g: number, b: number, hi: number, lo: number) => hi > lo && !(r === hi && g >= b && (g - b) / (hi - lo) > 0.12 && (g - b) / (hi - lo) < 0.9);
/** `inside` is cloth in the shade: the same dye, deeper, and its light spots never go white. */
type Take = 'cloth' | 'pale' | 'all' | 'linen' | 'inside' | 'gold' | 'plum' | 'lilac' | 'brick';
/** Three materials whose light spots `cloth` would leave in their own colour: crystal scales, lilac velvet and fired clay. `plum` is the velvet with a pink cheek on it, which stays pink. */
const part = (what: 'gold' | 'plum' | 'lilac' | 'brick', r: number, g: number, b: number, hi: number, lo: number) => { const s = hi ? (hi - lo) / hi : 0, hue = (g - b) / Math.max(1, hi - lo), lim = (x: number) => Math.min(1, Math.max(0, x)); return what === 'plum' || what === 'lilac' ? lim(((b - g) / Math.max(1, hi) - 0.015) * 22) * (what === 'plum' ? lim((0.22 - (r - b) / Math.max(1, hi)) * 12) : 1) : what === 'gold' ? lim(Math.max((hue - 0.64) * 12 * lim((s - 0.19) * 9), (s - 0.5) * 9)) : lim(Math.max((s - 0.4) * 9, (0.5 - hue) * 9 * lim((s - 0.31) * 9))); };
/** How much of a pixel is cloth of this kind, 0 to 1. */
const share = (what: Take, r: number, g: number, b: number) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0; return what === 'all' ? 1 : what === 'gold' || what === 'plum' || what === 'lilac' || what === 'brick' ? part(what, r, g, b, hi, lo) : what === 'linen' ? Math.min(1, Math.max(0, (0.56 - s) * 12)) : what === 'pale' ? Math.min(1, Math.max(0, (0.31 - s) * 22)) : hi < 150 ? 1 : Math.min(1, Math.max(0, (s - 0.4) * 9, far(r, g, b, hi, lo) ? (s - 0.13) * 9 : 0)); };
/** Recolours cloth but not skin or trim, keeping light and shade. */
function tint(c: HTMLCanvasElement, colour: string, what: Take) {
  const g = c.getContext('2d', { willReadFrequently: true })!, d = g.getImageData(0, 0, c.width, c.height), p = d.data, n = parseInt(colour.slice(1), 16), C = [n >> 16, (n >> 8) & 255, n & 255], hit = new Float32Array(p.length / 4); let sum = 0, count = 0;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 20) continue;
    const k = share(what, p[i], p[i + 1], p[i + 2]); if (!k) continue;
    hit[i / 4] = k; sum += (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) * k; count += k;
  }
  if (!count) return; const mid = sum / count;
  for (let i = 0; i < p.length; i += 4) { const k = hit[i / 4]; if (!k) continue; const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mid; for (let j = 0; j < 3; j++) { const v = what === 'inside' ? C[j] * 0.62 * (0.35 + 0.65 * Math.min(1.7, l)) : l <= 1 ? C[j] * (0.35 + 0.65 * l) : C[j] + (255 - C[j]) * Math.min(1, (l - 1) * 1.1); p[i + j] = p[i + j] * (1 - k) + v * k; } }
  g.putImageData(d, 0, 0);
}
const scratch = new Map<string, HTMLCanvasElement>();
function tinted(key: string, w: number, h: number, draw: (g: Ctx) => void, colour: string, what: Take) {
  key += colour; let c = scratch.get(key); if (!c) { c = canvas(w, h); draw(c.getContext('2d', { willReadFrequently: true })!); tint(c, colour, what); const fast = canvas(w, h); fast.getContext('2d')!.drawImage(c, 0, 0); c = fast; /* pixels were read from the first one, which keeps it in slow memory: every later drawing of it would be sent to the graphics chip again */ if (scratch.size > 90) scratch.delete(scratch.keys().next().value!); scratch.set(key, c); } return c;
}
/** A pale picture in a glaze. Gold, wood and tea keep their own colour. */
export const glazed = (id: string, colour: string) => (has(id) ? tinted(id, AT[id][3], AT[id][4], (q) => put(q, id, 0, 0, AT[id][3], AT[id][4]), colour, 'pale') : null);
/** One piece of clothing, dyed and polished. What may gleam is judged on the undyed picture, so skin stays skin under any dye. Null when there is nothing to change. */
function worked(key: string, w: number, h: number, draw: (g: Ctx) => void, dye: string | null | undefined, what: Take, shine: Shine = 1) {
  const base = dye ? tinted(key, w, h, draw, dye, what) : null; if (shine < 2) return base; key += (dye ?? '') + '*' + shine; let c = scratch.get(key); if (c) return c;
  const raw = canvas(w, h), q = raw.getContext('2d', { willReadFrequently: true })!; draw(q); const p = q.getImageData(0, 0, w, h).data, m = new Float32Array(w * h); for (let i = 0; i < m.length; i++) if (p[i * 4 + 3] > 20) m[i] = share(what, p[i * 4], p[i * 4 + 1], p[i * 4 + 2]);
  c = canvas(w, h); c.getContext('2d', { willReadFrequently: true })!.drawImage(base ?? raw, 0, 0); gloss(c, shine, m); if (scratch.size > 90) scratch.delete(scratch.keys().next().value!); scratch.set(key, c); return c;
}
const spare = new Map<string, HTMLCanvasElement>();
/** An empty canvas kept for reuse. */
function blank(name: string, w: number, h: number) { let c = spare.get(name); if (!c || c.width !== w || c.height !== h) { c = canvas(w, h); spare.set(name, c); } const g = c.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); return g; }
/** Lays a colour over a picture like glass, only where `mask` paints and only on the picture. */
function glaze(g: Ctx, colour: string, w: number, h: number, draw: (g: Ctx) => void, mask: ((g: Ctx) => void) | null, to: readonly [number, number, number, number]) {
  const f = blank('film', w, h), c = blank('coat', w, h); if (mask) { mask(f); f.globalCompositeOperation = 'source-in'; } f.fillStyle = colour; f.fillRect(0, 0, w, h);
  draw(c); c.globalCompositeOperation = 'multiply'; c.drawImage(f.canvas, 0, 0); c.globalCompositeOperation = 'destination-in'; draw(c); g.drawImage(c.canvas, ...to);
}
/** The inside of a hat, painted in the shade of the hat. Dyed, it takes the same dye, only deeper. */
function lining(s: SetId, dye: string | null) {
  const id = `in_${s}_hat`, a = AT[id]; if (!a || !has(id)) return null; const draw = (q: Ctx) => put(q, id, 0, 0, a[3], a[4]); if (dye) return tinted(id, a[3], a[4], draw, dye, 'inside');
  let c = scratch.get(id); if (!c) { c = canvas(a[3], a[4]); draw(c.getContext('2d')!); if (scratch.size > 90) scratch.delete(scratch.keys().next().value!); scratch.set(id, c); } return c;
}
/** Naru or a visitor, dressed. Same units as the code-drawn doll: feet at (fx, fy). There is one standing pose; frame 2 shuts the eyes. */
export function putNaru(g: Ctx, l: Look, frame: number, fx: number, fy: number, sharp: boolean) {
  const at = Math.max(0, frame - 3), big = sharp && !at && img.has('fig_big'), [cw, ch] = big ? BIG : SMALL, [hx, hy, ha] = HEADS[at], [zx, zy] = HEADS[0], skin = img.get('fig_skin');
  const dyeOf = (k: Slot) => { const p = l.worn[k], d = p && l.dyes?.[p]; return d && d !== 'own' ? DYES[d].c : null; };
  const shineOf = (k: Slot) => { const p = l.worn[k]; return (p && l.shine?.[p]) || 1; };
  /** Which drawing of an outfit he or she wears. One that is not painted yet for this head is borrowed from the other. */
  const cutOf = (s: string) => { const boy = 'boy_' + s; return (l.head === 'boy' ? [boy, s] : [s, boy]).find((k) => WHO.includes(k)) ?? 'bare'; };
  const mask = (row: number) => (q: Ctx) => q.drawImage(skin!, at * MASK[0], row * MASK[1], MASK[0], MASK[1], 0, 0, cw, ch);
  /** The costume and what is bare of the figure below it, in the pixels of one cell. */
  const dress = blank('dress', cw, ch), part = (who: string, k: Slot | 'under') => {
    const i = k === 'under' ? PART.length : PART.indexOf(k), m = img.get(big ? 'fig_big' : 'fig_' + who); if (!m) return;
    const sx = big ? i * cw : at * cw, sy = big ? WHO.indexOf(who) * ch : i * ch, c = who === 'bare' || k === 'under' ? null : dyeOf(k), id = `${who}_${k}`, row = fig.skin.indexOf(id), draw = (q: Ctx) => q.drawImage(m, sx, sy, cw, ch, 0, 0, cw, ch);
    const pale = HOW[id] === 'pale' && !!skin, done = who === 'bare' || k === 'under' ? null : worked(`${id}${at}${big}`, cw, ch, draw, c, pale ? 'all' : HOW[id] ?? 'cloth', shineOf(k));
    if (!done) { draw(dress); return; }
    if (row < 0 || !skin) { dress.drawImage(done, 0, 0); return; }
    draw(dress); const t = blank('cut', cw, ch); t.drawImage(done, 0, 0); t.globalCompositeOperation = 'destination-out'; mask(row + 1)(t); dress.drawImage(t.canvas, 0, 0); // bare skin keeps its colour
  };
  const extra = (k: 'hat' | 'wings' | 'tail', x: number, y: number) => {
    const p = l.worn[k]; if (!p) return; const id = 'on_' + p, a = AT[id], m = a && img.get(a[0]); if (!m) return; const done = worked(id, a[3], a[4], (q) => put(q, id, 0, 0, a[3], a[4]), dyeOf(k), HOW[p] ?? 'cloth', shineOf(k));
    if (done) g.drawImage(done, x, y); else put(g, id, x, y, a[3], a[4]);
  };
  const join = (k: 'wings' | 'tail', [x, y]: [number, number]) => { const o = PIVOT['on_' + l.worn[k]]; if (o) extra(k, x - o[0], y - o[1]); };
  const own = LOOKS[l.head ?? 'naru'], low = own.drop, onHead = (f: () => void) => { g.save(); g.translate(hx, hy + low); g.rotate(ha); g.translate(-zx, -zy); f(); g.restore(); };
  g.save(); g.translate(fx - FOOT_X * Q, fy - FOOT_Y * Q); g.scale(Q, Q);
  join('wings', BACK[at]); join('tail', HIP[at]);
  if (l.worn.hat) { const s = setOf(l.worn.hat), c = lining(s, dyeOf('hat')); if (c) onHead(() => g.drawImage(c, ...HAT[s])); }
  const wear = (k: Slot) => part(l.worn[k] ? cutOf(setOf(l.worn[k]!)) : 'bare', k), k = cw / CELL[2]; part('bare', 'under'); wear('legs'); wear('feet');
  // the hem throws a soft shadow on whatever is worn below it
  if (l.worn.body) { dress.save(); dress.globalCompositeOperation = 'source-atop'; dress.shadowColor = '#7a3c28a0'; dress.shadowBlur = 6 * k; dress.shadowOffsetY = 5 * k; wear('body'); dress.restore(); }
  wear('body'); wear('hands');
  // the chin throws a soft shadow on neck and collar
  if (skin) glaze(g, '#f0cfc0', cw, ch, (q) => q.drawImage(dress.canvas, 0, 0), (q) => { q.save(); q.translate(0, low * k); mask(0)(q); q.restore(); }, CELL); else g.drawImage(dress.canvas, ...CELL);
  onHead(() => {
    const m = img.get('head')!, eyes = frame === 2 ? 1 : 0; g.drawImage(m, eyes * CELL_W, own.row * HEAD_H, CELL_W, HEAD_H, 0, 0, CELL_W, HEAD_H);
    if (l.hair && !own.row) g.drawImage(tinted('hair' + eyes, CELL_W, HEAD_H, (q) => q.drawImage(m, (2 + eyes) * CELL_W, 0, CELL_W, HEAD_H, 0, 0, CELL_W, HEAD_H), l.hair, 'all'), 0, 0);
    if (l.worn.hat) extra('hat', ...HAT[setOf(l.worn.hat)]);
  });
  g.restore();
}
/** A single piece of clothing for the wardrobe, in a 144 square. */
export function putPiece(g: Ctx, p: `${SetId}_${Slot}`, dye?: string, shine: Shine = 1, boy = false) {
  const [s, k] = p.split('_') as [SetId, Slot], col = PART.indexOf(k), who = WHO.includes((boy ? 'boy_' : '') + s) ? boy : !boy, name = (who ? 'boy_' : '') + s, own = col >= 0 && WHO.includes(name) && img.get(who ? 'pieces_boy' : 'pieces_girl'), row = Object.keys(HAT).indexOf(s);
  if (own) { const cut = (q: Ctx) => q.drawImage(own, col * 144, row * 144, 144, 144, 0, 0, 144, 144), done = worked('pcb_' + who + p, 144, 144, cut, dye, HOW[`${name}_${k}`] ?? 'cloth', shine); if (done) g.drawImage(done, 0, 0); else cut(g); return true; }
  const id = 'pc_' + p; if (!has(id)) return false; const done = worked(id, 144, 144, (q) => put(q, id, 0, 0, 144, 144), dye, HOW[p] ?? 'cloth', shine); if (done) g.drawImage(done, 0, 0); else put(g, id, 0, 0, 144, 144); return true; }
