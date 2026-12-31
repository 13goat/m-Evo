import type { L } from './lang';
import type { ItemId } from './items';

/** What the double of a fairy can do for the player. */
export const JOBS = {
  farm: { name: ['ดูแลฟาร์ม', 'Tend the farm'], about: ['รดน้ำและเก็บเกี่ยวให้ การปลูกยังเป็นของคุณ', 'Waters and harvests. What to plant is still up to you'], icon: 'sprout', every: 8_000 },
  gather: { name: ['เก็บของ', 'Gather'], about: ['เก็บฝ้าย ขนนก ไม้ และหินให้ จนมีอย่างละ 20', 'Picks up cotton, feathers, wood and stone, up to 20 of each'], icon: 'bag', every: 30_000 },
  clean: { name: ['ทำความสะอาดบ้าน', 'Clean the house'], about: ['กวาดฝุ่นในบ้าน ได้เหรียญ และบางครั้งเจอของที่ทำตกไว้', 'Sweeps up dust at home for coins, and sometimes finds something lost'], icon: 'sofa', every: 12_000 },
} as const satisfies Record<string, { name: L; about: L; icon: string; /** Rest between two pieces of work, ms. */ every: number }>;
export type Job = keyof typeof JOBS;
export const JOB_IDS = Object.keys(JOBS) as Job[];
/** What a gathering double brings, and how many at a time. It stops at GATHER_MAX, so the bag never fills up by itself. */
export const GATHERS: [ItemId, number][] = [['cotton', 2], ['feather', 1], ['wood', 2], ['stone', 2]];
export const GATHER_MAX = 20;
/** Dust in the house: a new patch every so often, never more than a few. It does no harm. */
export const DUST_EVERY = 90_000, DUST_MAX = 5, DUST_COINS = 5;
/** Doubles drop by one at a time: a visit, then a pause of random length before the next one, so the work stays the player's own. */
export const VISIT = 120_000, AWAY: readonly [number, number] = [180_000, 360_000];
