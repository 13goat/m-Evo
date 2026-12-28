/** Rules of the mini-games: three for crafting, five for exploring, one for making friends. No drawing here. Nobody can fail: skill only decides the stars. */
export type Stars = 1 | 2 | 3;
export const MAX_LEVEL = 5;
const at = <T>(list: T[], level: number): T => list[Math.min(level, list.length - 1)];

/** Gets harder after a good result and eases off after a rough one, so the pressure stays just above comfortable. */
export const nextLevel = (level: number, stars: Stars) => Math.max(0, Math.min(MAX_LEVEL, level + (stars === 1 ? -1 : 1)));

const toStars = (score: number): Stars => (score >= 0.82 ? 3 : score >= 0.5 ? 2 : 1);

// Gaps between stitches in beats: steady first, then syncopated.
const RHYTHM = [[1], [1, 1, 1, 0.5, 0.5], [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1], [0.5, 0.5, 1, 0.5, 0.5, 1, 1.5, 0.5]];
export type Hit = 'perfect' | 'good' | 'miss';

export class Sew {
  readonly beat: number; readonly holes: { t: number; hit: Hit | null }[] = [];
  readonly perfect: number; readonly good: number;
  combo = 0; best = 0; strays = 0;
  constructor(readonly level: number) {
    this.beat = at([0.68, 0.6, 0.55, 0.5, 0.46, 0.42], level);
    this.perfect = at([0.1, 0.09, 0.08, 0.07, 0.065, 0.06], level); this.good = this.perfect * 1.9;
    const n = at([6, 8, 10, 12, 14, 16], level), r = at([RHYTHM[0], RHYTHM[1], RHYTHM[1], RHYTHM[2], RHYTHM[2], RHYTHM[3]], level);
    let t = 1.5;
    for (let i = 0; i < n; i++) { this.holes.push({ t, hit: null }); t += r[i % r.length] * this.beat; }
  }
  get end() { return this.holes.at(-1)!.t + this.good + 0.25; }
  get progress() { return this.holes.filter((h) => h.hit).length / this.holes.length; }
  /** Marks stitches that went by. Returns how many were just missed. */
  update(t: number) {
    let n = 0;
    for (const h of this.holes) if (!h.hit && t > h.t + this.good) { h.hit = 'miss'; this.combo = 0; n++; }
    return n;
  }
  tap(t: number): Hit | 'stray' {
    const h = this.holes.filter((x) => !x.hit).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0], off = h ? Math.abs(h.t - t) : 9;
    if (off > this.good) { this.strays++; this.combo = 0; return 'stray'; }
    h.hit = off <= this.perfect ? 'perfect' : 'good'; this.best = Math.max(this.best, ++this.combo);
    return h.hit;
  }
  get stars(): Stars {
    const s = this.holes.reduce((a, h) => a + (h.hit === 'perfect' ? 1 : h.hit === 'good' ? 0.65 : 0), 0) - this.strays * 0.35;
    return toStars(s / this.holes.length);
  }
}

export class Fire {
  heat = 0.15; done = 0; t = 0; inside = 0;
  v = 0;
  readonly width: number; readonly need: number; private speed: number;
  /** Seconds before the flame settles by itself, so the game always ends. */
  readonly limit = 13;
  constructor(readonly level: number) {
    this.width = at([0.36, 0.32, 0.28, 0.25, 0.22, 0.2], level); this.speed = at([0.5, 0.7, 0.9, 1.1, 1.3, 1.5], level); this.need = at([4.5, 5, 5.5, 6, 6.5, 7], level);
  }
  get zone() { return 0.52 + Math.sin(this.t * this.speed) * 0.2 + Math.sin(this.t * this.speed * 2.3 + 1) * 0.08; }
  get hot() { return Math.abs(this.heat - this.zone) <= this.width / 2; }
  get progress() { return Math.min(1, this.done / this.need); }
  get over() { return this.progress >= 1 || this.t >= this.limit; }
  update(dt: number, blow: boolean) {
    this.t += dt;
    this.v += (blow ? 2.9 : -2.6) * dt; this.v *= Math.exp(-4.5 * dt); this.heat += this.v * dt;
    if (this.heat < 0 || this.heat > 1) { this.heat = Math.max(0, Math.min(1, this.heat)); this.v = 0; }
    if (this.hot) this.done += dt;
    if (this.t > GRACE) this.inside += this.hot ? dt : 0;
  }
  get stars(): Stars { return toStars(this.inside / Math.max(0.1, this.t - GRACE)); }
}
/** Time to bring the flame up before it counts. */
export const GRACE = 1.6;

