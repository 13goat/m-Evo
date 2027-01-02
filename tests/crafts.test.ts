import { describe, expect, it } from 'vitest';
import { CRAFT_IDS, craftsOf, easeOf, LV_AT, LV_GIFT, lvOf, OLD_XP, spotCraft, tripXp } from '../src/data/crafts';
import { FURN, FURN_IDS } from '../src/data/furniture';
import { SPOT_IDS } from '../src/data/places';
import { RECIPE, RECIPES } from '../src/data/recipes';
import { fresh, Game } from '../src/systems/game';
import { Fire, Nail, Sew } from '../src/systems/mini';
import { restore } from '../src/systems/save';

const open = (orders = 40) => { const g = new Game(fresh(7), () => {}, () => 1_800_000_000_000); Object.assign(g.s, { step: 'flame', bed: { dye: 'rose', fire: false, at: [1, 1] } }); g.s.pets.slime.evo = true; g.s.inv.fiber = 3; g.craft('slime_wings'); g.s.orders = orders; for (const k of Object.keys(g.s.inv)) g.s.inv[k as 'wood'] = 999; return g; };
const old = (g: Game) => { const d = JSON.parse(JSON.stringify(g.s)); delete d.xp; return d; };

describe('skills', () => {
  it('every design but the first ones at camp and the campfire trains a skill', () => { for (const r of RECIPES) expect(craftsOf(r).length, r.id).toBe('story' in r.out || r.id === 'f_campfire' ? 0 : r.needs ? Object.keys(r.needs).length : 1); });
  it('costumes are sewing whatever game they use', () => { for (const r of RECIPES) if ('piece' in r.out) expect(craftsOf(r)).toEqual(['sew']); });
  it('five places train five different skills', () => { expect(new Set(SPOT_IDS.map(spotCraft)).size).toBe(5); expect(SPOT_IDS.map(spotCraft)).not.toContain('clay'); });
  it('LV follows the points', () => { expect([0, 7, 8, 21, 22, 44, 45, 79, 80, 999].map(lvOf)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]); expect(LV_GIFT.length).toBe(LV_AT.length); });
  it('own work gives points by its stars, and more the first time', () => {
    const g = open(); g.craft('f_stool', 1); expect(g.gains).toEqual([{ k: 'wood', n: 4, was: 1, lv: 1 }]); g.craft('f_stool', 2); expect(g.s.xp.wood).toBe(6); g.craft('f_stool', 3); expect(g.s.xp.wood).toBe(10); expect(g.gains[0]).toMatchObject({ was: 1, lv: 2 });
    expect(g.news).toContainEqual({ craft: 'wood', lv: 2 });
  });
  it('nothing for work by a pet, for practice, or in the first minute', () => {
    const g = open(); expect(Object.values(g.s.xp).every((n) => n === 0)).toBe(true); g.craft('cloth', 1); const n = g.s.xp.sew; g.craft('cloth', 3, true); expect(g.s.xp.sew).toBe(n); expect(g.gains).toEqual([]); expect(g.practise('slime_wings', 3)).toBe(true); expect(g.s.xp.sew).toBe(n); expect(g.gains).toEqual([]);
  });
  it('trips train too, harder ones more when they go well', () => {
    expect([tripXp(1, 0), tripXp(2, 0), tripXp(3, 0), tripXp(1, 2), tripXp(2, 1), tripXp(3, 2)]).toEqual([1, 1, 2, 1, 2, 4]);
    const g = open(); g.explore('cave', 3); expect(g.s.xp.carve).toBe(2); expect(g.gains[0].k).toBe('carve');
  });
  it('LV 3 keeps own work at two stars, but difficulty still eases off', () => {
    const g = open(); g.s.xp.wood = 22; g.s.skill.wood = 3; g.craft('f_stool', 1); expect(g.s.stars.f_stool).toBe(2); expect(g.s.skill.wood).toBe(2); expect(g.gains[0].n).toBe(5);
    g.craft('f_picture', 1); expect(g.s.stars.f_picture).toBe(1);
  });
  it('a practised hand gets a wider perfect mark and nothing else moves', () => {
    expect([1, 2, 3, 4, 5].map((n) => +easeOf(n).toFixed(2))).toEqual([1, 1.05, 1.1, 1.15, 1.2]);
    for (let l = 0; l < 6; l++) { for (const C of [Sew, Nail]) { const a = new C(l), b = new C(l, 1.2); expect(b.perfect / a.perfect).toBeCloseTo(1.2); expect(b.good).toBe(a.good); expect(b.perfect).toBeLessThan(b.good); } expect(new Fire(l, 1.2).width / new Fire(l).width).toBeCloseTo(1.2); }
  });
});
describe('designs for several skills', () => {
  const arts = RECIPES.filter((r) => r.needs);
  it('there are four with the altar, never sold', () => { expect(arts.length).toBe(4); for (const r of arts) expect(FURN[(r.out as { furn: 'vase' }).furn].price).toBe(0); });
  it('says which skill is short, and opens at the right LV', () => {
    const g = open(), r = RECIPE.f_shelfc; expect(g.known(r)).toBe(true); expect(g.short(r)).toEqual([{ k: 'wood', need: 3, lv: 1 }, { k: 'carve', need: 2, lv: 1 }]); const w = g.s.inv.wood; expect(g.craft('f_shelfc', 3)).toBe(0); expect(g.s.inv.wood).toBe(w);
    g.s.xp.wood = 22; expect(g.short(r).map((q) => q.k)).toEqual(['carve']); g.s.xp.carve = 8; expect(g.craft('f_shelfc', 2)).toBe(1); expect(g.gains.map((q) => [q.k, q.n])).toEqual([['wood', 5], ['carve', 5]]);
  });
  it('every other design needs no skill', () => { const g = open(); for (const p of Object.values(g.s.pets)) p.evo = true; for (const r of RECIPES) if (!r.needs && !r.pet && !g.owned(r)) expect(g.canCraft(r.id), r.id).toBe(true); });
  it('each needed skill can be reached with what is open by then', () => { for (const r of arts) for (const k of Object.keys(r.needs!)) expect(RECIPES.some((q) => !q.needs && !q.evo && q.at <= r.at && craftsOf(q).includes(k as 'wood')) || SPOT_IDS.some((s) => spotCraft(s) === k), `${r.id} ${k}`).toBe(true); });
});
describe('older saves', () => {
  it('get points for what they made, up to LV 2, and lose nothing', () => {
    const g = open(); for (const p of Object.values(g.s.pets)) p.evo = true; for (const r of RECIPES) if (!r.needs && !g.owned(r)) g.craft(r.id, 3); const d = old(g), s = restore(d);
    for (const k of CRAFT_IDS) { expect(s.xp[k]).toBeLessThanOrEqual(OLD_XP); expect(s.xp[k]).toBeGreaterThan(0); expect(lvOf(s.xp[k])).toBeLessThanOrEqual(2); }
    for (const [k, v] of Object.entries(d)) expect(s[k as 'furn'], k).toEqual(v);
  });
  it('an empty past gives none, and points survive a second load', () => { expect(restore(old(new Game(fresh(1))))).toMatchObject({ xp: { wood: 0, sew: 0 } }); const g = open(); g.s.xp.clay = 50; expect(restore(JSON.parse(JSON.stringify(g.s))).xp.clay).toBe(50); });
  it('mends damaged points', () => { const g = open(), d = JSON.parse(JSON.stringify(g.s)); d.xp = { wood: -4, sew: 'x', cook: 9.7, magic: 5 }; expect(restore(d).xp).toEqual({ wood: 0, carve: 0, paint: 0, clay: 0, sew: 0, cook: 9 }); });
  it('all furniture keeps a name and a recipe', () => { for (const f of FURN_IDS) expect(RECIPE['f_' + f], f).toBeTruthy(); });
});
