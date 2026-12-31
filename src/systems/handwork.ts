/** Rules of the carving and painting games. No drawing here. Like pottery they have no difficulty of their own: the skill LV gives a steadier hand and stranger designs. */
import { MOTIFS, packCarved, packPainted, RIM, SCENES, within } from '../data/hand';
import { toStars, type Stars } from './mini';
const at = (l: number[], lv: number) => l[Math.max(0, Math.min(l.length, lv) - 1)];

/** Carving: stone is chipped off around a hidden figure. A longer press takes a bigger piece; close to the figure only a light one is safe. */
export class Carve {
  static readonly N = 44; static readonly LIMIT = 40; static readonly LEFT = 0.12;
  /** 0 nothing, 1 stone, 2 the figure. */ readonly cell: Uint8Array; /** How far each cell is from the figure. */ readonly far: Float32Array;
  t = 0; power = 0; nicks = 0; hits: { x: number; y: number; r: number; bad: boolean }[] = []; private readonly all: number; left: number;
  readonly slack: number;
  constructor(readonly motif: number, readonly lv = 1, readonly ease = 1) {
    const N = Carve.N, b = MOTIFS[motif].b; this.cell = new Uint8Array(N * N); this.far = new Float32Array(N * N).fill(9); this.slack = at([0.035, 0.05, 0.07, 0.095, 0.12], lv) * ease; const edge: [number, number][] = [];
    for (let i = 0; i < N * N; i++) { const [x, y] = this.at(i); this.cell[i] = b.some((q) => within(q, x, y)) ? 2 : Math.hypot(x, y) <= 1 ? 1 : 0; if (this.cell[i] === 2) edge.push([x, y]); }
    for (let i = 0; i < N * N; i++) if (this.cell[i] === 1) { const [x, y] = this.at(i); let d = 9; for (const [a, c] of edge) d = Math.min(d, Math.hypot(a - x, c - y)); this.far[i] = d; } else this.far[i] = 0;
    this.all = this.left = this.cell.reduce((n, c) => n + +(c === 1), 0);
  }
  /** The middle of a cell. The block goes from -1 to 1 both ways. */
  at(i: number): [number, number] { const N = Carve.N; return [(((i % N) + 0.5) / N) * 2 - 1, ((Math.floor(i / N) + 0.5) / N) * 2 - 1]; }
  /** How big the piece is that comes off now. */
  get r() { return 0.12 + this.power * 0.34; }
  /** How far it is from here to the figure. */
  gap(x: number, y: number) { let d = 9; for (let i = 0; i < this.cell.length; i++) if (this.cell[i] === 2) { const [a, b] = this.at(i); d = Math.min(d, Math.hypot(a - x, b - y)); } return d; }
  safe(x: number, y: number, r = this.r) { return r <= this.gap(x, y) + this.slack; }
  update(dt: number, hold: boolean) { this.t += dt; if (hold) this.power = Math.min(1, this.power + dt / 0.75); }
  /** Lets go: the chisel strikes. Returns how much came off, or 'nick' when it bit into the figure. Hitting where there is no stone does nothing. */
  strike(x: number, y: number): number | 'nick' {
    const r = this.r, ok = this.safe(x, y); this.power = 0; let n = 0; if (this.over) return 0;
    for (let i = 0; i < this.cell.length; i++) if (this.cell[i] === 1) { const [a, b] = this.at(i); if (Math.hypot(a - x, b - y) <= r) { this.cell[i] = 0; this.left--; n++; } }
    if (!n && ok) return 0; this.hits.push({ x, y, r, bad: !ok }); if (ok) return n; this.nicks++; return 'nick';
  }
  get progress() { return Math.min(1, (this.all - this.left) / (this.all * (1 - Carve.LEFT))); }
  /** A little stone stays around the figure on purpose: it makes the edge of the finished piece, different every time. */
  get over() { return this.left <= this.all * Carve.LEFT || this.t >= Carve.LIMIT; }
  get score() { return Math.max(0, this.progress - this.nicks * 0.07); }
  get stars(): Stars { return toStars(this.score); }
  /** The best place to strike next, for the keys and for the guide. */
  aim(): [number, number] { let best = -1, x = 0, y = 0; for (let i = 0; i < this.cell.length; i++) if (this.cell[i] === 1) { const [a, b] = this.at(i), v = Math.min(0.36, this.far[i]) - Math.max(0, Math.hypot(a, b) - 0.8) * 0.5; if (v > best) { best = v; x = a; y = b; } } return [x, y]; }
  /** Pressed long enough for that place? */
  ripe(x: number, y: number) { return this.power >= 1 || this.r + 0.03 >= this.gap(x, y) + this.slack * 0.4; }
  /** The figure, and the stone the hand left around it. */
  get mark() { return packCarved(this.motif, Array.from({ length: RIM }, (_, k) => { const a = (k / RIM) * Math.PI * 2; let n = 0, m = 0; for (let i = 0; i < this.cell.length; i++) { const [x, y] = this.at(i); let d = Math.atan2(y, x) - a; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d < Math.PI / RIM && Math.hypot(x, y) <= 1) { m++; n += +(this.cell[i] === 1); } } return Math.min(1, (n / Math.max(1, m)) * 1.8); })); }
}

