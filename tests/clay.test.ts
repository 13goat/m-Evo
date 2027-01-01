import { describe, expect, it } from 'vitest';
import { along, FORMS, isShape, openShape, packShape, pickForm, SHAPE_N, WARE, type Ware } from '../src/data/clay';
import { craftsOf, LV_AT } from '../src/data/crafts';
import { RECIPE, RECIPES } from '../src/data/recipes';
import { Game, fresh } from '../src/systems/game';
import { Clay } from '../src/systems/mini';
import { restore } from '../src/systems/save';
import { rng } from '../src/systems/rng';

const D = 1 / 60, copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const play = (c: Clay, f: (c: Clay) => boolean) => { for (let i = 0; !c.over; i++) { if (i > 3600) throw new Error('never ends'); c.update(D, f(c)); } return c; };
const good = (c: Clay) => c.x > c.goal(c.y + 0.02), all = (Object.keys(FORMS) as Ware[]).flatMap((w) => FORMS[w].map((f) => ({ w, f, n: `${w} ${f.name[1]}` })));
const open = () => { const s = fresh(3); s.step = 'free'; s.orders = 40; s.bed = { dye: 'rose', fire: true, at: [700, 560] }; const g = new Game(s); for (const k of Object.keys(g.s.inv)) g.s.inv[k as never] = 99 as never; return g; };
const A = packShape((t) => 0.5 + t * 0.4), B = packShape((t) => 0.9 - t * 0.4);

describe('the potter\'s wheel', () => {
  it.each(all)('$n can be cut to three stars, and doing nothing still ends', ({ f }) => { expect(play(new Clay(f, f.lv), good).stars).toBe(3); expect(play(new Clay(f, f.lv), () => false).stars).toBe(1); });
  it.each(all)('$n: holding on is no way to win at first, and a high LV keeps the hand near the shape', ({ f }) => { const deepest = (lv: number) => { let d = 0; play(new Clay(f, lv), (c) => { if (c.y >= 0) d = Math.max(d, c.goal(c.y) - c.x); return true; }); return d; }; expect(play(new Clay(f, 1), () => true).stars).toBe(1); expect(play(new Clay(f, 5), () => true).stars).toBeGreaterThan(1); expect(deepest(5)).toBeLessThan(deepest(1)); expect(deepest(5)).toBeLessThan(0.3); });
  it('plays the same on a slow screen', () => { const f = FORMS.pot[3], run = (dt: number) => { const c = new Clay(f, 1); let t = 0; while (!c.over) { c.update(dt, t % 0.8 < 0.4); t += dt; } return c.score; }; expect(Math.abs(run(1 / 120) - run(0.1))).toBeLessThan(0.06); });
  it('stranger shapes only turn up with practice', () => { for (const w of Object.keys(FORMS) as Ware[]) for (let lv = 1; lv <= 5; lv++) { const r = rng(lv), got = Array.from({ length: 80 }, () => pickForm(w, lv, r)); expect(got.every((f) => f.lv <= lv)).toBe(true); expect(got.some((f) => f.lv === lv)).toBe(true); } });
  it('takes the place of hammering in every pottery design, and only there', () => { for (const r of RECIPES) { const clay = craftsOf(r)[0] === 'clay'; if (clay) expect(r.kind, r.id).toBe('clay'); expect(r.kind === 'clay', r.id).toBe('furn' in r.out && r.out.furn in WARE); } });
  it('only what is shaped from clay is pottery', () => {
    const of = (k: string) => RECIPES.filter((r) => craftsOf(r).includes(k as 'clay')).map((r) => r.id); expect(of('clay').sort()).toEqual(['f_altar' /* needs the skill */, 'f_jar', 'f_nestm', 'f_pot', 'f_teaset', 'f_vase', 'f_vased']);
    for (const [id, k, kind] of [['f_hearth', 'carve', 'carve'], ['f_lampf', 'wood', 'wood'], ['f_tank', 'wood', 'wood'], ['f_lotusl', 'sew', 'sew'], ['f_campfire', undefined, 'fire']]) { const r = RECIPES.find((q) => q.id === id)!; expect([craftsOf(r)[0], r.kind], id).toEqual([k, kind]); }
  });
  it('making a campfire is for everyone and trains nothing', () => { const g = open(); g.s.inv.stone = 9; g.s.inv.wood = 9; const was = copy(g.s.xp); expect(g.known(RECIPES.find((r) => r.id === 'f_campfire')!)).toBe(true); expect(g.craft('f_campfire', 1)).toBeGreaterThan(0); expect(g.s.furn.campfire).toBe(1); expect(g.s.xp).toEqual(was); });
  it('what moved away keeps its pieces, stars and points', () => { const g = open(), ids = ['hearth', 'lampf', 'tank', 'lotusl', 'campfire'] as const; for (const id of ids) { g.s.furn[id] = 2; g.s.stars['f_' + id] = 3; g.s.made.push('f_' + id); } g.s.xp.clay = 30; const s = restore(copy(g.s)); for (const id of ids) expect([s.furn[id], s.stars['f_' + id], s.made.includes('f_' + id)]).toEqual([2, 3, true]); expect(s.xp).toEqual(g.s.xp); });
  it('saves a shape small and gives it back', () => { const s = play(new Clay(FORMS.pot[5], 3), good).shape; expect(isShape(s)).toBe(true); openShape(s).forEach((v, i) => expect(Math.abs(v - along(FORMS.pot[5].r, i / (SHAPE_N - 1)))).toBeLessThan(0.1)); for (const bad of ['', 'zz', 5, null, A + 'a', '!'.repeat(SHAPE_N)]) expect(isShape(bad)).toBe(false); });
});

