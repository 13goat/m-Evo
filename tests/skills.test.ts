import { describe, expect, it } from 'vitest';
import { PET_IDS, PETS, type PetId } from '../src/data/pets';
import { SPOT_IDS, SPOTS } from '../src/data/places';
import { aidOf, SCENT, skillAt } from '../src/data/skills';
import { WEATHER_IDS } from '../src/data/weather';
import { fresh, Game } from '../src/systems/game';
import { Basket, Echo, Fish, Match, Pop } from '../src/systems/mini';
import { rng } from '../src/systems/rng';

const D = 1 / 60, run = (f: () => boolean, max = 60) => { let t = 0; while (!f()) { t += D; if (t > max) throw new Error('never ends'); } };
const slime = aidOf('slime', true), mandro = (evo = false) => aidOf('mandro', evo), loto = (evo = false) => aidOf('loto', evo);
const open = (pal: PetId, evo = false, seed = 7) => { const g = new Game({ ...fresh(seed), step: 'free', orders: 20, pal }); g.s.pets[pal].evo = evo; return g; };

describe('Ember Slime lights the way', () => {
  it('shows where a petal lands, exactly', () => { const b = new Basket(rng(3), 1).bring(slime); run(() => { const l = b.landing.find((d) => !d.trap); if (l) b.x = l.x; b.update(D); return b.over; }); expect(b.got).toBe(b.n); });
  it('shows each stump before something pops up there', () => { const p = new Pop(rng(3), 1).bring(slime), seen = new Set<object>(); run(() => { p.soon.forEach((u) => seen.add(u)); p.update(D); return p.over; }); expect(seen.size).toBe(p.ups.length); });
  it('gives a longer look at the crystals', () => { for (const l of [0, 1, 2] as const) expect(new Match(rng(1), l).bring(slime).peek).toBeGreaterThan(new Match(rng(1), l).peek + 1); });
  it('hints at one flower a round, only after a pause', () => {
    const e = new Echo(rng(3)).bring(slime); run(() => { e.update(D); return !e.showing; }); expect(e.hint).toBeNull(); for (let i = 0; i < 130; i++) e.update(D); expect(e.hint).toBe(e.seq[0]); e.tap(e.seq[0]); for (let i = 0; i < 300; i++) e.update(D); expect(e.hint).toBeNull();
    while (e.round === 0) e.tap(e.seq[e.at]); run(() => { e.update(D); return !e.showing; }); for (let i = 0; i < 130; i++) e.update(D); expect(e.hint).toBe(e.seq[0]);
    const n = new Echo(rng(3)); run(() => { n.update(D); return !n.showing; }); for (let i = 0; i < 600; i++) n.update(D); expect(n.hint).toBeNull();
  });
});
describe('Mandro bites traps', () => {
  it.each([[false, 1], [true, 2]] as const)('evolved %s: %i bitten before hearts are lost', (evo, n) => {
    const p = new Pop(rng(4), 2).bring(mandro(evo)); let hit = 0; run(() => { p.update(D); for (let h = 0; h < 9; h++) if (p.up(h)?.trap) { p.tap(h); hit++; expect(p.hearts).toBe(3 - Math.max(0, hit - n)); } return p.over; }); expect(hit).toBe(3 + n);
    const m = new Match(rng(4), 1).bring(mandro(evo)), i = m.cards.indexOf(-1); m.update(9); for (let q = 0; q < n; q++) { m.tap(i); m.update(1); } expect(m.hearts).toBe(3); m.tap(i); expect(m.hearts).toBe(2);
  });
  it('on the hill it only bites red flowers', () => {
    const red = new Echo(rng(5), 1).bring(mandro()); let trap = -1; run(() => { if (red.lit?.trap) trap = red.lit.i; red.update(D); return !red.showing; }); if (trap !== red.seq[0]) { red.tap(trap); expect([red.wrong, red.hearts]).toEqual([0, 3]); }
    const e = new Echo(rng(5), 1).bring(mandro()); run(() => { e.update(D); return !e.showing; }); const plain = [0, 1, 2, 3, 4].find((i) => i !== trap && i !== e.seq[0])!; e.tap(plain); expect([e.wrong, e.hearts]).toEqual([1, 2]);
  });
  it('leaves a level without traps alone', () => { const e = new Echo(rng(3)).bring(mandro(true)); run(() => { e.update(D); return !e.showing; }); e.tap((e.seq[0] + 1) % 5); expect(e.wrong).toBe(1); expect(e.aid.guard).toBe(2); });
});
describe('Lotopus catches slips', () => {
  it.each([[false, 2], [true, 3]] as const)('evolved %s: %i', (evo, n) => {
    const b = new Basket(rng(3)).bring(loto(evo)); b.x = -9; run(() => { b.update(D); return b.over; }); expect(b.got).toBe(n);
    const p = new Pop(rng(3), 1).bring(loto(evo)); run(() => { p.update(D); return p.over; }); expect([p.got, p.hearts]).toEqual([n, 3]);
    const m = new Match(rng(3)).bring(loto(evo)), a = 0, z = m.cards.findIndex((c) => c !== m.cards[0]); for (let i = 0; i < n + 1; i++) { m.tap(a); expect(m.tap(z)).toBe('wrong'); m.update(1); } expect(m.wrong).toBe(1);
    const e = new Echo(rng(3), 1).bring(loto(evo)); for (let i = 0; i < n; i++) { run(() => { e.update(D); return !e.showing; }); e.tap((e.seq[0] + 1) % 5); } expect([e.wrong, e.hearts]).toEqual([1, 2]);
    expect(new Fish(1).bring(loto(evo)).half).toBeCloseTo(0.15 * (1 + n / 10));
  });
  it('doing nothing still earns one star', () => { for (const l of [0, 1, 2] as const) for (const g of [new Basket(rng(2), l), new Pop(rng(2), l)]) { g.bring(loto(true)); if (g instanceof Basket) g.x = -9; run(() => { g.update(D); return g.over; }); expect(g.stars).toBe(1); } });
});
describe('Purrpost sniffs out monsters', () => {
  it('evolved, it finds everyone in as many trips, each in its weather', () => {
    for (const k of SPOT_IDS) { const g = open('purr', true), met: string[] = []; for (const [w] of SPOTS[k].rare) { const r = g.explore(k, 1, w)!; expect(r.sniffed).toBe(true); expect(r.critter).toBe(SPOTS[k].rare.find(([x]) => x === w)![1]); g.befriend(r.critter!); met.push(r.critter!); } const calm = WEATHER_IDS.find((w) => !SPOTS[k].rare.some(([x]) => x === w))!; for (let i = 0; i < 3; i++) { const r = g.explore(k, 1, calm)!; g.befriend(r.critter!); met.push(r.critter!); } expect(new Set(met).size).toBe(5); expect(g.friendship(k).met).toBe(5); expect(g.explore(k, 1)!.sniffed).toBe(false); }
  });
  it('before evolving it is very likely, not certain; other pets never do it', () => { let n = 0; for (let i = 0; i < 500; i++) if (open('purr', false, i * 13).explore('meadow', 1, 'mist')!.sniffed) n++; expect(n / 500).toBeGreaterThan(SCENT[0] - 0.07); expect(n / 500).toBeLessThan(SCENT[0] + 0.07); for (const p of ['slime', 'mandro', 'loto'] as const) expect(open(p, true).explore('meadow', 3)!.sniffed).toBe(false); });
  it('never brings a weather visitor out of its weather', () => { const g = open('purr', true); for (const c of SPOTS.meadow.critters) g.s.critters[c] = 1; expect(g.unmet('meadow', 'mist')).toEqual({ now: [], later: ['sun', 'wind'] }); expect(g.explore('meadow', 1, 'mist')!.sniffed).toBe(false); });
});
describe('advice for the hearts of a fairy', () => {
  it('points to monsters first, then stars, then nothing', () => { const g = open('slime'); expect(g.advise('meadow')).toBe('purr'); for (const c of [...SPOTS.meadow.critters, ...SPOTS.meadow.rare.map(([, x]) => x)]) g.s.critters[c] = 1; expect(g.advise('meadow')).toBe('slime'); g.s.tier.meadow = 1; expect(g.advise('meadow')).toBe('mandro'); g.s.tier.meadow = 2; expect(g.advise('meadow')).toBeNull(); });
  it('only names pets that have arrived', () => { const g = open('slime'); g.s.orders = PETS.mandro.at + 1; expect(g.advise('meadow')).toBe('slime'); });
});
it('every pet has words for every game', () => { for (const p of PET_IDS) for (const k of SPOT_IDS) for (const evo of [false, true]) for (const s of skillAt(p, SPOTS[k].game, evo)) expect(s.length).toBeGreaterThan(8); });
