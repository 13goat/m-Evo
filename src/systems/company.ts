import type { PetId } from '../data/pets';
import type { Pt } from './walk';

/** The two places pets wander between by themselves. Everywhere else they behave as before. */
export type Yard = 'camp' | 'farm';
/** Seconds a pet spends in one of them before it strolls to the other. */
export const STAY = [45, 120] as const;
/** Seconds a balloon stays up, and how long a pet then keeps its wish to itself. A sulking pet asks for attention sooner. */
export const SHOW = 7, QUIET = [90, 150] as const, SULKY = [30, 45] as const;
/** Seconds of play without any attention before a pet sulks. Time away from the game never counts. */
export const CARE = 600;
type Rand = () => number;
const between = ([a, b]: readonly [number, number], r: Rand) => a + r() * (b - a);

/** Where each pet is while it strolls. Not saved: everyone starts the day at camp. */
export class Roam {
  private readonly at = new Map<PetId, { yard: Yard; t: number }>();
  constructor(private readonly rand: Rand = Math.random) {}
  where(p: PetId): Yard { return this.at.get(p)?.yard ?? 'camp'; }
  /** Puts a pet somewhere and lets it stay there for a while. */
  settle(p: PetId, yard: Yard) { this.at.set(p, { yard, t: between(STAY, this.rand) }); }
  /** Lets time pass and returns who has just set off for the other place. Whoever is `kept` is being looked for, so it waits. */
  tick(dt: number, who: readonly PetId[], kept: (p: PetId) => boolean): PetId[] {
    return who.filter((p) => {
      const q = this.at.get(p); if (!q) { this.at.set(p, { yard: 'camp', t: between([15, STAY[1]], this.rand) }); return false; }
      if (kept(p)) { q.t = Math.max(q.t, 8); return false; } if ((q.t -= dt) > 0) return false; this.settle(p, q.yard === 'camp' ? 'farm' : 'camp'); return true;
    });
  }
}

/** When the balloon over each pet is up. */
export class Balloons {
  /** Seconds until it goes up; from 0 down to -SHOW it is up. */ private readonly t = new Map<PetId, number>();
  constructor(private readonly rand: Rand = Math.random) {}
  up(p: PetId) { return (this.t.get(p) ?? 1) <= 0; }
  /** Something new to say: show it right away. */
  now(p: PetId) { this.t.set(p, 0); }
  tick(dt: number, p: PetId, sulky: boolean) {
    let t = (this.t.get(p) ?? between([5, 40], this.rand)) - dt; if (sulky && t > SULKY[1]) t = between(SULKY, this.rand);
    this.t.set(p, t > -SHOW ? t : between(sulky ? SULKY : QUIET, this.rand));
  }
}

/** The shortest way from a to b past the outside of a box: straight on, or round one or two of its corners. */
export function around([l, t, r, b]: readonly [number, number, number, number], from: Pt, to: Pt): Pt[] {
  const clear = (p: Pt, q: Pt) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6); for (let i = 1; i < n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / n, y = p[1] + ((q[1] - p[1]) * i) / n; if (x > l && x < r && y > t && y < b) return false; } return true; };
  if (clear(from, to)) return [to]; const c: Pt[] = [[l - 8, t - 8], [r + 8, t - 8], [r + 8, b + 8], [l - 8, b + 8]], ways = [...c.map((p) => [p]), ...c.flatMap((p) => c.filter((q) => q !== p).map((q) => [p, q]))];
  const long = (w: Pt[]) => w.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0), 0);
  const best = ways.map((w) => [from, ...w, to]).filter((w) => w.every((p, i) => !i || clear(w[i - 1], p))).sort((p, q) => long(p) - long(q))[0]; return best ? best.slice(1) : [to];
}
