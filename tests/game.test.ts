import { describe, expect, it } from 'vitest';
import { RECIPES, RECIPE } from '../src/data/recipes';
import { SPOTS } from '../src/data/places';
import { SLOTS, SET_IDS } from '../src/data/costume';
import { CROPS, ITEMS } from '../src/data/items';
import { PET_IDS, PETS } from '../src/data/pets';
import { fresh, Game, GIFT_EVERY } from '../src/systems/game';
import { fromCode, restore, toCode } from '../src/systems/save';

const start = () => { let t = 1_800_000_000_000; const g = new Game(fresh(7), () => {}, () => t); return Object.assign(g, { skip: (s: number) => { t += s * 1000; } }); };
const open = () => {
  const g = start(); g.meet(); g.gather(0, 'cotton', 2); g.gather(1, 'feather', 1); g.gather(2, 'cotton', 2);
  expect(g.craft('bed', 2, false, 'navy')).toBe(1); expect(g.placeBed(500, 400)).toBe(true); expect(g.takeGift('slime')).toBe('fiber');
  expect(g.craft('slime_hat', 3)).toBe(1); expect(g.pet()).toBe(true); expect(g.evolve('slime')).toBe(true); expect(g.craft('slime_wings', 1)).toBe(1);
  return g;
};
const deliverOne = (g: Game, p: (typeof PET_IDS)[number] = 'slime') => { g.add(g.s.ask[p]!.needs); expect(g.deliver(p)).toBeTruthy(); };

