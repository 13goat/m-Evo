import { HEAD_IDS, type HeadId } from '../data/heads';
import { GIFT, MAPS } from '../data/zones';
import { BED_DYES, DYES, fullSet, PIECE_IDS, piecePrice, setOf, SLOTS, slotOf, type BedDye, type Dye, type PieceId, type Slot, type Worn } from '../data/costume';
import { FURN, FURN_IDS, goes, type FurnId, type Spot } from '../data/furniture';
import { CROP_IDS, CROPS, ITEM_IDS, ITEMS, RARE_IDS, WATER_CUT, type Bag, type CropId, type ItemId } from '../data/items';
import { AWAY, DUST_COINS, DUST_EVERY, DUST_MAX, GATHERS, GATHER_MAX, JOB_IDS, JOBS, VISIT, type Job } from '../data/jobs';
import { CRAFT_IDS, craftsOf, easeOf, FIRST_XP, leastOf, lvOf, OLD_XP, spotCraft, tripXp, WORK_XP, type CraftId } from '../data/crafts';
import { HOUR, isNight, MORNING, SLEEP, WAKE } from '../data/day';
import type { L } from '../data/lang';
import { PET_IDS, PETS, type PetId } from '../data/pets';
import { CRITTER_IDS, isSpot, PLOTS, reach, ROOM, SPOT_IDS, SPOTS, ZONES, type CritterId, type Place, type SpotId, type Zone } from '../data/places';
import type { Shape } from '../data/clay';
import { bare, blessed, BLESSINGS, blessOf, HANDMADE, okMark } from '../data/hand';
import { ALTAR, ARTS, type Art } from '../data/god';
import { handmade, RECIPE, RECIPES, type Kind, type Recipe } from '../data/recipes';
import { weatherAt, type Weather } from '../data/weather';
import { nextLevel, type Stars, type Tier } from './mini';
import { CALL, CARRY, DIG, SCENT } from '../data/skills';
import { pick, rng } from './rng';
import { CARE } from './company';
import { WORK_LV, WORK_N } from '../data/workshop';
import { clash, cozy, fits, freeSpot, onBench, riders, yardFits, yardSpot, type Placed } from './room';

/** The first minute, in order. `free` is the open game after it. */
export const STEPS = ['meet', 'gather', 'craftBed', 'placeBed', 'gift', 'craftHood', 'pet', 'evolve', 'flame', 'free'] as const;
export type Step = (typeof STEPS)[number];
export interface Order { needs: Bag; coins: number; shards: number }
/** The next thing to do towards getting an item, as something the interface can lead the player to. */
export type Way = { do: 'deliver' } | { do: 'craft'; id: string; item: ItemId } | { do: 'plant' | 'harvest'; item: ItemId; crop: CropId } | { do: 'wait'; item: ItemId; crop: CropId; ripe: number } | { do: 'pick'; item: ItemId; zone: 'camp' | 'farm' } | { do: 'gift'; item: ItemId; pet: PetId } | { do: 'trip'; item: ItemId; spot: SpotId };
/** A finished piece, with its own shape if it has one. */
export interface Gift { id: FurnId; s?: Shape }
/** A piece with a shape of its own, and where it is: in the store or standing somewhere, by its place in that list. */
export interface Work { at: Spot | 'store'; i: number; id: FurnId; s: Shape }
export interface Plot { crop: CropId; /** When it will be ripe, ms. */ ripe: number; start: number; wet: boolean }
export type Offer = { kind: 'packet'; id: CropId } | { kind: 'furn'; id: FurnId } | { kind: 'piece'; id: PieceId } | { kind: 'item'; id: ItemId; n: number };
export type News = { zone: Zone } | { spot: SpotId } | { pet: PetId } | { recipe: string } | { plots: number } | { room: number } | { set: string } | { craft: CraftId; lv: number };
/** Points a piece of work or a trip gave to a skill, and the LV before and after. */
export interface Gain { k: CraftId; n: number; was: number; lv: number }
/** One piece of work for a fairy's double. */
export type Task = { do: 'harvest' | 'water'; i: number } | { do: 'gather'; item: ItemId; n: number } | { do: 'sweep'; id: number };
/** What a piece of work brought home. */
export interface Done { item: ItemId | null; n: number; coins: number }
/** A patch of dust at home. `x` and `y` are shares of the room, 0 to 1. */
export interface Dust { id: number; x: number; y: number }
export interface State {
  v: 1; step: Step; picked: boolean[]; bed: { dye: BedDye; fire: boolean; at: [number, number] | null } | null; lamp: boolean; /** Where the lantern stands, once it was moved. Until then it stands beside the bed. */ lampAt: [number, number] | null; /** The time of day, 0 to 24, and whether that is night. */ hour: number; night: boolean;
  inv: Record<ItemId, number>; /** How many of what was cooked or woven are two-star and three-star work. */ fine: Partial<Record<ItemId, [two: number, three: number]>>; coins: number; orders: number;
  pets: Record<PetId, { bond: number; evo: boolean }>; pal: PetId; ask: Partial<Record<PetId, Order>>; /** When each pet last got some attention, in seconds of play. */ cared: Partial<Record<PetId, number>>;
  plots: (Plot | null)[]; packets: CropId[];
  made: string[]; stars: Record<string, Stars>; /** How hard each crafting game is just now. It goes up and down. */ skill: Record<string, number>; /** Points in each skill. They only grow. */ xp: Record<CraftId, number>;
  pieces: PieceId[]; head: HeadId; worn: Worn; dyes: Partial<Record<PieceId, Dye>>;
  furn: Partial<Record<FurnId, number>>; /** Pieces in the store that have a shape of their own. They are counted in `furn` too. */ clay: { id: FurnId; s: Shape }[]; room: { items: Placed[]; wall: number; floor: number }; /** The workshop, decorated like the home. */ work: { items: Placed[]; wall: number; floor: number }; /** What lies on the altar of art, one work for each art. They still count in `furn`. */ altar: Partial<Record<Art, Gift>>; /** Has the god of art come, and is it resting until morning? */ god: { here: boolean; rest: boolean }; /** What stands in the front yard, in yard cells. */ yard: Placed[]; cozyPaid: number;
  critters: Partial<Record<CritterId, number>>; missed: number; /** The hardest exploring level open at each spot, and rare things ever found. */ tier: Partial<Record<SpotId, number>>; finds: Partial<Record<ItemId, number>>;
  /** Fairies that have lent their double, what it does (null = resting) and how often it has helped. */ doubles: Partial<Record<SpotId, { job: Job | null; n: number }>>; dust: { at: number; list: Dust[] };
  /** The double helping right now and when it leaves; or nobody, and when the next one comes. */ visit: { who: SpotId | null; at: number; last: SpotId | null };
  shop: { day: number; bought: number[] }; giftAt: number; showAt: number; seed: number;
  clock: number; times: Partial<Record<Step, number>>;
}
export const CAMP_NODES = 3, BOND_FIRST = 3;
export const GIFT_EVERY = 3 * 60_000, SHOW_EVERY = 60_000, SHOP_EVERY = 5 * 60_000;
/** After evolving, every so much more bond earns a present. */
export const FRIEND_EVERY = 10, FRIEND_COINS = 40;
export const COZY_STEPS = [8, 16, 26, 38, 52, 68, 90, 115, 145, 180];

/** Points for everything made before skills existed. */
export function oldXp(made: string[], stars: Record<string, Stars>): Record<CraftId, number> {
  const xp = Object.fromEntries(CRAFT_IDS.map((k) => [k, 0])) as Record<CraftId, number>;
  for (const r of RECIPES) if (made.includes(r.id)) for (const k of craftsOf(r)) xp[k] = Math.min(OLD_XP, xp[k] + FIRST_XP + (WORK_XP[stars[r.id]] ?? 1));
  return xp;
}

