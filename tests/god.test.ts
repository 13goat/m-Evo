import { describe, expect, it } from 'vitest';
import { ALTAR, ART_LV, ARTS, type Art } from '../src/data/god';
import { goes, type FurnId } from '../src/data/furniture';
import { LV_AT } from '../src/data/crafts';
import { BLESSINGS, bare, blessed, blessOf, okMark } from '../src/data/hand';
import { packShape, SHAPE_N, type Shape } from '../src/data/clay';
import { Game, fresh } from '../src/systems/game';
import { restore } from '../src/systems/save';

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const pot = packShape(() => 0.5), cut: Shape = MARK('clock');
function MARK(id: FurnId): Shape { for (const c of 'a0123456789') { const s = c.repeat(SHAPE_N); if (okMark(id, s)) return s; } throw new Error('no mark for ' + id); }
/** A player with the skills, an altar in the workshop and one three-star work for each art. */
const ready = () => {
  const s = fresh(); s.step = 'free'; s.orders = 30; s.bed = { dye: 'rose', fire: true, at: [700, 560] }; s.xp.wood = LV_AT[3]; for (const k of ARTS) s.xp[k] = LV_AT[ART_LV - 1];
  s.furn = { [ALTAR]: 1, picture: 1, clock: 1, pot: 2 }; s.stars = { f_picture: 3, f_clock: 3, f_pot: 3 }; s.clay = [{ id: 'pot', s: pot }, { id: 'clock', s: cut }]; const g = new Game(s); expect(g.put(g.freeSpot(ALTAR, 'work')!, 'work')).toBe(true); return g;
};
const give = (g: Game, k: Art, id: FurnId) => g.offer(k, g.giftsFor(k).find((q) => q.id === id)!);
const full = () => { const g = ready(); give(g, 'paint', 'picture'); give(g, 'carve', 'clock'); give(g, 'clay', 'pot'); return g; };

