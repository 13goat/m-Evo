import type { L } from './lang';
/** The day in the game. It only moves while the game is open, so nobody misses a night by being away. */
export const WAKE = 5.5, SLEEP = 19, MORNING = 8;
/** Real seconds in one hour of the game: a whole day takes 24 minutes. */
export const HOUR = 60;
/** The little sky god wears another face during an event: 'snow' looks for the pictures sky_snow_open and so on, and falls back to the everyday ones. */
export const EVENT_FACE = '';
export type Face = 'open' | 'smile' | 'blink' | 'sleep';
export const isNight = (h: number) => h >= SLEEP || h < WAKE;
/** How dark it is, 0 to 1: dusk falls in the last hour of the day, and it grows light in the last hour of the night. */
export function gloomAt(h: number) { const t = h >= WAKE && h < SLEEP ? h - (SLEEP - 1) : h < WAKE ? WAKE - h : 1, u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }
/** Hours until the sun and the moon change places. */
export const turnIn = (h: number) => (isNight(h) ? (WAKE - h + 24) % 24 : SLEEP - h);
/** How far the sun or the moon has come on its way round, 0 to 1. */
export const course = (h: number) => 1 - turnIn(h) / (isNight(h) ? 24 - SLEEP + WAKE : SLEEP - WAKE);
/** The time to read, in steps of ten minutes. */
export function clock(h: number) { const m = Math.floor(h * 6 + 1e-6) * 10; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
export const DAY_NAME: L = ['เวลาในเกม', 'Time of day'];