export const fresh = (seed = Math.floor(Math.random() * 1e9)): State => ({
  v: 1, step: 'meet', picked: Array(CAMP_NODES).fill(false), bed: null, lamp: false, lampAt: null, hour: MORNING, night: false,
  inv: Object.fromEntries(ITEM_IDS.map((i) => [i, 0])) as State['inv'], fine: {}, coins: 0, orders: 0,
  pets: Object.fromEntries(PET_IDS.map((p) => [p, { bond: 0, evo: false }])) as State['pets'], pal: 'slime', ask: {}, cared: {},
  plots: Array(12).fill(null), packets: ['carrot', 'cotton'], made: [], stars: {}, skill: { sew: 0, fire: 0, wood: 0 }, xp: { wood: 0, carve: 0, paint: 0, clay: 0, sew: 0, cook: 0 },
  pieces: SLOTS.map((k) => `fox_${k}` as PieceId), head: 'naru', worn: Object.fromEntries(SLOTS.map((k) => [k, `fox_${k}`])) as Worn, dyes: {},
  furn: {}, clay: [], room: { items: [], wall: 0, floor: 0 }, work: { items: [], wall: 1, floor: 2 }, altar: {}, god: { here: false, rest: false }, yard: [], cozyPaid: 0, critters: {}, missed: 0, tier: {}, finds: {}, doubles: {}, dust: { at: 0, list: [] }, visit: { who: null, at: 0, last: null },
  shop: { day: 0, bought: [] }, giftAt: 0, showAt: 0, seed, clock: 0, times: {},
});

/** Every rule of the game. No Phaser and no DOM here. An action returns false (or null) when it is not allowed now. */
export class Game {
  news: News[] = [];
  /** Set while another save is being swapped in, so leaving the page does not write over it. */ hold = false;
  constructor(public s: State = fresh(), private changed: (step: Step | null) => void = () => {}, public now: () => number = Date.now) { this.greet(); }

  private to(step: Step) { this.s.times[this.s.step] = Math.round(this.s.clock * 10) / 10; this.s.step = step; this.changed(step); }
  private at(...steps: Step[]) { return steps.includes(this.s.step); }
  private roll() { this.s.seed = (this.s.seed + 1) >>> 0; return rng(this.s.seed * 7919); }
  get free() { return this.s.step === 'free'; }
  add(bag: Bag) { for (const [k, n] of Object.entries(bag)) this.s.inv[k as ItemId] += n!; }
  has(bag: Bag) { return Object.entries(bag).every(([k, n]) => this.s.inv[k as ItemId] >= n!); }
  /** Uses things up: the plainest first, or the best first when they are given to a pet. */
  private take(bag: Bag, best = false) { if (!this.has(bag)) return false; for (const [k, n] of Object.entries(bag) as [ItemId, number][]) { const f = this.s.fine[k]; if (f) { const [, two, three] = this.split(k, n, best); f[0] -= two; f[1] -= three; if (!f[0] && !f[1]) delete this.s.fine[k]; } this.s.inv[k] -= n; } return true; }
  /** How `n` of an item would be made up: one, two and three-star ones. */
  private split(k: ItemId, n: number, best: boolean): [number, number, number] { const [b, c] = this.s.fine[k] ?? [0, 0], a = this.s.inv[k] - b - c, have = [a, b, c], out: [number, number, number] = [0, 0, 0]; for (const i of best ? [2, 1, 0] : [0, 1, 2]) { out[i] = Math.min(n, have[i]); n -= out[i]; } return out; }
  /** Extra bond for giving well-made food or cloth: none for one star, up to two for three. Gathered things have no stars. */
  bonus(needs: Bag): number { const made = (Object.entries(needs) as [ItemId, number][]).filter(([k]) => RECIPE[k]?.tab === 'cook'); let n = 0, sum = 0; for (const [k, m] of made) { const q = this.split(k, Math.min(m, this.s.inv[k]), true); n += m; sum += q[1] + q[2] * 2; } return n ? Math.round(sum / n) : 0; }
  /** The bond an order gives if it is handed over now. */
  bondFor(p: PetId) { const o = this.s.ask[p]; return o ? (this.set === 'slime' ? 2 : 1) + this.bonus(o.needs) : 0; }
  /** Adds bond. Past evolving, every FRIEND_EVERY points bring a present from the pet. */
  private befond(p: PetId, n: number): Bag | null { const q = this.s.pets[p], was = Math.floor(q.bond / FRIEND_EVERY); q.bond += n; if (!q.evo || Math.floor(q.bond / FRIEND_EVERY) === was) return null; const bag: Bag = { [PETS[p].gift]: 3 }; this.add(bag); this.s.coins += FRIEND_COINS; return bag; }
  /** Petting, carrying, presents, orders and trips together all count. Returns whether the pet had been sulking. */
  care(p: PetId) { const was = this.sulky(p); this.s.cared[p] = this.s.clock; return was; }
  /** Has nobody cared for this pet in a long time? It only shows: bond never goes down. */
  sulky(p: PetId) { return this.free && this.petHere(p) && this.s.clock - (this.s.cared[p] ??= this.s.clock) > CARE; }
  /** How much bond a rare find is worth to a pet. */
  treatBond(i: ItemId) { return ITEMS[i].sell >= 100 ? 8 : 4; }
  treat(p: PetId, i: ItemId): { bond: number; present: Bag | null } | null { if (!this.free || !this.petHere(p) || !RARE_IDS.includes(i) || !this.take({ [i]: 1 })) return null; const bond = this.treatBond(i), present = this.befond(p, bond); this.care(p); this.changed(null); return { bond, present }; }
  /** How brightly something made by hand shines: its best stars so far. Bought things are plain until they are made. */
  shine(id: string): Stars { return this.s.stars[id] ?? 1; }
  /** How cozy the home and its yard are now, with the stars of each piece counted. */
  get cozyScore() { return cozy([...this.s.room.items, ...this.s.work.items, ...this.s.yard], (id) => this.shine('f_' + id)); }
  get wornShine(): Partial<Record<PieceId, Stars>> { return Object.fromEntries(Object.values(this.s.worn).filter((p) => this.shine(p!) > 1).map((p) => [p, this.shine(p!)])); }
  private pay(n: number) { if (this.s.coins < n) return false; this.s.coins -= n; return true; }
  get set() { return fullSet(this.s.worn); }

  // ---- the first minute at camp
  meet() { if (!this.at('meet')) return false; this.to('gather'); return true; }
  /** The three plants at camp. They grow back once the game is open. */
  gather(i: number, item: ItemId, n: number) {
    if (!(i in this.s.picked) || this.s.picked[i] || !this.at('gather', 'free')) return false;
    this.s.picked[i] = true; this.s.inv[item] += n + this.extra;
    if (this.s.step === 'gather' && this.s.picked.every(Boolean)) this.to('craftBed'); else this.changed(null);
    return true;
  }
  regrow(i: number) { if (!this.free || !this.s.picked[i]) return false; this.s.picked[i] = false; this.changed(null); return true; }
  placeBed(x: number, y: number) { if (!this.at('placeBed')) return false; this.s.bed!.at = [Math.round(x), Math.round(y)]; this.s.pets.slime.bond++; this.to('gift'); return true; }
  /** Something small a pet leaves on the ground. */
  takeGift(p: PetId) {
    if (!this.at('gift', 'free') || !this.petHere(p)) return null;
    const item = PETS[p].gift; this.s.inv[item]++;
    if (this.at('gift')) this.to('craftHood'); else this.changed(null);
    return item;
  }
  pet() { if (!this.at('pet')) return false; if (++this.s.pets.slime.bond >= BOND_FIRST) this.to('evolve'); else this.changed(null); return true; }
  forage(item: ItemId, n: number) { if (!this.free) return false; this.s.inv[item] += n + this.extra; this.changed(null); return true; }
  /** More from everything picked off the ground. */
  get extra() { return this.set === 'potchomp' ? 1 : 0; }

