import { describe, expect, it } from 'vitest';
import { SETS, SLOTS, type PieceId, type SetId } from '../src/data/costume';
import { FURN, goes, NEST } from '../src/data/furniture';
import { RECIPE } from '../src/data/recipes';
import { ITEMS, RARE_IDS } from '../src/data/items';
import { PET_IDS, PETS, type PetId } from '../src/data/pets';
import { SPOT_IDS, SPOTS } from '../src/data/places';
import { aidOf, CALL, CARRY, DIG } from '../src/data/skills';
import { fresh, Game } from '../src/systems/game';
import { Basket, Echo, Fish, Match, Pop } from '../src/systems/mini';
import { rng } from '../src/systems/rng';
import { restore } from '../src/systems/save';

const NEW = PET_IDS.filter((p) => PETS[p].earn), D = 1 / 60;
const open = (seed = 7, o = {}) => new Game({ ...fresh(seed), step: 'free', orders: 20, ...o });
const all = (seed = 7, pal: PetId = 'slime', evo = false) => { const f = fresh(seed), critters = Object.fromEntries((['hill', 'cave'] as const).flatMap((k) => SPOTS[k].rare.map(([, c]) => [c, 1]))); const g = open(seed, { tier: { hill: 1, cave: 2 }, xp: { ...f.xp, clay: 22 }, critters, pal }); g.s.pets[pal].evo = evo; return g; };
const dress = (g: Game, id: SetId) => { for (const k of SLOTS) g.s.pieces.push(`${id}_${k}` as PieceId); g.wearSet(id); expect(g.set).toBe(id); return g; };

