import type { L } from './lang';
import type { FurnId } from './furniture';
import { isShape, SHAPE_N, type Shape } from './clay';
/** What handicraft is made of: the figures to carve, the pictures to paint, and how each finished piece remembers the hand that made it. No drawing here. */

/** Handicraft: made in the workshop, and no two pieces alike. Everything else is everyday craft, which always looks like its picture. */
export const HANDMADE: Partial<Record<FurnId, 'clay' | 'carve' | 'paint'>> = { pot: 'clay', vase: 'clay', vased: 'clay', teaset: 'clay', jar: 'clay', mailbox: 'carve', clock: 'carve', fountain: 'carve', shelfc: 'carve', altar: 'carve', picture: 'paint', screen: 'paint' };

/** One outline: an ellipse, or a closed line through points. */
export type Blob = { e: readonly [cx: number, cy: number, rx: number, ry: number] } | { p: readonly (readonly [number, number])[] };
export const within = (b: Blob, x: number, y: number) => {
  if ('e' in b) return ((x - b.e[0]) / b.e[2]) ** 2 + ((y - b.e[1]) / b.e[3]) ** 2 <= 1;
  let i = false; for (let a = 0, c = b.p.length - 1; a < b.p.length; c = a++) { const [x1, y1] = b.p[a], [x2, y2] = b.p[c]; if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) i = !i; } return i;
};
const TAU = Math.PI * 2, e = (cx: number, cy: number, rx: number, ry = rx): Blob => ({ e: [cx, cy, rx, ry] }), line = (n: number, f: (a: number) => [number, number]): Blob => ({ p: Array.from({ length: n }, (_, i) => f((i / n) * TAU)) });
/** A soft closed line through a few points. */
const soft = (...p: [number, number][]): Blob => ({ p: p.flatMap((b, i) => { const a = p.at(i - 1)!, c = p[(i + 1) % p.length], d = p[(i + 2) % p.length]; return Array.from({ length: 7 }, (_, k) => { const t = k / 7, q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); return [q(0), q(1)] as const; }); }) });
const hard = (...p: [number, number][]): Blob => ({ p });

// ---- carving: a figure hidden in a round block of radius 1
export interface Motif { name: L; /** Carving LV it starts to turn up at. */ lv: number; b: Blob[] }
/** The order is part of saved games: add new ones at the end. */
export const MOTIFS: Motif[] = [
  { name: ['หัวใจ', 'Heart'], lv: 1, b: [line(48, (a) => [0.036 * 16 * Math.sin(a) ** 3, -0.036 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - 0.05])] },
  { name: ['ดาว', 'Star'], lv: 1, b: [line(60, (a) => { const r = 0.46 + 0.17 * Math.cos(5 * a); return [r * Math.sin(a), -r * Math.cos(a)]; })] },
  { name: ['ใบไม้', 'Leaf'], lv: 1, b: [soft([0, -0.64], [0.36, -0.2], [0.34, 0.2], [0.07, 0.44], [0.06, 0.64], [-0.06, 0.64], [-0.07, 0.44], [-0.34, 0.2], [-0.36, -0.2])] },
  { name: ['อุ้งเท้า', 'Paw'], lv: 2, b: [e(0, 0.24, 0.36, 0.3), e(-0.44, -0.08, 0.15, 0.2), e(-0.16, -0.38, 0.15, 0.21), e(0.16, -0.38, 0.15, 0.21), e(0.44, -0.08, 0.15, 0.2)] },
  { name: ['ดอกไม้', 'Flower'], lv: 2, b: [...[0, 1, 2, 3, 4].map((i) => e(0.36 * Math.sin((i * TAU) / 5), -0.36 * Math.cos((i * TAU) / 5), 0.24)), e(0, 0, 0.25)] },
  { name: ['เห็ด', 'Mushroom'], lv: 3, b: [soft([-0.6, 0], [-0.46, -0.4], [0, -0.6], [0.46, -0.4], [0.6, 0], [0, 0.1]), soft([-0.17, 0], [0.17, 0], [0.22, 0.52], [0, 0.6], [-0.22, 0.52])] },
  { name: ['ปลา', 'Fish'], lv: 3, b: [e(-0.12, 0, 0.44, 0.29), hard([0.18, 0], [0.6, -0.32], [0.5, 0], [0.6, 0.32])] },
  { name: ['พระจันทร์', 'Moon'], lv: 4, b: [{ p: [...Array.from({ length: 25 }, (_, i) => { const a = -1.05 - (i / 24) * 4.18; return [0.1 + 0.6 * Math.cos(a), 0.6 * Math.sin(a)] as const; }), ...Array.from({ length: 19 }, (_, i) => { const a = 1.55 + (i / 18) * 3.18; return [0.42 + 0.52 * Math.cos(a), 0.52 * Math.sin(a)] as const; })] }] },
  { name: ['หน้าแมว', 'Cat face'], lv: 4, b: [e(0, 0.1, 0.5, 0.43), hard([-0.48, 0.02], [-0.5, -0.6], [-0.08, -0.28]), hard([0.48, 0.02], [0.5, -0.6], [0.08, -0.28])] },
  { name: ['ผีเสื้อ', 'Butterfly'], lv: 5, b: [e(-0.34, -0.2, 0.28, 0.32), e(0.34, -0.2, 0.28, 0.32), e(-0.27, 0.28, 0.21, 0.25), e(0.27, 0.28, 0.21, 0.25), e(0, 0, 0.1, 0.5)] },
  { name: ['เกล็ดหิมะ', 'Snowflake'], lv: 5, b: [line(96, (a) => { const r = 0.42 + 0.17 * Math.cos(6 * a) + 0.07 * Math.cos(12 * a); return [r * Math.sin(a), -r * Math.cos(a)]; })] },
];