  // ---- what is open
  petHere(p: PetId) { return p === 'slime' || (this.free && (this.s.orders >= PETS[p].at || this.earned(p))); }
  /** Some pets come for what was done, not for orders. All of it only ever grows, so nobody leaves again. */
  private earned(p: PetId) {
    const s = this.s; return p === 'potchomp' ? this.lv('clay') >= 3 : p === 'tapillow' ? this.tierOf('hill') >= 1 : p === 'pangem' ? this.tierOf('cave') >= 2
      : p === 'axorain' && SPOT_IDS.flatMap((k) => SPOTS[k].rare).filter(([, c]) => s.critters[c]).length >= 4;
  }
  /** Welcomes whoever has just been earned, also in a save from before they existed. */
  private greet() { if (!this.free) return; for (const p of PET_IDS) if (PETS[p].earn && this.petHere(p) && !this.s.ask[p]) { this.s.ask[p] = this.makeOrder(p); this.news.push({ pet: p }); } }
  zoneOpen(z: Zone) { return z === 'camp' || (this.free && this.s.orders >= ZONES[z].at && (z !== 'workshop' || this.lv('wood') >= WORK_LV)); }
  /** Can Naru walk there right now? */
  placeOpen(p: Place) { return isSpot(p) ? this.spotOpen(p) && (p !== 'hill' || this.s.night) : this.zoneOpen(p); }
  spotOpen(k: SpotId) { return this.free && this.s.orders >= SPOTS[k].at; }
  get plotCount() { return reach(PLOTS, this.s.orders); }
  get roomSize() { return reach(ROOM, this.s.orders); }
  /** The next order count that opens something, with what it opens. */
  next(): { at: number; what: L[] } | null {
    const all: [number, L][] = [
      ...Object.values(ZONES).filter((z) => z !== ZONES.workshop).map((z): [number, L] => [z.at, z.name]), ...SPOT_IDS.map((k): [number, L] => [SPOTS[k].at, SPOTS[k].name]),
      ...PET_IDS.map((p): [number, L] => [PETS[p].at, PETS[p].name]), ...PLOTS.map(([a, n]): [number, L] => [a, [`แปลงปลูก ${n} ช่อง`, `${n} farm plots`]]), ...ROOM.map(([a]): [number, L] => [a, ['ห้องกว้างขึ้น', 'A bigger room']]),
    ];
    const at = Math.min(...all.map(([a]) => a).filter((a) => a > this.s.orders));
    return Number.isFinite(at) ? { at, what: all.filter(([a]) => a === at).map(([, w]) => w) } : null;
  }

  // ---- crafting
  known(r: Recipe): boolean {
    const s = this.s;
    if (this.at('craftBed')) return r.id === 'bed';
    if (this.at('craftHood')) return r.id === 'slime_hat';
    if (this.at('flame')) return r.id === 'lamp' || r.id === 'bed_fire' || r.id === 'slime_wings';
    return this.free && s.orders >= r.at && (!r.evo || s.pets[r.evo].evo) && (!r.pet || this.petHere(r.pet));
  }
  recipes() { return RECIPES.filter((r) => this.known(r)); }
  /** One-off things that already exist. */
  owned(r: Recipe) {
    const o = r.out, s = this.s;
    return 'furn' in o ? o.furn === ALTAR && !!s.furn[ALTAR] : 'piece' in o ? s.pieces.includes(o.piece) : 'story' in o ? (o.story === 'lamp' ? s.lamp : o.story === 'bed_fire' ? !!s.bed?.fire : !!s.bed && this.free) : false;
  }
  canCraft(id: string) { const r = RECIPE[id]; return !!r && this.known(r) && !this.owned(r) && !this.short(r).length && this.has(this.cost(r)); }
  /** The first wings come free of cloth, so the flame step can be finished with what a new player holds. */
  cost(r: Recipe): Bag { return r.id === 'slime_wings' && this.at('flame') ? { fiber: 3 } : r.cost; }
  /** The mini-game is only required the first time a recipe is made. After that a pet can do it. */
  firstTime(id: string) { return !this.s.made.includes(id); }
  /** Who does the work when the player would rather not, and how well. */
  helper(kind: Kind): { pet: PetId; stars: Stars } {
    const own: Record<Kind, PetId | null> = { sew: null, wood: null, clay: 'potchomp', carve: 'pangem', paint: 'tapillow', fire: 'axorain' }, q = own[kind]; if (q && this.petHere(q) && this.s.pets[q].evo) return { pet: q, stars: 3 };
    const by: Record<Kind, PetId> = { sew: 'slime', wood: 'mandro', clay: 'mandro', carve: 'mandro', paint: 'loto', fire: 'purr' }, p = by[kind], s = this.s;
    if (this.petHere('loto') && s.pets.loto.evo) return { pet: 'loto', stars: 3 };
    return this.petHere(p) && s.pets[p].evo ? { pet: p, stars: 2 } : { pet: s.pal, stars: 1 };
  }
  /** Handicraft moves to the workshop when that opens. Until then it is made anywhere, so nobody loses a design. */
  workshopOnly(r: Recipe) { return handmade(r) && this.zoneOpen('workshop'); }
  // ---- skills: they grow by doing
  lv(k: CraftId) { return lvOf(this.s.xp[k]); }
  /** The skills that are not good enough yet for a design. */
  short(r: Recipe): { k: CraftId; need: number; lv: number }[] { return (Object.entries(r.needs ?? {}) as [CraftId, number][]).map(([k, need]) => ({ k, need, lv: this.lv(k) })).filter((q) => q.lv < q.need); }
  private mainLv(r: Recipe) { const k = craftsOf(r)[0]; return k ? this.lv(k) : 1; }
  /** How much wider the perfect mark is, and the fewest stars, for own work on a design. Its main skill decides; at a bench the perfect mark goes by the skill of that bench. */
  ease(r: Recipe, at: CraftId | null = null) { return easeOf(at ? this.lv(at) : this.mainLv(r)); }
  least(r: Recipe): Stars { return leastOf(this.mainLv(r)); }
  /** What the last piece of work or trip taught, for the screen to show. */
  gains: Gain[] = [];
  private learn(ks: CraftId[], n: number) { if (this.set === 'tapillow') n++; const shut = !this.zoneOpen('workshop'); this.gains = ks.map((k) => { const was = this.lv(k); this.s.xp[k] += n; const lv = this.lv(k); if (lv > was) this.news.push({ craft: k, lv }); return { k, n, was, lv }; }); if (shut && this.zoneOpen('workshop')) this.news.push({ zone: 'workshop' }); this.greet(); }
  /** Remembers the best stars. `played` is how the round really went, and sets how hard the next one is; pottery, carving and painting go by their LV alone. */
  private scored(r: Recipe, stars: Stars, played: Stars, kind: Kind) { this.s.stars[r.id] = Math.max(this.s.stars[r.id] ?? 0, stars) as Stars; if (kind in this.s.skill) this.s.skill[kind] = nextLevel(this.s.skill[kind], played); }
  practise(id: string, stars: Stars, kind: Kind = RECIPE[id]?.kind) { const r = RECIPE[id]; if (!r || !this.owned(r)) return false; this.gains = []; this.scored(r, Math.max(stars, this.least(r)) as Stars, stars, kind); this.changed(null); return true; }