describe('pets that are earned', () => {
  it('never come for orders alone', () => { const g = open(7, { orders: 500 }); expect(NEW).toEqual(['potchomp', 'tapillow', 'pangem', 'axorain']); for (const p of NEW) { expect(g.petHere(p)).toBe(false); expect(g.s.ask[p]).toBeUndefined(); } expect(g.next()).toBeNull(); });
  it('Potchomp comes at pottery LV 3, and only then', () => { const g = open(); g.s.xp.clay = 21; g.s.inv.stone = 99; expect(g.petHere('potchomp')).toBe(false); expect(g.craft('f_vased', 3)).toBe(1); expect(g.petHere('potchomp')).toBe(true); expect(g.news).toContainEqual({ pet: 'potchomp' }); expect(g.s.ask.potchomp).toBeTruthy(); });
  it('Tapillow comes for three stars on the hill', () => { const g = open(); g.explore('hill', 2); expect(g.petHere('tapillow')).toBe(false); g.explore('hill', 3); expect(g.petHere('tapillow')).toBe(true); expect(g.news.filter((n) => 'pet' in n)).toEqual([{ pet: 'tapillow' }]); g.explore('hill', 3); expect(g.news.filter((n) => 'pet' in n)).toHaveLength(1); });
  it('Pangem comes for three stars on hard in the cave', () => { const g = open(); g.explore('cave', 3); expect(g.petHere('pangem')).toBe(false); g.explore('cave', 3, 'sun', 1); expect(g.petHere('pangem')).toBe(true); });
  it('Axorain comes for four kinds of weather monsters', () => { const g = open(), c = SPOT_IDS.flatMap((k) => SPOTS[k].rare.map(([, x]) => x)); for (let i = 0; i < 3; i++) { g.befriend(c[i]); g.befriend(c[i]); } g.befriend('bunny'); expect(g.petHere('axorain')).toBe(false); g.befriend(c[3]); expect(g.petHere('axorain')).toBe(true); });
  it('a save from before they existed welcomes them once', () => { const d = JSON.parse(JSON.stringify(all().s)); d.bed = { dye: 'rose', fire: true, at: [900, 400] }; d.picked = [false, false, false]; for (const p of NEW) { delete d.pets[p]; delete d.ask[p]; } const g = new Game(restore(d)); expect(g.news).toEqual(NEW.map((pet) => ({ pet }))); for (const p of NEW) expect(g.s.pets[p]).toEqual({ bond: 0, evo: false }); expect(new Game(restore(JSON.parse(JSON.stringify(g.s)))).news).toEqual([]); });
});
describe('what they do on a trip', () => {
  it.each([[false, 0], [true, 1]] as const)('Potchomp carries more of the main thing, evolved %s', (evo, i) => { for (const k of SPOT_IDS) { const a = all(3, 'potchomp', evo).explore(k, 2, 'sun')!, b = all(3).explore(k, 2, 'sun')!, m = SPOTS[k].loot[0][0]; expect(a.carried).toBe(CARRY[i]); expect(a.loot[m]! - b.loot[m]!).toBe(CARRY[i]); } });
  it('Tapillow makes every timed game slower', () => {
    for (const evo of [false, true]) { const a = aidOf('tapillow', evo), t = (f: () => { over: boolean }, up: (g: never) => void) => { const g = f(); let n = 0; while (!g.over && n < 9000) { up(g as never); n++; } return n; };
      expect(t(() => new Basket(rng(3)).bring(a), (g: Basket) => g.update(D)) / t(() => new Basket(rng(3)), (g: Basket) => g.update(D))).toBeCloseTo(1 / a.pace, 1);
      expect(t(() => new Pop(rng(3)).bring(a), (g: Pop) => g.update(D)) / t(() => new Pop(rng(3)), (g: Pop) => g.update(D))).toBeCloseTo(1 / a.pace, 1);
      const f = new Fish(1).bring(a), e = new Echo(rng(1)).bring(a), m = new Match(rng(1)).bring(a); f.update(1, false); expect(f.t).toBeCloseTo(a.pace); let n = 0; while (e.showing) { e.update(D); n++; } expect(n * D).toBeCloseTo((0.7 + 3 * e.gap) / a.pace, 1); const p = m.peek; expect(p).toBeGreaterThan(1); m.update(1); expect(m.peek).toBeCloseTo(p - 1); }
  });
  it.each([[false, 0], [true, 1]] as const)('Pangem digs up something one step rarer, evolved %s', (evo, i) => {
    let n = 0; for (let s = 0; s < 600; s++) { const r = all(s * 13, 'pangem', evo).explore('cave', 2, 'sun')!; expect(r.find).toBe(r.dug ? 'starstone' : null); n += +r.dug; } expect(Math.abs(n / 600 - DIG[i])).toBeLessThan(0.07);
    for (let s = 0; s < 60; s++) { const g = (st: 1 | 2 | 3, t: 0 | 1 | 2) => all(s * 13, 'pangem', evo).explore('cave', st, 'sun', t)!; expect(g(1, 2).find).toBeNull(); expect(['starstone', 'heartgem']).toContain(g(2, 2).find); expect(g(3, 2)).toMatchObject({ find: 'heartgem', dug: false }); expect(g(3, 1)).toMatchObject({ find: 'starstone', dug: false }); expect(all(s).explore('cave', 3, 'sun')!.find).toBeNull(); }
  });
  it.each([[false, 0], [true, 1]] as const)('Axorain calls weather monsters out in any weather, evolved %s', (evo, i) => {
    let n = 0; for (let s = 0; s < 600; s++) { const r = all(s * 13, 'axorain', evo).explore('meadow', 1, 'mist')!; if (r.called) { n++; expect(SPOTS.meadow.rare.map(([, c]) => c)).toContain(r.critter); } } expect(Math.abs(n / 600 - CALL[i])).toBeLessThan(0.07);
    const g = all(5, 'axorain', true); for (const [, c] of SPOTS.meadow.rare) g.s.critters[c] = 1; for (let k = 0; k < 20; k++) expect(g.explore('meadow', 1, 'mist')!.called).toBe(false); expect(all(5).explore('meadow', 1, 'mist')!.called).toBe(false);
  });
  it('the fairy advice names Axorain when only other weathers are left', () => { const g = all(); for (const c of SPOTS.meadow.critters) g.s.critters[c] = 1; expect(g.unmet('meadow', g.weather).later.length).toBeGreaterThan(0); if (!g.unmet('meadow').now.length) expect(g.advise('meadow')).toBe('axorain'); });
});
describe('at home', () => {
  it('each evolved one does its own craft with three stars', () => { const g = all(); for (const [k, p] of [['clay', 'potchomp'], ['paint', 'tapillow'], ['carve', 'pangem'], ['fire', 'axorain']] as const) { expect(g.helper(k).pet).not.toBe(p); g.s.pets[p].evo = true; expect(g.helper(k)).toEqual({ pet: p, stars: 3 }); } expect(g.helper('sew').pet).toBe('slime'); });
  it('they want only what can be had, and evolve like the others', () => { const g = all(); for (const p of NEW) { for (let i = 0; i < 30; i++) { for (const k of Object.keys(g.s.ask[p]!.needs)) { expect(g.reachable(k as never)).toBe(true); expect(RARE_IDS).not.toContain(k); } g.swapOrder(p); } g.s.pets[p].bond = PETS[p].bond; g.s.inv.shard = PETS[p].shards; expect(g.evolve(p)).toBe(true); expect(g.s.inv.shard).toBe(0); for (const k of SLOTS) expect(g.known(g.recipes().find((r) => r.id === `${p}_${k}`)!)).toBe(true); } });
});
describe('their beds', () => {
  it('each knows its own bed from the day it comes, and nobody before', () => { const g = open(), h = all(); for (const p of NEW) { const r = RECIPE['f_' + NEST[p]!.id]; expect(r.pet).toBe(p); expect(g.known(r)).toBe(false); expect(h.known(r)).toBe(true); expect(r.tab).toBe('yard'); expect(FURN[NEST[p]!.id].price).toBe(0); } });
  it('can be made, and stands in the garden and the house', () => { const g = all(); for (const p of NEW) { const id = NEST[p]!.id, r = RECIPE['f_' + id]; for (const [k, n] of Object.entries(r.cost)) g.s.inv[k as 'wood'] = n!; expect(g.craft(r.id, 3)).toBeTruthy(); expect([g.stock(id), g.shine(r.id)]).toEqual([1, 3]); expect(goes(id, 'yard') && goes(id, 'home')).toBe(true); } });
});
describe('their costume sets', () => {
  it('Clay pot: one more from the ground', () => { const g = all(); g.forage('wood', 2); expect(g.s.inv.wood).toBe(2); dress(g, 'potchomp').forage('wood', 2); expect(g.s.inv.wood).toBe(5); g.gather(0, 'cotton', 2); expect(g.s.inv.cotton).toBe(3); });
  it('Dream pillow: one more skill point', () => { const a = all(), b = dress(all(), 'tapillow'); for (const g of [a, b]) { g.s.inv.stone = 9; g.craft('f_vased', 2); g.explore('river', 2); } expect(b.s.xp.clay - a.s.xp.clay).toBe(1); expect(b.s.xp.cook - a.s.xp.cook).toBe(1); });
  it('Crystal scale: 20% more when selling', () => { const g = dress(all(), 'pangem'); g.s.inv.pie = 5; expect(g.worth('pie', 5)).toBe(Math.round(ITEMS.pie.sell * 6)); const c = g.s.coins; expect(g.sell('pie', 5)).toBe(372); expect(g.s.coins - c).toBe(372); expect(g.sell('shard', 1)).toBe(0); });
  it('Rain cloud: seeds are watered at once', () => { const t = 1e6, g = new Game(all().s, () => {}, () => t); g.plant(0, 'cotton'); dress(g, 'axorain').plant(1, 'cotton'); expect(g.s.plots[0]!.wet).toBe(false); expect(g.s.plots[1]!.wet).toBe(true); expect(g.s.plots[1]!.ripe).toBeLessThan(g.s.plots[0]!.ripe); });
  it('nothing is left over from the trial', () => { for (const p of NEW) { expect(SETS[p as SetId].pet).toBe(p); expect(new Set(NEW.map((q) => SETS[q as SetId].perk[0])).size).toBe(4); expect(new Set(NEW.map((q) => PETS[q].about[0])).size).toBe(4); } });
});
