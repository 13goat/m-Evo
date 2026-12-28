export type Pt = [number, number];
const TURNS = [0, 0.5, -0.5, 1, -1, 1.45, -1.45];
/** Where feet may go. `free` decides; everything else here works for any shape of ground. */
export class Ground {
  constructor(readonly free: (x: number, y: number) => boolean) {}
  static area(poly: Pt[], rocks: [number, number, number][]) {
    const inside = (x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    return new Ground((x, y) => inside(x, y) && !rocks.some(([rx, ry, r]) => (x - rx) ** 2 + ((y - ry) * 1.6) ** 2 < r * r));
  }
  /** One step towards a target that slides around whatever is in the way. `side` remembers which way round we went. */
  step(x: number, y: number, tx: number, ty: number, dist: number, side: number): { x: number; y: number; side: number } | null {
    const a = Math.atan2(ty - y, tx - x);
    for (const t of TURNS) { if (side && t * side < 0) continue; const nx = x + Math.cos(a + t) * dist, ny = y + Math.sin(a + t) * dist; if (this.free(nx, ny)) return { x: nx, y: ny, side: t ? Math.sign(t) : side }; }
    return side ? this.step(x, y, tx, ty, dist, 0) : null;
  }
  /** Nearest walkable point, searching outwards in rings. */
  near(x: number, y: number): Pt {
    if (this.free(x, y)) return [x, y];
    for (let r = 10; r < 1200; r += 10) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (this.free(px, py)) return [px, py]; }
    return [x, y];
  }
}