  /** Materials are taken here, at the end, so leaving a mini-game half way costs nothing. Returns how many were made. `stars` is how the round went and `kind` which game it was; a practised hand never ends below `least`. */
  craft(id: string, stars: Stars = 1, byPet = false, dye: BedDye = 'rose', shape?: Shape, kind: Kind = RECIPE[id]?.kind): number {
    const r = RECIPE[id], s = this.s;
    if (!this.canCraft(id) || (byPet && this.firstTime(id) && this.free) || !BED_DYES.includes(dye) || !this.take(this.cost(r))) return 0;
    this.gains = []; const least = this.least(r); if (!byPet && stars < least) { this.scored(r, least, stars, kind); stars = least; } else if (byPet) s.stars[id] = Math.max(s.stars[id] ?? 0, stars) as Stars; else this.scored(r, stars, stars, kind);
    if (!byPet && this.free) this.learn(craftsOf(r), WORK_XP[stars] + (this.firstTime(id) ? FIRST_XP : 0));
    if (!s.made.includes(id)) s.made.push(id);
    const o = r.out; let n = 1;
    if ('item' in o) { n = o.n * (stars === 3 ? 2 : 1); s.inv[o.item] += n; if (stars > 1) { const f = (s.fine[o.item] ??= [0, 0]); f[stars - 2] += n; } } // three stars: a second helping
    if ('furn' in o) { s.furn[o.furn] = (s.furn[o.furn] ?? 0) + 1; if (shape && !byPet && okMark(o.furn, shape)) s.clay.push({ id: o.furn, s: shape }); }
    if ('piece' in o) { s.pieces.push(o.piece); this.setNews(o.piece); }
    if ('story' in o) { if (o.story === 'bed') s.bed = { dye, fire: false, at: null }; else if (o.story === 'bed_fire') s.bed!.fire = true; else { s.lamp = true; if (!s.night) this.setHour(SLEEP); } }
    if (stars === 2 && !this.at('craftBed', 'craftHood')) s.coins += 5;
    if (this.at('craftBed')) this.to('placeBed');
    else if (this.at('craftHood')) { this.wear('slime_hat'); s.pets.slime.bond++; this.to('pet'); }
    else if (this.at('flame')) { if (id === 'slime_wings') this.wear('slime_wings'); this.open(); }
    else this.changed(null);
    return n;
  }
  private open() { this.fillOrders(); this.s.giftAt = this.now() + GIFT_EVERY; this.to('free'); }
  recolorBed(dye: BedDye) { if (!this.s.bed || !this.free) return false; this.s.bed.dye = dye; this.changed(null); return true; }
  // ---- the day
  /** The plots the rain jar has just watered. Whoever shows them empties the list. */
  rained: number[] = [];
  private setHour(h: number) { const was = this.s.night; this.s.hour = h; this.s.night = isNight(h); if (was && !this.s.night) { this.s.god.rest = false; this.jarWaters(); } }
  /** A water jar in the garden gathers rain overnight and waters every thirsty plot at daybreak, once a day. More jars do not water more. */
  private jarWaters() { if (!this.s.yard.some((p) => p.id === 'jar')) return; for (let i = 0; i < this.plotCount; i++) if (this.water(i)) this.rained.push(i); }
  /** Time goes by once the game is open. `stay` holds the last moment of the night, so morning never comes while Naru is on the moonlit hill. */
  pass(secs: number, stay = false) {
    if (!this.free) return; const s = this.s, was = s.night, h = s.hour + secs / HOUR; if (stay && was && s.hour < WAKE && h >= WAKE) return;
    this.setHour(h % 24); if (s.night !== was) this.changed(null);
  }
  /** The moonlit hill only opens at night. Anyone may rest until dusk. */
  dusk() { if (!this.free || this.s.night) return false; this.setHour(SLEEP); this.changed(null); return true; }
  /** The lamp at camp skips ahead to the evening, or to the morning. */
  skip() { if (!this.s.lamp) return false; this.setHour(this.s.night ? WAKE : SLEEP); this.changed(null); return true; }

  // ---- farm
  secs(c: CropId) { return CROPS[c].secs; }
  plant(i: number, c: CropId) {
    if (!this.free || i >= this.plotCount || this.s.plots[i] || !this.s.packets.includes(c) || !this.pay(CROPS[c].price)) return false;
    const t = this.now(); this.s.plots[i] = { crop: c, start: t, ripe: t + CROPS[c].secs * 1000, wet: false }; if (this.set !== 'axorain' || !this.water(i)) this.changed(null); return true;
  }
  ripe(i: number) { const p = this.s.plots[i]; return !!p && this.now() >= p.ripe; }
  water(i: number) {
    const p = this.s.plots[i], t = this.now(); if (!p || p.wet || t >= p.ripe) return false;
    p.wet = true; p.ripe -= (p.ripe - t) * WATER_CUT; this.changed(null); return true;
  }
  harvest(i: number): { item: ItemId; n: number } | null {
    const p = this.s.plots[i]; if (!p || !this.ripe(i)) return null;
    const c = CROPS[p.crop], n = c.n + (this.set === 'garden' ? 1 : 0);
    this.s.inv[c.item] += n; this.s.plots[i] = null; this.changed(null); return { item: c.item, n };
  }

  // ---- the guide
  /** What to do next for this order. Cooking may use up what was just gathered, so it is worked out afresh every time. */
  way(needs: Bag): Way {
    let later: Way | null = null; // something that only needs time: do the rest meanwhile
    for (const [i, n] of Object.entries(needs) as [ItemId, number][]) if (this.s.inv[i] < n) { const w = this.wayTo(i, n - this.s.inv[i]); if (w.do !== 'wait') return w; later ??= w; }
    return later ?? { do: 'deliver' };
  }
  private wayTo(i: ItemId, lack: number): Way {
    const s = this.s, r = RECIPE[i];
    if (r) { const w = this.way(this.cost(r)); return w.do === 'deliver' ? { do: 'craft', id: r.id, item: i } : w; }
    if (i === 'wood' || i === 'stone') return { do: 'pick', item: i, zone: 'farm' };
    if (i === 'feather' || (i === 'cotton' && !(s.picked[0] && s.picked[2]))) return { do: 'pick', item: i, zone: 'camp' };
    if (i in CROPS) { const crop = i as CropId, mine = s.plots.filter((p) => p?.crop === crop) as Plot[]; if (mine.some((p) => this.now() >= p.ripe)) return { do: 'harvest', item: i, crop }; const room = this.s.plots.slice(0, this.plotCount).some((p) => !p); return mine.length && (!room || mine.length * CROPS[crop].n >= lack) ? { do: 'wait', item: i, crop, ripe: Math.min(...mine.map((p) => p.ripe)) } : { do: 'plant', item: i, crop }; }
    const spot = SPOT_IDS.find((k) => this.spotOpen(k) && SPOTS[k].loot.some(([x]) => x === i)); if (spot) return { do: 'trip', item: i, spot };
    return { do: 'gift', item: i, pet: PET_IDS.find((p) => PETS[p].gift === i) ?? 'slime' };
  }