describe('the altar of art', () => {
  it('needs LV 4 in all three arts, is made once and stands only in the workshop', () => {
    const g = ready(); g.s.furn = {}; g.s.work.items = []; for (const k of Object.keys(g.s.inv)) g.s.inv[k as never] = 99 as never; g.s.xp.clay = LV_AT[ART_LV - 1] - 1; expect(g.craft('f_altar', 3)).toBe(0);
    g.s.xp.clay++; expect(g.craft('f_altar', 3)).toBe(1); expect(g.craft('f_altar', 3)).toBe(0); expect(g.s.furn[ALTAR]).toBe(1); expect([goes(ALTAR, 'home'), goes(ALTAR, 'yard'), goes(ALTAR, 'work')]).toEqual([false, false, true]);
  });
  it('takes only three-star work of the right art, from the store', () => {
    const g = ready(); expect(g.offer('paint', { id: 'clock', s: cut })).toBeNull(); g.s.stars.f_picture = 2; expect(g.giftsFor('paint')).toEqual([]); expect(g.offer('paint', { id: 'picture' })).toBeNull(); g.s.stars.f_picture = 3; expect(g.offer('paint', { id: 'picture' })).toEqual({ came: false });
    expect(g.stock('picture')).toBe(0); expect(g.offer('paint', { id: 'picture' })).toBeNull(); expect(g.giftsFor('carve').some((q) => q.id === ALTAR)).toBe(false);
  });
  it('gives every work back with its own shape, also when another takes its place', () => {
    const g = ready(); g.offer('clay', { id: 'pot', s: pot }); expect(g.s.clay).toEqual([{ id: 'clock', s: cut }]); expect([g.stock('pot'), g.plain('pot')]).toEqual([1, 1]); g.offer('clay', { id: 'pot' }); expect(g.s.altar.clay).toEqual({ id: 'pot' }); expect(g.s.clay).toContainEqual({ id: 'pot', s: pot }); expect(g.takeBack('clay')).toBe(true); expect(g.takeBack('clay')).toBe(false); expect(g.stock('pot')).toBe(2);
  });
  it('the god comes with the third work, once, and stays when they are taken back', () => {
    const g = ready(); expect(give(g, 'paint', 'picture')!.came).toBe(false); expect(give(g, 'carve', 'clock')!.came).toBe(false); expect(g.godHere).toBe(false); expect(give(g, 'clay', 'pot')!.came).toBe(true); expect(g.godHere).toBe(true);
    for (const k of ARTS) g.takeBack(k); expect(g.godHere).toBe(true); give(g, 'paint', 'picture'); give(g, 'carve', 'clock'); expect(give(g, 'clay', 'pot')!.came).toBe(false); g.store(g.s.work.items.findIndex((p) => p.id === ALTAR), 'work'); expect(g.godHere).toBe(false); expect(g.s.god.here).toBe(true);
  });
});
describe('the pattern of the god', () => {
  it('goes on one piece a day, keeps the shape, and comes off for free', () => {
    const g = full(); g.takeBack('carve'); const w = g.works().find((q) => q.id === 'clock')!, r = g.bless(w, 1)!; expect(blessOf(r.s)).toBe(1); expect(bare(r.s)).toBe(cut); expect(g.s.god.rest).toBe(true);
    const o = g.works().find((q) => q.id !== 'clock'); if (o) expect(g.bless(o, 0)).toBeNull(); expect(g.bless(r, 2)).toBeNull(); const q = g.bless(r, null)!; expect(q.s).toBe(cut); expect(g.s.god.rest).toBe(true);
    const day = g as unknown as { setHour(h: number): void }; day.setHour(20); day.setHour(6); expect(g.s.god.rest).toBe(false); expect(g.bless(q, 3)).toBeTruthy();
  });
  it('a blessed piece can be placed, moved, stored and offered like any other', () => {
    const g = full(); g.takeBack('carve'); const r = g.bless(g.works().find((q) => q.id === 'clock')!, 2)!; expect(g.giftsFor('carve')).toContainEqual({ id: 'clock', s: r.s }); const p = { ...g.freeSpot('clock', 'work')!, s: r.s }; expect(g.put(p, 'work')).toBe(true); expect(g.s.clay.some((c) => c.id === 'clock')).toBe(false);
    const w = g.works().find((q) => q.id === 'clock')!; expect(w.at).toBe('work'); expect(w.s).toBe(r.s); g.store(w.i, 'work'); expect(g.s.clay).toContainEqual({ id: 'clock', s: r.s });
  });
  it('knows its letters', () => { for (let n = 0; n < BLESSINGS.length; n++) expect(okMark('pot', blessed(pot, n))).toBe(true); expect(okMark('pot', pot + 'z')).toBe(false); expect(okMark('pot', blessed(pot, 0) + '0')).toBe(false); expect(okMark('stool', blessed(pot, 0))).toBe(false); });
});
describe('saves and the god of art', () => {
  it('a save from before has an empty altar and loses nothing', () => { const g = ready(), old = copy(g.s) as Partial<typeof g.s>; delete old.altar; delete old.god; const s = restore(old); expect(s.altar).toEqual({}); expect(s.god).toEqual({ here: false, rest: false }); for (const k of ['furn', 'clay', 'work', 'room', 'xp', 'stars', 'inv'] as const) expect(s[k]).toEqual(g.s[k]); });
  it('keeps the works, the god and the patterns', () => { const g = full(); const w = g.works()[0]; if (w) g.bless(w, 0); const s = restore(copy(g.s)); expect(s.altar).toEqual(g.s.altar); expect(s.god).toEqual(g.s.god); expect(s.clay).toEqual(g.s.clay); const h = new Game(s); for (const k of ARTS) h.takeBack(k); for (const f of ['picture', 'clock', 'pot'] as const) expect(h.stock(f)).toBe(g.s.furn[f]); });
  it('drops what cannot be there', () => {
    const g = full(), bad = copy(g.s) as unknown as Record<string, unknown>; bad.altar = { paint: { id: 'clock' }, carve: 'x', clay: { id: 'pot', s: 'zz' }, wood: { id: 'stool' } }; bad.god = 7; const s = restore(bad); expect(s.altar).toEqual({ clay: { id: 'pot' } }); expect(s.god).toEqual({ here: false, rest: false });
    const more = copy(g.s); more.furn.picture = 0; expect(restore(more).altar.paint).toBeUndefined();
  });
});
