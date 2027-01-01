import { describe, expect, it } from 'vitest';
import { FURN_IDS, goes } from '../src/data/furniture';
import { CRAFT_IDS } from '../src/data/crafts';
import { BENCHES, benchSize, WORK_LV, WORK_N } from '../src/data/workshop';
import { LV_AT } from '../src/data/crafts';
import { Game, fresh } from '../src/systems/game';
import { restore } from '../src/systems/save';

const open = (wood = LV_AT[WORK_LV - 1]) => { const s = fresh(); s.step = 'free'; s.orders = 3; s.bed = { dye: 'rose', fire: true, at: [700, 560] }; s.xp.wood = wood; return new Game(s); };
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('the workshop', () => {
  it('opens with the home and enough woodwork', () => {
    expect(open().zoneOpen('workshop')).toBe(true); expect(open(LV_AT[WORK_LV - 1] - 1).zoneOpen('workshop')).toBe(false);
    const g = open(); g.s.orders = 0; expect(g.zoneOpen('workshop')).toBe(false);
  });
  it('tells once, when the work itself opens it', () => {
    const g = open(LV_AT[WORK_LV - 1] - 1); for (const k of Object.keys(g.s.inv)) g.s.inv[k as never] = 99 as never;
    g.craft('f_stool', 1, false); expect(g.news.filter((n) => 'zone' in n)).toEqual([{ zone: 'workshop' }]); g.news.length = 0; g.craft('f_stool', 1, false); expect(g.news.some((n) => 'zone' in n)).toBe(false);
  });
  it('has one bench for each skill, inside the room and apart from each other', () => {
    expect(BENCHES.map((b) => b.craft).sort()).toEqual([...CRAFT_IDS].sort()); const cells = BENCHES.flatMap((b) => { const q = benchSize(b); return Array.from({ length: q.w * q.d }, (_, i) => `${b.x + (i % q.w)},${b.y + Math.floor(i / q.w)}`); });
    expect(new Set(cells).size).toBe(cells.length); for (const c of cells) for (const n of c.split(',')) expect(+n).toBeLessThan(WORK_N);
  });
  it('shows pieces from the same stock as the home, never on a bench', () => {
    const g = open(); g.s.furn = { stool: 1, rug: 1 }; expect(g.put({ id: 'stool', x: 1, y: 0, r: 0 }, 'work')).toBe(false); expect(g.put({ id: 'rug', x: 0, y: 0, r: 0 }, 'work')).toBe(true);
    const p = g.freeSpot('stool', 'work')!; expect(g.put(p, 'work')).toBe(true); expect(g.stock('stool')).toBe(0); expect(g.put({ id: 'stool', x: 2, y: 2, r: 0 })).toBe(false); expect(g.s.room.items).toEqual([]);
    const i = g.s.work.items.findIndex((q) => q.id === 'stool'); expect(g.move(i, { ...p, x: 0, y: 1 }, 'work')).toBe(false); g.store(i, 'work'); expect(g.stock('stool')).toBe(1);
  });
  it('finds a free place for everything that may stand indoors', () => { const g = open(); for (const id of FURN_IDS.filter((f) => goes(f, 'work'))) { const p = g.freeSpot(id, 'work'); expect(p, id).toBeTruthy(); expect(g.fits(p!, 'work'), id).toBe(true); } });
  it('counts towards how cozy the home is, and has colours of its own', () => { const g = open(); g.s.furn = { stool: 1 }; g.put(g.freeSpot('stool', 'work')!, 'work'); expect(g.cozyScore).toBeGreaterThan(0); g.paintRoom('wall', 3, 'work'); expect(g.s.work.wall).toBe(3); expect(g.s.room.wall).toBe(0); });
  it('older saves start with an empty one, damaged pieces are dropped, good ones stay', () => {
    const g = open(); g.s.furn = { stool: 1 }; g.put(g.freeSpot('stool', 'work')!, 'work'); expect(restore(copy(g.s)).work).toEqual(g.s.work);
    const old = copy(g.s) as Partial<typeof g.s>; delete old.work; expect(restore(old).work.items).toEqual([]);
    const bad = copy(g.s); bad.work.items.push(null as never, { id: 'nope' } as never, { id: 'pot', x: 1, y: 0, r: 0 }, { id: 'pot', x: 40, y: 0, r: 0 }, { id: 'bench', x: 4, y: 4, r: 0 }); bad.work.wall = 77; const s = restore(bad); expect(s.work.items).toEqual(g.s.work.items); expect(s.work.wall).toBe(0);
  });
});
