import { HEAD_IDS } from '../data/heads';
import { isNight, MORNING, SLEEP } from '../data/day';
import { fresh, oldXp, STEPS, type State } from './game';
import { PIECE_IDS } from '../data/costume';
import { HANDMADE, okMark } from '../data/hand';
import { ALTAR, ARTS } from '../data/god';
import { CRAFT_IDS } from '../data/crafts';
import { FLOORS, FURN, goes, WALLS } from '../data/furniture';
import { WORK_N } from '../data/workshop';
import { PET_IDS } from '../data/pets';
import { DUST_MAX, JOB_IDS, type Job } from '../data/jobs';
import { SPOT_IDS, type SpotId } from '../data/places';
import { MAPS } from '../data/zones';
import { fits, onBench, yardFits, type Placed } from './room';
const KEY = 'mevo-save', CLOUD = 'mevo-cloud-mock';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Lays stored data over a fresh state, so an old, partial or damaged save never breaks the game. */
export function restore(raw: unknown): State {
  const f = fresh(); if (!isObj(raw) || raw.v !== 1 || !STEPS.includes(raw.step as never)) return f;
  const lay = <T>(base: T, got: unknown): T => {
    if (Array.isArray(base)) return (Array.isArray(got) ? got : base) as T;
    if (isObj(base)) { if (!isObj(got)) return base; const o: Record<string, unknown> = { ...got }; for (const k of Object.keys(base)) o[k] = lay((base as Record<string, unknown>)[k], got[k]); return o as T; }
    return (typeof got === typeof base ? got : base) as T;
  };
  const s = lay<State>({ ...f, bed: null, worn: {} }, raw);
  s.bed = isObj(raw.bed) ? (raw.bed as unknown as State['bed']) : null;
  if (!Number.isFinite(raw.hour) || s.hour < 0 || s.hour >= 24) s.hour = raw.night === true ? SLEEP : MORNING; s.night = isNight(s.hour); // older saves only knew day or night
  const i = STEPS.indexOf(s.step);
  if (s.picked.length !== f.picked.length || (i >= STEPS.indexOf('placeBed') && !s.bed) || (i >= STEPS.indexOf('gift') && !s.bed?.at)) return f;
  for (const k of Object.keys(s.inv)) if (!(k in f.inv)) delete s.inv[k as never]; else if (!(s.inv[k as never] >= 0)) (s.inv as Record<string, number>)[k] = 0;
  // stars on stored food: never more than there is of it
  const n = (v: unknown) => (Number.isFinite(v) ? Math.max(0, Math.floor(v as number)) : 0), fine: State['fine'] = {};
  for (const [k, q] of Object.entries(s.fine) as [keyof State['inv'], unknown][]) { const have = s.inv[k]; if (!have || !Array.isArray(q)) continue; const c = Math.min(have, n(q[1])), b = Math.min(have - c, n(q[0])); if (b || c) fine[k] = [b, c]; } s.fine = fine;
  // skills: points for what an older save had already made, and never anything but whole numbers
  const xp = isObj(raw.xp) ? raw.xp : oldXp(s.made, s.stars); for (const k of CRAFT_IDS) f.xp[k] = n((xp as Record<string, unknown>)[k]); s.xp = f.xp;
  const cared: State['cared'] = {}; for (const p of PET_IDS) { const t = s.cared[p]; if (Number.isFinite(t)) cared[p] = Math.min(t!, s.clock); } s.cared = cared;
  while (s.plots.length < f.plots.length) s.plots.push(null);
  if (!HEAD_IDS.includes(s.head)) s.head = f.head;
  s.pieces = s.pieces.filter((p) => PIECE_IDS.includes(p)); if (!s.pieces.length) s.pieces = f.pieces;
  for (const [k, p] of Object.entries(s.worn)) if (!s.pieces.includes(p!)) delete s.worn[k as never];
  // shapes, carvings and paintings: on what stands somewhere, and on what is in the store
  for (const l of [s.room.items, s.work.items, s.yard]) for (const p of l) if (isObj(p) && 's' in p && !okMark(p.id, p.s)) delete p.s;
  const stood = [...s.room.items, ...s.work.items, ...s.yard].filter((p) => isObj(p) && p.s);
  const kept: Placed[] = []; for (const p of s.room.items) if (p && FURN[p.id] && fits(kept, p, 99)) kept.push(p); s.room.items = kept;
  const shown: Placed[] = []; for (const p of s.work.items as unknown[]) if (isObj(p) && FURN[p.id as Placed['id']] && goes(p.id as Placed['id'], 'work') && [p.x, p.y, p.r].every(Number.isInteger) && fits(shown, p as unknown as Placed, WORK_N) && !onBench(p as unknown as Placed)) shown.push(p as unknown as Placed); s.work.items = shown;
  for (const q of [s.room, s.work]) { if (!WALLS[q.wall]) q.wall = 0; if (!FLOORS[q.floor]) q.floor = 0; }
  const la: unknown = raw.lampAt; s.lampAt = s.lamp && Array.isArray(la) && la.length === 2 && la.every(Number.isFinite) && la[0] > 0 && la[0] < MAPS.camp.w && la[1] > 0 && la[1] < MAPS.camp.h ? [la[0], la[1]] : null;
  const out: Placed[] = []; for (const p of s.yard as unknown[]) if (isObj(p) && FURN[p.id as Placed['id']] && [p.x, p.y, p.r].every(Number.isInteger) && yardFits(out, p as unknown as Placed, s.bed?.at ?? undefined, -1, s.lampAt)) out.push(p as unknown as Placed); s.yard = out;
  // works on the altar: only real ones, each for its own art
  const laid: State['altar'] = {}, up = isObj(raw.altar) ? raw.altar : {}, used: Partial<Record<Placed['id'], number>> = {}; for (const k of ARTS) { const o = up[k]; if (!isObj(o)) continue; const id = o.id as Placed['id']; if (!FURN[id] || HANDMADE[id] !== k || id === ALTAR || (used[id] ?? 0) >= (s.furn[id] ?? 0)) continue; used[id] = (used[id] ?? 0) + 1; laid[k] = okMark(id, o.s) ? { id, s: o.s } : { id }; } s.altar = laid;
  // a shaped piece that lost its place goes back to the store with its shape
  const still = new Set<Placed>([...s.room.items, ...s.work.items, ...s.yard]), left: Partial<Record<Placed['id'], number>> = {}, clay: State['clay'] = [];
  for (const c of [...(s.clay as unknown[]), ...stood.filter((p) => !still.has(p))]) if (isObj(c) && okMark(c.id as Placed['id'], c.s)) { const id = c.id as Placed['id']; left[id] ??= (s.furn[id] ?? 0) - [...still].filter((p) => p.id === id).length - (used[id] ?? 0); if (left[id]! > 0) { left[id]!--; clay.push({ id, s: c.s }); } }
  s.clay = clay;
  const lent: State['doubles'] = {}; for (const k of SPOT_IDS) { const d: unknown = s.doubles[k]; if (isObj(d)) lent[k] = { job: JOB_IDS.includes(d.job as Job) ? (d.job as Job) : null, n: n(d.n) }; } s.doubles = lent;
  const known = (k: unknown) => (SPOT_IDS.includes(k as SpotId) && lent[k as SpotId] ? (k as SpotId) : null); const v = isObj(raw.visit) ? raw.visit : {}; s.visit = { who: known(v.who), at: n(v.at), last: known(v.last) };
  const share = (v: unknown) => Number.isFinite(v) && (v as number) >= 0 && (v as number) <= 1; s.dust.list = s.dust.list.filter((d) => isObj(d) && Number.isFinite(d.id) && share(d.x) && share(d.y)).slice(0, DUST_MAX);
  return s;
}
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }; // private mode: play on without a save
export const load = () => restore(read(KEY));
export const store = (s: State) => write(KEY, s);

/** Stand-in for a cloud save. It only uses a second place in this browser until a portal SDK is connected. */
export const cloud = {
  save: (s: State) => write(CLOUD, { at: Date.now(), s }),
  peek: (): number | null => (read(CLOUD) as { at?: number } | null)?.at ?? null,
  load: (): State | null => { const c = read(CLOUD) as { s?: unknown } | null; return c?.s ? restore(c.s) : null; },
};
export const toCode = (s: State) => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
/** Finds the code inside whatever was pasted, so a label in front of it or a line break does no harm. */
export function fromCode(code: string): State | null { try { const run = code.replace(/\s+/g, '').match(/eyJ[A-Za-z0-9+/=]+/)?.[0] ?? ''; const d = JSON.parse(decodeURIComponent(escape(atob(run)))); return isObj(d) && d.v === 1 && STEPS.includes(d.step as never) ? restore(d) : null; } catch { return null; } }
export function pref(k: string, v?: string): string | null { try { if (v !== undefined) localStorage.setItem(`mevo-${k}`, v); return localStorage.getItem(`mevo-${k}`); } catch { return v ?? null; } }
