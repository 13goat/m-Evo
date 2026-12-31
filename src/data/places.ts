import type { L } from './lang';
import type { ItemId } from './items';
import type { Weather } from './weather';

export type Zone = 'camp' | 'farm' | 'home' | 'market' | 'workshop';
export type SpotId = 'meadow' | 'forest' | 'river' | 'cave' | 'hill';
/** Anywhere Naru can walk. */
export type Place = Zone | SpotId;
export type SpotGame = 'basket' | 'pop' | 'fish' | 'match' | 'echo';
/** Position on the map picture, in percent. `at` = orders delivered before it opens. */
export const ZONES: Record<Zone, { name: L; at: number; map: [number, number] }> = {
  camp: { name: ['แคมป์', 'Camp'], at: 0, map: [18, 45] }, farm: { name: ['ฟาร์ม', 'Farm'], at: 0, map: [14, 78] },
  home: { name: ['ในบ้าน', 'Home'], at: 1, map: [19, 17] }, market: { name: ['ตลาด', 'Market'], at: 4, map: [51, 78] },
  workshop: { name: ['Workshop', 'Workshop'], at: 1, map: [31, 27] }, // also needs woodwork, see workshop.ts
};
export interface Spot { name: L; about: L; at: number; map: [number, number]; game: SpotGame; loot: [ItemId, number][]; critters: CritterId[]; /** Only met here while this weather lasts. */ rare: [Weather, CritterId][]; /** Found on hard and on expert. */ finds: [ItemId, ItemId]; trap: string }
export const SPOTS: Record<SpotId, Spot> = {
  meadow: { name: ['ทุ่งดอกไม้', 'Flower meadow'], about: ['ถือตะกร้ารับกลีบดอกไม้', 'Catch falling petals'], at: 3, map: [45, 24], game: 'basket', loot: [['petal', 3], ['feather', 1], ['cotton', 2]], critters: ['butterfly', 'ladybug', 'bunny'], rare: [['sun', 'sunchick'], ['wind', 'dandelion']], finds: ['nectar', 'rainbow'], trap: 'bee' },
  forest: { name: ['ป่าเห็ด', 'Mushroom forest'], about: ['แตะเห็ดที่โผล่มา', 'Tap mushrooms as they pop up'], at: 3, map: [58, 50], game: 'pop', loot: [['wood', 3], ['mushroom', 2]], critters: ['beetle', 'squirrel', 'owl'], rare: [['rain', 'mushling'], ['mist', 'wisp']], finds: ['glowcap', 'amber'], trap: 'spiky' },
  river: { name: ['ลำธารใส', 'Clear river'], about: ['ตกปลา คุมทุ่นให้ตรงตัวปลา', 'Keep the float on the fish'], at: 6, map: [76, 80], game: 'fish', loot: [['fish', 2], ['shell', 2], ['pearl', 1]], critters: ['frog', 'duck', 'turtle'], rare: [['rain', 'droplet'], ['mist', 'otter']], finds: ['opal', 'blackpearl'], trap: 'urchin' },
  cave: { name: ['ถ้ำคริสตัล', 'Crystal cave'], about: ['จับคู่คริสตัลที่เหมือนกัน', 'Match pairs of crystals'], at: 10, map: [88, 51], game: 'match', loot: [['stone', 3], ['shard', 1]], critters: ['bat', 'snail', 'mole'], rare: [['sun', 'gecko'], ['wind', 'windcat']], finds: ['starstone', 'heartgem'], trap: 'spider' },
  hill: { name: ['เนินแสงจันทร์', 'Moonlit hill'], about: ['จำลำดับดอกไม้ที่เรืองแสง', 'Remember how the flowers glow'], at: 13, map: [87, 17], game: 'echo', loot: [['petal', 2], ['pearl', 1], ['shard', 1]], critters: ['firefly', 'hedgehog', 'starfox'], rare: [['wind', 'cloudlamb'], ['rain', 'zapmouse']], finds: ['stardust', 'moonpiece'], trap: 'redbud' },
};
export const SPOT_IDS = Object.keys(SPOTS) as SpotId[];
export const isSpot = (p: Place): p is SpotId => p in SPOTS;
/** The quiet spirit that lives in each spot. `icon` floats over its head and stands for its mini-game; `fx` is its trail, by cell of the effects sheet. */
export const FAIRIES: Record<SpotId, { name: L; row: number; icon: string; fx: number; h: number }> = {
  meadow: { name: ['ภูติดอกไม้', 'Flower fairy'], row: 0, icon: 'petal', fx: 0, h: 90 }, river: { name: ['ภูติลำธาร', 'River fairy'], row: 1, icon: 'fish', fx: 1, h: 90 },
  cave: { name: ['ภูตินักขุด', 'Miner fairy'], row: 2, icon: 'shard', fx: 2, h: 92 }, hill: { name: ['ภูติแสงจันทร์', 'Moon fairy'], row: 3, icon: 'pearl', fx: 3, h: 104 }, forest: { name: ['ภูติเห็ด', 'Mushroom fairy'], row: 4, icon: 'mushroom', fx: 4, h: 94 },
};

