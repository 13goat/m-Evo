import { describe, expect, it } from 'vitest';
import { FAIRIES, SPOT_IDS } from '../src/data/places';
import { MAPS } from '../src/data/zones';
import { fresh, Game } from '../src/systems/game';
import { Ground, type Pt } from '../src/systems/walk';

/** Walks like a character does, corner by corner. */
function walk(g: Ground, from: Pt, to: Pt) {
  let [x, y] = from; for (const [tx, ty] of g.route(x, y, ...to)) { let side = 0; for (let i = 0; i < 900 && Math.hypot(tx - x, ty - y) > 6; i++) { const n = g.step(x, y, tx, ty, Math.min(5, Math.hypot(tx - x, ty - y)), side); if (!n) break; ({ x, y, side } = n); } }
  return Math.hypot(to[0] - x, to[1] - y);
}
describe('walking maps', () => {
  for (const k of SPOT_IDS) it(`${k}: everything can be reached from everywhere`, () => {
    const m = MAPS[k], g = Ground.area(m.walk, m.rocks, [m.w, m.h]), spots = [m.naru, m.meet!, ...m.nodes.map((n) => n.at)];
    for (const p of spots) expect(g.free(...p), `${p}`).toBe(true);
    for (const a of spots) for (const b of spots) if (a !== b) expect(walk(g, a, b), `${a} to ${b}`).toBeLessThan(14);
    expect(FAIRIES[k].name[0]).toBeTruthy(); const [fx, fy] = m.fairy!; expect(g.free(fx, fy), 'nobody stands on the shrine').toBe(false); expect(Math.hypot(m.meet![0] - fx, m.meet![1] - fy)).toBeLessThan(260);
  });
  it('the river is only crossed on the bridge', () => { const m = MAPS.river, g = Ground.area(m.walk, m.rocks, [m.w, m.h]); let p: Pt = [430, 250]; for (const q of g.route(...p, 1330, 680)) { for (let i = 0; i <= 50; i++) { const x = p[0] + ((q[0] - p[0]) * i) / 50, y = p[1] + ((q[1] - p[1]) * i) / 50; if (x > 800 && x < 1040) { expect(y).toBeGreaterThan(465); expect(y).toBeLessThan(533); } } p = q; } });
});
describe('the moonlit hill', () => {
  it('opens only at night, and anyone can wait for it', () => {
    const s = fresh(1); s.step = 'free'; s.orders = 20; const g = new Game(s); expect(g.placeOpen('meadow')).toBe(true); expect(g.placeOpen('hill')).toBe(false); expect(g.dusk()).toBe(true); expect(g.placeOpen('hill')).toBe(true);
    expect(g.dawn()).toBe(true); expect(s.night).toBe(false); s.lamp = true; g.dusk(); expect(g.dawn()).toBe(false); expect(s.night).toBe(true);
  });
  it('stays shut until enough orders are delivered', () => { const s = fresh(1); s.step = 'free'; s.night = true; expect(new Game(s).placeOpen('hill')).toBe(false); });
});
