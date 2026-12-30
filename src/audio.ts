/** All sound is synthesised, so it adds nothing to the download. */
let ac: AudioContext | null = null, out: GainNode, muted = false, still = false, timer = 0, beat = 0;
/** No sound at all while a mini-game only shows how it is played. */
export const hushAll = (q: boolean) => { still = q; };
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

function note(n: number, at = 0, len = 0.25, vol = 0.2, type: OscillatorType = 'triangle', slide = 0) {
  if (!ac || still) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(hz(n), t);
  if (slide) o.frequency.exponentialRampToValueAtTime(hz(n + slide), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
const run = (ns: number[], gap = 0.08, len = 0.35, vol = 0.18) => ns.forEach((n, i) => note(n, i * gap, len, vol));

export const sfx = {
  tap: () => note(76, 0, 0.08, 0.1), pick: () => run([72, 79], 0.06, 0.2), beat: () => note(43, 0, 0.09, 0.14, 'sine', -7),
  /** A streak climbs a pentatonic scale, so doing well sounds like a tune. */
  hit: (combo: number, perfect: boolean) => { const n = 67 + [0, 2, 4, 7, 9][combo % 5] + 12 * Math.min(2, Math.floor(combo / 5)); note(n, 0, 0.2, 0.2); if (perfect) note(n + 12, 0.03, 0.28, 0.1, 'sine'); },
  miss: () => note(45, 0, 0.14, 0.14, 'triangle', -3), blow: (h: number) => note(48 + h * 24, 0, 0.16, 0.05, 'sawtooth'),
  hush: () => note(50, 0, 0.6, 0.12, 'sine', 12), reveal: () => { run([60, 64, 67, 72, 76, 79, 84], 0.045, 1.1, 0.16); note(48, 0, 1.4, 0.2, 'sine'); }, star: (i: number) => run([79 + i * 4, 86 + i * 4], 0.05, 0.5, 0.2),
  bell: (i: number) => note(72 + [0, 2, 4, 7, 9][i % 5], 0, 0.7, 0.2, 'sine'), coin: () => run([83, 88], 0.07, 0.25, 0.14), plant: () => run([60, 67], 0.06, 0.16, 0.16), water: () => run([84, 81, 79, 76], 0.05, 0.14, 0.09), door: () => run([55, 62], 0.1, 0.4, 0.12), place: () => note(48, 0, 0.14, 0.25, 'sine', -5),
  made: () => run([72, 76, 79, 84]), squish: () => note(55, 0, 0.22, 0.25, 'sine', 9), love: () => run([79, 83, 86], 0.09), nope: () => note(52, 0, 0.18, 0.15, 'sine', -4),
  charge: () => note(48, 0, 1.7, 0.16, 'sawtooth', 24), evo: () => { run([60, 67, 72, 76, 79, 84, 88], 0.07, 0.9, 0.2); note(48, 0, 1.2, 0.25, 'sine'); }, fire: () => { note(40, 0, 0.5, 0.2, 'sawtooth', 14); run([76, 81, 88], 0.1); },
};

const CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 69]];
let quiet = false;
/** The background tune steps aside while a mini-game keeps its own beat. */
export const hushMusic = (q: boolean) => { quiet = q; };
function music() {
  if (quiet || !ac || ac.state !== 'running' || document.hidden) return;
  const c = CHORDS[Math.floor(beat / 8) % 4], i = beat % 8;
  if (i === 0) note(c[0] - 12, 0, 2.2, 0.07, 'sine');
  if (i !== 3 && i !== 7) note(c[[0, 2, 1, 3, 2, 1, 3, 0][i]] + 12, 0, 1.1, 0.035, 'sine');
  if (beat % 16 === 10) note(c[3] + 24, 0, 1.4, 0.02, 'sine');
  beat++;
}
/** Browsers only allow sound after a gesture. */
export function unlock() {
  if (!ac) {
    try { ac = new AudioContext(); } catch { return; }
    out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(ac.destination);
    timer = window.setInterval(music, 330);
  }
  if (ac.state === 'suspended') void ac.resume().catch(() => {});
}
export function setMuted(m: boolean) { muted = m; if (ac) out.gain.value = m ? 0 : 0.8; }
import.meta.hot?.dispose(() => clearInterval(timer));
