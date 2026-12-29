import { t } from './lang';
/** HH:MM:SS without the parts that are zero in front: 1:05:09 is 01:05:09, 80 s is 01:20, 25 s is 25 with its unit. */
export function hms(ms: number): string {
  const s = Math.max(1, Math.ceil(ms / 1000)), p = (n: number) => String(n).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${p(h)}:${p(m)}:${p(s % 60)}` : m ? `${p(m)}:${p(s % 60)}` : `${s} ${t(['วิ', 's'])}`;
}
