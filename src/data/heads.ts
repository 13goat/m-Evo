import type { L } from './lang';

/** Whole heads: face, hair and ear in one drawing, a row each in art/v4/head.webp. `who` is the choice shown in the settings. `drop` moves a head down on the neck, in figure units. */
export const HEADS = { naru: { who: ['ผู้หญิง', 'Girl'] as L, name: ['ผมบ๊อบลอน', 'Wavy bob'] as L, row: 0, drop: 8 }, boy: { who: ['ผู้ชาย', 'Boy'] as L, name: ['ผมสั้น', 'Short hair'] as L, row: 1, drop: 6.1 } };
export type HeadId = keyof typeof HEADS;
export const HEAD_IDS = Object.keys(HEADS) as HeadId[];
