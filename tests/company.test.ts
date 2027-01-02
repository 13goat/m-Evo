import { describe, expect, it } from 'vitest';
import { around, Balloons, CARE, QUIET, Roam, SHOW, STAY, SULKY } from '../src/systems/company';
import { PET_IDS } from '../src/data/pets';
import { fresh, Game } from '../src/systems/game';
import { restore } from '../src/systems/save';
import { rng } from '../src/systems/rng';

const open = () => new Game({ ...fresh(7), step: 'free', orders: 20, bed: { dye: 'rose', fire: true, at: [900, 400] }, lamp: true });

describe('strolling between camp and farm', () => {
  it('starts at camp, and everyone spends time in both places', () => {
    const r = new Roam(rng(3)), farm = { slime: 0, mandro: 0, purr: 0, loto: 0, potchomp: 0, tapillow: 0, pangem: 0, axorain: 0 }; for (const p of PET_IDS) expect(r.where(p)).toBe('camp');
    for (let i = 0; i < 6000; i++) { r.tick(1, PET_IDS, () => false); for (const p of PET_IDS) if (r.where(p) === 'farm') farm[p]++; }
    for (const p of PET_IDS) { expect(farm[p]).toBeGreaterThan(1800); expect(farm[p]).toBeLessThan(4200); }
  });
  it('stays long enough to be found, and never leaves while it is looked for', () => {
    const r = new Roam(rng(5)); let since = 0; r.settle('slime', 'farm'); for (let i = 0; i < 3000; i++) { since++; if (r.tick(1, ['slime'], () => false).length) { expect(since).toBeGreaterThanOrEqual(STAY[0]); expect(since).toBeLessThanOrEqual(STAY[1] + 1); since = 0; } }
    const at = r.where('slime'); for (let i = 0; i < 3000; i++) expect(r.tick(1, ['slime'], () => true)).toEqual([]); expect(r.where('slime')).toBe(at);
  });
  it('walks round the plots, never over them', () => {
    const box = [335, 200, 945, 353] as const, over = (x: number, y: number) => x > box[0] && x < box[2] && y > box[1] && y < box[3];
    for (const [a, b] of [[[1010, 300], [120, 300]], [[600, 195], [600, 400]], [[240, 520], [1400, 220]]] as [[number, number], [number, number]][]) {
      const path = [a, ...around(box, a, b)]; expect(path.at(-1)).toEqual(b); for (let i = 1; i < path.length; i++) for (let k = 0; k <= 50; k++) expect(over(path[i - 1][0] + ((path[i][0] - path[i - 1][0]) * k) / 50, path[i - 1][1] + ((path[i][1] - path[i - 1][1]) * k) / 50)).toBe(false);
    }
    expect(around(box, [100, 300], [200, 500])).toEqual([[200, 500]]);
  });
});
describe('balloons', () => {
  const run = (sulky: boolean) => { const b = new Balloons(rng(9)), gaps: number[] = []; let gap = 0, up = 0; for (let i = 0; i < 40000; i++) { b.tick(0.1, 'slime', sulky); if (b.up('slime')) { if (gap) gaps.push(gap); gap = 0; up += 0.1; } else gap += 0.1; } return { up: up / 4000, gaps: gaps.slice(1) }; };
  it('a wish shows only now and then', () => { const { up, gaps } = run(false); expect(up).toBeLessThan(0.08); for (const g of gaps) { expect(g).toBeGreaterThan(QUIET[0] - 1); expect(g).toBeLessThan(QUIET[1] + 1); } });
  it('a sulky face comes back sooner', () => { const { gaps } = run(true); expect(gaps.length).toBeGreaterThan(50); for (const g of gaps) expect(g).toBeLessThan(SULKY[1] + 1); });
  it('news shows at once', () => { const b = new Balloons(rng(1)); expect(b.up('purr')).toBe(false); b.now('purr'); expect(b.up('purr')).toBe(true); b.tick(SHOW + 0.1, 'purr', false); expect(b.up('purr')).toBe(false); });
});
describe('care', () => {
  it('a pet sulks only after a long time of play, and any attention ends it', () => {
    const g = open(); expect(g.sulky('slime')).toBe(false); g.s.clock += CARE; expect(g.sulky('slime')).toBe(false); g.s.clock += 1; const bond = g.s.pets.slime.bond; expect(g.sulky('slime')).toBe(true);
    expect(g.care('slime')).toBe(true); expect(g.sulky('slime')).toBe(false); expect(g.care('slime')).toBe(false); expect(g.s.pets.slime.bond).toBe(bond);
  });
  it('an order counts as care, and so does a trip together', () => { const g = open(); for (const p of PET_IDS) g.care(p); g.s.clock += CARE + 1; g.swapOrder('slime'); g.choosePal('purr'); g.explore('meadow', 2); expect(g.sulky('purr')).toBe(false); expect(g.sulky('mandro')).toBe(true); g.s.ask.mandro = { needs: { carrot: 1 }, coins: 1, shards: 0 }; g.s.inv.carrot = 1; g.deliver('mandro'); expect(g.sulky('mandro')).toBe(false); });
  it('older and damaged saves start content', () => { const g = open(); g.s.clock = 5000; const d = JSON.parse(JSON.stringify(g.s)); delete d.cared; expect(new Game(restore(d)).sulky('slime')).toBe(false); expect(restore({ ...d, cared: { slime: 'x', purr: 9e9, loto: 100 } }).cared).toEqual({ purr: 5000, loto: 100 }); });
});
