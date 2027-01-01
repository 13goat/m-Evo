import { describe, expect, it } from 'vitest';
import { along, FORMS, packShape } from '../src/data/clay';
import { craftsOf } from '../src/data/crafts';
import { FURN, type FurnId } from '../src/data/furniture';
import { HANDMADE, isPainted, MOTIFS, okMark, openCarved, openPainted, packCarved, packPainted, PAINTS, pickAt, RIM, SCENES } from '../src/data/hand';
import { BENCH_KIND, handmade, kindAt, RECIPE, RECIPES } from '../src/data/recipes';
import { Game, fresh } from '../src/systems/game';
import { Carve, Paint } from '../src/systems/handwork';
import { restore } from '../src/systems/save';
import { rng } from '../src/systems/rng';

const D = 1 / 60, copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const open = () => { const s = fresh(3); s.step = 'free'; s.orders = 40; s.bed = { dye: 'rose', fire: true, at: [700, 560] }; const g = new Game(s); for (const p of Object.values(g.s.pets)) p.evo = true; for (const k of Object.keys(g.s.inv)) g.s.inv[k as never] = 99 as never; return g; };
/** Strikes where and as hard as it should. */
const carve = (q: Carve, ripe = (x: number, y: number) => q.ripe(x, y)) => { let n = 0; while (!q.over) { const [x, y] = q.aim(); do q.update(D, true); while (!ripe(x, y)); q.strike(x, y); if (++n > 500) throw new Error('never ends'); for (let i = 0; i < 15; i++) q.update(D, false); } return q; };
const paint = (q: Paint, work = true) => { let n = 0; while (!q.over) { if (q.choosing) q.pick(q.i); else if (work) { const [x, y] = q.auto(D); q.stroke(x, y); } q.update(D); if (++n > 9000) throw new Error('never ends'); } return q; };