  // ---- orders, bond and evolving
  /** Whether the player has some way to get this now. Orders only ever ask for such things. */
  reachable(i: ItemId): boolean {
    const s = this.s; if (i === 'cotton' || i === 'feather' || i === 'fiber' || i === 'wood' || i === 'stone') return true;
    if (i in CROPS) return s.packets.includes(i as CropId);
    const r = RECIPE[i]; if (r) return s.orders >= r.at && Object.keys(r.cost).every((k) => this.reachable(k as ItemId));
    return SPOT_IDS.some((k) => this.spotOpen(k) && (SPOTS[k].loot.some(([x]) => x === i) || SPOTS[k].finds.includes(i)));
  }
  private makeOrder(p: PetId): Order {
    const r = this.roll(), n = this.s.orders, LIKES: Record<PetId, ItemId[]> = {
      slime: ['cloth', 'soup', 'fiber', 'cotton', 'jam', 'mushroom', 'pie'], mandro: ['carrot', 'wheat', 'petal', 'stew', 'pumpkin', 'bread', 'wood'],
      purr: ['feather', 'cloth', 'grill', 'bread', 'fish', 'jam', 'soup'], loto: ['shell', 'fish', 'pearl', 'moon', 'grill', 'berry', 'petal'], 
      potchomp: ['stone', 'mushroom', 'stew', 'bread', 'berry', 'pie'], tapillow: ['cotton', 'cloth', 'jam', 'berry', 'petal', 'moon'], pangem: ['stone', 'wood', 'mushroom', 'pumpkin', 'soup', 'shell'], axorain: ['fish', 'shell', 'grill', 'soup', 'wheat', 'pearl'],
    };
    const can = LIKES[p].filter((i) => this.reachable(i)), a = pick(can, r), rest = can.filter((i) => i !== a), needs: Bag = {};
    const amount = (i: ItemId) => (ITEMS[i].cat === 'food' || i === 'cloth' || i === 'pearl' ? 1 + (n > 8 && r() < 0.4 ? 1 : 0) : 2 + Math.floor(r() * (n > 6 ? 4 : 2)));
    needs[a] = amount(a); if (n >= 3 && rest.length && r() < 0.6) { const b = pick(rest, r); needs[b] = amount(b); }
    const worth = Object.entries(needs).reduce((x, [k, m]) => x + ITEMS[k as ItemId].sell * m!, 0);
    return { needs, coins: Math.round(12 + worth * 1.7), shards: n >= 2 ? 1 : 0 };
  }
  private fillOrders() { for (const p of PET_IDS) if (this.petHere(p) || (this.at('flame') && p === 'slime')) this.s.ask[p] ??= p === 'slime' && this.s.orders === 0 ? { needs: { carrot: 2 }, coins: 20, shards: 0 } : this.makeOrder(p); }
  /** Another wish instead. Free, because nobody should be stuck on one they do not feel like doing. */
  swapOrder(p: PetId) { if (!this.free || !this.s.ask[p] || this.s.orders === 0) return false; const old = Object.keys(this.s.ask[p]!.needs)[0]; for (let i = 0; i < 6; i++) { this.s.ask[p] = this.makeOrder(p); if (Object.keys(this.s.ask[p]!.needs)[0] !== old) break; } this.changed(null); return true; }
  deliver(p: PetId): { coins: number; shards: number; bond: number; present: Bag | null } | null {
    const o = this.s.ask[p], s = this.s, bond = this.bondFor(p); if (!this.free || !o || !this.petHere(p) || !this.take(o.needs, true)) return null;
    const was = s.orders, coins = Math.round(o.coins * (this.set === 'post' ? 1.25 : 1));
    s.coins += coins; s.inv.shard += o.shards; const present = this.befond(p, bond); this.care(p); s.orders++; delete s.ask[p];
    for (const z of Object.keys(ZONES) as Zone[]) if (ZONES[z].at === s.orders && this.zoneOpen(z)) this.news.push({ zone: z });
    for (const k of SPOT_IDS) if (SPOTS[k].at === s.orders) this.news.push({ spot: k });
    for (const q of PET_IDS) if (PETS[q].at === s.orders) this.news.push({ pet: q });
    if (reach(PLOTS, was) !== this.plotCount) this.news.push({ plots: this.plotCount });
    if (reach(ROOM, was) !== this.roomSize) this.news.push({ room: this.roomSize });
    for (const r of RECIPES) if (r.at === s.orders && this.known(r)) this.news.push({ recipe: r.id });
    this.fillOrders(); this.changed(null); return { coins, shards: o.shards, bond, present };
  }
  canEvolve(p: PetId) { const q = this.s.pets[p]; return this.free && this.petHere(p) && !q.evo && q.bond >= PETS[p].bond && this.s.inv.shard >= PETS[p].shards; }
  evolve(p: PetId) {
    if (p === 'slime' && this.at('evolve')) { this.s.pets.slime.evo = true; this.s.inv.fiber += 3; this.to('flame'); return true; }
    if (!this.canEvolve(p)) return false;
    this.s.inv.shard -= PETS[p].shards; this.s.pets[p].evo = true; this.changed(null); return true;
  }
  choosePal(p: PetId) { if (!this.petHere(p)) return false; this.s.pal = p; this.changed(null); return true; }

  // ---- costume
  wear(p: PieceId) { if (!this.s.pieces.includes(p)) return false; this.s.worn[slotOf(p)] = p; this.changed(null); return true; }
  setHead(h: HeadId) { if (!HEAD_IDS.includes(h) || this.s.head === h) return false; this.s.head = h; this.changed(null); return true; }
  takeOff(k: Slot) { if (!this.s.worn[k]) return false; delete this.s.worn[k]; this.changed(null); return true; }
  wearSet(id: string) { const own = this.s.pieces.filter((p) => setOf(p) === id); if (!own.length) return false; for (const p of own) this.s.worn[slotOf(p)] = p; this.changed(null); return true; }
  dye(p: PieceId, d: Dye) { if (!this.s.pieces.includes(p) || !(d in DYES) || (d === 'flame' && !this.s.pets.slime.evo)) return false; this.s.dyes[p] = d; this.changed(null); return true; }
  private setNews(p: PieceId) { const id = setOf(p); if (SLOTS.every((k) => this.s.pieces.includes(`${id}_${k}`))) this.news.push({ set: id }); }
  /** Standing on the market stage. Rewards matching and variety, never punishes. */
  show(): { likes: number; coins: number } | null {
    const w = this.s.worn, on = SLOTS.filter((k) => w[k]).length, full = this.set, sets = new Set(SLOTS.map((k) => w[k] && setOf(w[k]!)).filter(Boolean)).size;
    if (!this.zoneOpen('market') || !on) return null;
    const likes = on * 4 + (full ? (full === 'fox' ? 12 : 30) : sets * 5), paid = this.now() >= this.s.showAt, coins = paid ? Math.round(likes / 2) : 0;
    if (paid) this.s.showAt = this.now() + SHOW_EVERY;
    this.s.coins += coins; this.changed(null); return { likes, coins };
  }

