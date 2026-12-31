import { describe, expect, it } from 'vitest';
import { DUST_COINS, DUST_EVERY, DUST_MAX, GATHER_MAX, JOBS, AWAY, VISIT } from '../src/data/jobs';
import { SPOT_IDS, SPOTS, type SpotId } from '../src/data/places';
import { fresh, Game } from '../src/systems/game';
import { restore } from '../src/systems/save';

const open = () => { let t = 1_800_000_000_000; const g = new Game({ ...fresh(7), step: 'free', orders: 20, bed: { dye: 'rose', fire: true, at: [900, 400] }, lamp: true }, () => {}, () => t); return Object.assign(g, { skip: (ms: number) => { t += ms; } }); };
const everyone = (k: SpotId) => [...SPOTS[k].critters, ...SPOTS[k].rare.map(([, c]) => c)];
const charm = (g: Game, k: SpotId) => { for (const c of everyone(k)) g.s.critters[c] = 1; g.s.tier[k] = 2; };

describe('friendship with a fairy', () => {
  it('needs every monster of its place and three stars on normal and hard', () => {
    for (const k of SPOT_IDS) { const g = open(); expect(g.friendship(k)).toEqual({ met: 0, all: 5, levels: 0, have: 0, need: 7 }); expect(g.lend(k)).toBeNull();
      for (const c of everyone(k)) g.befriend(c); expect(g.impressed(k)).toBe(false); g.explore(k, 3); expect(g.impressed(k)).toBe(false); g.explore(k, 3, 'sun', 1); expect(g.impressed(k)).toBe(true); expect(g.lend(k)).toBe('farm'); expect(g.lend(k)).toBeNull(); }
  });
  it('counts what an older save has already done', () => { const g = open(); charm(g, 'forest'); const d = JSON.parse(JSON.stringify(g.s)); delete d.doubles; delete d.dust; const q = new Game(restore(d)); expect(q.s.doubles).toEqual({}); expect(q.impressed('forest')).toBe(true); expect(q.impressed('meadow')).toBe(false); });
  it('new doubles take work nobody does yet', () => { const g = open(); expect(SPOT_IDS.slice(0, 4).map((k) => { charm(g, k); return g.lend(k); })).toEqual(['farm', 'gather', 'clean', 'farm']); });
});
describe('the work of a double', () => {
  const lent = (job: keyof typeof JOBS) => { const g = open(); charm(g, 'meadow'); g.lend('meadow'); g.setJob('meadow', job); return g; };
  it('rests between two pieces of work, and always when told to', () => { const g = lent('farm'); expect(g.due('meadow')).toBe(false); g.skip(JOBS.farm.every); expect(g.due('meadow')).toBe(true); g.plant(0, 'carrot'); expect(g.work('meadow', { do: 'water', i: 0 })).toBeTruthy(); expect(g.due('meadow')).toBe(false); g.setJob('meadow', null); g.skip(1e6); expect(g.due('meadow')).toBe(false); expect(g.work('meadow', { do: 'harvest', i: 0 })).toBeNull(); expect(g.ripe(0)).toBe(true); });
  it('waters, then harvests, and never plants or spends coins', () => {
    const g = lent('farm'); g.s.coins = 50; expect(g.task('farm')).toBeNull(); g.plant(0, 'carrot'); g.plant(1, 'cotton'); expect(g.task('farm')).toEqual({ do: 'water', i: 0 }); expect(g.task('farm', (t) => t.do === 'water' && t.i === 0)).toEqual({ do: 'water', i: 1 });
    g.work('meadow', { do: 'water', i: 0 }); g.skip(3e4); expect(g.task('farm')).toEqual({ do: 'harvest', i: 0 }); expect(g.work('meadow', { do: 'harvest', i: 0 })).toEqual({ item: 'carrot', n: 2, coins: 0 }); expect(g.work('meadow', { do: 'harvest', i: 0 })).toBeNull(); expect(g.s.plots[0]).toBeNull(); expect(g.s.coins).toBe(50); expect(g.s.doubles.meadow!.n).toBe(2);
  });
  it('gathers what there is least of, and stops when there is plenty', () => { const g = lent('gather'); for (let i = 0; i < 200; i++) { const t = g.task('gather'); if (!t) break; expect(g.work('meadow', t)).toBeTruthy(); } for (const i of ['cotton', 'feather', 'wood', 'stone'] as const) { expect(g.s.inv[i]).toBeGreaterThanOrEqual(GATHER_MAX); expect(g.s.inv[i]).toBeLessThan(GATHER_MAX + 2); } expect(g.task('gather')).toBeNull(); });
  it('sweeps up dust', () => { const g = lent('clean'); g.settle(); g.skip(DUST_EVERY); expect(g.settle()).toBe(true); const c = g.s.coins, t = g.task('clean')!; expect(g.work('meadow', t)!.coins).toBe(DUST_COINS); expect(g.s.coins).toBe(c + DUST_COINS); expect(g.task('clean')).toBeNull(); expect(g.work('meadow', t)).toBeNull(); });
});
describe('visits', () => {
  it('come one at a time, end, and leave a pause of random length', () => {
    const g = open(); for (const k of ['meadow', 'river', 'cave'] as const) { charm(g, k); g.lend(k); } expect(g.s.visit.who).toBe('cave'); let last: SpotId = 'cave'; const pauses = new Set<number>(), seen = new Set<SpotId>();
    for (let i = 0; i < 40; i++) {
      g.skip(VISIT - 1); expect(g.visits()).toEqual({ came: null, left: null }); g.skip(1); expect(g.visits()).toEqual({ came: null, left: last }); expect(SPOT_IDS.some((k) => g.due(k))).toBe(false);
      let wait = 0, came: SpotId | null = null; while (!came) { g.skip(1000); wait += 1000; came = g.visits().came; } expect(wait).toBeGreaterThanOrEqual(AWAY[0]); expect(wait).toBeLessThanOrEqual(AWAY[1] + 1000); expect(came).not.toBe(last); last = came; pauses.add(wait); seen.add(came);
    } expect(pauses.size).toBeGreaterThan(5); expect(seen.size).toBe(3);
  });
  it('a double alone comes back by itself; one told to rest goes and stays away', () => { const g = open(); charm(g, 'meadow'); g.lend('meadow'); g.skip(VISIT); g.visits(); g.skip(AWAY[1]); expect(g.visits().came).toBe('meadow'); g.setJob('meadow', null); expect(g.visits().left).toBe('meadow'); g.skip(1e8); expect(g.visits().came).toBeNull(); g.setJob('meadow', 'clean'); expect(g.visits().came).toBe('meadow'); });
  it('survives a reload, a set-back clock and a damaged save', () => { const g = open(); charm(g, 'meadow'); g.lend('meadow'); const d = JSON.parse(JSON.stringify(g.s)); expect(restore(d).visit).toEqual(g.s.visit); g.skip(-1e9); g.visits(); g.skip(AWAY[1]); expect(g.visits().left).toBe('meadow'); expect(restore({ ...d, visit: { who: 'moon', at: 'x', last: 3 } }).visit).toEqual({ who: null, at: 0, last: null }); });
});
describe('dust', () => {
  it('stays little, also after a long time away', () => { const g = open(); expect(g.settle()).toBe(false); g.skip(DUST_EVERY * 500); g.settle(); expect(g.s.dust.list.length).toBe(3); for (let i = 0; i < 20; i++) { g.skip(DUST_EVERY); g.settle(); } expect(g.s.dust.list.length).toBe(DUST_MAX); expect(new Set(g.s.dust.list.map((d) => d.id)).size).toBe(DUST_MAX); });
  it('never lies on top of other dust', () => { for (let s = 0; s < 60; s++) { const g = open(); g.s.seed = s * 31; g.settle(); for (let i = 0; i < 8; i++) { g.skip(DUST_EVERY); g.settle(); } const l = g.s.dust.list; expect(l.length).toBe(DUST_MAX); for (const a of l) for (const b of l) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.15); } });
  it('waits until the house is open', () => { const g = open(); g.s.orders = 0; g.settle(); g.skip(DUST_EVERY * 5); expect(g.settle()).toBe(false); });
});
it('a damaged save keeps only what makes sense', () => { const g = open(), d = JSON.parse(JSON.stringify(g.s)); d.doubles = { meadow: { job: 'dance', n: -4 }, river: 5, moon: { job: 'farm', n: 1 }, cave: { job: 'clean', n: 7 } }; d.dust = { at: 'x', list: [null, { id: 1, x: 9, y: 0 }, { id: 2, x: 0.5, y: 0.5 }] }; const s = restore(d); expect(s.doubles).toEqual({ meadow: { job: null, n: 0 }, cave: { job: 'clean', n: 7 } }); expect(s.dust).toEqual({ at: 0, list: [{ id: 2, x: 0.5, y: 0.5 }] }); });