describe('carving', () => {
  it.each(MOTIFS.map((m, i) => ({ i, n: m.name[1], lv: m.lv })))('$n: a careful hand gets three stars in good time, and doing nothing still ends', ({ i, lv }) => {
    const q = carve(new Carve(i, lv)); expect([q.stars, q.nicks]).toEqual([3, 0]); expect(q.t).toBeLessThan(32); expect(q.t).toBeGreaterThan(5);
    const idle = new Carve(i, lv); while (!idle.over) idle.update(0.1, false); expect(idle.stars).toBe(1);
  });
  it('always striking as hard as possible is no way to win at first, and a high LV forgives more', () => { const full = (m: number, lv: number) => { const q = new Carve(m, lv); return carve(q, () => q.power >= 1); }, all = (lv: number) => MOTIFS.map((_, m) => full(m, lv)), sum = (l: Carve[]) => l.reduce((n, q) => n + q.nicks, 0); expect(all(1).filter((q) => q.stars === 3).length).toBeLessThan(3); expect(sum(all(5))).toBeLessThan(sum(all(1)) / 2); });
  it('never harms the figure itself, and a strike beside the block costs nothing', () => { const q = new Carve(1), n = q.cell.filter((c) => c === 2).length; q.power = 1; expect(q.strike(0, 0)).toBe('nick'); expect(q.cell.filter((c) => c === 2).length).toBe(n); expect(q.strike(2, 2)).toBe(0); expect(q.nicks).toBe(1); });
  it('two hands leave two different pieces', () => { const a = carve(new Carve(2, 3)).mark, q = new Carve(2, 3), b = carve(q, () => q.power > 0.12).mark; expect(okMark('clock', a) && okMark('clock', b)).toBe(true); expect(openCarved(a).motif).toBe(2); expect(a).not.toBe(b); });
});
describe('painting', () => {
  it.each(SCENES.map((s, i) => ({ i, n: s.name[1], lv: s.lv })))('$n: every area can be filled before it dries', ({ i, lv }) => { const q = paint(new Paint(i, lv)); expect(q.got).toEqual(Array(q.areas).fill(1)); expect(q.stars).toBe(3); expect(paint(new Paint(i, lv), false).stars).toBe(1); for (let k = 0; k < q.areas; k++) expect(q.own.filter((o) => o === k).length, 'size of ' + SCENES[i].areas[k].name[1]).toBeGreaterThan(8); });
  it('waits for a colour as long as it takes, and only takes one', () => { const q = new Paint(0); for (let i = 0; i < 9999; i++) q.update(D); expect(q.i).toBe(0); expect(q.stroke(0.5, 0.5)).toBe(0); expect(q.pick(4)).toBe(true); expect(q.pick(5)).toBe(false); expect(q.cols).toEqual([4]); });
  it('remembers the picture and its colours', () => { const m = paint(new Paint(5, 3)).mark; expect(okMark('picture', m)).toBe(true); expect(openPainted(m)).toEqual({ scene: 5, cols: [0, 1, 2, 3, 4] }); });
});
describe('every bench plays its own work', () => {
  it('a design starts with the work of a skill it trains, and at a bench with the work of that bench', () => { for (const r of RECIPES) { const ks = craftsOf(r); if (ks.length) expect(r.needs ? ks.map((k) => BENCH_KIND[k]) : [BENCH_KIND[ks[0]]], r.id).toContain(r.kind); for (const k of ks) expect(kindAt(r, k), r.id + k).toBe(r.id === 'f_altar' && k !== 'carve' ? null : BENCH_KIND[k]); expect(kindAt(r, null)).toBe(r.kind); } });
  it('a vase keeps the cut of the wheel or the picture of the brush, also in a saved game', () => {
    const g = open(), P = packPainted(4, [1, 0, 0, 0]), C = packShape(() => 0.5); g.s.xp.clay = g.s.xp.paint = 50; expect([isPainted(P), isPainted(C)]).toEqual([true, false]); g.craft('f_vase', 3, false, 'rose', P, 'paint'); g.craft('f_vase', 2, false, 'rose', C, 'clay');
    expect(restore(copy(g.s)).clay).toEqual([{ id: 'vase', s: P }, { id: 'vase', s: C }]); expect(okMark('pot', P)).toBe(false); expect(okMark('vase', P + '1')).toBe(true); for (const l of Object.values(FORMS)) for (const f of l) expect(isPainted(packShape((t) => along(f.r, t)))).toBe(false);
  });
  it('a round at another bench trains the difficulty of the game that was played', () => { const g = open(); for (const k of Object.keys(g.s.xp)) g.s.xp[k as never] = 50 as never; g.s.skill.wood = 1; g.s.skill.sew = 1; g.craft('f_screen', 3, false, 'rose', undefined, 'sew'); expect([g.s.skill.sew, g.s.skill.wood]).toEqual([2, 1]); });
});
describe('craft and handicraft', () => {
  it('stranger designs only turn up with practice', () => { for (const l of [MOTIFS, SCENES]) for (let lv = 1; lv <= 5; lv++) { const r = rng(lv), got = Array.from({ length: 90 }, () => l[pickAt(l, lv, r)].lv); expect(Math.max(...got)).toBe(lv); } });
  it('carving and painting never borrow the hammer', () => { for (const r of RECIPES) if (['carve', 'paint'].includes(craftsOf(r)[0])) expect(r.kind, r.id).toBe(craftsOf(r)[0]); expect([RECIPE.f_shelfc.kind, RECIPE.f_screen.kind]).toEqual(['carve', 'paint']); });
  it('handicraft waits for the workshop only once that is open, so nothing anyone could make is lost', () => {
    const g = open(), all = RECIPES.filter(handmade); expect(all.map((r) => r.id).sort()).toEqual(Object.keys(HANDMADE).map((k) => 'f_' + k).sort()); g.s.xp.wood = 0; expect(g.zoneOpen('workshop')).toBe(false); for (const r of all) expect(g.workshopOnly(r), r.id).toBe(false); expect(g.craft('f_mailbox', 1)).toBe(1);
    g.s.xp.wood = 8; expect(g.zoneOpen('workshop')).toBe(true); for (const r of RECIPES) expect(g.workshopOnly(r), r.id).toBe(handmade(r)); for (const r of all) expect(g.known(r), r.id).toBe(true);
  });
  it('marks survive placing, storing and saving; wrong ones are dropped and the piece stays', () => {
    const g = open(), C = packCarved(3, Array(RIM).fill(0.5)), P = packPainted(0, [0, 4, 2, 3]); g.craft('f_clock', 2, false, 'rose', C); g.craft('f_picture', 1, false, 'rose', P); g.craft('f_picture', 1, true); expect(g.s.clay).toEqual([{ id: 'clock', s: C }, { id: 'picture', s: P }]); expect(g.plain('picture')).toBe(1);
    expect(g.put({ ...g.freeSpot('picture')!, s: P })).toBe(true); const s = restore(copy(g.s)); expect(s.room.items).toEqual(g.s.room.items); expect(s.clay).toEqual([{ id: 'clock', s: C }]);
    const d = copy(g.s); d.room.items[0].s = 'z'.repeat(20); d.clay[0].s = 'z'.repeat(20); const m = restore(d); expect(m.room.items.length).toBe(1); expect(m.room.items[0].s).toBeUndefined(); expect(m.clay).toEqual([]); expect(m.furn).toEqual(g.s.furn);
    for (const id of Object.keys(FURN) as FurnId[]) expect(okMark(id, C), id).toBe(id in HANDMADE && !(HANDMADE[id] === 'paint' && !openPainted(C).cols.every((c) => c < PAINTS.length)));
    expect(okMark('picture', packPainted(0, [0, 35, 1, 1]))).toBe(false); expect(okMark('mailbox', packPainted(20, []))).toBe(false);
  });
});
