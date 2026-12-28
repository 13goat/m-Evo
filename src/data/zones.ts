import type { ItemId } from './items';
import type { Zone } from './places';
import type { PetId } from './pets';
/** Coordinates are pixels of the zone's background picture. `home` is built from the room grid instead. */
export type Pt = [number, number];
export interface ZoneMap { bg: string; w: number; h: number; walk: Pt[]; rocks: [number, number, number][]; naru: Pt; pets: Partial<Record<PetId, Pt>>; nodes: { item: ItemId; n: number; at: Pt }[]; folk: [min: number, max: number]; sign: Pt }
export const MAPS: Record<Exclude<Zone, 'home'>, ZoneMap> = {
  camp: {
    bg: 'bg', w: 1983, h: 793, folk: [0, 2], sign: [1545, 345],
    walk: [[10, 350], [120, 345], [205, 330], [205, 250], [260, 238], [392, 238], [400, 140], [560, 128], [700, 150], [820, 120], [900, 100], [1000, 112], [1250, 135], [1290, 205], [1440, 218], [1500, 245], [1555, 298], [1600, 292], [1870, 292], [1885, 250], [1975, 205], [1975, 340], [1872, 342], [1860, 398], [1662, 408], [1622, 450], [1600, 520], [1530, 580], [1462, 628], [1200, 652], [900, 652], [560, 662], [330, 650], [250, 600], [100, 585], [10, 545]],
    rocks: [[670, 168, 46], [1350, 205, 46], [590, 318, 32], [1100, 372, 40], [185, 618, 52], [735, 540, 42], [1430, 622, 36]],
    naru: [790, 445], pets: { slime: [902, 428], loto: [1430, 470], mandro: [560, 480], purr: [660, 420] },
    nodes: [{ item: 'cotton', n: 2, at: [850, 280] }, { item: 'feather', n: 1, at: [1165, 455] }, { item: 'cotton', n: 2, at: [945, 590] }],
  },
  farm: {
    bg: 'farm', w: 1500, h: 793, folk: [0, 1], sign: [120, 300],
    walk: [[20, 190], [1480, 190], [1480, 640], [20, 640]], rocks: [], naru: [330, 330], pets: { mandro: [1010, 300], slime: [230, 420], purr: [240, 520], loto: [300, 580] },
    nodes: [{ item: 'wood', n: 2, at: [1090, 215] }, { item: 'stone', n: 2, at: [1400, 250] }, { item: 'wood', n: 2, at: [180, 590] }, { item: 'stone', n: 1, at: [1010, 610] }],
  },
  market: {
    bg: 'plaza', w: 1774, h: 887, folk: [5, 7], sign: [1500, 640],
    walk: [[350, 380], [1424, 380], [1590, 680], [215, 680]], rocks: [], naru: [887, 590], pets: { purr: [690, 440], slime: [640, 600], mandro: [1180, 580], loto: [1080, 440] }, nodes: [],
  },
};
export const HOUSE: Pt = [262, 252], GIFT: Pt = [470, 215], BED: Pt = [1040, 225], STAGE: Pt = [887, 435];
export const SELL: Pt = [450, 480], BUY: Pt = [1324, 480], PEN: [number, number, number, number] = [1130, 390, 330, 210];
export const PLOT_AT = (i: number): Pt => [430 + (i % 4) * 142, 268 + Math.floor(i / 4) * 98];