/** Painting: pick a colour for an area, then brush it full before the paint dries. */
export class Paint {
  static readonly W = 40; static readonly H = 30; static readonly FULL = 0.94;
  /** The area on top at each cell. */ readonly own: Uint8Array; readonly wet: Uint8Array; readonly cols: number[] = []; readonly got: number[] = [];
  i = 0; /** Seconds the paint stays wet. */ readonly dry: number; readonly r: number; left = 0; brush: { x: number; y: number } | null = null; /** The pot the keys point at. */ cur = 0; private turn = 0;
  private readonly size: number[]; private done = 0;
  constructor(readonly scene: number, readonly lv = 1, ease = 1) {
    const { W, H } = Paint, A = SCENES[scene].areas; this.dry = at([8, 8.5, 9.5, 10.5, 12], lv) * ease; this.r = at([0.085, 0.09, 0.1, 0.11, 0.12], lv); this.own = new Uint8Array(W * H); this.wet = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) { const [x, y] = this.at(k); A.forEach((a, i) => { if (a.b.some((b) => within(b, x, y))) this.own[k] = i; }); } this.size = A.map((_, i) => this.own.reduce((n, o) => n + +(o === i), 0));
  }
  at(k: number): [number, number] { return [((k % Paint.W) + 0.5) / Paint.W, (Math.floor(k / Paint.W) + 0.5) / Paint.H]; }
  get areas() { return SCENES[this.scene].areas.length; }
  get over() { return this.i >= this.areas; }
  /** Choosing a colour? There is no hurry then. */
  get choosing() { return !this.over && this.cols.length === this.i; }
  get share() { return this.over ? 1 : this.done / Math.max(1, this.size[this.i]); }
  get progress() { return (this.i + (this.choosing ? 0 : this.share)) / this.areas; }
  pick(c: number) { if (!this.choosing) return false; this.cols.push(c); this.left = this.dry; this.done = 0; this.brush = null; return true; }
  /** One stroke, from where the brush was. Heights count for less, because a picture is wider than it is high. */
  stroke(x: number, y: number) {
    if (this.over || this.choosing) return 0; const b = this.brush ?? { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - b.x, y - b.y) / 0.02)); let got = 0;
    for (let k = 0; k < this.own.length; k++) if (this.own[k] === this.i && !this.wet[k]) { const [a, c] = this.at(k); for (let s = 0; s <= n; s++) if (Math.hypot(a - b.x - ((x - b.x) * s) / n, (c - b.y - ((y - b.y) * s) / n) * 0.75) <= this.r) { this.wet[k] = 1; got++; break; } }
    this.done += got; this.brush = { x, y }; return got;
  }
  lift() { this.brush = null; }
  /** Returns 'full' or 'dry' when an area is finished. */
  update(dt: number): 'full' | 'dry' | null {
    if (this.over) return null; if (this.choosing) { this.turn += dt; if (this.turn > 0.75) { this.turn = 0; this.cur = (this.cur + 1) % 9; } return null; }
    this.left -= dt; const full = this.share >= Paint.FULL; if (!full && this.left > 0) return null; this.got.push(full ? 1 : this.share); this.i++; this.done = 0; this.brush = null; this.left = 0; return full ? 'full' : 'dry';
  }
  /** Where a steady hand goes next: the nearest bare spot, at brush speed. */
  auto(dt: number): [number, number] { let b = this.brush, best = 9, to: [number, number] = [0.5, 0.5]; for (let k = 0; k < this.own.length; k++) if (this.own[k] === this.i && !this.wet[k]) { const [x, y] = this.at(k), d = b ? Math.hypot(x - b.x, (y - b.y) * 0.75) : x + y * 3; if (d < best) { best = d; to = [x, y]; } } if (!b) return to; const d = Math.hypot(to[0] - b.x, to[1] - b.y), s = Math.min(1, (dt * 1.5) / Math.max(1e-6, d)); return [b.x + (to[0] - b.x) * s, b.y + (to[1] - b.y) * s]; }
  get score() { return this.got.reduce((a, b) => a + b, 0) / this.areas; }
  get stars(): Stars { return toStars(this.score); }
  /** The picture and its colours. Whatever was left bare is touched up in the same colour. */
  get mark() { return packPainted(this.scene, Array.from({ length: this.areas }, (_, i) => this.cols[i] ?? 0)); }
}