/** Woodwork: a mark sweeps back and forth, tap while it is over the nail. */
export class Nail {
  t = 0; i = 0; readonly hits: Hit[] = []; readonly n: number; readonly period: number; readonly perfect: number; readonly good: number;
  constructor(readonly level: number) { this.n = at([5, 5, 6, 6, 7, 8], level); this.period = at([2.2, 1.9, 1.65, 1.45, 1.3, 1.15], level); this.perfect = at([0.1, 0.09, 0.08, 0.07, 0.065, 0.06], level); this.good = this.perfect * 2.2; }
  /** -1 to 1; 0 is right over the nail. */
  get pos() { return Math.sin((this.t / this.period) * Math.PI * 2 + 1.2); }
  get over() { return this.i >= this.n; }
  get progress() { return this.i / this.n; }
  update(dt: number) { this.t += dt; }
  tap(): Hit | null { if (this.over) return null; const d = Math.abs(this.pos), h: Hit = d <= this.perfect * 1.6 ? 'perfect' : d <= this.good * 1.6 ? 'good' : 'miss'; this.hits.push(h); this.i++; return h; }
  get stars(): Stars { return toStars(this.hits.reduce((a, h) => a + (h === 'perfect' ? 1 : h === 'good' ? 0.65 : 0), 0) / this.n); }
}