  // ---- home
  placedAt(at: Spot) { return at === 'yard' ? this.s.yard : this.roomAt(at).items; }
  /** The two rooms: what is in them, their colours and their size. */
  roomAt(at: Spot) { return at === 'work' ? this.s.work : this.s.room; }
  sizeOf(at: Spot) { return at === 'work' ? WORK_N : this.roomSize; }
  stock(id: FurnId) { return (this.s.furn[id] ?? 0) - [...this.s.room.items, ...this.s.work.items, ...this.s.yard, ...Object.values(this.s.altar)].filter((i) => i.id === id).length; }
  /** Of those, the ones that look like the picture, without a shape of their own. */
  plain(id: FurnId) { return this.stock(id) - this.s.clay.filter((c) => c.id === id).length; }
  fits(p: Placed, at: Spot, skip = -1) {
    const l = this.placedAt(at), up = riders(l, skip), rest = up.length ? l.filter((_, k) => !up.includes(k) && k !== skip) : l; if (up.some((k) => clash(rest, this.along(l[k], l[skip], p), -1))) return false; // what stands on the table comes along
    return at === 'yard' ? yardFits(this.s.yard, p, this.s.bed?.at ?? undefined, skip, this.s.lampAt) : fits(this.placedAt(at), p, this.sizeOf(at), skip) && !(at === 'work' && onBench(p));
  }
  private along(o: Placed, from: Placed, to: Placed): Placed { return { ...o, x: o.x + to.x - from.x, y: o.y + to.y - from.y }; }
  put(p: Placed, at: Spot = 'home') { const k = this.s.clay.findIndex((c) => c.id === p.id && c.s === p.s); if ((p.s ? k < 0 : this.plain(p.id) < 1) || !goes(p.id, at) || !this.fits(p, at)) return false; if (p.s) this.s.clay.splice(k, 1); this.placedAt(at).push({ ...p }); this.changed(null); return true; }
  freeSpot(id: FurnId, at: Spot = 'home') { return freeSpot(this.placedAt(at), id, this.sizeOf(at), at === 'work' ? onBench : undefined); }
  yardSpot(id: FurnId, px: number, py: number) { return yardSpot(this.s.yard, id, px, py, this.s.bed?.at ?? undefined, this.s.lampAt); }
  /** Would the bed or the lantern get in the way of the other, of the present, of a plant or of anything in the garden? `lamp` is where the lantern stands now. */
  campFits(what: 'bed' | 'lamp', at: [number, number], lamp: [number, number]) {
    const bed = what === 'bed' ? at : this.s.bed?.at, post = what === 'lamp' ? at : lamp; if (!bed) return false; const was = what === 'bed' ? this.s.bed!.at! : lamp; if (Math.hypot(at[0] - was[0], at[1] - was[1]) < 2) return true; // its own place is always good
    if (this.s.lamp && ((post[0] - bed[0]) / 108) ** 2 + ((post[1] - 12 - bed[1]) / 58) ** 2 < 1) return false;
    if (((at[0] - GIFT[0]) / (what === 'bed' ? 130 : 60)) ** 2 + ((at[1] - GIFT[1]) / (what === 'bed' ? 75 : 40)) ** 2 < 1) return false;
    if (MAPS.camp.nodes.some((n) => ((at[0] - n.at[0]) / (what === 'bed' ? 105 : 45)) ** 2 + ((at[1] - n.at[1]) / (what === 'bed' ? 56 : 26)) ** 2 < 1)) return false; // what grows there stays easy to pick
    return this.s.yard.every((p, i) => yardFits(this.s.yard, p, bed, i, this.s.lamp ? post : null));
  }
  /** Moves the big bed or the lantern. The lantern stays where it is when the bed goes. */
  moveCamp(what: 'bed' | 'lamp', at: [number, number], lamp: [number, number]) {
    if (!this.free || !this.s.bed?.at || (what === 'lamp' && !this.s.lamp) || !this.campFits(what, at, lamp)) return false; const to: [number, number] = [Math.round(at[0]), Math.round(at[1])];
    if (what === 'bed') { if (this.s.lamp) this.s.lampAt = [Math.round(lamp[0]), Math.round(lamp[1])]; this.s.bed.at = to; } else this.s.lampAt = to; this.changed(null); return true;
  }
  move(i: number, p: Placed, at: Spot = 'home') { const l = this.placedAt(at), o = l[i]; if (!o || o.id !== p.id || o.s !== p.s || !this.fits(p, at, i)) return false; for (const k of riders(l, i)) l[k] = this.along(l[k], o, p); l[i] = { ...p }; this.changed(null); return true; }
  store(i: number, at: Spot = 'home') { const l = this.placedAt(at); const p = l[i]; if (!p) return false; l.splice(i, 1); if (p.s) this.s.clay.push({ id: p.id, s: p.s }); this.changed(null); return true; }
  paintRoom(k: 'wall' | 'floor', n: number, at: Spot = 'home') { this.roomAt(at)[k] = n; this.changed(null); }
  /** A coin gift each time the home gets clearly cozier. */
  cozyGift(score: number) { const next = COZY_STEPS[this.s.cozyPaid]; if (next === undefined || score < next) return 0; const n = 30 + this.s.cozyPaid * 20; this.s.cozyPaid++; this.s.coins += n; this.changed(null); return n; }

  // ---- the god of art
  /** Does the altar stand in the workshop? */
  get altarUp() { return this.s.work.items.some((p) => p.id === ALTAR); }
  /** Three-star work from the store that may be laid down for an art. */
  giftsFor(k: Art): Gift[] { const ids = FURN_IDS.filter((f) => HANDMADE[f] === k && f !== ALTAR && this.shine('f_' + f) === 3); return ids.flatMap((id) => [...(this.plain(id) > 0 ? [{ id }] : []), ...this.s.clay.filter((c) => c.id === id)]); }
  /** Lays a work on the altar; what lay there goes back to the store. Nothing is used up. With one for each art the god appears, for good. */
  offer(k: Art, q: Gift): { came: boolean } | null {
    if (!this.altarUp || !this.giftsFor(k).some((o) => o.id === q.id && o.s === q.s)) return null;
    if (q.s) this.s.clay.splice(this.s.clay.findIndex((c) => c.id === q.id && c.s === q.s), 1); this.lift(k); this.s.altar[k] = { ...q };
    const came = !this.s.god.here && ARTS.every((a) => this.s.altar[a]); if (came) this.s.god = { here: true, rest: false }; this.changed(null); return { came };
  }
  private lift(k: Art) { const o = this.s.altar[k]; if (!o) return false; delete this.s.altar[k]; if (o.s) this.s.clay.push({ id: o.id, s: o.s }); return true; }
  /** Takes a work back into the store. The god stays. */
  takeBack(k: Art) { if (!this.lift(k)) return false; this.changed(null); return true; }
  /** Is the god here to be asked? */
  get godHere() { return this.s.god.here && this.altarUp; }
  /** Every piece with a shape of its own, in the store or on show. */
  works(): Work[] { const s = this.s, l: [Work['at'], Gift[]][] = [['store', s.clay], ['work', s.work.items], ['home', s.room.items], ['yard', s.yard]]; return l.flatMap(([at, q]) => q.flatMap((p, i) => (p.s && p.id !== ALTAR ? [{ at, i, id: p.id, s: p.s }] : []))); }
  /** The god gives one piece a pattern and then rests until morning. Taking a pattern off is free. The piece keeps its own shape either way. */
  bless(w: Work, n: number | null): Work | null {
    const o: Gift | undefined = (w.at === 'store' ? this.s.clay : this.placedAt(w.at))[w.i]; if (!this.godHere || !o || o.id !== w.id || o.s !== w.s || o.id === ALTAR || blessOf(o.s) === n || (n !== null && (this.s.god.rest || !BLESSINGS[n]))) return null;
    o.s = n === null ? bare(w.s) : blessed(w.s, n); if (n !== null) this.s.god.rest = true; this.changed(null); return { ...w, s: o.s };
  }

