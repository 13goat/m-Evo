import type { CraftId } from './crafts';
import type { L } from './lang';
/** The workshop: a second room next to the home. Along its two walls stands one bench for each skill, and the rest of the floor is for showing finished work. */
export const WORK_N = 9;
/** Woodwork LV that opens it. */
export const WORK_LV = 2;
/** x, y = corner cell. r 0 stands at the right wall, r 3 at the left one; both face the room. Each is two cells wide and one deep. */
export interface Bench { craft: CraftId; name: L; x: number; y: number; r: 0 | 3 }
export const BENCHES: Bench[] = [
  { craft: 'wood', name: ['โต๊ะช่างไม้', 'Woodworking bench'], x: 1, y: 0, r: 0 }, { craft: 'carve', name: ['โต๊ะแกะสลัก', 'Carving bench'], x: 4, y: 0, r: 0 }, { craft: 'paint', name: ['มุมวาดรูป', 'Painting corner'], x: 7, y: 0, r: 0 },
  { craft: 'clay', name: ['แป้นปั้นดิน', 'Potter\'s wheel'], x: 0, y: 1, r: 3 }, { craft: 'sew', name: ['โต๊ะเย็บผ้า', 'Sewing table'], x: 0, y: 4, r: 3 }, { craft: 'cook', name: ['เตาทำอาหาร', 'Kitchen stove'], x: 0, y: 7, r: 3 },
];
export const benchSize = (b: Bench) => (b.r ? { w: 1, d: 2 } : { w: 2, d: 1 });
