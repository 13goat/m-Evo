import type { L } from './lang';
import type { FurnId } from './furniture';

/** Shapes for the potter's wheel. A wheel turns, so one side is enough: how far the clay reaches from the middle, from the rim down to the foot. 1 is the uncut block. */
export interface Form { name: L; /** Pottery LV it starts to turn up at. */ lv: number; r: readonly number[] }
export type Ware = 'pot' | 'vase' | 'bowl' | 'tea' | 'jar';
/** Higher LV: the hand gets help, and the shapes get stranger. */
export const FORMS: Record<Ware, Form[]> = {
  pot: [
    { name: ['ทรงกระถาง', 'Flowerpot'], lv: 1, r: [0.86, 0.84, 0.78, 0.71, 0.64, 0.58] }, { name: ['ทรงกลม', 'Round'], lv: 1, r: [0.68, 0.8, 0.88, 0.88, 0.78, 0.62] }, { name: ['ทรงระฆัง', 'Bell'], lv: 1, r: [0.64, 0.62, 0.64, 0.7, 0.79, 0.86] },
    { name: ['ทรงเอวคอด', 'Hourglass'], lv: 2, r: [0.86, 0.72, 0.55, 0.52, 0.68, 0.84] }, { name: ['ทรงโอ่ง', 'Water jar'], lv: 2, r: [0.62, 0.86, 0.9, 0.78, 0.6, 0.48] },
    { name: ['ทรงน้ำเต้า', 'Gourd'], lv: 3, r: [0.64, 0.76, 0.7, 0.48, 0.72, 0.9, 0.84, 0.62] }, { name: ['ทรงถ้วยมีขา', 'Goblet'], lv: 3, r: [0.86, 0.9, 0.82, 0.6, 0.4, 0.42, 0.62, 0.7] },
    { name: ['ทรงลูกข่าง', 'Spinning top'], lv: 4, r: [0.72, 0.54, 0.84, 0.94, 0.66, 0.42, 0.56] }, { name: ['ทรงหอสามชั้น', 'Three tiers'], lv: 4, r: [0.62, 0.7, 0.46, 0.76, 0.52, 0.88, 0.8] },
    { name: ['ทรงคลื่น', 'Waves'], lv: 5, r: [0.84, 0.52, 0.84, 0.5, 0.86, 0.5, 0.86, 0.6] }, { name: ['ทรงเห็ด', 'Mushroom'], lv: 5, r: [0.78, 0.94, 0.9, 0.5, 0.4, 0.44, 0.62, 0.74] },
  ],
  vase: [
    { name: ['ทรงแจกัน', 'Vase'], lv: 1, r: [0.42, 0.4, 0.66, 0.86, 0.88, 0.74, 0.58] }, { name: ['ทรงขวดคอยาว', 'Long neck'], lv: 2, r: [0.4, 0.36, 0.36, 0.5, 0.78, 0.88, 0.76, 0.58] }, { name: ['ทรงดอกทิวลิป', 'Tulip'], lv: 2, r: [0.76, 0.64, 0.6, 0.7, 0.76, 0.66, 0.5] },
    { name: ['ทรงน้ำเต้า', 'Gourd'], lv: 3, r: [0.4, 0.56, 0.6, 0.42, 0.68, 0.9, 0.84, 0.58] }, { name: ['ทรงถ้วยรางวัล', 'Trophy'], lv: 3, r: [0.7, 0.82, 0.84, 0.68, 0.42, 0.38, 0.54, 0.66] },
    { name: ['ทรงหอสามชั้น', 'Three tiers'], lv: 4, r: [0.4, 0.54, 0.38, 0.68, 0.5, 0.86, 0.74] }, { name: ['ทรงลูกข่าง', 'Spinning top'], lv: 4, r: [0.5, 0.38, 0.7, 0.94, 0.7, 0.42, 0.6] },
    { name: ['ทรงคลื่น', 'Waves'], lv: 5, r: [0.6, 0.38, 0.72, 0.42, 0.82, 0.48, 0.86, 0.58] }, { name: ['ทรงนาฬิกาทราย', 'Sandglass'], lv: 5, r: [0.82, 0.88, 0.66, 0.36, 0.36, 0.66, 0.9, 0.78] },
  ],
  tea: [
    { name: ['กาทรงกลม', 'Round pot'], lv: 1, r: [0.5, 0.74, 0.88, 0.88, 0.76, 0.56] }, { name: ['กาทรงแป้น', 'Squat pot'], lv: 1, r: [0.56, 0.68, 0.84, 0.92, 0.88, 0.7] }, { name: ['กาทรงลูกแพร์', 'Pear pot'], lv: 2, r: [0.46, 0.52, 0.64, 0.82, 0.9, 0.7] },
    { name: ['กาทรงระฆัง', 'Bell pot'], lv: 3, r: [0.5, 0.6, 0.62, 0.7, 0.84, 0.92] }, { name: ['กาทรงฟักทองซ้อน', 'Stacked pumpkin pot'], lv: 4, r: [0.5, 0.78, 0.64, 0.56, 0.9, 0.86, 0.6] }, { name: ['กาทรงคลื่น', 'Wavy pot'], lv: 5, r: [0.54, 0.8, 0.56, 0.88, 0.58, 0.9, 0.62] },
  ],
  jar: [
    { name: ['โอ่งทรงไทย', 'Classic jar'], lv: 1, r: [0.62, 0.6, 0.82, 0.9, 0.86, 0.72, 0.54] }, { name: ['โอ่งทรงไข่', 'Egg jar'], lv: 1, r: [0.6, 0.78, 0.88, 0.9, 0.82, 0.68, 0.52] }, { name: ['โอ่งไหล่กว้าง', 'Broad shoulders'], lv: 2, r: [0.56, 0.86, 0.94, 0.84, 0.68, 0.54, 0.46] },
    { name: ['โอ่งก้นป่อง', 'Heavy bottom'], lv: 3, r: [0.58, 0.54, 0.6, 0.76, 0.92, 0.94, 0.74] }, { name: ['โอ่งสองชั้น', 'Double jar'], lv: 4, r: [0.6, 0.8, 0.78, 0.52, 0.84, 0.92, 0.66] }, { name: ['โอ่งคลื่นน้ำ', 'Wave jar'], lv: 5, r: [0.66, 0.88, 0.62, 0.92, 0.6, 0.86, 0.56] },
  ],
  bowl: [{ name: ['ทรงชามก้นมน', 'Round bowl'], lv: 1, r: [0.94, 0.93, 0.88, 0.78, 0.64, 0.5] }, { name: ['ทรงชามมีขอบ', 'Rimmed bowl'], lv: 2, r: [0.94, 0.8, 0.88, 0.84, 0.7, 0.52] }, { name: ['ทรงชามมีเชิง', 'Footed bowl'], lv: 3, r: [0.92, 0.9, 0.8, 0.6, 0.48, 0.66] }, { name: ['ทรงชามสองชั้น', 'Double bowl'], lv: 4, r: [0.94, 0.86, 0.62, 0.82, 0.8, 0.54] }, { name: ['ทรงชามคลื่น', 'Wavy bowl'], lv: 5, r: [0.94, 0.68, 0.9, 0.62, 0.82, 0.5] }],
};
/** What each piece made on the wheel is. */
export const WARE: Partial<Record<FurnId, Ware>> = { pot: 'pot', vase: 'vase', nestm: 'bowl', vased: 'vase', teaset: 'tea', jar: 'jar' };