describe('first minute', () => {
  it('runs in order and opens the game', () => { const g = open(); expect(g.s.step).toBe('free'); expect(g.s.worn.hat).toBe('slime_hat'); expect(g.s.worn.wings).toBe('slime_wings'); expect(g.s.ask.slime!.needs).toEqual({ carrot: 2 }); });
  it('refuses steps out of order', () => { const g = start(); expect(g.craft('bed')).toBe(0); expect(g.pet()).toBe(false); expect(g.evolve('slime')).toBe(false); expect(g.plant(0, 'carrot')).toBe(false); });
  it.each(['lamp', 'bed_fire', 'slime_wings'])('any flame recipe finishes it: %s', (id) => { const g = start(); Object.assign(g.s, { step: 'flame', bed: { dye: 'rose', fire: false, at: [1, 1] } }); g.s.pets.slime.evo = true; g.s.inv.fiber = 3; expect(g.craft(id)).toBe(1); expect(g.free).toBe(true); });
});
describe('farm', () => {
  it('grows, never withers, and water only helps', () => {
    const g = open(); expect(g.plant(0, 'carrot')).toBe(true); expect(g.plant(0, 'carrot')).toBe(false); expect(g.harvest(0)).toBeNull();
    g.plant(1, 'carrot'); expect(g.water(1)).toBe(true); expect(g.water(1)).toBe(false); g.skip(CROPS.carrot.secs * 0.7); expect(g.ripe(1)).toBe(true); expect(g.ripe(0)).toBe(false);
    g.skip(999_999); expect(g.harvest(0)).toEqual({ item: 'carrot', n: 2 }); expect(g.harvest(0)).toBeNull();
  });
  it('locks extra plots and unknown crops', () => { const g = open(); expect(g.plant(6, 'carrot')).toBe(false); expect(g.plant(0, 'berry')).toBe(false); });
});
describe('crafting', () => {
  it('takes materials once and gives output once', () => { const g = open(); g.s.inv.cotton = 4; expect(g.craft('cloth', 1)).toBe(1); expect(g.s.inv.cotton).toBe(1); expect(g.craft('cloth', 1)).toBe(0); expect(g.s.inv.cloth).toBe(1); });
  it('three stars double things you use up', () => { const g = open(); g.s.inv.cotton = 3; expect(g.craft('cloth', 3)).toBe(2); });
  it('the first time is by hand, then a pet may do it', () => { const g = open(); g.s.inv.cotton = 9; expect(g.craft('cloth', 1, true)).toBe(0); expect(g.s.inv.cotton).toBe(9); g.craft('cloth', 1); expect(g.craft('cloth', g.helper('sew').stars, true)).toBe(1); });
  it('pieces are made once', () => { const g = open(); g.add({ cloth: 9, fiber: 9 }); expect(g.craft('slime_body')).toBe(1); expect(g.craft('slime_body')).toBe(0); });
});
describe('orders', () => {
  it('only ever ask for things the player can get, for 60 orders', () => {
    const g = open(); for (let i = 0; i < 60; i++) for (const p of PET_IDS) { const o = g.s.ask[p]; if (!o) continue; for (const k of Object.keys(o.needs)) expect(g.reachable(k as never), `${p} wants ${k} at ${g.s.orders}`).toBe(true); deliverOne(g, p); }
    expect(g.s.orders).toBeGreaterThan(200);
  });
  it('opens places and pets as they add up, and says so', () => {
    const g = open(); expect(g.zoneOpen('home')).toBe(false); deliverOne(g); expect(g.zoneOpen('home')).toBe(true); expect(g.news).toContainEqual({ zone: 'home' });
    deliverOne(g); expect(g.petHere('mandro')).toBe(true); expect(g.s.ask.mandro).toBeTruthy(); while (g.s.orders < 13) deliverOne(g); expect(g.spotOpen('hill')).toBe(true); while (g.next()) deliverOne(g); expect(g.next()).toBeNull();
  });
  it('later pets need bond and shards to evolve', () => { const g = open(); while (g.s.orders < 2) deliverOne(g); g.s.inv.shard = 0; g.s.pets.mandro.bond = 5; expect(g.evolve('mandro')).toBe(false); g.s.inv.shard = 3; expect(g.evolve('mandro')).toBe(true); expect(g.s.inv.shard).toBe(0); expect(g.known(RECIPE.garden_hat)).toBe(true); });
});
describe('costume', () => {
  it('has five sets of seven', () => { expect(SET_IDS.length).toBe(5); expect(SLOTS.length).toBe(7); });
  it('a perk needs all seven pieces of one set, dyes do not matter', () => {
    const g = open(); expect(g.set).toBeNull(); g.wearSet('fox'); expect(g.set).toBe('fox'); g.dye('fox_hat', 'navy'); expect(g.set).toBe('fox'); g.takeOff('tail'); expect(g.set).toBeNull();
    g.s.pieces.push(...SLOTS.map((k) => `garden_${k}` as const)); g.wearSet('garden'); g.plant(0, 'carrot'); g.skip(60); expect(g.harvest(0)!.n).toBe(3); g.wear('fox_hat'); expect(g.set).toBeNull();
  });
});
describe('home', () => {
  it('places, turns, moves and stores without overlap or loss', () => {
    const g = open(); g.s.furn = { table: 1, rug: 1, shelf: 1, window: 1 }; expect(g.put({ id: 'table', x: 0, y: 0, r: 0 })).toBe(true); expect(g.put({ id: 'table', x: 4, y: 4, r: 0 })).toBe(false);
    expect(g.put({ id: 'shelf', x: 1, y: 1, r: 0 })).toBe(false); expect(g.put({ id: 'shelf', x: 6, y: 0, r: 0 })).toBe(false); expect(g.put({ id: 'shelf', x: 6, y: 0, r: 1 })).toBe(true);
    expect(g.put({ id: 'rug', x: 0, y: 0, r: 0 })).toBe(true); expect(g.put({ id: 'window', x: 5, y: 0, r: 1 })).toBe(true);
    expect(g.move(0, { id: 'table', x: 3, y: 3, r: 0 })).toBe(true); expect(g.store(0)).toBe(true); expect(g.stock('table')).toBe(1); expect(g.freeSpot('table')).toBeTruthy();
  });
});
describe('market, gifts and exploring', () => {
  it('sells and buys', () => { const g = open(); while (g.s.orders < 4) deliverOne(g); g.s.coins = 0; g.s.inv.carrot = 5; expect(g.sell('carrot', 9)).toBe(0); expect(g.sell('carrot', 5)).toBe(25); expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(false); g.s.coins = 1000; expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(true); expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(false); const o = g.offers(); expect(o.length).toBe(8); expect(g.buy(o[7], 7)).toBe(true); expect(g.buy(o[7], 7)).toBe(false); const d = g.s.shop.day; g.restock(); expect(g.offers()).toBeTruthy(); expect(g.s.shop.day).toBe(d + 1); });
  it('gift box waits its turn', () => { const g = open(); expect(g.openGift()).toBeNull(); g.skip(GIFT_EVERY / 1000); expect(g.openGift()).toBeTruthy(); expect(g.openGift()).toBeNull(); });
  it('a bad trip still brings something, and animals always turn up in the end', () => { const g = open(); while (g.s.orders < 13) deliverOne(g); let seen = 0; for (let i = 0; i < 9; i++) { const r = g.explore('meadow', 1)!; expect(Object.keys(r.loot).length).toBeGreaterThan(1); if (r.critter) { seen++; g.befriend(r.critter); } } expect(seen).toBeGreaterThanOrEqual(3); });
});
describe('content', () => {
  it('every recipe and place uses known items', () => { const ids = RECIPES.map((r) => r.id); expect(new Set(ids).size).toBe(ids.length); for (const r of RECIPES) for (const k of Object.keys(r.cost)) expect(k in ITEMS).toBe(true); for (const p of Object.values(SPOTS)) for (const [k] of p.loot) expect(k in ITEMS).toBe(true); });
  it('every item can be reached at the end', () => { const g = open(); while (g.s.orders < 20) deliverOne(g); g.s.packets = Object.keys(CROPS) as never; for (const i of Object.keys(ITEMS)) expect(g.reachable(i as never), i).toBe(true); for (const p of PET_IDS) expect(g.reachable(PETS[p].gift)).toBe(true); });
});
describe('save', () => {
  it('survives a round trip', () => { const g = open(); g.takeOff('tail'); g.plant(0, 'cotton'); expect(restore(JSON.parse(JSON.stringify(g.s)))).toEqual(g.s); expect(fromCode(toCode(g.s))).toEqual(g.s); });
  it('repairs damage instead of crashing', () => { for (const bad of [null, 5, {}, { v: 1, step: 'zzz' }, { v: 1, step: 'free' }]) expect(restore(bad).step).toBe('meet'); const g = open(), d = JSON.parse(JSON.stringify(g.s)); d.inv.cotton = 'x'; d.pets = 3; delete d.room; d.pieces.push('nope'); const s = restore(d); expect(s.step).toBe('free'); expect(s.inv.cotton).toBe(0); expect(s.room.items).toEqual([]); expect(s.pieces).not.toContain('nope'); expect(fromCode('???')).toBeNull(); });
});
