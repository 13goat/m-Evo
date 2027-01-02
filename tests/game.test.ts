import { describe, expect, it } from 'vitest';
import { RECIPES, RECIPE } from '../src/data/recipes';
import { CRITTER_IDS, habitat, SPOT_IDS, SPOTS } from '../src/data/places';
import { SPELL, weatherAt, WEATHER_IDS } from '../src/data/weather';
import { hms } from '../src/data/time';
import { SLOTS, SET_IDS } from '../src/data/costume';
import { CROPS, ITEMS, RARE_IDS } from '../src/data/items';
import { PET_IDS, PETS } from '../src/data/pets';
import { FRIEND_COINS, fresh, Game, GIFT_EVERY } from '../src/systems/game';
import { cozyOf } from '../src/systems/room';
import { FURN_IDS } from '../src/data/furniture';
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
  it('has nine sets of seven', () => { expect(SET_IDS.length).toBe(9); expect(SLOTS.length).toBe(7); });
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
  it('sells and buys', () => { const g = open(); while (g.s.orders < 4) deliverOne(g); g.s.coins = 0; g.s.inv.carrot = 5; expect(g.sell('carrot', 9)).toBe(0); expect(g.sell('carrot', 5)).toBe(25); expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(false); g.s.coins = 1000; expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(true); expect(g.buy({ kind: 'packet', id: 'wheat' })).toBe(false); const o = g.offers(); expect(o.length).toBe(11); expect(new Set(o.filter((x) => x.kind === 'piece').map((x) => x.id)).size).toBe(6); expect(g.buy(o[10], 10)).toBe(true); expect(g.buy(o[10], 10)).toBe(false); const d = g.s.shop.day; g.restock(); expect(g.offers()).toBeTruthy(); expect(g.s.shop.day).toBe(d + 1); });
  it('gift box waits its turn', () => { const g = open(); expect(g.openGift()).toBeNull(); g.skip(GIFT_EVERY / 1000); expect(g.openGift()).toBeTruthy(); expect(g.openGift()).toBeNull(); });
  it('a bad trip still brings something, and animals always turn up in the end', () => { const g = open(); while (g.s.orders < 13) deliverOne(g); let seen = 0; for (let i = 0; i < 9; i++) { const r = g.explore('meadow', 1)!; expect(Object.keys(r.loot).length).toBeGreaterThan(1); if (r.critter) { seen++; g.befriend(r.critter); } } expect(seen).toBeGreaterThanOrEqual(3); });
});
describe('content', () => {
  it('every recipe and place uses known items', () => { const ids = RECIPES.map((r) => r.id); expect(new Set(ids).size).toBe(ids.length); for (const r of RECIPES) for (const k of Object.keys(r.cost)) expect(k in ITEMS).toBe(true); for (const p of Object.values(SPOTS)) for (const [k] of p.loot) expect(k in ITEMS).toBe(true); });
  it('every item can be reached at the end', () => { const g = open(); while (g.s.orders < 20) deliverOne(g); g.s.packets = Object.keys(CROPS) as never; for (const i of Object.keys(ITEMS)) expect(g.reachable(i as never), i).toBe(true); for (const p of PET_IDS) expect(g.reachable(PETS[p].gift)).toBe(true); });
});
describe('save', () => {
  it('keeps the chosen head, and gives old or broken saves the first one', () => {
    const g = start(); expect(g.setHead('boy')).toBe(true); expect(g.setHead('boy')).toBe(false); const raw = JSON.parse(JSON.stringify(g.s)); expect(restore(raw).head).toBe('boy');
    delete raw.head; expect(restore(raw).head).toBe('naru'); expect(restore({ ...raw, head: 'toString' }).head).toBe('naru');
  });
  it('survives a round trip', () => { const g = open(); g.takeOff('tail'); g.plant(0, 'cotton'); expect(restore(JSON.parse(JSON.stringify(g.s)))).toEqual(g.s); expect(fromCode(toCode(g.s))).toEqual(g.s); expect(fromCode('V1—' + toCode(g.s).replace(/(.{60})/g, '$1\n'))).toEqual(g.s); });
  it('repairs damage instead of crashing', () => { for (const bad of [null, 5, {}, { v: 1, step: 'zzz' }, { v: 1, step: 'free' }]) expect(restore(bad).step).toBe('meet'); const g = open(), d = JSON.parse(JSON.stringify(g.s)); d.inv.cotton = 'x'; d.pets = 3; delete d.room; d.pieces.push('nope'); const s = restore(d); expect(s.step).toBe('free'); expect(s.inv.cotton).toBe(0); expect(s.room.items).toEqual([]); expect(s.pieces).not.toContain('nope'); expect(fromCode('???')).toBeNull(); });
});
describe('the guide', () => {
  it('leads to the next step, whatever the order needs', () => {
    const g = open(); expect(g.way({ carrot: 2 })).toMatchObject({ do: 'plant', crop: 'carrot' }); g.plant(0, 'carrot'); expect(g.way({ carrot: 2 }).do).toBe('wait'); expect(g.way({ carrot: 3 }).do).toBe('plant'); // one plot gives two
    expect(g.way({ carrot: 2, wood: 1 })).toMatchObject({ do: 'pick', item: 'wood', zone: 'farm' }); g.skip(60); expect(g.way({ carrot: 2 }).do).toBe('harvest'); g.harvest(0); expect(g.way({ carrot: 2 }).do).toBe('deliver');
    expect(g.way({ soup: 1 }).do).toBe('plant'); g.s.inv.carrot = 3; expect(g.way({ soup: 1 })).toMatchObject({ do: 'craft', id: 'soup' }); expect(g.way({ fiber: 99 })).toMatchObject({ do: 'gift', pet: 'slime' });
    while (g.s.orders < 6) deliverOne(g); expect(g.way({ fish: 99 })).toMatchObject({ do: 'trip', spot: 'river' }); expect(g.way({ mushroom: 99 })).toMatchObject({ do: 'trip', spot: 'forest' });
  });
  it('can always finish an order by doing only what it says', () => {
    const g = open(); g.s.packets = Object.keys(CROPS) as never; g.s.coins = 9999; g.regrow(0); g.regrow(1); g.regrow(2);
    for (let n = 0; n < 40; n++) { const p = PET_IDS.filter((q) => g.s.ask[q] && g.petHere(q))[n % PET_IDS.filter((q) => g.s.ask[q] && g.petHere(q)).length]; let guard = 0;
      for (;;) { const w = g.way(g.s.ask[p]!.needs); expect(guard++, JSON.stringify(g.s.ask[p]!.needs) + w.do).toBeLessThan(150); if (w.do === 'deliver') break; g.skip(5);
        if (w.do === 'plant') { let i = g.s.plots.findIndex((q, k) => !q && k < g.plotCount); if (i < 0) { i = g.s.plots.findIndex((_, k) => g.ripe(k)); if (i < 0) { g.skip(60); continue; } g.harvest(i); } expect(g.plant(i, w.crop)).toBe(true); }
        else if (w.do === 'wait') g.skip(60); else if (w.do === 'harvest') g.harvest(g.s.plots.findIndex((q, k) => q?.crop === w.crop && g.ripe(k))); else if (w.do === 'craft') expect(g.craft(w.id, 2)).toBeGreaterThan(0); else if (w.do === 'gift') g.takeGift(w.pet); else if (w.do === 'trip') expect(g.explore(w.spot, 2)).toBeTruthy(); else if (w.do === 'pick' && w.zone === 'farm') g.forage(w.item, 2); else { const i = w.item === 'feather' ? 1 : g.s.picked[0] ? 2 : 0; g.regrow(i); g.gather(i, w.item, 1); } }
      expect(g.deliver(p)).toBeTruthy(); }
  });
});
describe('weather and its visitors', () => {
  it('every four spells hold all four kinds', () => { for (let b = 0; b < 30; b++) expect(new Set([0, 1, 2, 3].map((i) => weatherAt((b * 4 + i) * SPELL))).size).toBe(4); });
  it('a weather visitor never comes in other weather, and does come in its own', () => {
    const g = open(); while (g.s.orders < 13) deliverOne(g);
    for (const k of SPOT_IDS) for (const w of WEATHER_IDS) { const mine = SPOTS[k].rare.find(([q]) => q === w)?.[1], rares = SPOTS[k].rare.map(([, c]) => c), met = new Set<string>(); for (let i = 0; i < 60; i++) { const c = g.explore(k, 2, w)!.critter; if (c) { met.add(c); g.befriend(c); } } for (const c of rares) expect(met.has(c), `${k} ${w} ${c}`).toBe(c === mine); }
  });
  it('every monster has a home', () => { expect(CRITTER_IDS.length).toBe(25); for (const c of CRITTER_IDS) { const { spot, weather } = habitat(c); expect(weather ? SPOTS[spot].rare.some(([w, x]) => w === weather && x === c) : SPOTS[spot].critters.includes(c)).toBe(true); } });
  it('writes time as HH:MM:SS without the empty parts', () => { expect(hms(3_909_000)).toBe('01:05:09'); expect(hms(80_000)).toBe('01:20'); expect(hms(25_000)).toBe('25 วิ'); expect(hms(3_600_000)).toBe('01:00:00'); });
});