type Rand = () => number;
/** Meadow: slide a basket under falling petals. Positions run 0 to 1. */
export class Basket {
  x = 0.5; t = 0; got = 0; gone = 0; readonly drops: { x: number; at: number; sway: number; kind: number; hit: boolean | null }[] = []; readonly fall = 2.6; readonly half = 0.11;
  constructor(r: Rand, readonly n = 18) { for (let i = 0; i < n; i++) this.drops.push({ x: 0.1 + r() * 0.8, at: 0.6 + i * (0.95 - i * 0.018), sway: r() * 6, kind: Math.floor(r() * 3), hit: null }); }
  pos(d: this['drops'][number]) { const p = (this.t - d.at) / this.fall; return { x: d.x + Math.sin(d.sway + p * 7) * 0.04, y: p }; }
  update(dt: number) { this.t += dt; const now: boolean[] = []; for (const d of this.drops) { if (d.hit !== null) continue; const p = this.pos(d); if (p.y >= 0.86) { d.hit = Math.abs(p.x - this.x) <= this.half; if (d.hit) this.got++; else this.gone++; now.push(d.hit); } } return now; }
  get over() { return this.got + this.gone >= this.n; }
  get stars(): Stars { return toStars(this.got / this.n); }
}
/** Forest: nine stumps, tap whatever pops up. */
export class Pop {
  t = 0; got = 0; readonly ups: { hole: number; at: number; kind: number; hit: boolean }[] = []; readonly stay = 1.35; readonly end: number;
  constructor(r: Rand, readonly n = 18) { let last = -1; for (let i = 0; i < n; i++) { let h = Math.floor(r() * 9); if (h === last) h = (h + 4) % 9; last = h; this.ups.push({ hole: h, at: 0.7 + i * 0.8, kind: Math.floor(r() * 3), hit: false }); } this.end = this.ups.at(-1)!.at + this.stay + 0.3; }
  update(dt: number) { this.t += dt; }
  up(hole: number) { return this.ups.find((u) => u.hole === hole && !u.hit && this.t >= u.at && this.t < u.at + this.stay); }
  tap(hole: number) { const u = this.up(hole); if (!u) return false; u.hit = true; this.got++; return true; }
  get over() { return this.t > this.end || this.got >= this.n; }
  get stars(): Stars { return toStars(this.got / this.n); }
}
/** River: hold to raise the float, let go to sink it, stay with the fish. */
export class Fish {
  t = 0; y = 0.3; v = 0; done = 0; readonly half = 0.15; readonly limit = 16; readonly need = 6.5; constructor(private a: number) {}
  get fish() { return 0.5 + Math.sin(this.t * 0.9 + this.a) * 0.24 + Math.sin(this.t * 2.1 + this.a * 2) * 0.12; }
  get on() { return Math.abs(this.fish - this.y) <= this.half; }
  get progress() { return Math.min(1, this.done / this.need); }
  get over() { return this.progress >= 1 || this.t >= this.limit; }
  update(dt: number, hold: boolean) { this.t += dt; this.v += (hold ? 2.6 : -2.3) * dt; this.v *= Math.exp(-3.6 * dt); this.y += this.v * dt; if (this.y < 0 || this.y > 1) { this.y = Math.max(0, Math.min(1, this.y)); this.v = 0; } if (this.on) this.done += dt; }
  /** Quick catches score best: everyone lands the fish in the end. */
  get stars(): Stars { return this.progress < 1 ? 1 : this.t < 11.5 ? 3 : 2; }
}
/** Cave: find the pairs. Looking around costs nothing until the same mistakes pile up. */
export class Match {
  readonly cards: number[]; open: number[] = []; readonly found = new Set<number>(); wrong = 0; wait = 0;
  constructor(r: Rand, readonly pairs = 6) { this.cards = Array.from({ length: pairs * 2 }, (_, i) => i >> 1); for (let i = this.cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]]; } }
  update(dt: number) { if (this.wait > 0 && (this.wait -= dt) <= 0) this.open = []; }
  tap(i: number): 'open' | 'pair' | 'wrong' | null {
    if (!(i in this.cards) || this.found.has(i) || this.open.includes(i) || this.wait > 0) return null;
    this.open.push(i); if (this.open.length < 2) return 'open';
    const [a, b] = this.open; if (this.cards[a] === this.cards[b]) { this.found.add(a).add(b); this.open = []; return 'pair'; }
    this.wrong++; this.wait = 0.8; return 'wrong';
  }
  get over() { return this.found.size === this.cards.length; }
  get stars(): Stars { return this.wrong <= 6 ? 3 : this.wrong <= 11 ? 2 : 1; }
}
/** Hill: flowers glow in order, tap them back. */
export class Echo {
  readonly seq: number[]; round = 0; at = 0; wrong = 0; private t = 0; showing = true; static readonly LENGTHS = [3, 4, 5]; readonly gap = 0.62;
  constructor(r: Rand) { this.seq = Array.from({ length: 5 }, () => Math.floor(r() * 5)); }
  get len() { return Echo.LENGTHS[this.round] ?? 0; }
  /** The flower glowing now while the pattern plays. */
  get lit(): number | null { const i = Math.floor((this.t - 0.7) / this.gap); return this.showing && i >= 0 && i < this.len && (this.t - 0.7) % this.gap < this.gap * 0.72 ? this.seq[i] : null; }
  update(dt: number) { if (this.showing && (this.t += dt) > 0.7 + this.len * this.gap) this.showing = false; }
  private replay() { this.showing = true; this.t = 0; this.at = 0; }
  tap(i: number): 'ok' | 'round' | 'wrong' | null {
    if (this.showing || this.over) return null;
    if (this.seq[this.at] !== i) { this.wrong++; if (this.wrong >= 6) this.round = Echo.LENGTHS.length; else this.replay(); return 'wrong'; }
    if (++this.at < this.len) return 'ok'; this.round++; if (!this.over) this.replay(); return 'round';
  }
  get over() { return this.round >= Echo.LENGTHS.length; }
  get stars(): Stars { return this.wrong === 0 ? 3 : this.wrong <= 2 ? 2 : 1; }
}
/** Meeting an animal: a ring closes in, tap when it touches the heart. Three good ones make a friend. */
export class Ring {
  t = 0; i = 0; hits = 0; readonly n = 6; constructor(readonly level = 0) {}
  get period() { return Math.max(1.05, 1.7 - this.level * 0.12 - this.i * 0.06); }
  /** 1 = wide open, 0 = closed. The heart is at 0.3. */
  get r() { return 1 - Math.min(1, this.t / this.period); }
  update(dt: number): boolean { if (this.over) return false; this.t += dt; if (this.t < this.period + 0.12) return false; this.t = 0; this.i++; return true; }
  tap(): boolean | null { if (this.over || this.t < 0.12) return null; const ok = Math.abs(this.r - 0.3) <= 0.13; if (ok) this.hits++; this.t = 0; this.i++; return ok; }
  get caught() { return this.hits >= 3; }
  get over() { return this.caught || this.i >= this.n; }
  get stars(): Stars { return this.caught ? (this.i === 3 ? 3 : 2) : 1; }
}
