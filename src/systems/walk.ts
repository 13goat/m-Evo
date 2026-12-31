export type Pt = [number, number];
const TURNS = [0, 0.5, -0.5, 1, -1, 1.45, -1.45];
/** Where feet may go. `free` decides; everything else here works for any shape of ground. */
export class Ground {
  /** Size of the ground, when it has a stream or walls that need finding a way round. */ private size: Pt | null = null;
  constructor(readonly free: (x: number, y: number) => boolean) {}
  static area(poly: Pt[], rocks: [number, number, number][], size: Pt | null = null, shut: (x: number, y: number) => boolean = () => false) {
    const inside = (x: number, y: number) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    const g = new Ground((x, y) => inside(x, y) && !rocks.some(([rx, ry, r]) => (x - rx) ** 2 + ((y - ry) * 1.6) ** 2 < r * r) && !shut(x, y)); g.size = size; return g;
  }
  private clear(a: Pt, b: Pt) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8); for (let i = 1; i < n; i++) if (!this.free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; }
  /** Corners to walk past on the way, ending at the target: over the bridge, through the passage. Only the target if nothing is in the way. */
  route(x: number, y: number, tx: number, ty: number): Pt[] {
    const from: Pt = [x, y], end: Pt = [tx, ty]; if (!this.size || this.clear(from, end)) return [end];
    const S = 16, w = Math.ceil(this.size[0] / S), h = Math.ceil(this.size[1] / S), at = (i: number): Pt => [((i % w) + 0.5) * S, (Math.floor(i / w) + 0.5) * S], ok = Array.from({ length: w * h }, (_, i) => this.free(...at(i)));
    const cell = ([px, py]: Pt) => { let best = -1, d = 1e9; for (let i = 0; i < ok.length; i++) if (ok[i]) { const [cx, cy] = at(i), q = Math.hypot(cx - px, cy - py); if (q < d) { d = q; best = i; } } return best; };
    const a = cell(from), b = cell(end); if (a < 0) return [end]; const back = new Int32Array(w * h).fill(-1), list = [b]; back[b] = b; // spread from the target, so following it back starts at the walker
    for (let k = 0; k < list.length && back[a] < 0; k++) { const i = list[k], cx = i % w; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + dx + dy * w; if (cx + dx < 0 || cx + dx >= w || j < 0 || j >= ok.length || !ok[j] || back[j] >= 0 || (dx && dy && !(ok[i + dx] && ok[i + dy * w]))) continue; back[j] = i; list.push(j); } }
    if (back[a] < 0) return [end]; const path: Pt[] = []; for (let i = a; i !== b; i = back[i]) path.push(at(i)); path.push(at(b), end);
    const out: Pt[] = []; let p = from; for (let i = 0; i < path.length; ) { let j = path.length - 1; while (j > i && !this.clear(p, path[j])) j--; out.push((p = path[j])); i = j + 1; } return out;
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
