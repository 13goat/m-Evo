import { BED, GIFT, MAPS, type Pt } from './zones';
/** The front yard at camp: the same cells as the room, laid over the lawns. Corner of cell 0,0 on the camp map, and how many cells each way cover it. */
export const YARD: Pt = [990, -500], YARD_N = 46;
const HW = 40, HH = 20;
export const yardAt = (x: number, y: number): Pt => [YARD[0] + (x - y) * HW, YARD[1] + (x + y) * HH];
export const yardCell = (px: number, py: number): Pt => { const a = (px - YARD[0]) / HW, b = (py - YARD[1]) / HH; return [(a + b) / 2, (b - a) / 2]; };
/** Grass where things may stand. The paths are left out on purpose, so nobody can shut the way to the house, the sign or the bridge. */
export const LAWNS: Pt[][] = [
  [[385, 175], [440, 145], [560, 135], [625, 165], [700, 205], [690, 265], [655, 340], [590, 360], [430, 340], [330, 270], [380, 240]],
  [[830, 170], [905, 115], [1000, 118], [1200, 130], [1290, 210], [1440, 222], [1500, 255], [1510, 300], [1340, 318], [1250, 345], [1190, 400], [1090, 430], [960, 385], [720, 370], [745, 290], [800, 215]],
  [[600, 520], [690, 465], [770, 445], [860, 465], [960, 515], [1100, 530], [1240, 510], [1330, 470], [1390, 400], [1470, 380], [1520, 410], [1420, 490], [1560, 480], [1530, 575], [1455, 625], [1200, 650], [900, 650], [560, 658], [630, 580]],
  [[320, 415], [380, 405], [470, 425], [600, 470], [535, 530], [545, 570], [470, 630], [330, 640], [250, 590], [110, 575], [140, 500], [270, 470]],
];
const inside = (w: readonly Pt[], x: number, y: number) => { let c = false; for (let i = 0, j = w.length - 1; i < w.length; j = i++) { const [xi, yi] = w[i], [xj, yj] = w[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const near = (x: number, y: number, [cx, cy]: Pt, rx: number, ry: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const CAMP = MAPS.camp, grass = new Map<number, boolean>();
function lawn(x: number, y: number): boolean {
  const k = y * YARD_N + x; let ok = grass.get(k); if (ok !== undefined) return ok;
  const mid = yardAt(x + 0.5, y + 0.5), all: Pt[] = [mid, ...([[0, 0], [1, 0], [0, 1], [1, 1]] as Pt[]).map(([a, b]) => yardAt(x + a, y + b))];
  ok = LAWNS.some((l) => all.every(([a, b]) => inside(l, a, b))) && all.every(([a, b]) => inside(CAMP.walk, a, b) && !CAMP.rocks.some(([rx, ry, r]) => (a - rx) ** 2 + ((b - ry) * 1.6) ** 2 < r * r)) && !near(...mid, GIFT, 70, 40) && !CAMP.nodes.some((n) => near(...mid, n.at, 50, 30));
  grass.set(k, ok); return ok;
}
/** May something stand on this cell? The pets' bed, wherever the player put it, keeps room for whoever visits, and so does the lantern once it has a place of its own. */
export const yardOpen = (x: number, y: number, bed: Pt = BED, lamp?: Pt | null): boolean => !(lamp && near(...yardAt(x + 0.5, y + 0.5), lamp, 46, 27)) && x >= 0 && y >= 0 && x < YARD_N && y < YARD_N && lawn(x, y) && !near(...yardAt(x + 0.5, y + 0.5), [bed[0], bed[1] + 15], 165, 92);