// ---- painting: areas from back to front in a picture 1 wide and 1 high. A later area lies over the earlier ones.
export interface Scene { name: L; /** Painting LV it starts to turn up at. */ lv: number; areas: { name: L; b: Blob[] }[] }
const all = hard([0, 0], [1, 0], [1, 1], [0, 1]), a_ = (th: string, en: string, ...b: Blob[]) => ({ name: [th, en] as L, b }), sky = a_('ท้องฟ้า', 'Sky', all), low = (y: number, k: number, s: number): Blob => ({ p: [...Array.from({ length: 25 }, (_, i) => [i / 24, y + Math.sin((i / 24) * s + k) * 0.07] as const), [1, 1], [0, 1]] });
/** The order is part of saved games, and so is the number of areas in each: add new ones at the end. */
export const SCENES: Scene[] = [
  { name: ['เนินเขา', 'Hills'], lv: 1, areas: [sky, a_('ดวงอาทิตย์', 'Sun', e(0.26, 0.3, 0.13, 0.17)), a_('เนินไกล', 'Far hill', low(0.6, 3.4, 5)), a_('เนินใกล้', 'Near hill', low(0.77, 0.4, 5))] },
  { name: ['เรือใบ', 'Sailing boat'], lv: 1, areas: [sky, a_('ทะเล', 'Sea', low(0.68, 0, 12)), a_('ใบเรือ', 'Sail', hard([0.5, 0.12], [0.76, 0.56], [0.5, 0.56]), hard([0.46, 0.2], [0.46, 0.56], [0.27, 0.56])), a_('ลำเรือ', 'Hull', hard([0.2, 0.61], [0.82, 0.61], [0.7, 0.82], [0.31, 0.82]))] },
  { name: ['ดอกไม้', 'Flower'], lv: 2, areas: [a_('พื้นหลัง', 'Background', all), a_('ใบและก้าน', 'Leaves', hard([0.475, 0.5], [0.525, 0.5], [0.53, 1], [0.47, 1]), soft([0.5, 0.92], [0.66, 0.68], [0.86, 0.68], [0.72, 0.9]), soft([0.5, 0.96], [0.34, 0.72], [0.14, 0.72], [0.28, 0.94])), a_('กลีบ', 'Petals', ...[0, 1, 2, 3, 4, 5].map((i) => e(0.5 + 0.16 * Math.sin((i * TAU) / 6), 0.37 - 0.2 * Math.cos((i * TAU) / 6), 0.105, 0.135))), a_('เกสร', 'Middle', e(0.5, 0.37, 0.09, 0.115))] },
  { name: ['บ้านบนเนิน', 'House on a hill'], lv: 2, areas: [sky, a_('เนินหญ้า', 'Grass', low(0.74, 5.6, 4)), a_('ตัวบ้าน', 'Walls', hard([0.32, 0.44], [0.7, 0.44], [0.7, 0.8], [0.32, 0.8])), a_('หลังคา', 'Roof', hard([0.24, 0.47], [0.51, 0.16], [0.78, 0.47]))] },
  { name: ['ปลาในน้ำ', 'Fish'], lv: 3, areas: [a_('น้ำ', 'Water', all), a_('สาหร่าย', 'Seaweed', soft([0.06, 1.05], [0.05, 0.7], [0.14, 0.52], [0.16, 0.78], [0.2, 1.05]), soft([0.82, 1.05], [0.8, 0.8], [0.9, 0.62], [0.95, 0.84], [0.98, 1.05])), a_('หางและครีบ', 'Fins', hard([0.62, 0.5], [0.86, 0.28], [0.8, 0.5], [0.86, 0.72]), soft([0.36, 0.34], [0.5, 0.16], [0.6, 0.36])), a_('ตัวปลา', 'Body', e(0.44, 0.5, 0.25, 0.22))] },
  { name: ['เห็ดในป่า', 'Mushroom'], lv: 3, areas: [a_('พื้นหลัง', 'Background', all), a_('พื้นหญ้า', 'Grass', low(0.82, 1, 9)), a_('ก้าน', 'Stem', soft([0.42, 0.5], [0.58, 0.5], [0.62, 0.84], [0.5, 0.9], [0.38, 0.84])), a_('หมวก', 'Cap', soft([0.16, 0.54], [0.26, 0.24], [0.5, 0.12], [0.74, 0.24], [0.84, 0.54], [0.5, 0.6])), a_('จุด', 'Spots', e(0.36, 0.34, 0.06, 0.07), e(0.55, 0.27, 0.07, 0.075), e(0.68, 0.42, 0.055, 0.06))] },
  { name: ['บอลลูน', 'Balloon'], lv: 4, areas: [sky, a_('เมฆ', 'Clouds', e(0.16, 0.7, 0.14, 0.09), e(0.27, 0.65, 0.12, 0.1), e(0.82, 0.8, 0.15, 0.09), e(0.72, 0.76, 0.1, 0.09)), a_('บอลลูน', 'Balloon', soft([0.5, 0.06], [0.74, 0.17], [0.76, 0.42], [0.57, 0.68], [0.43, 0.68], [0.24, 0.42], [0.26, 0.17])), a_('ลายกลาง', 'Stripe', soft([0.5, 0.06], [0.6, 0.28], [0.54, 0.68], [0.46, 0.68], [0.4, 0.28])), a_('ตะกร้า', 'Basket', hard([0.43, 0.76], [0.57, 0.76], [0.55, 0.9], [0.45, 0.9]))] },
  { name: ['คืนพระจันทร์', 'Moonlit night'], lv: 4, areas: [a_('ฟ้ากลางคืน', 'Night sky', all), a_('พระจันทร์', 'Moon', e(0.68, 0.27, 0.15, 0.19)), a_('ภูเขา', 'Mountains', hard([-0.05, 0.8], [0.22, 0.32], [0.42, 0.62], [0.6, 0.42], [1.05, 0.8])), a_('ทะเลสาบ', 'Lake', low(0.78, 0, 3)), a_('แสงบนน้ำ', 'Glint', e(0.66, 0.9, 0.17, 0.045))] },
  { name: ['ผีเสื้อ', 'Butterfly'], lv: 5, areas: [a_('พื้นหลัง', 'Background', all), a_('ปีกบน', 'Upper wings', soft([0.5, 0.48], [0.3, 0.1], [0.1, 0.18], [0.16, 0.5]), soft([0.5, 0.48], [0.7, 0.1], [0.9, 0.18], [0.84, 0.5])), a_('ปีกล่าง', 'Lower wings', soft([0.5, 0.5], [0.2, 0.56], [0.24, 0.86], [0.42, 0.82]), soft([0.5, 0.5], [0.8, 0.56], [0.76, 0.86], [0.58, 0.82])), a_('จุดบนปีก', 'Wing spots', e(0.25, 0.32, 0.07, 0.08), e(0.75, 0.32, 0.07, 0.08)), a_('ลำตัว', 'Body', e(0.5, 0.5, 0.045, 0.27))] },
  { name: ['วงสีในฝัน', 'Dream rings'], lv: 5, areas: [a_('พื้นหลัง', 'Background', all), a_('วงนอก', 'Outer ring', e(0.45, 0.52, 0.42, 0.45)), a_('วงกลาง', 'Middle ring', e(0.5, 0.47, 0.31, 0.34)), a_('วงใน', 'Inner ring', e(0.45, 0.5, 0.2, 0.22)), a_('ใจกลาง', 'Heart of it', e(0.48, 0.48, 0.09, 0.1))] },
];
/** The pots of paint. Their order is part of saved games too. */
export const PAINTS = ['#8fcbe8', '#4f7fc0', '#8cc152', '#3f8a62', '#ffd24a', '#f0795a', '#f7a8c0', '#9a7fcf', '#fff3d6'];

