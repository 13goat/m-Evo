/** The second half of woodwork, sewing and cooking: sawing, embroidery, mixing and grilling. Rules only, no drawing. Nobody can fail, and every one of them ends by itself. */
import { PANTRY, STITCHES, type Dish, type Food } from '../data/steps';
import { toStars, type Hit, type Stars } from './mini';
const at = <T>(list: readonly T[], level: number): T => list[Math.min(level, list.length - 1)], clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const worth = (h: Hit | null) => (h === 'perfect' ? 1 : h === 'good' ? 0.65 : 0), TICK = 1 / 120;

/** Woodwork, first step: pull the saw along the line. The cut goes where the hand leads, and wood that is gone is gone. Everything runs 0 to 1 across the plank. */
export class Saw {
  static readonly COLS = 100; static readonly LEAD = 0.3; static readonly LIMIT = 16;
  x = 0; y: number; t = 0; private tx = 0; private ty: number; /** Where the hand went and the saw has not been yet. */ private readonly trail: [number, number][] = []; /** Where the cut went, column by column. */ readonly cut: number[] = []; private readonly a: number; private readonly f: number; private readonly way: number;
  constructor(readonly level: number, readonly ease = 1, rand: () => number = Math.random) { this.a = at([0.1, 0.14, 0.17, 0.2, 0.22, 0.24], level); this.f = at([0.5, 0.75, 1, 1.25, 1.5, 1.75], level); this.way = rand() < 0.5 ? 1 : -1; this.y = this.ty = this.line(0); }
  /** The drawn line. */
  line(x: number) { return 0.5 + this.way * this.a * Math.sin(x * this.f * Math.PI * 2); }
  /** The hand moved by this much. The saw takes the same way at its own pace, so a quick hand loses nothing as long as it keeps to the line. */
  pull(dx: number, dy: number) { if (!dx && !dy) return; const x = clamp(this.tx + dx, this.x, this.x + Saw.LEAD), l = this.trail; this.ty = clamp(this.ty + dy, 0.04, 0.96); while (l.length && l[l.length - 1][0] >= x) l.pop(); this.tx = x; if (x > this.x) l.push([x, this.ty]); }
  update(dt: number) {
    for (let left = dt; left > 1e-9 && !this.over; left -= TICK) { const d = Math.min(left, TICK), to = this.trail[0]; this.t += d; if (!to) continue; const far = to[0] - this.x, go = Math.min(far, 0.3 * d); if (far > 1e-9) this.y += clamp((to[1] - this.y) / far, -4, 4) * go; this.x += go; if (this.x >= to[0] - 1e-9) this.trail.shift(); while (this.cut.length < Saw.COLS && this.x >= this.cut.length / (Saw.COLS - 1) - 1e-6) this.cut.push(this.y); }
  }
  /** The next pull of someone who knows how. */
  auto(dt: number) { const x = Math.min(1.02, this.tx + 0.4 * dt, this.x + 0.03); this.pull(x - this.tx, this.line(x) - this.ty); }
  get off() { return this.y - this.line(this.x); }
  get on() { return Math.abs(this.off) <= 0.05 * this.ease; }
  get over() { return this.cut.length >= Saw.COLS || this.t >= Saw.LIMIT; }
  get progress() { return this.cut.length / Saw.COLS; }
  get score() { return this.cut.reduce((s, y, i) => s + clamp(1 - (Math.abs(y - this.line(i / (Saw.COLS - 1))) - 0.04 * this.ease) / 0.13, 0, 1), 0) / Saw.COLS; }
  get stars(): Stars { return toStars(this.score); }
}

/** Sewing, second step: lead the needle from hole to hole. A straight way leaves a tight stitch, a detour a loose one. */
export class Hoop {
  readonly holes: readonly (readonly [number, number])[]; readonly hits: Hit[] = []; x: number; y: number; t = 0; private tx: number; private ty: number; private dev = 0; readonly perfect: number; readonly limit: number; static readonly REACH = 0.13;
  constructor(readonly level: number, ease = 1) { this.holes = at(STITCHES, level); [this.x, this.y] = this.holes[0]; this.tx = this.x; this.ty = this.y; this.perfect = at([0.13, 0.12, 0.11, 0.1, 0.095, 0.09], level) * ease; this.limit = 3 + this.n * at([1.7, 1.6, 1.5, 1.35, 1.25, 1.15], level); }
  get n() { return this.holes.length - 1; }
  /** The hole to go to. */
  get next() { return this.holes[Math.min(this.n, this.hits.length + 1)]; }
  pull(dx: number, dy: number) { this.tx = clamp(this.tx + dx, -0.95, 0.95); this.ty = clamp(this.ty + dy, -0.95, 0.95); }
  /** The stitch that was just finished, if one was. */
  update(dt: number): Hit | null {
    let now: Hit | null = null;
    for (let left = dt; left > 1e-9 && !this.over; left -= TICK) {
      const d = Math.min(left, TICK), a = this.holes[this.hits.length], b = this.next, dx = this.tx - this.x, dy = this.ty - this.y, far = Math.hypot(dx, dy), k = far ? Math.min(1, (3.2 * d) / far) : 0; this.t += d; this.x += dx * k; this.y += dy * k;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, s = clamp((this.x - a[0]) * ux + (this.y - a[1]) * uy, 0, L); this.dev = Math.max(this.dev, Math.hypot(this.x - a[0] - ux * s, this.y - a[1] - uy * s) - (s === 0 ? Hoop.REACH : 0));
      if (Math.hypot(this.x - b[0], this.y - b[1]) <= Hoop.REACH) { now = this.dev <= this.perfect ? 'perfect' : this.dev <= this.perfect * 2.2 ? 'good' : 'miss'; this.hits.push(now); this.dev = 0; }
    }
    return now;
  }
  auto(dt: number) { const [a, b] = this.next, dx = a - this.tx, dy = b - this.ty, k = Math.min(1, (1.1 * dt) / (Math.hypot(dx, dy) || 1)); this.pull(dx * k, dy * k); }
  get loose() { return this.dev > this.perfect; }
  get over() { return this.hits.length >= this.n || this.t >= this.limit; }
  get progress() { return this.hits.length / this.n; }
  get score() { return this.hits.reduce((s, h) => s + worth(h), 0) / this.n; }
  get stars(): Stars { return toStars(this.score); }
}

