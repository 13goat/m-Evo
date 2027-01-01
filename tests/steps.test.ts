import { describe, expect, it } from 'vitest';
import { DISH, STITCHES } from '../src/data/steps';
import { RECIPES } from '../src/data/recipes';
import { Fire, Nail, Sew } from '../src/systems/mini';
import { Grill, Hoop, Mix, Saw } from '../src/systems/steps';
import { rng } from '../src/systems/rng';
const D = 1 / 60, LV = [0, 1, 2, 3, 4, 5], run = (f: () => boolean, max = 60) => { let t = 0; while (!f()) if ((t += D) > max) throw new Error('never ends'); return t; };
const stir = (q: Mix, w: number, lost = false) => run(() => { if (!q.stirring && !lost) q.add(q.bowls.indexOf(q.now)); q.update(D, q.stirring ? w * D : 0); return q.over; });
const pots = Object.values(DISH).flatMap((d) => (d && 'put' in d ? [d] : []));

describe('sawing', () => {
  it.each(LV)('level %i: the line gives three stars, in a few seconds', (l) => { for (const s of [1, 2, 3, 4]) { const q = new Saw(l, 1, rng(s)), t = run(() => { q.auto(D); q.update(D); return q.over; }); expect(q.stars).toBe(3); expect(t).toBeLessThan(7); } });
  it.each([1, 5])('level %i: straight across is no masterpiece, and a slow screen plays the same', (l) => { const q = new Saw(l, 1, rng(1)); run(() => { q.pull(1, 0); q.update(D); return q.over; }); expect(q.stars).toBeLessThan(3); const a = new Saw(l, 1, rng(1)), b = new Saw(l, 1, rng(1)); for (let i = 0; i < 60; i++) { a.pull(0.005, 0.002); a.update(D); if (i % 2) { b.pull(0.01, 0.004); b.update(D * 2); } } expect(Math.abs(a.y - b.y)).toBeLessThan(0.02); });
  it('a shaky hand still gets two stars at the start', () => { const r = rng(5), q = new Saw(0, 1, rng(1)); run(() => { q.auto(D); q.pull(0, (r() - 0.5) * 0.12); q.update(D); return q.over; }); expect(q.stars).toBeGreaterThan(1); });
  it('a quick hand on the line is as good as a slow one', () => { for (const l of LV) { const q = new Saw(l, 1, rng(2)); let x = 0; run(() => { const to = Math.min(1.05, q.x + 0.28, x + 0.04); q.pull(to - x, q.line(to) - q.line(x)); x = to; q.update(D); return q.over; }); expect(q.stars).toBe(3); } });
  it('ends by itself', () => { const q = new Saw(3); run(() => { q.update(D); return q.over; }); expect(q.stars).toBe(1); });
});
describe('embroidery', () => {
  it('has a pattern for every level, closed and inside the hoop, with holes well apart', () => { expect(STITCHES).toHaveLength(6); for (const p of STITCHES) { expect(p[0].map((v) => Math.round(v * 1e6) + 0)).toEqual(p.at(-1)!.map((v) => Math.round(v * 1e6) + 0)); for (const [x, y] of p) expect(Math.hypot(x, y)).toBeLessThan(0.96); for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])).toBeGreaterThan(Hoop.REACH * 2); } });
  it.each(LV)('level %i: straight from hole to hole gives three stars with time to spare', (l) => { const q = new Hoop(l), t = run(() => { q.auto(D); q.update(D); return q.over; }); expect([q.stars, q.hits.length]).toEqual([3, q.n]); expect(t).toBeLessThan(q.limit * 0.75); });
  it('a detour leaves a loose stitch', () => { const q = new Hoop(0); q.pull(0.8, 0); for (let i = 0; i < 40; i++) q.update(D); run(() => { q.auto(D); q.update(D); return q.hits.length > 0; }); expect(q.hits[0]).toBe('miss'); });
  it('ends by itself', () => { const q = new Hoop(5); run(() => { q.update(D); return q.over; }); expect(q.stars).toBe(1); });
});
describe('mixing', () => {
  it('the table always holds what is asked for', () => { for (const d of pots) for (const l of LV) for (let s = 1; s < 20; s++) { const q = new Mix(d, l, 1, rng(s)); for (const f of q.want) expect(q.bowls).toContain(f); expect(new Set(q.bowls).size).toBe(q.bowls.length); expect(q.bowls.length).toBe([3, 3, 4, 4, 5, 5][l]); } });
  it.each(LV)('level %i: the right things and an even hand give three stars', (l) => { for (const d of pots) { const q = new Mix(d, l, 1, rng(2)); expect(stir(q, 6.5)).toBeLessThan(13); expect(q.stars).toBe(3); } });
  it('too fast, too slow and the wrong bowl cost stars', () => { const a = new Mix(pots[0], 2, 1, rng(2)); stir(a, 14); expect(a.stars).toBe(1); const b = new Mix(pots[0], 2, 1, rng(2)); stir(b, 1); expect(b.stars).toBe(1); const c = new Mix(pots[0], 2, 1, rng(2)); expect(c.add(c.bowls.findIndex((f) => f !== c.now))).toBe('wrong'); expect(c.stirring).toBe(false); expect(c.add(c.bowls.indexOf(c.now))).toBe('ok'); expect(c.adds[0]).toBeLessThan(1); });
  it('ends by itself', () => { const q = new Mix(pots[0], 5); stir(q, 0, true); expect(q.stars).toBe(1); });
});
describe('grilling', () => {
  it.each(LV)('level %i: golden gives three stars', (l) => { const q = new Grill(l, 1, rng(3)); run(() => { q.update(D); if (q.cook >= 1) q.tap(); return q.over; }); expect(q.stars).toBe(3); });
  it('raw and burnt do not, and it ends by itself', () => { const a = new Grill(2); run(() => { a.update(D); a.tap(); return a.over; }); expect(a.stars).toBe(1); const b = new Grill(2); run(() => { b.update(D); return b.over; }); expect(b.stars).toBe(1); });
});
describe('steps together', () => {
  it('a practised hand gets more room in every one', () => { for (const l of LV) { expect(new Hoop(l, 1.2).perfect).toBeCloseTo(new Hoop(l).perfect * 1.2); expect(new Grill(l, 1.2).perfect).toBeCloseTo(new Grill(l).perfect * 1.2); const a = new Mix(pots[0], l, 1.2), b = new Mix(pots[0], l); expect(a.hi - a.lo).toBeCloseTo((b.hi - b.lo) * 1.2); } });
  it('the first steps are shorter when a second one follows', () => { for (const l of LV) { expect(new Sew(l, 1, true).holes.length).toBeLessThan(new Sew(l).holes.length); expect(new Nail(l, 1, true).n).toBeLessThan(new Nail(l).n); expect(new Fire(l, 1, 0.6).need).toBeCloseTo(new Fire(l).need * 0.6); } });
  it('every dish has its own way, and costumes are sewn from head to foot', () => { for (const r of RECIPES) { if ('item' in r.out && r.kind === 'fire') expect(DISH[r.out.item], r.id).toBeTruthy(); if ('piece' in r.out) expect(r.kind).toBe('sew'); } });
});
