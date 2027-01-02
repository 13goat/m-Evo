/** Rules of the mini-games: four for crafting, five for exploring, one for making friends. No drawing here. Nobody can fail: skill only decides the stars. A round that ends early on traps still brings home the basic amount. */
import { NO_AID, type Aid } from '../data/skills';
import { along, packShape, type Form } from '../data/clay';
export type Stars = 1 | 2 | 3;
export const MAX_LEVEL = 5;
const at = <T>(list: T[], level: number): T => list[Math.min(level, list.length - 1)];

/** Gets harder after a good result and eases off after a rough one, so the pressure stays just above comfortable. */
export const nextLevel = (level: number, stars: Stars) => Math.max(0, Math.min(MAX_LEVEL, level + (stars === 1 ? -1 : 1)));

export const toStars = (score: number): Stars => (score >= 0.82 ? 3 : score >= 0.5 ? 2 : 1);

// Gaps between stitches in beats: steady first, then syncopated.
const RHYTHM = [[1], [1, 1, 1, 0.5, 0.5], [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1], [0.5, 0.5, 1, 0.5, 0.5, 1, 1.5, 0.5]];
export type Hit = 'perfect' | 'good' | 'miss';

/** The three crafting games take `ease`: how much wider the perfect mark is for a practised hand. */
export class Sew {
  readonly beat: number; readonly holes: { t: number; hit: Hit | null }[] = [];
  readonly perfect: number; readonly good: number;
  combo = 0; best = 0; strays = 0;
  /** `few`: fewer stitches, when embroidery comes after. */
  constructor(readonly level: number, ease = 1, few = false) {
    this.beat = at([0.68, 0.6, 0.55, 0.5, 0.46, 0.42], level);
    const p = at([0.1, 0.09, 0.08, 0.07, 0.065, 0.06], level); this.perfect = p * ease; this.good = p * 1.9;
    const n = at(few ? [5, 6, 7, 8, 9, 10] : [6, 8, 10, 12, 14, 16], level), r = at([RHYTHM[0], RHYTHM[1], RHYTHM[1], RHYTHM[2], RHYTHM[2], RHYTHM[3]], level);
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
  get score() { return Math.max(0, this.holes.reduce((a, h) => a + (h.hit === 'perfect' ? 1 : h.hit === 'good' ? 0.65 : 0), 0) - this.strays * 0.35) / this.holes.length; }
  get stars(): Stars { return toStars(this.score); }
}

export class Fire {
  heat = 0.15; done = 0; t = 0; inside = 0;
  v = 0;
  readonly width: number; readonly need: number; private speed: number;
  /** Seconds before the flame settles by itself, so the game always ends. */
  readonly limit: number;
  /** `part`: how much of a whole fire it is, when it is one step of a dish. */
  constructor(readonly level: number, ease = 1, part = 1) { this.limit = 13 * part;
    this.width = at([0.36, 0.32, 0.28, 0.25, 0.22, 0.2], level) * ease; this.speed = at([0.5, 0.7, 0.9, 1.1, 1.3, 1.5], level); this.need = at([4.5, 5, 5.5, 6, 6.5, 7], level) * part;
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
  get score() { return Math.min(1, this.inside / Math.max(0.1, this.t - GRACE)); }
  get stars(): Stars { return toStars(this.score); }
}
/** Time to bring the flame up before it counts. */
export const GRACE = 1.6;

/** Woodwork: a mark sweeps back and forth, tap while it is over the nail. */
export class Nail {
  t = 0; i = 0; readonly hits: Hit[] = []; readonly n: number; readonly period: number; readonly perfect: number; readonly good: number;
  /** `few`: fewer nails, when sawing came before. */
  constructor(readonly level: number, ease = 1, few = false) { this.n = at(few ? [3, 4, 4, 5, 5, 6] : [5, 5, 6, 6, 7, 8], level); this.period = at([2.2, 1.9, 1.65, 1.45, 1.3, 1.15], level); const p = at([0.1, 0.09, 0.08, 0.07, 0.065, 0.06], level); this.perfect = p * ease; this.good = p * 2.2; }
  /** -1 to 1; 0 is right over the nail. */
  get pos() { return Math.sin((this.t / this.period) * Math.PI * 2 + 1.2); }
  get over() { return this.i >= this.n; }
  get progress() { return this.i / this.n; }
  update(dt: number) { this.t += dt; }
  tap(): Hit | null { if (this.over) return null; const d = Math.abs(this.pos), h: Hit = d <= this.perfect * 1.6 ? 'perfect' : d <= this.good * 1.6 ? 'good' : 'miss'; this.hits.push(h); this.i++; return h; }
  get score() { return this.hits.reduce((a, h) => a + (h === 'perfect' ? 1 : h === 'good' ? 0.65 : 0), 0) / this.n; }
  get stars(): Stars { return toStars(this.score); }
}

/** Pottery: a tool slides down the turning clay by itself. Holding presses it in, letting go draws it out, and what it leaves should come close to the shape inside.
 *  There is no difficulty that goes up and down here. The pottery LV decides: the hand gets help, and the shapes get stranger. */
export class Clay {
  static readonly ROWS = 120; static readonly TIME = 9; static readonly LEAD = 1.5;
  /** Where the tool went at each height, 1 = never touched. */
  private readonly path: number[] = Array(Clay.ROWS).fill(1);
  /** The clay left at each height. Wet clay has no sharp steps: it settles into a smooth line around what was cut. */
  readonly cut: number[] = Array(Clay.ROWS).fill(1); /** How far down the tool is: 0 the rim, 1 the foot. It starts above, to give time to press in. */ y = -Clay.LEAD / Clay.TIME; /** How far from the middle the tool is. */ x = 1.06; private v = 0; private row = 0; readonly help: number;
  constructor(readonly form: Form, readonly lv = 1, readonly ease = 1) { this.help = at([0, 0, 0.25, 0.45, 0.6, 0.7], lv); }
  /** The shape to reach, at a height. */
  goal(y: number) { return along(this.form.r, y); }
  get deep() { return this.y >= 0 && this.x < this.goal(this.y) - 0.07; }
  get over() { return this.row >= Clay.ROWS; }
  get progress() { return this.row / Clay.ROWS; }
  update(dt: number, hold: boolean) {
    for (let left = dt; left > 0 && !this.over; left -= 1 / 120) { const d = Math.min(left, 1 / 120), goal = this.goal(this.y), in_ = goal - this.x; // small steps, so a slow screen plays the same
      this.v += ((hold ? -0.72 : 0.8) - this.v) * Math.min(1, d * 14); let go = this.v; if (in_ > 0 && go < 0) go *= 1 - this.help; if (in_ > 0) go += in_ * this.help * 2.6; // the steady hand: slower past the shape, and eased back out
      this.x = Math.max(0.2, Math.min(1.06, this.x + go * d)); this.y += d / Clay.TIME;
      while (this.row < Clay.ROWS && this.y >= this.row / (Clay.ROWS - 1)) this.path[this.row++] = Math.min(1, this.x);
    }
    for (let i = 0; i < this.row; i++) { let n = 0, sum = 0; for (let k = Math.max(0, i - 7); k <= Math.min(this.row - 1, i + 7); k++) { const m = 8 - Math.abs(k - i); sum += this.path[k] * m; n += m; } this.cut[i] = sum / n; }
  }
  /** 1 on the shape, 0 far from it. Close is good enough. */
  private near(i: number) { return Math.max(0, Math.min(1, 1 - (Math.abs(this.cut[i] - this.goal(i / (Clay.ROWS - 1))) - 0.05 * this.ease) / 0.2)); }
  get score() { return this.row ? this.cut.slice(0, this.row).reduce((a, _, i) => a + this.near(i), 0) / this.row : 0; }
  get stars(): Stars { return toStars(this.score); }
  /** The piece as it was cut, to keep. */
  get shape() { return packShape((t) => { const i = t * (Clay.ROWS - 1), l = this.cut.slice(Math.max(0, Math.round(i) - 2), Math.round(i) + 3); return l.reduce((a, b) => a + b, 0) / l.length; }); }
}

type Rand = () => number;
/** How hard an exploring game is: 0 normal, 1 hard, 2 expert. The harder two have traps, and three trap hits end the round. */
export type Tier = 0 | 1 | 2;
export const TIERS: Tier[] = [0, 1, 2], HEARTS = 3;
/** What every exploring game shares: traps cost hearts, and a round without hearts is over at one star. */
abstract class Trip {
  hearts = HEARTS; constructor(readonly tier: Tier) {}
  /** What the pet that came along still has to give, and what it did just now, for the screen to show. */
  aid: Aid = NO_AID; saved: 'guard' | 'grace' | null = null;
  /** Brings a pet's skill into the round. */
  bring(a: Aid): this { this.aid = { ...a }; return this; }
  protected use(k: 'guard' | 'grace') { if (this.aid[k] <= 0) return false; this.aid[k]--; this.saved = k; return true; }
  protected hurt() { if (this.tier && !this.use('guard')) this.hearts--; }
  get out() { return this.hearts <= 0; }
  protected rate(s: Stars): Stars { return this.out ? 1 : s; }
}
/** Meadow: slide a basket under falling petals, and out from under the bees. Positions run 0 to 1. */
export class Basket extends Trip {
  x = 0.5; t = 0; got = 0; gone = 0; stung = 0; readonly drops: { x: number; at: number; sway: number; kind: number; hit: boolean | null; trap?: boolean }[] = []; readonly fall: number; readonly half: number;
  constructor(r: Rand, tier: Tier = 0, readonly n = 18) {
    super(tier); this.fall = [2.6, 2.2, 1.9][tier]; this.half = [0.11, 0.1, 0.09][tier]; const pace = [1, 0.95, 0.86][tier];
    for (let i = 0; i < n; i++) this.drops.push({ x: 0.1 + r() * 0.8, at: 0.6 + i * (0.95 - i * 0.018) * pace, sway: r() * 6, kind: Math.floor(r() * 3), hit: null });
    // bees fly in between two petals, never right on top of either
    const good = [...this.drops], bees = [0, 6, 10][tier]; for (let b = 0; b < bees; b++) { const i = 1 + Math.floor(((b + 0.5) * (n - 2)) / bees), a = good[i], c = good[i + 1], x = Array.from({ length: 6 }, () => 0.1 + r() * 0.8).sort((p, q) => Math.min(Math.abs(q - a.x), Math.abs(q - c.x)) - Math.min(Math.abs(p - a.x), Math.abs(p - c.x)))[0]; this.drops.push({ x, at: (a.at + c.at) / 2, sway: r() * 6, kind: 0, hit: null, trap: true }); }
    this.drops.sort((p, q) => p.at - q.at);
  }
  pos(d: this['drops'][number]) { const p = (this.t - d.at) / this.fall; return { x: d.x + Math.sin(d.sway + p * 7) * 0.04, y: p }; }
  /** What landed just now: caught, missed or a sting. */
  update(dt: number) { dt *= this.aid.pace; this.t += dt; const now: ('got' | 'gone' | 'trap')[] = []; for (const d of this.drops) { if (d.hit !== null) continue; const p = this.pos(d); if (p.y >= 0.86) { d.hit = Math.abs(p.x - this.x) <= this.half; if (d.trap) { if (d.hit) { this.stung++; this.hurt(); now.push('trap'); } continue; } if (!d.hit && this.use('grace')) d.hit = true; if (d.hit) this.got++; else this.gone++; now.push(d.hit ? 'got' : 'gone'); } } return now; }
  /** Where the next petal and any bee in the air will come down. */
  get landing() { const next = this.drops.find((d) => d.hit === null && !d.trap); return this.drops.filter((d) => d === next || (d.trap && d.hit === null && this.t >= d.at)).map((d) => ({ x: d.x + Math.sin(d.sway + 0.86 * 7) * 0.04, trap: !!d.trap })); }
  get over() { return this.out || this.got + this.gone >= this.n; }
  get stars(): Stars { return this.rate(toStars(this.got / this.n)); }
}
/** Forest: nine stumps, tap whatever pops up, but not the spiky ones. */
export class Pop extends Trip {
  t = 0; got = 0; readonly ups: { hole: number; at: number; kind: number; hit: boolean; trap?: boolean }[] = []; readonly stay: number; readonly end: number;
  constructor(r: Rand, tier: Tier = 0, readonly n = 18) {
    super(tier); this.stay = [1.35, 1.15, 0.95][tier]; const gap = [0.8, 0.72, 0.64][tier], traps = [0, 6, 10][tier], all = n + traps, bad = new Set<number>(); while (bad.size < traps) bad.add(2 + Math.floor(r() * (all - 2)));
    const last = [-1, -1]; for (let i = 0; i < all; i++) { let h = Math.floor(r() * 9); while (last.includes(h)) h = (h + 4) % 9; last.shift(); last.push(h); this.ups.push({ hole: h, at: 0.7 + i * gap, kind: Math.floor(r() * 3), hit: false, trap: bad.has(i) }); } this.end = this.ups.at(-1)!.at + this.stay + 0.3;
  }
  update(dt: number) { dt *= this.aid.pace; const was = this.t; this.t += dt; for (const u of this.ups) { const end = u.at + this.stay; if (!u.hit && !u.trap && was < end && this.t >= end && this.use('grace')) { u.hit = true; this.got++; } } }
  /** Stumps where something is about to pop up. */
  get soon() { return this.ups.filter((u) => this.t >= u.at - 0.55 && this.t < u.at); }
  up(hole: number) { return this.ups.find((u) => u.hole === hole && !u.hit && this.t >= u.at && this.t < u.at + this.stay); }
  tap(hole: number): 'got' | 'trap' | false { const u = this.up(hole); if (!u) return false; u.hit = true; if (u.trap) { this.hurt(); return 'trap'; } this.got++; return 'got'; }
  get over() { return this.out || this.t > this.end || this.got >= this.n; }
  get stars(): Stars { return this.rate(toStars(this.got / this.n)); }
}
/** River: hold to raise the float, let go to sink it, stay with the fish. Urchins drift in beside its path. */
export class Fish extends Trip {
  t = 0; y = 0.3; v = 0; done = 0; half: number; readonly limit = 16; readonly need = 6.5; private readonly quick: number;
  /** An urchin blinks for WARN seconds, then stings until it leaves. */
  readonly traps: { y: number; at: number; hit: boolean }[] = []; static readonly WARN = 0.9; static readonly STAY = 2.4; static readonly REACH = 0.075;
  constructor(private a: number, tier: Tier = 0) {
    super(tier); this.half = [0.15, 0.13, 0.115][tier]; this.quick = [1, 1.12, 1.25][tier];
    // each one waits close to where the fish will pass, but never on its way: who stays with the fish is safe
    for (let i = 0; i < [0, 4, 6][tier]; i++) { const at = 2 + i * [0, 3, 2.1][tier], path = Array.from({ length: 13 }, (_, k) => this.fishAt(at + (k / 12) * Fish.STAY)), near = (y: number) => Math.min(...path.map((p) => Math.abs(p - y))); const ys = Array.from({ length: 45 }, (_, k) => 0.06 + k * 0.02); this.traps.push({ y: ys.sort((p, q) => Math.abs(near(p) - 0.17) - Math.abs(near(q) - 0.17))[0], at, hit: false }); }
  }
  private fishAt(t: number) { t *= this.quick; return 0.5 + Math.sin(t * 0.9 + this.a) * 0.24 + Math.sin(t * 2.1 + this.a * 2) * 0.12; }
  bring(a: Aid) { this.half *= 1 + a.grace * 0.1; return super.bring(a); }
  get fish() { return this.fishAt(this.t); }
  /** Where the fish will be in a moment. */
  get ahead() { return this.fishAt(this.t + 0.7); }
  get on() { return Math.abs(this.fish - this.y) <= this.half; }
  get progress() { return Math.min(1, this.done / this.need); }
  get over() { return this.out || this.progress >= 1 || this.t >= this.limit; }
  /** Urchins in the water now; `live` ones sting. */
  get near() { return this.traps.filter((q) => !q.hit && this.t >= q.at && this.t < q.at + Fish.STAY).map((q) => ({ y: q.y, live: this.t >= q.at + Fish.WARN, q })); }
  /** True when the float just touched an urchin. */
  update(dt: number, hold: boolean): boolean { dt *= this.aid.pace; this.t += dt; this.v += (hold ? 2.6 : -2.3) * dt; this.v *= Math.exp(-3.6 * dt); this.y += this.v * dt; if (this.y < 0 || this.y > 1) { this.y = Math.max(0, Math.min(1, this.y)); this.v = 0; } if (this.on) this.done += dt; const n = this.near.find((k) => k.live && Math.abs(k.y - this.y) <= Fish.REACH); if (n) { n.q.hit = true; this.hurt(); } return !!n; }
  /** Quick catches score best: everyone lands the fish in the end. */
  get stars(): Stars { return this.rate(this.progress < 1 ? 1 : this.t < 11.5 ? 3 : 2); }
}
/** Cave: find the pairs. Looking around costs nothing until the same mistakes pile up. Harder rounds hide spiders, and show every card once at the start. */
export class Match extends Trip {
  /** What is on each card; -1 is a spider. */
  readonly cards: number[]; open: number[] = []; readonly found = new Set<number>(); wrong = 0; wait = 0; peek: number; readonly rows: number; readonly pairs: number;
  constructor(r: Rand, tier: Tier = 0) {
    super(tier); this.pairs = [6, 5, 6][tier]; this.rows = [3, 3, 4][tier]; this.peek = [0, 2.6, 3][tier];
    this.cards = [...Array.from({ length: this.pairs * 2 }, (_, i) => i >> 1), ...Array(4 * this.rows - this.pairs * 2).fill(-1)]; for (let i = this.cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]]; }
  }
  bring(a: Aid) { if (a.light || a.pace < 1) this.peek += this.tier ? 1.6 : 2; return super.bring({ ...a, pace: 1 }); } // nothing else here runs on time
  update(dt: number) { if (this.peek > 0) this.peek -= dt; if (this.wait > 0 && (this.wait -= dt) <= 0) this.open = []; }
  up(i: number) { return this.peek > 0 || this.found.has(i) || this.open.includes(i); }
  tap(i: number): 'open' | 'pair' | 'wrong' | 'trap' | null {
    if (!(i in this.cards) || this.peek > 0 || this.out || this.found.has(i) || this.open.includes(i) || this.wait > 0) return null;
    this.open.push(i); if (this.cards[i] < 0) { this.hurt(); this.wait = 0.8; return 'trap'; } if (this.open.length < 2) return 'open';
    const [a, b] = this.open; if (this.cards[a] === this.cards[b]) { this.found.add(a).add(b); this.open = []; return 'pair'; }
    if (!this.use('grace')) this.wrong++; this.wait = 0.8; return 'wrong';
  }
  get over() { return this.out || this.found.size === this.pairs * 2; }
  get stars(): Stars { const [a, b] = [[6, 11], [3, 7], [4, 9]][this.tier]; return this.rate(this.wrong <= a ? 3 : this.wrong <= b ? 2 : 1); }
}
/** Hill: flowers glow in order, tap them back. In harder rounds some flash red: those must be left out. */
export class Echo extends Trip {
  readonly seq: number[]; round = 0; at = 0; wrong = 0; private t = 0; showing = true; readonly lengths: number[]; readonly gap: number; private readonly shows: { i: number; trap: boolean }[][];
  constructor(r: Rand, tier: Tier = 0) {
    super(tier); this.lengths = [[3, 4, 5], [3, 4, 5], [4, 5, 6]][tier]; this.gap = [0.62, 0.58, 0.52][tier]; this.seq = Array.from({ length: this.lengths[2] }, () => Math.floor(r() * 5));
    this.shows = this.lengths.map((n, k) => { const l = this.seq.slice(0, n).map((i) => ({ i, trap: false })), traps = tier === 0 ? 0 : tier === 1 ? 1 : k ? 2 : 1; for (let q = 0; q < traps; q++) l.splice(1 + Math.floor(r() * (l.length - 1)), 0, { i: Math.floor(r() * 5), trap: true }); return l; });
  }
  get len() { return this.lengths[this.round] ?? 0; }
  get rounds() { return this.lengths.length; }
  /** The flower glowing now while the pattern plays, and whether it is a red one. */
  get lit(): { i: number; trap: boolean; n: number } | null { const l = this.shows[this.round] ?? [], n = Math.floor((this.t - 0.7) / this.gap); return this.showing && n >= 0 && n < l.length && (this.t - 0.7) % this.gap < this.gap * 0.72 ? { ...l[n], n } : null; }
  /** One slip less than in the other games: here a single one costs a star. */
  bring(a: Aid) { return super.bring({ ...a, grace: Math.max(0, a.grace - 1) }); }
  private idle = 0; private lamp = true;
  /** With a light along, the next flower glows after a moment of thought, once a round. */
  get hint(): number | null { return this.aid.light && this.lamp && !this.showing && !this.over && this.idle > 2 ? this.seq[this.at] : null; }
  update(dt: number) { dt *= this.aid.pace; if (!this.showing) this.idle += dt; if (this.showing && (this.t += dt) > 0.7 + (this.shows[this.round]?.length ?? 0) * this.gap) this.showing = false; }
  private replay() { this.showing = true; this.t = 0; this.at = 0; }
  tap(i: number): 'ok' | 'round' | 'wrong' | null {
    if (this.showing || this.over) return null; if (this.hint !== null) this.lamp = false; this.idle = 0;
    if (this.seq[this.at] !== i) { const red = this.tier > 0 && this.shows[this.round].some((q) => q.trap && q.i === i); if ((red && this.use('guard')) || this.use('grace')) { this.replay(); return 'wrong'; } this.wrong++; if (this.tier) this.hearts--; if (this.wrong >= 6) this.round = this.rounds; else this.replay(); return 'wrong'; }
    if (++this.at < this.len) return 'ok'; this.round++; this.lamp = true; if (!this.over) this.replay(); return 'round';
  }
  get over() { return this.out || this.round >= this.rounds; }
  get stars(): Stars { return this.rate(this.wrong === 0 ? 3 : this.wrong <= 2 ? 2 : 1); }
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