type Rand = () => number;
/** One for this round: mostly from the newest LV reached, now and then an old friend. Returns its place in the list. */
export function pickAt(list: readonly { lv: number }[], lv: number, r: Rand) { const can = list.map((_, i) => i).filter((i) => list[i].lv <= lv), top = Math.max(...can.map((i) => list[i].lv)), l = r() < 0.6 ? can.filter((i) => list[i].lv === top) : can; return l[Math.floor(r() * l.length)]; }

// ---- what is saved with a piece, always SHAPE_N letters like a cut shape, so every kind is stored the same way
/** Carved: the figure, then how far the stone left around it reaches at RIM angles. */
export const RIM = SHAPE_N - 1;
export const packCarved = (motif: number, rim: readonly number[]): Shape => motif.toString(36) + rim.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 35).toString(36)).join('');
export const openCarved = (s: Shape) => ({ motif: parseInt(s[0], 36), rim: [...s.slice(1)].map((c) => parseInt(c, 36) / 35) });
/** Painted: the picture, then the pot used for each area. */
export const packPainted = (scene: number, cols: readonly number[]): Shape => (scene.toString(36) + cols.map((c) => c.toString(36)).join('')).padEnd(SHAPE_N, '0');
export const openPainted = (s: Shape) => { const scene = parseInt(s[0], 36); return { scene, cols: [...s.slice(1, 1 + SCENES[scene].areas.length)].map((c) => parseInt(c, 36)) }; };
/** Is this a painted picture? It always ends in more empty letters than any cut shape can, because clay never gets that thin. */
export const isPainted = (s: Shape) => /0{14}$/.test(bare(s));
/** Patterns of the god of art. Their order is part of saved games too: add new ones at the end. */
export const BLESSINGS: { name: L }[] = [{ name: ['ดาวระยิบ', 'Starlight'] }, { name: ['เถาวัลย์ทอง', 'Golden vine'] }, { name: ['เมฆมงคล', 'Lucky clouds'] }, { name: ['ดอกไม้ทอง', 'Golden blossom'] }];
/** A blessed piece carries one more letter behind its shape: which pattern it was given. */
export const bare = (s: Shape): Shape => s.slice(0, SHAPE_N);
export const blessOf = (s?: Shape): number | null => (s && s.length > SHAPE_N ? parseInt(s[SHAPE_N], 36) : null);
export const blessed = (s: Shape, n: number | null): Shape => bare(s) + (n === null ? '' : n.toString(36));
/** Does this belong to that piece of furniture, and can it be drawn? */
export function okMark(id: FurnId, v: unknown): v is Shape {
  const k = HANDMADE[id]; if (!k || typeof v !== 'string' || v.length > SHAPE_N + 1 || !isShape(bare(v)) || (v.length > SHAPE_N && !BLESSINGS[blessOf(v)!])) return false; if (k === 'clay' && !isPainted(v)) return true; if (k === 'clay' && id !== 'vase') return false; const n = parseInt(v[0], 36);
  return k === 'carve' ? n < MOTIFS.length : n < SCENES.length && openPainted(v).cols.every((c) => c < PAINTS.length);
}