describe('pieces with a shape of their own', () => {
  it('each keeps its shape through placing, moving, storing and saving', () => {
    const g = open(); g.craft('f_pot', 2, false, 'rose', A); g.craft('f_pot', 1, false, 'rose', B); g.craft('f_pot', 1, true); expect([g.stock('pot'), g.plain('pot'), g.s.clay.length]).toEqual([3, 1, 2]);
    expect(g.put({ ...g.freeSpot('pot')!, s: B })).toBe(true); expect(g.s.clay).toEqual([{ id: 'pot', s: A }]); expect(g.put({ ...g.freeSpot('pot')!, s: B })).toBe(false);
    const p = g.s.room.items[0]; expect(g.move(0, { ...p, x: p.x + 1 })).toBe(true); expect(g.s.room.items[0].s).toBe(B); expect(g.move(0, { id: 'pot', x: p.x, y: p.y, r: 0 })).toBe(false);
    expect(g.put(g.freeSpot('pot')!)).toBe(true); expect(g.put(g.freeSpot('pot')!)).toBe(false); // the last one left has a shape
    const s = restore(copy(g.s)); expect(s.clay).toEqual(g.s.clay); expect(s.room.items).toEqual(g.s.room.items);
    g.store(0); expect(g.s.clay).toContainEqual({ id: 'pot', s: B }); expect(g.stock('pot')).toBe(2);
  });
  it('Mandro\'s bowl, and what a pet makes, look like the picture', () => { const g = open(); g.craft('f_nestm', 3, false, 'rose', A); g.craft('f_pot', 1); g.craft('f_pot', 1, true, 'rose', A); expect(g.s.clay).toEqual([]); expect([g.s.furn.nestm, g.s.furn.pot]).toEqual([1, 2]); });
  it('pottery stars count as before, and leave the hammer alone', () => { const g = open(); g.s.skill.wood = 3; g.craft('f_pot', 3, false, 'rose', A); expect(g.s.stars.f_pot).toBe(3); expect(g.s.skill).toEqual({ sew: 0, fire: 0, wood: 3 }); expect(g.s.xp.clay).toBe(7); g.s.xp.clay = LV_AT[2]; g.craft('f_vase', 1, false, 'rose', A); expect(g.least(RECIPE.f_pot)).toBe(2); });
  it('a save from before loads whole: same things, same stars, nothing lost', () => {
    const g = open(); g.s.furn = { pot: 3, vase: 1, stool: 1 }; g.s.stars = { f_pot: 3 }; g.s.made = ['f_pot']; g.put(g.freeSpot('pot')!); g.put(g.freeSpot('vase', 'work')!, 'work'); const old = copy(g.s) as Partial<typeof g.s>; delete old.clay;
    const n = new Game(restore(old)); expect(n.s.clay).toEqual([]); expect(n.s.room.items).toEqual(g.s.room.items); expect(n.s.work.items).toEqual(g.s.work.items); expect([n.plain('pot'), n.stock('pot'), n.shine('f_pot')]).toEqual([2, 2, 3]); expect(n.put(n.freeSpot('pot')!)).toBe(true);
  });
  it('mends damaged shapes, and never makes a piece out of nothing', () => {
    const g = open(); g.s.furn = { pot: 2, stool: 1 }; const d = copy(g.s); d.clay = [{ id: 'pot', s: A }, { id: 'pot', s: 'x' }, null, { id: 'stool', s: A }, { id: 'pot', s: B }, { id: 'pot', s: B }] as never; d.room.items = [{ id: 'stool', x: 1, y: 1, r: 0, s: A }, null, 'pot'] as never;
    const s = restore(d); expect(s.clay).toEqual([{ id: 'pot', s: A }, { id: 'pot', s: B }]); expect(s.room.items).toEqual([{ id: 'stool', x: 1, y: 1, r: 0 }]);
    const lost = copy(g.s); lost.room.items = [{ id: 'pot', x: 1, y: 1, r: 0 }, { id: 'pot', x: 1, y: 1, r: 0, s: B }]; const m = restore(lost); expect(m.room.items.length).toBe(1); expect(m.clay).toEqual([{ id: 'pot', s: B }]);
  });
});