  // ---- market
  /** What `n` of something sells for. */
  worth(i: ItemId, n: number) { return Math.round(ITEMS[i].sell * n * (this.set === 'pangem' ? 1.2 : 1)); }
  sell(i: ItemId, n: number) { const v = this.worth(i, n); if (!v || n < 1 || !this.take({ [i]: n })) return 0; this.s.coins += v; this.changed(null); return v; }
  get shopDay() { return Math.floor(this.now() / SHOP_EVERY); }
  offers(): Offer[] {
    const s = this.s; if (s.shop.day < this.shopDay) s.shop = { day: this.shopDay, bought: [] };
    const r = rng(s.shop.day * 131 + 7), out: Offer[] = [];
    const some = <T>(l: T[], n: number) => { const c = [...l], o: T[] = []; while (o.length < n && c.length) o.push(c.splice(Math.floor(r() * c.length), 1)[0]); return o; };
    for (const id of some(PIECE_IDS.filter((p) => setOf(p) !== 'fox'), 6)) out.push({ kind: 'piece', id });
    for (const id of some(FURN_IDS.filter((f) => FURN[f].price), 3)) out.push({ kind: 'furn', id });
    for (const id of some(['cotton', 'feather', 'fiber', 'petal', 'wood', 'stone', 'cloth'] as ItemId[], 2)) out.push({ kind: 'item', id, n: 5 });
    return out;
  }
  packetsForSale() { return CROP_IDS.filter((c) => !this.s.packets.includes(c)); }
  price(o: Offer) { return o.kind === 'packet' ? CROPS[o.id].packet : o.kind === 'furn' ? FURN[o.id].price : o.kind === 'piece' ? piecePrice(o.id) : Math.ceil(ITEMS[o.id].sell * 1.8) * o.n; }
  buy(o: Offer, i = -1) {
    const s = this.s; if (!this.zoneOpen('market') || (i >= 0 && s.shop.bought.includes(i))) return false;
    if ((o.kind === 'packet' && s.packets.includes(o.id)) || (o.kind === 'piece' && s.pieces.includes(o.id)) || !this.pay(this.price(o))) return false;
    if (o.kind === 'packet') s.packets.push(o.id);
    if (o.kind === 'furn') s.furn[o.id] = (s.furn[o.id] ?? 0) + 1;
    if (o.kind === 'piece') { s.pieces.push(o.id); this.setNews(o.id); }
    if (o.kind === 'item') s.inv[o.id] += o.n;
    if (i >= 0) s.shop.bought.push(i);
    this.changed(null); return true;
  }
  /** After a reward ad: new goods without waiting. */
  restock() { this.s.shop = { day: Math.max(this.s.shop.day, this.shopDay) + 1, bought: [] }; this.changed(null); }

  // ---- exploring
  /** Pay for one trip. Playing badly still brings the basic amount home. */
  get weather(): Weather { return weatherAt(this.now()); }
  /** The hardest level open at a spot. Three stars on it open the next. */
  tierOf(k: SpotId): Tier { return Math.max(0, Math.min(2, Math.floor(Number(this.s.tier[k]) || 0))) as Tier; }
  /** Harder levels do not bring more, they bring something rarer. */
  private find(k: SpotId, stars: Stars, tier: Tier, lucky: boolean): ItemId | null { const [rare, best] = SPOTS[k].finds; return tier === 0 || stars === 1 ? null : tier === 2 ? (stars === 3 ? best : rare) : stars === 3 || lucky ? rare : null; }
  /** Monsters never met at a spot: those about right now, and the weathers that bring out the rest. */
  unmet(k: SpotId, weather = this.weather): { now: CritterId[]; later: Weather[] } {
    const s = this.s, S = SPOTS[k], gone = S.rare.filter(([, c]) => !s.critters[c]);
    return { now: [...gone.filter(([w]) => w === weather).map(([, c]) => c), ...S.critters.filter((c) => !s.critters[c])], later: gone.map(([w]) => w).filter((w) => w !== weather) };
  }
  /** The pet that helps most with the hearts a fairy still waits for, among those that have arrived. */
  advise(k: SpotId): PetId | null { if (this.impressed(k)) return null; const gone = this.unmet(k); if (this.petHere('purr') && gone.now.length) return 'purr'; if (this.petHere('axorain') && gone.later.length) return 'axorain'; const lv = this.tierOf(k); return lv === 2 ? null : lv === 1 && this.petHere('mandro') ? 'mandro' : 'slime'; }
  explore(k: SpotId, stars: Stars, weather = this.weather, tier: Tier = 0): { loot: Bag; critter: CritterId | null; find: ItemId | null; opened: Tier | null; /** Purrpost led the way to it. */ sniffed: boolean; /** Axorain called it out. */ called: boolean; /** Pangem dug it up. */ dug: boolean; /** What Potchomp carried home, counted in `loot`. */ carried: number } | null {
    if (!this.spotOpen(k) || tier > this.tierOf(k)) return null; this.care(this.s.pal);
    const r = this.roll(), loot: Bag = {}, lotus = this.set === 'lotus';
    for (const [i, n] of SPOTS[k].loot) { const m = i === 'shard' ? (stars >= 2 ? n : 0) : i === 'pearl' ? (stars >= 2 || r() < 0.4 ? n : 0) : n + stars - 1 + (lotus ? 1 : 0); if (m) loot[i] = m; }
    if (stars === 3) loot.shard = (loot.shard ?? 0) + 1;
    const along = (p: PetId) => this.s.pal === p && this.petHere(p), carried = along('potchomp') ? CARRY[+this.s.pets.potchomp.evo] : 0, main = SPOTS[k].loot[0][0]; if (carried) loot[main] = (loot[main] ?? 0) + carried;
    this.add(loot);
    const rare = SPOTS[k].rare.find(([w]) => w === weather)?.[1], fresh = !!rare && !this.s.critters[rare]; // a new weather visitor is likelier, and comes first
    const nose = this.s.pal === 'purr' && this.petHere('purr') ? this.unmet(k, weather).now[0] : undefined, sniffed = !!nose && r() < SCENT[+this.s.pets.purr.evo];
    const cry = along('axorain') ? SPOTS[k].rare.map(([, c]) => c).sort((a, b) => +(b === rare) - +(a === rare)).find((c) => !this.s.critters[c]) : undefined, called = !!cry && r() < CALL[+this.s.pets.axorain.evo];
    const meet = sniffed || called || r() < (fresh ? 0.75 : lotus ? 0.65 : 0.45) || this.s.missed >= 2; this.s.missed = meet ? 0 : this.s.missed + 1; // never three quiet trips in a row
    const x = r(), c = SPOTS[k].critters, critter = sniffed ? nose! : called ? cry! : !meet ? null : rare && (fresh || r() < 0.35) ? rare : (this.s.critters[c[0]] ? c[x < 0.45 ? 0 : x < 0.8 ? 1 : 2] : c[0]);
    const won = this.find(k, stars, tier, r() < 0.4), [rarer, rarest] = SPOTS[k].finds, step = stars === 1 || won === rarest || (won && tier < 2) ? null : won ? rarest : rarer, dug = !!step && along('pangem') && r() < DIG[+this.s.pets.pangem.evo], find = dug ? step : won, opened = stars === 3 && tier === this.tierOf(k) && tier < 2 ? ((tier + 1) as Tier) : null;
    if (find) { this.s.inv[find]++; this.s.finds[find] = (this.s.finds[find] ?? 0) + 1; } if (opened) this.s.tier[k] = opened;
    const taught = spotCraft(k); this.learn(taught ? [taught] : [], tripXp(stars, tier));
    this.changed(null); return { loot, critter, find, opened, sniffed, called, dug, carried };
  }
  double(loot: Bag) { this.add(loot); this.changed(null); }
  befriend(c: CritterId) { const first = !this.s.critters[c]; this.s.critters[c] = (this.s.critters[c] ?? 0) + 1; const coins = first ? 25 : 5; this.s.coins += coins; this.greet(); this.changed(null); return { first, coins }; }

