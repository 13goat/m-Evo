import type { L } from './lang';
import type { PetId } from './pets';
/** `top` is a small thing: it stands on a table, or on the floor where nothing else is. */
export type Layer = 'floor' | 'rug' | 'wall' | 'top';
/** Where it may stand: indoors unless it says `out` (only in the yard), `work` (only in the workshop) or `any`. */
export type Where = 'out' | 'any' | 'work';
export interface Furn { name: L; w: number; d: number; layer: Layer; cozy: number; price: number; place?: Where }
/** Sizes are room cells before rotation. How each one looks is in draw/iso.ts. */
export const FURN = {
  cushion: { name: ['เบาะนั่ง', 'Cushion'], w: 1, d: 1, layer: 'floor', cozy: 2, price: 40 },
  stool: { name: ['เก้าอี้ไม้', 'Wooden chair'], w: 1, d: 1, layer: 'floor', cozy: 2, price: 45, place: 'any' },
  table: { name: ['โต๊ะกลาง', 'Table'], w: 2, d: 2, layer: 'floor', cozy: 3, price: 70, place: 'any' },
  shelf: { name: ['ชั้นหนังสือ', 'Bookshelf'], w: 2, d: 1, layer: 'floor', cozy: 4, price: 90 },
  sofa: { name: ['โซฟา', 'Sofa'], w: 2, d: 1, layer: 'floor', cozy: 5, price: 130 },
  bed: { name: ['เตียงนอน', 'Bed'], w: 2, d: 3, layer: 'floor', cozy: 6, price: 160 },
  rug: { name: ['พรมกลม', 'Round rug'], w: 3, d: 3, layer: 'rug', cozy: 4, price: 80 },
  mat: { name: ['พรมยาว', 'Long rug'], w: 3, d: 2, layer: 'rug', cozy: 3, price: 60 },
  pot: { name: ['กระถางต้นไม้', 'Potted plant'], w: 1, d: 1, layer: 'floor', cozy: 3, price: 50, place: 'any' },
  picture: { name: ['กรอบรูป', 'Picture'], w: 1, d: 1, layer: 'wall', cozy: 3, price: 60 },
  window: { name: ['หน้าต่าง', 'Window'], w: 2, d: 1, layer: 'wall', cozy: 4, price: 100 },
  garland: { name: ['ธงราวดอกไม้', 'Flower garland'], w: 2, d: 1, layer: 'wall', cozy: 4, price: 80 },
  lampf: { name: ['โคมใยไฟ', 'Ember lamp'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0, place: 'any' },
  hearth: { name: ['เตาผิง', 'Fireplace'], w: 2, d: 1, layer: 'floor', cozy: 8, price: 0 },
  planter: { name: ['กระบะผัก', 'Vegetable box'], w: 2, d: 1, layer: 'floor', cozy: 6, price: 0, place: 'out' },
  carrotc: { name: ['เก้าอี้แครอท', 'Carrot chair'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0 },
  mailbox: { name: ['ตู้จดหมาย', 'Mailbox'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0, place: 'out' },
  clock: { name: ['นาฬิกาแมว', 'Cat clock'], w: 1, d: 1, layer: 'wall', cozy: 5, price: 0 },
  tank: { name: ['ตู้ปลา', 'Fish tank'], w: 2, d: 1, layer: 'floor', cozy: 8, price: 0 },
  lotusl: { name: ['โคมดอกบัว', 'Lotus lamp'], w: 1, d: 1, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  stones: { name: ['แผ่นหินทางเดิน', 'Stepping stones'], w: 2, d: 1, layer: 'rug', cozy: 2, price: 35, place: 'out' },
  fence: { name: ['รั้วไม้', 'Wooden fence'], w: 2, d: 1, layer: 'floor', cozy: 2, price: 40, place: 'out' },
  bench: { name: ['ม้านั่งสวน', 'Garden bench'], w: 2, d: 1, layer: 'floor', cozy: 4, price: 80, place: 'out' },
  campfire: { name: ['กองไฟ', 'Campfire'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0, place: 'out' },
  birdhouse: { name: ['บ้านนก', 'Birdhouse'], w: 1, d: 1, layer: 'floor', cozy: 4, price: 0, place: 'out' },
  arch: { name: ['ซุ้มดอกไม้', 'Flower arch'], w: 2, d: 1, layer: 'floor', cozy: 6, price: 0, place: 'out' },
  swing: { name: ['ชิงช้าสวน', 'Garden swing'], w: 2, d: 1, layer: 'floor', cozy: 7, price: 0, place: 'out' },
  fountain: { name: ['น้ำพุ', 'Fountain'], w: 2, d: 2, layer: 'floor', cozy: 9, price: 0, place: 'out' },
  // where each pet sleeps
  nestm: { name: ['ชามดินอุ่นของ Mandro', 'Mandro\'s earth bowl'], w: 2, d: 2, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  nestp: { name: ['กล่องนอนของ Purrpost', 'Purrpost\'s parcel bed'], w: 2, d: 2, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  nestl: { name: ['อ่างบัวของ Lotopus', 'Lotopus\'s lily basin'], w: 2, d: 2, layer: 'floor', cozy: 7, price: 0, place: 'any' },
  nestj: { name: ['รังเตาเผาของ Potchomp', 'Potchomp\'s kiln nest'], w: 2, d: 2, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  nestt: { name: ['เบาะฝันดีของ Tapillow', 'Tapillow\'s dream cushion'], w: 2, d: 2, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  nestg: { name: ['โพรงคริสตัลของ Pangem', 'Pangem\'s crystal hollow'], w: 2, d: 2, layer: 'floor', cozy: 7, price: 0, place: 'any' },
  nestu: { name: ['ร่มรองฝนของ Axorain', 'Axorain\'s rain umbrella'], w: 2, d: 2, layer: 'floor', cozy: 7, price: 0, place: 'any' },
  // from the potter's wheel
  vased: { name: ['แจกันตกแต่ง', 'Glazed vase'], w: 1, d: 1, layer: 'top', cozy: 4, price: 0, place: 'any' },
  teaset: { name: ['ชุดกาน้ำชา', 'Tea set'], w: 1, d: 1, layer: 'top', cozy: 6, price: 0, place: 'any' },
  jar: { name: ['โอ่งดิน', 'Water jar'], w: 1, d: 1, layer: 'floor', cozy: 6, price: 0, place: 'any' },
  // designs that take several skills: never sold, only made
  vase: { name: ['แจกันวาดลาย', 'Painted vase'], w: 1, d: 1, layer: 'floor', cozy: 6, price: 0 },
  shelfc: { name: ['ชั้นหนังสือแกะลาย', 'Carved bookshelf'], w: 2, d: 1, layer: 'floor', cozy: 8, price: 0 },
  altar: { name: ['แท่นแห่งศิลปะ', 'Altar of art'], w: 2, d: 2, layer: 'floor', cozy: 12, price: 0, place: 'work' },
  screen: { name: ['ฉากกั้นห้องวาดลาย', 'Painted screen'], w: 2, d: 1, layer: 'floor', cozy: 9, price: 0 },
} as const satisfies Record<string, Furn>;
export type FurnId = keyof typeof FURN;
/** Whose bed is which, and how far in front of its middle the pet sits, small and evolved. Ember Slime has the big bed at camp. */
export const NEST: Partial<Record<PetId, { id: FurnId; seat: [number, number] }>> = { mandro: { id: 'nestm', seat: [11, 20] }, purr: { id: 'nestp', seat: [15, 17] }, loto: { id: 'nestl', seat: [15, 17] },
  potchomp: { id: 'nestj', seat: [12, 13] }, tapillow: { id: 'nestt', seat: [13, 14] }, pangem: { id: 'nestg', seat: [12, 13] }, axorain: { id: 'nestu', seat: [11, 12] } };
/** What small things may stand on, and how high it is in cells. */
export const SURFACE: Partial<Record<FurnId, number>> = { table: 0.73 };
export const FURN_IDS = Object.keys(FURN) as FurnId[];
export type Spot = 'home' | 'yard' | 'work';
/** May it be put down here? */
export const goes = (id: FurnId, at: Spot) => { const p = (FURN[id] as Furn).place; return p === 'any' || (at === 'yard' ? p === 'out' : at === 'work' ? p !== 'out' : !p); };
export const WALLS = ['#f6e3bd', '#dcebd0', '#f8d5d6', '#cfe0ee', '#e4d6ee'], FLOORS = ['#c98f56', '#a9764a', '#e0c08c', '#9fb0b8', '#b98aa0'];
