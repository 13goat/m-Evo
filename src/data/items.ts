import type { L } from './lang';

export interface Item { name: L; cat: 'mat' | 'crop' | 'food' | 'gem' | 'rare'; sell: number; from: L }
const F = ['ปลูกที่ฟาร์ม', 'Grow it on the farm'] as const;
const HARD = ['สำรวจที่ระดับยาก', 'Explore on hard'] as const, EXPERT = ['สำรวจที่ระดับยากมาก', 'Explore on expert'] as const;
const COOK = ['ทำที่โต๊ะคราฟต์', 'Make it at the workbench'] as const;

export const ITEMS = {
  cotton: { name: ['ฝ้าย', 'Cotton'], cat: 'mat', sell: 3, from: ['เก็บที่แคมป์ หรือปลูกที่ฟาร์ม', 'Pick at camp or grow on the farm'] },
  feather: { name: ['ขนนก', 'Feather'], cat: 'mat', sell: 5, from: ['เก็บที่แคมป์ ทุ่งดอกไม้ หรือของขวัญจากแมวส่งของ', 'Camp, the flower meadow, or a gift from Purrpost'] },
  fiber: { name: ['ใยไฟ', 'Ember fiber'], cat: 'mat', sell: 7, from: ['ของขวัญจาก Ember Slime ที่แคมป์', 'A gift from Ember Slime at camp'] },
  petal: { name: ['กลีบดอกไม้', 'Petal'], cat: 'mat', sell: 4, from: ['ทุ่งดอกไม้ หรือของขวัญจากแครอทน้อย', 'The flower meadow, or a gift from Mandro'] },
  wood: { name: ['ไม้', 'Wood'], cat: 'mat', sell: 4, from: ['เก็บกิ่งไม้ที่ฟาร์ม หรือป่าเห็ด', 'Branches on the farm, or the mushroom forest'] },
  stone: { name: ['หิน', 'Stone'], cat: 'mat', sell: 4, from: ['เก็บที่ฟาร์ม หรือถ้ำคริสตัล', 'On the farm, or the crystal cave'] },
  mushroom: { name: ['เห็ด', 'Mushroom'], cat: 'mat', sell: 6, from: ['ป่าเห็ด', 'The mushroom forest'] },
  shell: { name: ['เปลือกหอย', 'Shell'], cat: 'mat', sell: 6, from: ['ลำธารใส', 'The clear river'] },
  fish: { name: ['ปลา', 'Fish'], cat: 'mat', sell: 9, from: ['ลำธารใส', 'The clear river'] },
  pearl: { name: ['ไข่มุก', 'Pearl'], cat: 'mat', sell: 16, from: ['ลำธารใส หรือของขวัญจาก Lotopus', 'The clear river, or a gift from Lotopus'] },
  cloth: { name: ['ผ้า', 'Cloth'], cat: 'mat', sell: 11, from: COOK },
  carrot: { name: ['แครอท', 'Carrot'], cat: 'crop', sell: 5, from: F },
  wheat: { name: ['ข้าวสาลี', 'Wheat'], cat: 'crop', sell: 6, from: F },
  berry: { name: ['สตรอว์เบอร์รี', 'Strawberry'], cat: 'crop', sell: 9, from: F },
  pumpkin: { name: ['ฟักทอง', 'Pumpkin'], cat: 'crop', sell: 20, from: F },
  moon: { name: ['ดอกจันทร์', 'Moonflower'], cat: 'crop', sell: 30, from: F },
  soup: { name: ['ซุปแครอท', 'Carrot soup'], cat: 'food', sell: 18, from: COOK },
  bread: { name: ['ขนมปัง', 'Bread'], cat: 'food', sell: 24, from: COOK },
  jam: { name: ['แยมสตรอว์เบอร์รี', 'Berry jam'], cat: 'food', sell: 32, from: COOK },
  stew: { name: ['สตูว์เห็ด', 'Mushroom stew'], cat: 'food', sell: 30, from: COOK },
  grill: { name: ['ปลาย่าง', 'Grilled fish'], cat: 'food', sell: 26, from: COOK },
  pie: { name: ['พายฟักทอง', 'Pumpkin pie'], cat: 'food', sell: 62, from: COOK },
  nectar: { name: ['น้ำหวานสีทอง', 'Golden nectar'], cat: 'rare', sell: 40, from: HARD }, glowcap: { name: ['เห็ดเรืองแสง', 'Glowcap'], cat: 'rare', sell: 40, from: HARD }, opal: { name: ['เปลือกหอยสีรุ้ง', 'Opal shell'], cat: 'rare', sell: 40, from: HARD }, starstone: { name: ['คริสตัลดวงดาว', 'Star crystal'], cat: 'rare', sell: 40, from: HARD }, stardust: { name: ['ละอองดาว', 'Stardust'], cat: 'rare', sell: 40, from: HARD },
  rainbow: { name: ['ดอกไม้สายรุ้ง', 'Rainbow bloom'], cat: 'rare', sell: 100, from: EXPERT }, amber: { name: ['อำพันโบราณ', 'Ancient amber'], cat: 'rare', sell: 100, from: EXPERT }, blackpearl: { name: ['ไข่มุกดำ', 'Black pearl'], cat: 'rare', sell: 100, from: EXPERT }, heartgem: { name: ['หัวใจแห่งถ้ำ', 'Heart of the cave'], cat: 'rare', sell: 100, from: EXPERT }, moonpiece: { name: ['เสี้ยวพระจันทร์', 'Moon sliver'], cat: 'rare', sell: 100, from: EXPERT },
  shard: { name: ['Shard', 'Shard'], cat: 'gem', sell: 0, from: ['ได้จากออเดอร์ และได้ 3 ดาวตอนสำรวจ', 'From orders, and from 3-star explorations'] },
} as const satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export type Bag = Partial<Record<ItemId, number>>;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
/** Only found on the harder exploring levels. Pets love them. */
export const RARE_IDS = ITEM_IDS.filter((i) => ITEMS[i].cat === 'rare');

export interface Crop { item: ItemId; secs: number; n: number; price: number; packet: number }
/** `price` is paid per planting. `packet` unlocks the crop once, at the market; 0 = known from the start and always free. */
export const CROPS = {
  carrot: { item: 'carrot', secs: 25, n: 2, price: 0, packet: 0 },
  cotton: { item: 'cotton', secs: 35, n: 3, price: 0, packet: 0 },
  wheat: { item: 'wheat', secs: 60, n: 3, price: 2, packet: 40 },
  berry: { item: 'berry', secs: 120, n: 3, price: 4, packet: 90 },
  pumpkin: { item: 'pumpkin', secs: 240, n: 2, price: 8, packet: 160 },
  moon: { item: 'moon', secs: 420, n: 2, price: 12, packet: 260 },
} as const satisfies Record<string, Crop>;
export type CropId = keyof typeof CROPS;
/** Crops whose ripe picture uses painted art. */
export const PAINTED_CROP: Record<string, boolean> = { carrot: true };
export const CROP_IDS = Object.keys(CROPS) as CropId[];
/** Watering once takes this share off the time that is left. Skipping it costs nothing: crops never wither. */
export const WATER_CUT = 0.35;