export type CritterId = 'butterfly' | 'ladybug' | 'bunny' | 'beetle' | 'squirrel' | 'owl' | 'frog' | 'duck' | 'turtle' | 'bat' | 'snail' | 'mole' | 'firefly' | 'hedgehog' | 'starfox' | 'sunchick' | 'dandelion' | 'mushling' | 'wisp' | 'droplet' | 'otter' | 'gecko' | 'windcat' | 'cloudlamb' | 'zapmouse';
export const CRITTERS: Record<CritterId, L> = {
  butterfly: ['ผีเสื้อกลีบบาง', 'Petal butterfly'], ladybug: ['เต่าทองแก้มแดง', 'Rosy ladybug'], bunny: ['กระต่ายปุยฝ้าย', 'Cotton bunny'],
  beetle: ['ด้วงเขากิ่ง', 'Twig beetle'], squirrel: ['กระรอกแก้มตุ่ย', 'Chubby squirrel'], owl: ['นกฮูกง่วงนอน', 'Sleepy owl'],
  frog: ['กบใบบัว', 'Lilypad frog'], duck: ['เป็ดหมวกใบไม้', 'Leaf-cap duck'], turtle: ['เต่ามอส', 'Moss turtle'],
  bat: ['ค้างคาวเรืองแสง', 'Glow bat'], snail: ['หอยทากคริสตัล', 'Crystal snail'], mole: ['ตุ่นนักขุด', 'Digger mole'],
  firefly: ['หิ่งห้อยโคมน้อย', 'Lantern firefly'], hedgehog: ['เม่นดวงดาว', 'Starry hedgehog'], starfox: ['จิ้งจอกจันทรา', 'Moon fox'],
  sunchick: ['ลูกเจี๊ยบตะวัน', 'Sunny chick'], dandelion: ['ปุยแดนดิไลออน', 'Dandelion puff'], mushling: ['เห็ดน้อยเดินได้', 'Walking mushling'], wisp: ['ภูตหมอก', 'Mist wisp'], droplet: ['หยดฝนน้อย', 'Little raindrop'],
  otter: ['นากสายหมอก', 'Misty otter'], gecko: ['ตุ๊กแกแสงแก้ว', 'Prism gecko'], windcat: ['แมวสายลม', 'Wind cat'], cloudlamb: ['แกะก้อนเมฆ', 'Cloud lamb'], zapmouse: ['หนูสายฟ้า', 'Thunder mouse'],
};
export const CRITTER_IDS = Object.keys(CRITTERS) as CritterId[];
/** Where a critter lives, and the weather it needs, if any. */
export function habitat(c: CritterId): { spot: SpotId; weather: Weather | null } { for (const k of SPOT_IDS) { if (SPOTS[k].critters.includes(c)) return { spot: k, weather: null }; const r = SPOTS[k].rare.find(([, x]) => x === c); if (r) return { spot: k, weather: r[0] }; } return { spot: 'meadow', weather: null }; }

/** What each delivered order opens besides zones, spots, pets and recipes. */
export const PLOTS: [orders: number, plots: number][] = [[0, 6], [5, 9], [9, 12]];
export const ROOM: [orders: number, size: number][] = [[0, 7], [7, 9], [14, 11]];
export const reach = (table: [number, number][], n: number) => table.filter(([a]) => n >= a).at(-1)![1];
