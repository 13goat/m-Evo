import { describe, expect, it } from 'vitest';
import { clock, course, gloomAt, HOUR, isNight, turnIn } from '../src/data/day';
import { fresh, Game } from '../src/systems/game';
import { restore } from '../src/systems/save';

const open = (hour = 8) => { let n = 0; const g = new Game(fresh(3), () => { n++; }); g.s.step = 'free'; g.s.hour = hour; g.s.night = isNight(hour); return { g, s: g.s, saves: () => n }; };
describe('the time of day', () => {
  it('sleeps at 19:00 and wakes at 5:30', () => { expect([5.49, 5.5, 18.99, 19, 0].map(isNight)).toEqual([true, false, false, true, true]); });
  it('takes 24 minutes for a whole day, and changes once at dusk and once at dawn', () => { const { g, s, saves } = open(8); let nights = 0; for (let i = 0; i < 24 * HOUR; i++) { g.pass(1); if (s.night) nights++; } expect(s.hour).toBeCloseTo(8, 5); expect(saves()).toBe(2); expect(nights / HOUR).toBeCloseTo(10.5, 1); });
  it('sends the sun and the moon once round each', () => { expect(course(5.5)).toBeCloseTo(0); expect(course(12.25)).toBeCloseTo(0.5); expect(course(18.999)).toBeGreaterThan(0.99); expect(course(19)).toBeCloseTo(0); expect(course(0.25)).toBeCloseTo(0.5); expect(course(5.49)).toBeGreaterThan(0.99); expect(turnIn(18)).toBe(1); expect(turnIn(23)).toBe(6.5); });
  it('is fully dark exactly when night begins and light when it ends', () => { expect([12, 18, 19, 0, 4.5, 5.5].map(gloomAt)).toEqual([0, 0, 1, 1, 1, 0]); expect(gloomAt(18.5)).toBeCloseTo(0.5); });
  it('reads in steps of ten minutes', () => { expect([5.5, 8, 18.99, 0, 23.999, 14 + 1 / 6].map(clock)).toEqual(['05:30', '08:00', '18:50', '00:00', '23:50', '14:10']); });
  it('stands still during the first minute of the game', () => { const g = new Game(fresh(3)); g.pass(500); expect(g.s.hour).toBe(8); });
  it('morning waits while Naru is on the moonlit hill', () => { const { g, s } = open(5.4); for (let i = 0; i < 60; i++) g.pass(1, true); expect(s.night).toBe(true); expect(s.hour).toBeLessThan(5.5); for (let i = 0; i < 3; i++) g.pass(1); expect(s.night).toBe(false); });
  it('the lamp skips to the evening and to the morning', () => { const { g, s } = open(10); expect(g.skip()).toBe(false); s.lamp = true; expect(g.skip()).toBe(true); expect([s.hour, s.night]).toEqual([19, true]); g.skip(); expect([s.hour, s.night]).toEqual([5.5, false]); });
  it('older and damaged saves get a sensible time', () => { const s = open().s; s.bed = { dye: 'rose', fire: false, at: [900, 400] }; const old = (o: object) => { const d = JSON.parse(JSON.stringify({ ...s, ...o })); return restore(d); }; const a = old({ hour: undefined, night: true }), b = old({ hour: undefined, night: false }), c = old({ hour: 99 }), d = old({ hour: 22.5, night: false }); expect([a.hour, a.night, b.hour, b.night, c.hour, d.hour, d.night]).toEqual([19, true, 8, false, 8, 22.5, true]); });
});
