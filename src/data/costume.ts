import type { L } from './lang';
import type { Bag, ItemId } from './items';
import type { PetId } from './pets';

export const SLOTS = ['hat', 'body', 'hands', 'legs', 'feet', 'wings', 'tail'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAME: Record<Slot, L> = { hat: ['หมวก', 'Hat'], body: ['ตัว', 'Body'], hands: ['มือ', 'Hands'], legs: ['ขา', 'Legs'], feet: ['เท้า', 'Feet'], wings: ['ปีก', 'Wings'], tail: ['หาง', 'Tail'] };

export const SET_IDS = ['fox', 'slime', 'garden', 'post', 'lotus', 'potchomp', 'tapillow', 'pangem', 'axorain'] as const;
export type SetId = (typeof SET_IDS)[number];
export interface CostumeSet { name: L; perk: L; main: string; trim: string; soft: string; mat: ItemId | null; pet: PetId | null; spark: number }
/** `fox` is what Naru arrives in. Each of the others comes from a pet: evolve the pet and its set can be sewn. */
export const SETS: Record<SetId, CostumeSet> = {
  fox: { name: ['จิ้งจอก', 'Fox'], perk: ['เดินเร็วขึ้น 20%', 'Walk 20% faster'], main: '#ee8a3a', trim: '#8a4f28', soft: '#fdf1df', mat: null, pet: null, spark: 0xffb060 },
  slime: { name: ['สไลม์ไฟ', 'Ember slime'], perk: ['ส่งออเดอร์ได้ความผูกพัน +1', '+1 bond for every order'], main: '#ff9d4d', trim: '#b8405f', soft: '#fff0dc', mat: 'fiber', pet: 'slime', spark: 0xff7a30 },
  garden: { name: ['สวนแครอท', 'Carrot garden'], perk: ['เก็บเกี่ยวได้เพิ่ม +1', '+1 from every harvest'], main: '#6fae45', trim: '#f08a35', soft: '#fff6d8', mat: 'petal', pet: 'mandro', spark: 0x9fe070 },
  post: { name: ['แมวส่งของ', 'Post cat'], perk: ['เหรียญจากออเดอร์ +25%', '+25% coins from orders'], main: '#2f8f95', trim: '#e3b04b', soft: '#e4f3ee', mat: 'feather', pet: 'purr', spark: 0x8fe6e0 },
  lotus: { name: ['บัวทะเล', 'Sea lotus'], perk: ['สำรวจได้ของเพิ่ม +1 และเจอสัตว์บ่อยขึ้น', '+1 loot when exploring, and more animals'], main: '#f28aa5', trim: '#f4c04e', soft: '#fff0f3', mat: 'pearl', pet: 'loto', spark: 0xffa8c8 },
  potchomp: { name: ['หม้อดิน', 'Clay pot'], perk: ['เก็บของจากพื้นได้เพิ่ม +1', '+1 from everything you pick up'], main: '#b5604f', trim: '#e3b04b', soft: '#f6dcc0', mat: 'stone', pet: 'potchomp', spark: 0xffc890 },
  tapillow: { name: ['หมอนฝัน', 'Dream pillow'], perk: ['ได้แต้ม Skill เพิ่ม +1 ทุกครั้งที่ทำงานเองหรือสำรวจ', '+1 skill point for your own work and every trip'], main: '#a98bc4', trim: '#6f5a86', soft: '#f6ead8', mat: 'cotton', pet: 'tapillow', spark: 0xd8b8ff },
  pangem: { name: ['เกล็ดคริสตัล', 'Crystal scale'], perk: ['ขายของได้ราคาเพิ่ม 20%', 'Sell things for 20% more'], main: '#c9a32e', trim: '#6b7a2e', soft: '#f0dcb8', mat: 'shell', pet: 'pangem', spark: 0xffe070 },
  axorain: { name: ['เมฆฝน', 'Rain cloud'], perk: ['เมล็ดที่ปลูกได้น้ำทันที ไม่ต้องรด', 'Seeds you plant are watered at once'], main: '#6f95e8', trim: '#8f7ad8', soft: '#e8f0ff', mat: 'pearl', pet: 'axorain', spark: 0x9fc8ff },
};

export type PieceId = `${SetId}_${Slot}`;
export const PIECE_IDS = SET_IDS.flatMap((s) => SLOTS.map((k) => `${s}_${k}` as PieceId));
export const setOf = (p: PieceId) => p.split('_')[0] as SetId;
export const slotOf = (p: PieceId) => p.split('_')[1] as Slot;
export type Worn = Partial<Record<Slot, PieceId>>;
/** The set whose seven pieces are all being worn. */
export const fullSet = (w: Worn): SetId | null => { const h = w.hat && setOf(w.hat); return h && SLOTS.every((k) => w[k] && setOf(w[k]!) === h) ? h : null; };

const NAMES: Record<SetId, Record<Slot, L>> = {
  fox: { hat: ['หมวกหูจิ้งจอก', 'Fox-ear hat'], body: ['ชุดเอี๊ยมจิ้งจอก', 'Fox dungarees'], hands: ['ถุงมือไหมพรม', 'Knit gloves'], legs: ['ปลอกขาไหมพรม', 'Leg warmers'], feet: ['รองเท้าหนัง', 'Leather shoes'], wings: ['ปีกใบไม้ร่วง', 'Autumn wings'], tail: ['หางจิ้งจอก', 'Fox tail'] },
  slime: { hat: ['ฮู้ดหัวสไลม์', 'Slime hood'], body: ['เสื้อเยลลี่', 'Jelly tunic'], hands: ['ถุงมือสไลม์', 'Slime mitts'], legs: ['กางเกงไฟ', 'Ember trousers'], feet: ['รองเท้าเด้งดึ๋ง', 'Bouncy boots'], wings: ['ปีกค้างคาวน้อย', 'Little bat wings'], tail: ['หางหยดน้ำ', 'Droplet tail'] },
  garden: { hat: ['หมวกยอดแครอท', 'Carrot-top hat'], body: ['ชุดคนสวน', 'Gardener smock'], hands: ['ถุงมือทำสวน', 'Garden gloves'], legs: ['กางเกงลายใบไม้', 'Leafy trousers'], feet: ['บูตลุยโคลน', 'Mud boots'], wings: ['ปีกใบไม้', 'Leaf wings'], tail: ['หางเถาวัลย์', 'Vine tail'] },
  post: { hat: ['ฮู้ดหูแมว', 'Cat-ear hood'], body: ['ผ้าคลุมบุรุษไปรษณีย์', 'Courier cape'], hands: ['ถุงมือนักส่ง', 'Courier gloves'], legs: ['กางเกงเดินทาง', 'Travel trousers'], feet: ['บูตนักเดินทาง', 'Travel boots'], wings: ['ปีกขนนก', 'Feather wings'], tail: ['หางแมวลาย', 'Striped tail'] },
  lotus: { hat: ['หมวกดอกบัว', 'Lotus cap'], body: ['ชุดระบายคลื่น', 'Wave dress'], hands: ['ปลอกแขนมุก', 'Pearl cuffs'], legs: ['ถุงน่องลายคลื่น', 'Wave stockings'], feet: ['รองเท้าเปลือกหอย', 'Shell slippers'], wings: ['ปีกกลีบบัว', 'Petal wings'], tail: ['หางหนวดปลาหมึก', 'Tentacle tail'] },
  potchomp: { hat: ['หมวกไหดิน', 'Clay jar hat'], body: ['เสื้อช่างปั้น', 'Potter top'], hands: ['ถุงมือช่างปั้น', 'Potter gloves'], legs: ['กางเกงช่างปั้น', 'Potter trousers'], feet: ['รองเท้าดินเผา', 'Clay shoes'], wings: ['ปีกดินเผา', 'Clay wings'], tail: ['หางดินเผา', 'Clay tail'] },
  tapillow: { hat: ['ฮู้ดสมเสร็จ', 'Tapir hood'], body: ['เสื้อจันทร์เสี้ยว', 'Crescent top'], hands: ['ถุงมือนุ่มนิ่ม', 'Soft mitts'], legs: ['กางเกงนอน', 'Sleepy trousers'], feet: ['รองเท้าใส่นอน', 'Bedtime shoes'], wings: ['ปีกหมอน', 'Pillow wings'], tail: ['หางสมเสร็จ', 'Tapir tail'] },
  pangem: { hat: ['ฮู้ดเกล็ดคริสตัล', 'Crystal-scale hood'], body: ['เสื้อนักขุด', 'Digger top'], hands: ['ถุงมือเล็บทอง', 'Golden claw gloves'], legs: ['กางเกงนักขุด', 'Digger trousers'], feet: ['บูตประดับเพชร', 'Gem boots'], wings: ['ปีกคริสตัล', 'Crystal wings'], tail: ['หางลิ่น', 'Pangolin tail'] },
  axorain: { hat: ['ฮู้ดเมฆฝน', 'Rain-cloud hood'], body: ['เสื้อหยดฝน', 'Raindrop top'], hands: ['ถุงมือกันฝน', 'Rain gloves'], legs: ['กางเกงหยดฝน', 'Raindrop trousers'], feet: ['บูตลุยฝน', 'Rain boots'], wings: ['ปีกครีบน้ำ', 'Water-fin wings'], tail: ['หางครีบน้ำ', 'Water-fin tail'] },
};
export const pieceName = (p: PieceId): L => NAMES[setOf(p)][slotOf(p)];

const COST: Record<Slot, [cloth: number, mat: number]> = { hat: [1, 2], body: [2, 2], hands: [1, 1], legs: [2, 1], feet: [1, 1], wings: [2, 3], tail: [1, 2] };
export function pieceCost(p: PieceId): Bag {
  const m = SETS[setOf(p)].mat; if (!m) return {};
  if (p === 'slime_hat') return { cotton: 2, fiber: 1 }; // the first thing a new player sews
  const [cloth, n] = COST[slotOf(p)]; return { cloth, [m]: n };
}
export const piecePrice = (p: PieceId) => ({ hat: 150, body: 180, hands: 80, legs: 120, feet: 90, wings: 220, tail: 130 })[slotOf(p)];

export type Dye = 'own' | 'rose' | 'cream' | 'olive' | 'navy' | 'flame';
export const DYES: Record<Dye, { c: string; name: L }> = {
  own: { c: '#ffffff', name: ['สีเดิม', 'Original'] }, rose: { c: '#f590ab', name: ['ชมพูกุหลาบ', 'Rose'] }, cream: { c: '#f0d9b2', name: ['ครีม', 'Cream'] },
  olive: { c: '#9ab35c', name: ['เขียวมะกอก', 'Olive'] }, navy: { c: '#5470b8', name: ['น้ำเงินเข้ม', 'Navy'] }, flame: { c: '#ff6430', name: ['ลายเปลวไฟ', 'Flame'] },
};
export type BedDye = 'rose' | 'cream' | 'olive' | 'navy';
export const BED_DYES: BedDye[] = ['rose', 'cream', 'olive', 'navy'];
