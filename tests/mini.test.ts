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

describe('harder exploring levels', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  it.each([1, 2] as const)('level %i can be played to three stars without touching a trap', (l) => {
    for (const s of seeds) {
      const b = new Basket(rng(s), l); run(() => { const d = b.drops.find((x) => x.hit === null); if (d) { const p = b.pos(d).x, to = !d.trap ? p : Math.abs(p - b.x) > 0.14 ? b.x : p > 0.5 ? p - 0.16 : p + 0.16; b.x += Math.max(-0.03, Math.min(0.03, to - b.x)); } b.update(D); return b.over; }); expect(b.stars, `basket ${s}`).toBe(3);
      const p = new Pop(rng(s), l); run(() => { p.update(D); for (let h = 0; h < 9; h++) if (p.up(h) && !p.up(h)!.trap) p.tap(h); return p.over; }); expect([p.stars, p.hearts], `pop ${s}`).toEqual([3, 3]);
      const m = new Match(rng(s), l); run(() => { m.update(D); return m.peek <= 0; }); for (let k = 0; k < m.pairs; k++) m.cards.forEach((c, i) => { if (c === k) m.tap(i); }); expect([m.over, m.stars], `match ${s}`).toEqual([true, 3]);
      const e = new Echo(rng(s), l); run(() => { e.update(D); if (!e.showing) e.tap(e.seq[e.at]); return e.over; }); expect(e.stars, `echo ${s}`).toBe(3);
    }
  });
  it.each([1, 2] as const)('level %i: staying with the fish keeps clear of the urchins', (l) => { let three = 0; for (const s of seeds) { const f = new Fish((s / 40) * 6, l); run(() => { f.update(D, f.y + f.v * 0.25 < f.fish); return f.over; }); expect(f.hearts, `fish ${s}`).toBeGreaterThan(1); if (f.stars === 3) three++; } expect(three).toBeGreaterThan(30); });
  it('three traps end the round at one star, and level one has none', () => {
    const p = new Pop(rng(4), 1); run(() => { p.update(D); for (let h = 0; h < 9; h++) if (p.up(h)?.trap) p.tap(h); return p.over; }); expect([p.out, p.stars]).toEqual([true, 1]);
    const m = new Match(rng(4), 2), i = m.cards.indexOf(-1); m.update(9); for (let n = 0; n < 3; n++) { expect(m.tap(i)).toBe('trap'); m.update(1); } expect([m.over, m.stars]).toEqual([true, 1]);
    const e = new Echo(rng(4), 1); run(() => { e.update(D); if (!e.showing) e.tap((e.seq[e.at] + 1) % 5); return e.over; }); expect(e.wrong).toBe(3);
    expect(new Basket(rng(1)).drops.some((d) => d.trap)).toBe(false); expect(new Pop(rng(1)).ups.some((d) => d.trap)).toBe(false); expect(new Fish(1).traps).toEqual([]); expect(new Match(rng(1)).cards).not.toContain(-1);
  });
  it('doing nothing still ends every one', () => { for (const g of [new Basket(rng(2), 2), new Pop(rng(2), 2)]) run(() => { g.update(D); return g.over; }); const f = new Fish(2, 2); run(() => { f.update(D, false); return f.over; }); expect(f.stars).toBe(1); });
});