/** Cooking, first step: put in what the recipe asks for, then stir it in. Too slow sticks, too fast spills. */
export class Mix {
  readonly want: Food[]; readonly bowls: Food[]; i = 0; stirring = false; left: number; readonly wait: number; /** How each thing went in. */ readonly adds: number[] = []; /** The spoon's place, and how fast it goes, in radians. */ a = 0; v = 0; done = 0; private t = 0; private inside = 0; private timed = 0; readonly need: number; readonly lo: number; readonly hi: number; cur = 0; static readonly STIR = 6; static readonly LEAD = 0.7;
  constructor(readonly dish: Extract<Dish, { put: readonly Food[] }>, readonly level: number, ease = 1, rand: () => number = Math.random) {
    const n = at([2, 3, 3, 3, 4, 4], level), count = at([3, 3, 4, 4, 5, 5], level), mix = <T>(l: T[]) => { for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(rand() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; } return l; };
    this.want = Array.from({ length: n }, (_, k) => dish.put[k % dish.put.length]); const own = [...new Set(this.want)]; this.bowls = mix([...own, ...mix(PANTRY.filter((f) => !dish.put.includes(f))).slice(0, count - own.length)]);
    this.wait = this.left = at([4.5, 4, 3.6, 3.2, 2.8, 2.5], level); this.need = at([9, 10, 11, 12, 12, 13], level); const mid = 6.5, w = at([4, 3.6, 3.2, 2.9, 2.6, 2.4], level) * ease; this.lo = mid - w; this.hi = mid + w;
  }
  get now() { return this.want[this.i]; }
  /** One of the bowls was tapped. The wrong one is fished out again, but it costs time. */
  add(k: number): 'ok' | 'wrong' | null { if (this.stirring || this.over || !(k in this.bowls)) return null; if (this.bowls[k] !== this.now) { this.slips++; return 'wrong'; } this.go(this.slips ? Math.max(0.2, 1 - this.slips * 0.4) : 1); return 'ok'; }
  private slips = 0;
  private go(s: number) { this.adds.push(s); this.slips = 0; this.stirring = true; this.done = this.t = this.v = 0; }
  get speed() { return Math.abs(this.v); }
  get good() { return this.stirring && this.speed >= this.lo && this.speed <= this.hi; }
  /** `turn`: how far the hand went round since the last time. Says so when something happened by itself. */
  update(dt: number, turn: number): 'late' | 'mixed' | null {
    if (this.over || dt <= 0) return null; if (!this.stirring) { if ((this.left -= dt) > 0) return null; this.go(0); return 'late'; }
    this.t += dt; this.a += turn; this.v += (turn / dt - this.v) * Math.min(1, dt * 7); if (this.t > Mix.LEAD) { this.timed += dt; if (this.good) this.inside += dt; } this.done += Math.min(this.speed, this.hi) * dt;
    if (this.done < this.need && this.t < Mix.STIR) return null; this.stirring = false; this.left = this.wait; this.i++; return 'mixed';
  }
  get over() { return this.i >= this.want.length; }
  get progress() { return Math.min(1, (this.i + (this.stirring ? Math.min(1, this.done / this.need) : 0)) / this.want.length); }
  get score() { return (this.adds.reduce((s, v) => s + v, 0) / this.want.length) * 0.4 + (this.timed ? this.inside / this.timed : 0) * 0.6; }
  get stars(): Stars { return toStars(this.score); }
}

/** Grilled food, second step: turn it over when it is golden. Each side takes its own time, so look at the colour. */
export class Grill {
  readonly n: number; readonly hits: Hit[] = []; /** How done this side is: 1 is golden, more is burnt. */ cook = 0; private readonly rates: number[]; readonly perfect: number; static readonly BURNT = 1.45;
  constructor(readonly level: number, ease = 1, rand: () => number = Math.random) { this.n = at([4, 4, 5, 5, 6, 6], level); const slow = at([2.4, 2.2, 2, 1.8, 1.65, 1.5], level); this.rates = Array.from({ length: this.n }, () => 1 / (slow * (0.75 + rand() * 0.5))); this.perfect = at([0.13, 0.12, 0.11, 0.1, 0.095, 0.09], level) * ease; }
  get good() { return this.perfect * 2; }
  get ripe() { return Math.abs(this.cook - 1) <= this.perfect; }
  private turn(h: Hit) { this.hits.push(h); this.cook = 0; return h; }
  update(dt: number): Hit | null { if (this.over) return null; this.cook += dt * this.rates[this.hits.length]; return this.cook >= Grill.BURNT ? this.turn('miss') : null; }
  tap(): Hit | null { if (this.over || this.cook < 0.12) return null; const d = Math.abs(this.cook - 1); return this.turn(d <= this.perfect ? 'perfect' : d <= this.good ? 'good' : 'miss'); }
  get over() { return this.hits.length >= this.n; }
  get progress() { return this.hits.length / this.n; }
  get score() { return this.hits.reduce((s, h) => s + worth(h), 0) / this.n; }
  get stars(): Stars { return toStars(this.score); }
}
