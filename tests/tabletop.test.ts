import { describe, expect, it } from 'vitest';
import { isShape, SHAPE_N, WARE } from '../src/data/clay';
import { FURN, FURN_IDS, goes, type FurnId } from '../src/data/furniture';
import { RECIPE } from '../src/data/recipes';
import { Game, fresh } from '../src/systems/game';
import { fits, freeSpot, riders, under } from '../src/systems/room';
import { restore } from '../src/systems/save';

const A = 'a'.repeat(SHAPE_N), B = 'k'.repeat(SHAPE_N), copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const open = () => { const s = fresh(3); s.step = 'free'; s.orders = 40; s.bed = { dye: 'rose', fire: true, at: [900, 400] }; const g = new Game(s); g.s.furn = { table: 2, teaset: 2, vased: 2, stool: 1, jar: 1, rug: 1 }; for (const k of Object.keys(g.s.inv)) g.s.inv[k as 'wood'] = 99; return g; };
const p = (id: FurnId, x: number, y: number) => ({ id, x, y, r: 0 });

describe('small things and tables', () => {
  it('share a place with a table or a rug, and with nothing else', () => {
    const l = [p('table', 0, 0), p('stool', 3, 0), p('rug', 0, 3)]; for (const [x, y, ok] of [[0, 0, true], [1, 1, true], [3, 0, false], [1, 4, true], [4, 4, true]] as const) expect(fits(l, p('teaset', x, y), 7), `${x},${y}`).toBe(ok);
    expect(fits([p('teaset', 0, 0)], p('vased', 0, 0), 7)).toBe(false); expect(fits([p('teaset', 0, 0)], p('stool', 0, 0), 7)).toBe(false); expect(fits([p('teaset', 0, 0)], p('table', 0, 0), 7)).toBe(true); expect(fits(l, p('jar', 0, 0), 7)).toBe(false);
  });
  it('go on a free table first', () => { const l = [p('table', 0, 5)], t = freeSpot(l, 'teaset', 7)!; expect(under(l, t)).toBe(l[0]); expect(under([], freeSpot([], 'teaset', 7)!)).toBeNull(); });
  it.each(['home', 'yard', 'work'] as const)('come along when the table is moved: %s', (at) => {
    const g = open(), t = at === 'yard' ? g.yardSpot('table', 900, 560)! : g.freeSpot('table', at)!; expect(g.put(t, at)).toBe(true); expect(g.put(p('teaset', t.x, t.y), at)).toBe(true); expect(g.put(p('vased', t.x + 1, t.y), at)).toBe(true); const l = g.placedAt(at); expect(riders(l, 0)).toEqual([1, 2]);
    const to = [-1, 1, -2, 2, -3, 3, -4, 4].flatMap((a) => [{ ...t, x: t.x + a }, { ...t, y: t.y + a }]).find((q) => g.fits(q, at, 0))!; expect(g.move(0, to, at)).toBe(true); expect(l.slice(1).map((o) => [o.x - to.x, o.y - to.y])).toEqual([[0, 0], [1, 0]]);
  });
  it('a table is not put where its things would meet others', () => { const g = open(); g.put(p('table', 0, 0)); g.put(p('teaset', 0, 0)); g.put(p('vased', 3, 0)); expect(g.fits(p('table', 3, 0), 'home', 0)).toBe(false); expect(g.fits(p('table', 2, 0), 'home', 0)).toBe(true); });
  it('stay where they are when the table is stored', () => { const g = open(); g.put(p('table', 0, 0)); g.put(p('teaset', 1, 0)); g.store(0); expect(g.s.room.items).toEqual([p('teaset', 1, 0)]); expect(g.fits(p('stool', 1, 0), 'home')).toBe(false); });
});
describe('new pottery', () => {
  const ids = ['vased', 'teaset', 'jar'] as const;
  it('is made on the wheel, goes everywhere and is never sold', () => { for (const id of ids) { expect(RECIPE['f_' + id].kind).toBe('clay'); expect(WARE[id]).toBeTruthy(); expect(FURN[id].price).toBe(0); for (const at of ['home', 'yard', 'work'] as const) expect(goes(id, at)).toBe(true); } });
  it('keeps its shape through storing, tables and saves', () => {
    const g = open(); g.s.furn = { table: 1 }; g.put(p('table', 0, 0)); for (const id of ids) { expect(g.craft('f_' + id, 2, false, 'rose', id === 'jar' ? B : A)).toBe(1); } expect(g.put({ ...p('teaset', 1, 1), s: A })).toBe(true); expect(g.put({ ...p('jar', 4, 4), s: B })).toBe(true);
    const s = restore(copy(g.s)); expect(s.room.items).toEqual(g.s.room.items); expect(s.clay).toEqual([{ id: 'vased', s: A }]); expect(s.room.items.filter((o) => o.s).every((o) => isShape(o.s))).toBe(true);
  });
  it('an order of saved things does not matter', () => { const g = open(); g.s.room.items = [p('teaset', 0, 0), p('table', 0, 0), p('stool', 0, 0)]; expect(restore(copy(g.s)).room.items.map((o) => o.id)).toEqual(['teaset', 'table']); });
  it('all furniture has a layer the room knows', () => { for (const f of FURN_IDS) expect(['floor', 'rug', 'wall', 'top']).toContain(FURN[f].layer); });
});

describe('the rain jar', () => {
  const dawn = (at: 'yard' | 'home' | null, jars = 1) => { const g = open(), s = g.s; s.furn = { jar: 2 }; s.hour = 5.4; s.night = true; for (let n = 0; at && n < jars; n++) expect(g.put(at === 'yard' ? g.yardSpot('jar', 900, 560)! : g.freeSpot('jar', at)!, at)).toBe(true); s.packets = ['carrot']; s.coins = 999; for (const i of [0, 1]) expect(g.plant(i, 'carrot')).toBe(true); g.water(1); return g; };
  const day = (g: Game) => { for (let k = 0; k < 60 && g.s.night; k++) g.pass(1); expect(g.s.night).toBe(false); };
  it('waters what is thirsty at daybreak, once', () => { const g = dawn('yard'), other = g.s.plots[1]!.ripe, r = g.s.plots[0]!.ripe; day(g); expect(g.rained).toEqual([0]); expect(g.s.plots[0]!.wet).toBe(true); expect(g.s.plots[0]!.ripe).toBeLessThan(r); expect(g.s.plots[1]!.ripe).toBe(other); g.rained.length = 0; g.s.plots[0] = null; g.plant(0, 'carrot'); g.pass(30); expect(g.s.plots[0]!.wet).toBe(false); });
  it('does the same when the lamp skips the night, and two jars do no more', () => { const g = dawn('yard', 2); g.s.lamp = true; g.skip(); expect(g.rained).toEqual([0]); });
  it.each([null, 'home'] as const)('does nothing unless it stands in the garden: %s', (at) => { const g = dawn(at); day(g); expect(g.rained).toEqual([]); expect(g.s.plots[0]!.wet).toBe(false); });
});