describe('stars matter', () => {
  it('good food gives more bond, and the best is handed over first', () => {
    const g = open(); g.add({ carrot: 9 }); g.craft('soup', 1); g.craft('soup', 2); expect(g.craft('soup', 3)).toBe(2); expect(g.s.inv.soup).toBe(4); expect(g.s.fine.soup).toEqual([1, 2]);
    const ask = (n: number) => { g.s.ask.slime = { needs: { soup: n }, coins: 1, shards: 0 }; const was = g.s.pets.slime.bond, r = g.deliver('slime')!; expect(g.s.pets.slime.bond - was).toBe(r.bond); return r.bond; };
    expect(ask(2)).toBe(3); expect(g.s.fine.soup).toEqual([1, 0]); expect(ask(1)).toBe(2); expect(g.s.fine.soup).toBeUndefined(); expect(ask(1)).toBe(1); expect(g.s.inv.soup).toBe(0);
  });
  it('selling and cooking use the plainest first', () => { const g = open(); g.s.inv.cloth = 4; g.s.fine.cloth = [1, 1]; g.sell('cloth', 2); expect(g.s.fine.cloth).toEqual([1, 1]); g.sell('cloth', 1); expect(g.s.fine.cloth).toEqual([0, 1]); g.sell('cloth', 1); expect(g.s.fine.cloth).toBeUndefined(); });
  it('gathered things have no stars to give', () => { const g = open(); g.add({ carrot: 2 }); expect(g.bondFor('slime')).toBe(1); });
  it('furniture and costume keep the shine of the best one made', () => { const g = open(); g.add({ wood: 6, fiber: 9, cloth: 9 }); g.s.orders = 1; expect(g.shine('f_stool')).toBe(1); g.craft('f_stool', 3); g.craft('f_stool', 1); expect(g.shine('f_stool')).toBe(3); g.craft('slime_body', 2); g.wear('slime_body'); expect(g.wornShine.slime_body).toBe(2); });
  it('bond goes on after evolving and brings a present every ten', () => { const g = open(), q = g.s.pets.slime; q.bond = 9; g.s.inv.fiber = 0; const c = g.s.coins; g.add(g.s.ask.slime!.needs); const r = g.deliver('slime')!; expect(r.present).toEqual({ fiber: 3 }); expect(g.s.inv.fiber).toBe(3); expect(g.s.coins).toBe(c + r.coins + FRIEND_COINS); });
});
describe('exploring levels', () => {
  const far = () => { const g = open(); while (g.s.orders < 13) deliverOne(g); return g; };
  it('three stars open the next level, and locked levels cannot be played', () => { const g = far(); expect(g.explore('meadow', 3, 'sun', 1)).toBeNull(); expect(g.explore('meadow', 2)!.opened).toBeNull(); expect(g.explore('meadow', 3)!.opened).toBe(1); expect(g.explore('meadow', 3)!.opened).toBeNull(); expect(g.explore('meadow', 3, 'sun', 1)!.opened).toBe(2); expect(g.explore('meadow', 3, 'sun', 2)!.opened).toBeNull(); expect(g.tierOf('forest')).toBe(0); });
  it('harder brings something rarer, not more', () => {
    for (const k of SPOT_IDS) { const g = far(); g.s.tier[k] = 2; const [rare, best] = SPOTS[k].finds, sum = (b: object) => Object.values(b).reduce((a: number, n) => a + (n as number), 0);
      const r = [0, 1, 2].map((l) => g.explore(k, 3, 'sun', l as 0)!); expect(r.map((x) => x.find)).toEqual([null, rare, best]); expect(new Set(r.map((x) => sum(x.loot))).size).toBe(1); expect(g.explore(k, 2, 'sun', 2)!.find).toBe(rare); expect(g.explore(k, 1, 'sun', 2)!.find).toBeNull(); expect(ITEMS[best].sell).toBeGreaterThan(ITEMS[rare].sell); }
    expect(new Set(SPOT_IDS.flatMap((k) => SPOTS[k].finds)).size).toBe(RARE_IDS.length);
  });
  it('a rare find makes a pet very happy', () => { const g = far(); expect(g.treat('slime', 'nectar')).toBeNull(); g.s.inv.nectar = 1; const b = g.s.pets.slime.bond; expect(g.treat('slime', 'nectar')!.bond).toBe(4); expect(g.s.pets.slime.bond).toBe(b + 4); expect(g.s.inv.nectar).toBe(0); expect(g.treat('slime', 'cotton')).toBeNull(); });
  it('orders never ask for rare finds', () => { const g = far(); for (let i = 0; i < 80; i++) for (const p of PET_IDS.filter((q) => g.petHere(q))) { for (const k of Object.keys(g.s.ask[p]!.needs)) expect(RARE_IDS).not.toContain(k); deliverOne(g, p); } });
});
describe('older saves', () => {
  it('a 0.7.1 save loads with everything in place', () => { const g = open(), d = JSON.parse(JSON.stringify(g.s)); for (const k of ['fine', 'tier', 'finds']) delete d[k]; for (const i of RARE_IDS) delete d.inv[i]; d.inv.soup = 3; d.stars.soup = 3; const s = restore(d); expect(s.fine).toEqual({}); expect(s.tier).toEqual({}); expect(s.inv.nectar).toBe(0); expect(s.inv.soup).toBe(3); expect(s.stars.soup).toBe(3); });
  it('impossible stars on food are put right', () => { const g = open(), d = JSON.parse(JSON.stringify(g.s)); d.inv.soup = 2; d.fine = { soup: [5, 1], cloth: [1, 1], bread: 'x', nope: [1, 1] }; expect(restore(d).fine).toEqual({ soup: [1, 1] }); d.tier = { meadow: 99, forest: 'x' }; const q = new Game(restore(d)); expect(q.tierOf('meadow')).toBe(2); expect(q.tierOf('forest')).toBe(0); });
});
describe('a cozier home from better work', () => {
  it('three stars always add more than two, and two more than one', () => { for (const f of FURN_IDS) { expect(cozyOf(f, 2)).toBeGreaterThan(cozyOf(f, 1)); expect(cozyOf(f, 3)).toBeGreaterThan(cozyOf(f, 2)); } });
  it('the home counts the stars of what stands in it', () => { const g = open(); g.s.furn = { bed: 1 }; g.s.room.items = [{ id: 'bed', x: 0, y: 0, r: 0 }]; const was = g.cozyScore; g.s.stars.f_bed = 2; const two = g.cozyScore; g.s.stars.f_bed = 3; expect(was).toBeLessThan(two); expect(two).toBeLessThan(g.cozyScore); });
});
