import { describe, expect, it } from 'vitest';
import { Basket, Echo, Fire, Fish, Match, Nail, Pop, Ring, Sew } from '../src/systems/mini';
import { rng } from '../src/systems/rng';
const run = (f: () => boolean, max = 60) => { let t = 0; while (!f()) { t += 1 / 60; if (t > max) throw new Error('never ends'); } };
const D = 1 / 60;
describe('every mini-game ends and pays, played well or not at all', () => {
  it.each([0, 5])('sew, level %i', (l) => { const a = new Sew(l); for (const h of a.holes) a.tap(h.t); expect(a.stars).toBe(3); const b = new Sew(l); b.update(b.end + 1); expect(b.stars).toBe(1); });
  it.each([0, 5])('fire, level %i', (l) => { const a = new Fire(l); run(() => { a.update(D, a.heat < a.zone); return a.over; }); expect(a.stars).toBeGreaterThanOrEqual(2); const b = new Fire(l); run(() => { b.update(D, false); return b.over; }); expect(b.stars).toBe(1); });
  it.each([0, 5])('nail, level %i', (l) => { const a = new Nail(l); run(() => { a.update(D / 4); if (Math.abs(a.pos) < 0.03) a.tap(); return a.over; }); expect(a.stars).toBe(3); });
  it('basket', () => { const a = new Basket(rng(3)); run(() => { const d = a.drops.find((x) => x.hit === null); if (d) a.x += Math.max(-0.03, Math.min(0.03, a.pos(d).x - a.x)); a.update(D); return a.over; }); expect(a.stars).toBe(3); const b = new Basket(rng(3)); b.x = 0; run(() => { b.update(D); return b.over; }); expect(b.stars).toBe(1); });
  it('pop', () => { const a = new Pop(rng(3)); run(() => { a.update(D); for (let h = 0; h < 9; h++) a.tap(h); return a.over; }); expect(a.stars).toBe(3); const b = new Pop(rng(3)); run(() => { b.update(D); return b.over; }); expect(b.stars).toBe(1); });
  it('fish', () => { const a = new Fish(1); run(() => { a.update(D, a.y + a.v * 0.2 < a.fish); return a.over; }); expect(a.stars).toBe(3); const b = new Fish(1); run(() => { b.update(D, false); return b.over; }); expect(b.stars).toBe(1); });
  it('match', () => { const a = new Match(rng(3)); for (let k = 0; k < 6; k++) a.cards.forEach((c, i) => { if (c === k) a.tap(i); }); expect(a.over).toBe(true); expect(a.stars).toBe(3); });
  it('echo', () => { const a = new Echo(rng(3)); run(() => { a.update(D); if (!a.showing) a.tap(a.seq[a.at]); return a.over; }); expect(a.stars).toBe(3); const b = new Echo(rng(3)); run(() => { b.update(D); if (!b.showing) b.tap((b.seq[b.at] + 1) % 5); return b.over; }); expect(b.stars).toBe(1); });
  it('ring', () => { const a = new Ring(); run(() => { a.update(D); if (Math.abs(a.r - 0.3) < 0.03) a.tap(); return a.over; }); expect(a.caught).toBe(true); const b = new Ring(); run(() => { b.update(D); return b.over; }); expect(b.caught).toBe(false); });
});