/** Value between the points of a curve, `t` from 0 to 1, without corners. */
export function along(l: readonly number[], t: number) { const p = Math.max(0, Math.min(1, t)) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)), f = p - i, b = l[i], c = l[i + 1], m = (c - (l[i - 1] ?? b)) / 2, n = ((l[i + 2] ?? c) - b) / 2; return b + f * (m + f * (3 * (c - b) - 2 * m - n + f * (2 * (b - c) + m + n))); }
/** The forms that may turn up at this LV. */
export const formsAt = (w: Ware, lv: number) => FORMS[w].filter((f) => f.lv <= lv);
/** One for this round: mostly from the newest LV reached, now and then an old friend. */
export function pickForm(w: Ware, lv: number, r: () => number): Form { const all = formsAt(w, lv), top = Math.max(...all.map((f) => f.lv)), l = r() < 0.65 ? all.filter((f) => f.lv === top) : all; return l[Math.floor(r() * l.length)]; }

/** A cut shape as it is saved: SHAPE_N letters, each 0 to 35 in base 36. */
export type Shape = string;
export const SHAPE_N = 20;
export const isShape = (v: unknown): v is Shape => typeof v === 'string' && v.length === SHAPE_N && /^[0-9a-z]+$/.test(v);
export const packShape = (at: (t: number) => number): Shape => Array.from({ length: SHAPE_N }, (_, i) => Math.round(Math.max(0, Math.min(1, at(i / (SHAPE_N - 1)))) * 35).toString(36)).join('');
export const openShape = (s: Shape) => [...s].map((c) => parseInt(c, 36) / 35);
