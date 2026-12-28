import type { L } from './lang';
export type Layer = 'floor' | 'rug' | 'wall';
export interface Furn { name: L; w: number; d: number; layer: Layer; cozy: number; price: number }
/** Sizes are room cells before rotation. How each one looks is in draw/iso.ts. */
export const FURN = {
  cushion: { name: ['เบาะนั่ง', 'Cushion'], w: 1, d: 1, layer: 'floor', cozy: 2, price: 40 },
  stool: { name: ['เก้าอี้ไม้', 'Wooden chair'], w: 1, d: 1, layer: 'floor', cozy: 2, price: 45 },
  table: { name: ['โต๊ะกลาง', 'Table'], w: 2, d: 2, layer: 'floor', cozy: 3, price: 70 },
  shelf: { name: ['ชั้นหนังสือ', 'Bookshelf'], w: 2, d: 1, layer: 'floor', cozy: 4, price: 90 },
  sofa: { name: ['โซฟา', 'Sofa'], w: 2, d: 1, layer: 'floor', cozy: 5, price: 130 },
  bed: { name: ['เตียงนอน', 'Bed'], w: 2, d: 3, layer: 'floor', cozy: 6, price: 160 },
  rug: { name: ['พรมกลม', 'Round rug'], w: 3, d: 3, layer: 'rug', cozy: 4, price: 80 },
  mat: { name: ['พรมยาว', 'Long rug'], w: 3, d: 2, layer: 'rug', cozy: 3, price: 60 },
  pot: { name: ['กระถางต้นไม้', 'Potted plant'], w: 1, d: 1, layer: 'floor', cozy: 3, price: 50 },
  picture: { name: ['กรอบรูป', 'Picture'], w: 1, d: 1, layer: 'wall', cozy: 3, price: 60 },
  window: { name: ['หน้าต่าง', 'Window'], w: 2, d: 1, layer: 'wall', cozy: 4, price: 100 },
  garland: { name: ['ธงราวดอกไม้', 'Flower garland'], w: 2, d: 1, layer: 'wall', cozy: 4, price: 80 },
  lampf: { name: ['โคมใยไฟ', 'Ember lamp'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0 },
  hearth: { name: ['เตาผิง', 'Fireplace'], w: 2, d: 1, layer: 'floor', cozy: 8, price: 0 },
  planter: { name: ['แปลงผักในบ้าน', 'Indoor planter'], w: 2, d: 1, layer: 'floor', cozy: 6, price: 0 },
  carrotc: { name: ['เก้าอี้แครอท', 'Carrot chair'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0 },
  mailbox: { name: ['ตู้จดหมาย', 'Mailbox'], w: 1, d: 1, layer: 'floor', cozy: 5, price: 0 },
  clock: { name: ['นาฬิกาแมว', 'Cat clock'], w: 1, d: 1, layer: 'wall', cozy: 5, price: 0 },
  tank: { name: ['ตู้ปลา', 'Fish tank'], w: 2, d: 1, layer: 'floor', cozy: 8, price: 0 },
  lotusl: { name: ['โคมดอกบัว', 'Lotus lamp'], w: 1, d: 1, layer: 'floor', cozy: 6, price: 0 },
} as const satisfies Record<string, Furn>;
export type FurnId = keyof typeof FURN;
export const FURN_IDS = Object.keys(FURN) as FurnId[];
export const WALLS = ['#f6e3bd', '#dcebd0', '#f8d5d6', '#cfe0ee', '#e4d6ee'], FLOORS = ['#c98f56', '#a9764a', '#e0c08c', '#9fb0b8', '#b98aa0'];
