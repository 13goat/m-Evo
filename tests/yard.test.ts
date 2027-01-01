import { describe, expect, it } from 'vitest';
import { FURN_IDS, goes } from '../src/data/furniture';
import { RECIPE } from '../src/data/recipes';
import { YARD_N, yardAt, yardCell, yardOpen } from '../src/data/yard';
import { MAPS } from '../src/data/zones';
import { fresh, Game } from '../src/systems/game';
import { restore } from '../src/systems/save';
import { Ground } from '../src/systems/walk';

const open = () => { const s = fresh(1); s.step = 'free'; s.bed = { dye: 'rose', fire: false, at: [1040, 225] }; s.orders = 1; return new Game(s, () => {}, () => 1e6); };
const cells = (bed?: [number, number]) => { const o: [number, number][] = []; for (let x = 0; x < YARD_N; x++) for (let y = 0; y < YARD_N; y++) if (yardOpen(x, y, bed)) o.push([x, y]); return o; };

describe('the garden at camp', () => {
  it('has room to decorate, all of it on ground Naru can reach', () => {
    const list = cells(), g = Ground.area(MAPS.camp.walk, MAPS.camp.rocks); expect(list.length).toBeGreaterThan(110);
    for (const [x, y] of list) expect(g.free(...yardAt(x + 0.5, y + 0.5))).toBe(true);
    expect(yardCell(...yardAt(7, 9))).toEqual([7, 9]);
  });
  it('can never be filled so full that the house, sign or bridge is cut off', () => {
    const full = new Set(cells().map(([x, y]) => `${x},${y}`)), g = Ground.area(MAPS.camp.walk, MAPS.camp.rocks, [MAPS.camp.w, MAPS.camp.h], (x, y) => { const [a, b] = yardCell(x, y); return full.has(`${Math.floor(a)},${Math.floor(b)}`); });
    for (const to of [[262, 265], [1545, 345], [1900, 320]] as [number, number][]) { const end = g.near(...to), way = g.route(...MAPS.camp.naru, ...end); expect(Math.hypot(end[0] - to[0], end[1] - to[1])).toBeLessThan(60); let [x, y] = MAPS.camp.naru; for (const p of way) { const n = Math.ceil(Math.hypot(p[0] - x, p[1] - y) / 8); for (let i = 1; i <= n; i++) expect(g.free(x + ((p[0] - x) * i) / n, y + ((p[1] - y) * i) / n)).toBe(true); [x, y] = p; } }
  });
  it('keeps the pets\' bed clear wherever it stands', () => { const bed: [number, number] = [1100, 590]; expect(cells(bed).every(([x, y]) => { const [a, b] = yardAt(x + 0.5, y + 0.5); return Math.hypot((a - 1100) / 160, (b - 605) / 88) >= 1; })).toBe(true); });
  it('takes outdoor things only outside, and some things in both places', () => {
    const g = open(); g.s.furn = { fence: 1, sofa: 1, pot: 1 }; expect(g.put({ id: 'fence', x: 0, y: 0, r: 0 })).toBe(false); expect(g.yardSpot('sofa', 900, 560)).toBeNull();
    const f = g.yardSpot('fence', 900, 560)!; expect(g.put(f, 'yard')).toBe(true); expect(g.stock('fence')).toBe(0); expect(g.put({ ...f, id: 'pot' }, 'yard')).toBe(false);
    const p = g.yardSpot('pot', 900, 560)!; expect(g.put(p, 'yard')).toBe(true); expect(g.stock('pot')).toBe(0); expect(g.store(1, 'yard')).toBe(true); expect(g.put({ id: 'pot', x: 0, y: 0, r: 0 })).toBe(true);
  });
  it('counts towards the home, stars included, each kind once', () => { const g = open(); g.s.furn = { bench: 1, pot: 2 }; g.put({ id: 'pot', x: 0, y: 0, r: 0 }); const a = g.cozyScore; g.put(g.yardSpot('pot', 900, 560)!, 'yard'); expect(g.cozyScore).toBe(a); g.put(g.yardSpot('bench', 900, 560)!, 'yard'); expect(g.cozyScore).toBe(a + 4); g.s.stars.f_bench = 3; expect(g.cozyScore).toBe(a + 6); });
  it('survives saving, and old saves keep what already stands indoors', () => {
    const g = open(); g.s.furn = { bench: 1, mailbox: 1 }; g.put(g.yardSpot('bench', 900, 560)!, 'yard'); g.s.room.items = [{ id: 'mailbox', x: 0, y: 0, r: 0 }];
    const d = JSON.parse(JSON.stringify(g.s)); d.yard.push({ id: 'bench', x: 0, y: 0, r: 0 }, null, { id: 'nope' }); const s = restore(d); expect(s.yard).toEqual(g.s.yard); expect(s.room.items).toHaveLength(1);
    delete d.yard; expect(restore(d).yard).toEqual([]); const old = new Game(restore(d)); expect(old.move(0, { id: 'mailbox', x: 2, y: 2, r: 0 })).toBe(true); expect(old.store(0)).toBe(true); expect(old.put({ id: 'mailbox', x: 0, y: 0, r: 0 })).toBe(false);
  });
  it('every outdoor thing has a recipe', () => { for (const f of FURN_IDS) { expect(RECIPE['f_' + f]).toBeTruthy(); expect(goes(f, 'home') || goes(f, 'yard') || goes(f, 'work')).toBe(true); } });
  it('lets the big bed and the lantern be moved, but never into each other or the garden', () => {
    const g = open(), lamp: [number, number] = [1165, 237]; g.s.lamp = true; expect(g.moveCamp('lamp', [1050, 240], lamp)).toBe(false); expect(g.s.lampAt).toBeNull();
    expect(g.moveCamp('bed', [760, 560], lamp)).toBe(true); expect(g.s.bed!.at).toEqual([760, 560]); expect(g.s.lampAt).toEqual(lamp); // the lantern stays behind
    expect(g.moveCamp('bed', [945, 595], lamp)).toBe(false); // a plant grows there
    expect(g.moveCamp('lamp', [1100, 580], lamp)).toBe(true); expect(g.s.lampAt).toEqual([1100, 580]);
    g.s.furn = { fence: 1 }; const f = g.yardSpot('fence', 1100, 580)!; expect(g.put(f, 'yard')).toBe(true); const [x, y] = yardAt(f.x + 1, f.y + 0.5); expect(g.moveCamp('lamp', [x, y], g.s.lampAt!)).toBe(false); expect(g.moveCamp('bed', [x, y], g.s.lampAt!)).toBe(false);
  });
  it('keeps a moved lantern in the save, and leaves it beside the bed in old ones', () => {
    const g = open(); g.s.lamp = true; const old = JSON.parse(JSON.stringify(g.s)); delete old.lampAt; expect(restore(old).lampAt).toBeNull(); expect(restore(old).bed!.at).toEqual([1040, 225]);
    g.moveCamp('lamp', [1100, 580], [1165, 237]); expect(restore(JSON.parse(JSON.stringify(g.s))).lampAt).toEqual([1100, 580]); expect(restore({ ...old, lampAt: ['x', 3] }).lampAt).toBeNull(); expect(restore({ ...old, lampAt: [99999, 3] }).lampAt).toBeNull();
  });
});