  // ---- friendship with the fairies
  /** How close a fairy is to being impressed: every monster of its place met, and its game won with three stars on normal and on hard. Worked out from what was already done, so nothing is ever lost. */
  friendship(k: SpotId) {
    const all = [...SPOTS[k].critters, ...SPOTS[k].rare.map(([, c]) => c)], met = all.filter((c) => this.s.critters[c]).length, levels = this.tierOf(k);
    return { met, all: all.length, levels, have: met + levels, need: all.length + 2 };
  }
  impressed(k: SpotId) { const f = this.friendship(k); return f.have >= f.need; }
  /** An impressed fairy lends its double, once and for good. It starts on work nobody does yet, with a first visit right away. */
  lend(k: SpotId): Job | null { if (!this.free || !this.spotOpen(k) || !this.impressed(k) || this.s.doubles[k]) return null; const job = JOB_IDS.find((j) => !this.doublesOn(j).length) ?? 'farm'; this.s.doubles[k] = { job, n: 0 }; this.come(k); this.changed(null); return job; }
  doublesOn(job: Job) { return SPOT_IDS.filter((k) => this.s.doubles[k]?.job === job); }
  setJob(k: SpotId, job: Job | null) { const d = this.s.doubles[k]; if (!d || d.job === job) return false; d.job = job; this.rest.delete(k); this.changed(null); return true; }
  private come(k: SpotId) { this.s.visit = { who: k, at: this.now() + VISIT, last: k }; this.rest.delete(k); }
  /** Who comes and goes. One double at a time, picked at random, and not the same one twice running when there is another. */
  visits(): { came: SpotId | null; left: SpotId | null } {
    const v = this.s.visit, now = this.now(), gone = v.who; if (v.at > now + AWAY[1]) v.at = now + AWAY[1]; // the clock was set back
    if (gone) { if (now < v.at && this.s.doubles[gone]?.job) return { came: null, left: null }; this.s.visit = { who: null, at: now + AWAY[0] + this.roll()() * (AWAY[1] - AWAY[0]), last: gone }; this.changed(null); return { came: null, left: gone }; }
    const can = SPOT_IDS.filter((k) => this.s.doubles[k]?.job); if (now < v.at || !can.length) return { came: null, left: null };
    const others = can.filter((k) => k !== v.last), k = pick(others.length ? others : can, this.roll()); this.come(k); this.changed(null); return { came: k, left: null };
  }
  /** When each double is ready for its next piece of work. Not saved: doubles only work while the game is open. */
  private rest = new Map<SpotId, number>();
  /** Here on a visit and rested? The first piece of work comes after a full pause. */
  due(k: SpotId) { const d = this.s.doubles[k]; if (!d?.job || this.s.visit.who !== k) return false; const at = this.rest.get(k); if (at === undefined) { this.rest.set(k, this.now() + JOBS[d.job].every); return false; } return this.now() >= at; }
  /** What there is to do for a job right now. `taken` leaves out what another double is already on its way to. */
  task(job: Job, taken: (t: Task) => boolean = () => false): Task | null {
    const s = this.s, first = (l: Task[]) => l.find((t) => !taken(t)) ?? null, plots = s.plots.slice(0, this.plotCount).map((p, i) => ({ p, i }));
    if (job === 'farm') return first([...plots.filter(({ i }) => this.ripe(i)).map(({ i }): Task => ({ do: 'harvest', i })), ...plots.filter(({ p }) => p && !p.wet && this.now() < p.ripe).map(({ i }): Task => ({ do: 'water', i }))]);
    if (job === 'gather') return first(GATHERS.filter(([i]) => s.inv[i] < GATHER_MAX).sort(([a], [b]) => s.inv[a] - s.inv[b]).map(([item, n]): Task => ({ do: 'gather', item, n })));
    return first(s.dust.list.map((d): Task => ({ do: 'sweep', id: d.id })));
  }
  /** A double does one piece of work. Null when it is no longer there to do. */
  work(k: SpotId, t: Task): Done | null {
    const d = this.s.doubles[k]; if (!d?.job || this.s.visit.who !== k) return null; let done: Done | null = null;
    if (t.do === 'harvest') { const h = this.harvest(t.i); done = h && { ...h, coins: 0 }; } else if (t.do === 'water') done = this.water(t.i) ? { item: null, n: 0, coins: 0 } : null;
    else if (t.do === 'gather') { if (this.s.inv[t.item] < GATHER_MAX) { this.s.inv[t.item] += t.n; done = { item: t.item, n: t.n, coins: 0 }; } } else if (t.do === 'sweep') done = this.sweep(t.id);
    if (!done) return null; d.n++; this.rest.set(k, this.now() + JOBS[d.job].every); this.changed(null); return done;
  }
  /** Lets dust settle at home. After a long time away there is only a little. */
  settle() {
    if (!this.zoneOpen('home')) return false; const q = this.s.dust, now = this.now(); if (!q.at || q.at > now + DUST_EVERY) { q.at = now + DUST_EVERY; return false; }
    if (now < q.at) return false; const n = Math.min(3, 1 + Math.floor((now - q.at) / DUST_EVERY)), was = q.list.length; q.at = now + DUST_EVERY;
    for (let i = 0; i < n && q.list.length < DUST_MAX; i++) { // a new patch keeps clear of the others, so that two never look like one torn cloud
      const r = this.roll(), gap = (p: { x: number; y: number }) => Math.min(9, ...q.list.map((d) => Math.hypot(d.x - p.x, d.y - p.y))), at = Array.from({ length: 8 }, () => ({ x: 0.08 + r() * 0.84, y: 0.08 + r() * 0.84 })).reduce((a, b) => (gap(a) >= 0.25 || gap(a) >= gap(b) ? a : b));
      q.list.push({ id: Math.max(0, ...q.list.map((d) => d.id)) + 1, ...at });
    }
    if (q.list.length === was) return false; this.changed(null); return true;
  }
  sweep(id: number): Done | null {
    const i = this.s.dust.list.findIndex((d) => d.id === id); if (i < 0) return null; const r = this.roll(), item = r() < 0.25 ? pick(['cotton', 'feather', 'fiber', 'wood', 'petal'] as ItemId[], r) : null;
    this.s.dust.list.splice(i, 1); this.s.coins += DUST_COINS; if (item) this.s.inv[item]++; this.changed(null); return { item, n: item ? 1 : 0, coins: DUST_COINS };
  }

  // ---- the optional gift box (a reward ad, mocked for now)
  get giftReady() { return this.free && this.now() >= this.s.giftAt; }
  openGift(): { coins: number; bag: Bag } | null {
    if (!this.giftReady) return null;
    const r = this.roll(), can = (['cotton', 'feather', 'fiber', 'petal', 'wood', 'cloth'] as ItemId[]).filter((i) => this.reachable(i)), bag: Bag = { [pick(can, r)]: 4 }, coins = 25 + Math.min(50, this.s.orders * 3);
    this.add(bag); this.s.coins += coins; this.s.giftAt = this.now() + GIFT_EVERY; this.changed(null); return { coins, bag };
  }

  /** How much of everything has been found, for the book. */
  progress() {
    const s = this.s, n = (k: string, have: number, all: number) => ({ k, have, all });
    return [n('pets', PET_IDS.filter((p) => s.pets[p].evo).length, PET_IDS.length), n('pieces', s.pieces.length, PIECE_IDS.length), n('critters', CRITTER_IDS.filter((c) => s.critters[c]).length, CRITTER_IDS.length), n('finds', RARE_IDS.filter((i) => s.finds[i]).length, RARE_IDS.length), n('fairies', SPOT_IDS.filter((k) => s.doubles[k]).length, SPOT_IDS.length),
      n('furn', FURN_IDS.filter((f) => s.furn[f]).length, FURN_IDS.length), n('stars', Object.values(s.stars).reduce((a, b) => a + b, 0), RECIPES.length * 3)];
  }
}
