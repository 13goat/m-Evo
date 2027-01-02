import type { L } from './lang';
import type { SpotId } from './places';
import type { Recipe } from './recipes';

/** What Naru gets better at by doing it. Nothing is chosen: the work itself decides. (Pet exploring skills are in skills.ts.) */
export type CraftId = 'wood' | 'carve' | 'paint' | 'clay' | 'sew' | 'cook';
export interface Craft { name: L; /** Things it is about. */ about: L; /** The exploring place that also trains it. */ spot?: SpotId; icon: string }
export const CRAFTS: Record<CraftId, Craft> = {
  wood: { name: ['งานไม้', 'Woodwork'], about: ['เก้าอี้ โต๊ะ ชั้น รั้ว ตู้ปลา', 'Chairs, tables, shelves, fences, tanks'], spot: 'forest', icon: 'k_wood' },
  carve: { name: ['แกะสลัก', 'Carving'], about: ['ตู้จดหมาย นาฬิกา เตาผิง น้ำพุ', 'Mailbox, clock, fireplace, fountain'], spot: 'cave', icon: 'k_carve' },
  paint: { name: ['วาดรูป', 'Painting'], about: ['กรอบรูป และงานวาดลาย', 'Pictures and painted patterns'], spot: 'hill', icon: 'k_paint' },
  clay: { name: ['งานปั้น', 'Pottery'], about: ['กระถาง แจกัน ชุดกาน้ำชา โอ่ง', 'Pots, vases, tea sets, water jars'], icon: 'k_clay' },
  sew: { name: ['เย็บผ้า', 'Sewing'], about: ['ผ้า เบาะ พรม โซฟา และชุด', 'Cloth, cushions, rugs, sofas and costumes'], spot: 'meadow', icon: 'k_sew' },
  cook: { name: ['ทำอาหาร', 'Cooking'], about: ['ซุป ขนมปัง แยม พาย', 'Soup, bread, jam, pie'], spot: 'river', icon: 'k_cook' },
};
export const CRAFT_IDS = Object.keys(CRAFTS) as CraftId[];
/** The skill an exploring place trains. */
export const spotCraft = (k: SpotId) => CRAFT_IDS.find((c) => CRAFTS[c].spot === k) ?? null;

/** Points needed in all for each LV. */
export const LV_AT = [0, 8, 22, 45, 80], MAX_LV = LV_AT.length;
export const lvOf = (xp: number) => LV_AT.filter((n) => xp >= n).length;
/** Points for own work by its stars, for the first of a design, and for a trip. */
export const WORK_XP = { 1: 1, 2: 2, 3: 4 } as const, FIRST_XP = 3;
export const tripXp = (stars: 1 | 2 | 3, tier: 0 | 1 | 2) => (stars === 3 ? 2 : 1) + (stars > 1 ? tier : 0);
/** What was made before skills existed counts too, but only up to the end of LV 2. */
export const OLD_XP = LV_AT[2] - 1;
/** How much wider the perfect mark is. */
export const easeOf = (lv: number) => 1 + (lv - 1) * 0.05;
/** The fewest stars own work can end with. */
export const leastOf = (lv: number): 1 | 2 => (lv >= 3 ? 2 : 1);
/** What each LV gives, for the skill page. */
export const LV_GIFT: L[] = [
  ['ทำงานพื้นฐานได้ทุกชิ้น', 'Every basic design'],
  ['จังหวะ "เป๊ะ" กว้างขึ้น 5% และเริ่มทำงานที่ใช้หลาย Skill ได้', 'Perfect marks 5% wider, and the first designs that use several skills'],
  ['จังหวะ "เป๊ะ" กว้างขึ้น 10% และงานที่ทำเองได้อย่างน้อย 2 ดาว', 'Perfect marks 10% wider, and your own work never drops below two stars'],
  ['จังหวะ "เป๊ะ" กว้างขึ้น 15%', 'Perfect marks 15% wider'],
  ['จังหวะ "เป๊ะ" กว้างขึ้น 20%', 'Perfect marks 20% wider'],
];

const FURNITURE: Record<CraftId, string[]> = {
  wood: ['stool', 'table', 'shelf', 'window', 'planter', 'fence', 'bench', 'birdhouse', 'arch', 'swing', 'lampf', 'tank'],
  carve: ['mailbox', 'clock', 'stones', 'fountain', 'nestl', 'nestj', 'nestg', 'hearth'], paint: ['picture'], clay: ['pot', 'nestm', 'vased', 'teaset', 'jar'], cook: [],
  sew: ['cushion', 'mat', 'rug', 'garland', 'sofa', 'bed', 'carrotc', 'nestp', 'nestt', 'nestu', 'lotusl'],
};
/** The skills a recipe trains, the main one first. The first-minute things at camp and the campfire train none: anyone can make those. */
export function craftsOf(r: Recipe): CraftId[] {
  if (r.needs) return Object.keys(r.needs) as CraftId[];
  const o = r.out; if ('story' in o) return []; if ('piece' in o || ('item' in o && o.item === 'cloth')) return ['sew']; if ('item' in o) return ['cook'];
  return (Object.keys(FURNITURE) as (keyof typeof FURNITURE)[]).filter((c) => FURNITURE[c].includes(o.furn));
}
