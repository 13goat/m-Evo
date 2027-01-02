import type { L } from './lang';
import type { PetId } from './pets';
import type { SpotGame } from './places';

/** What the pet that comes along does during a trip. Each one helps in its own way, so whom to bring is a choice. Evolving makes a skill stronger; Ember Slime has always evolved before the first trip. */
export interface Aid { /** Shows what is about to happen. */ light: boolean; /** Traps bitten away before they hurt. */ guard: number; /** Slips that are caught. */ grace: number; /** How fast time runs in the round: 1 is as always. */ pace: number }
export const NO_AID: Aid = { light: false, guard: 0, grace: 0, pace: 1 };
export const aidOf = (p: PetId, evo: boolean): Aid => ({ light: p === 'slime', guard: p === 'mandro' ? (evo ? 2 : 1) : 0, grace: p === 'loto' ? (evo ? 3 : 2) : 0, pace: p === 'tapillow' ? (evo ? 0.72 : 0.84) : 1 });
/** How often Purrpost finds a monster that was never met, when one is about: before and after evolving. */
export const SCENT: readonly [number, number] = [0.8, 1];
/** More of the main thing of a place that Potchomp carries home. */
export const CARRY: readonly [number, number] = [2, 4];
/** How often Pangem digs up something one step rarer than the round earned. It takes two stars. */
export const DIG: readonly [number, number] = [0.3, 0.55];
/** How often Axorain calls out a weather monster that was never met, whatever the weather. */
export const CALL: readonly [number, number] = [0.5, 0.8];

export const SKILLS: Record<PetId, { name: L; /** One line for its card. */ about: L; /** What it did, said in the middle of a game. */ did: L }> = {
  slime: { name: ['ส่องทาง', 'Light'], about: ['ส่องไฟให้เห็นสิ่งที่กำลังจะมา', 'Lights up what is about to come'], did: ['สว่างขึ้นแล้ว', 'That is brighter'] },
  mandro: { name: ['กัดกับดัก', 'Trap bite'], about: ['กัดกับดักทิ้งก่อนโดนคุณ ใช้ได้ในระดับยากขึ้นไป', 'Bites traps away before they hurt you, on Hard and above'], did: ['Mandro กัดทิ้งแล้ว!', 'Mandro bit it!'] },
  purr: { name: ['ดมกลิ่น', 'Sniff'], about: ['ดมหา Monster ที่คุณยังไม่เคยเจอ', 'Sniffs out monsters you have never met'], did: ['Purrpost ดมเจอแล้ว!', 'Purrpost found one!'] },
  loto: { name: ['หนวดช่วยรับ', 'Spare arms'], about: ['ช่วยรับตอนคุณพลาด', 'Catches your slips'], did: ['Lotopus ช่วยไว้!', 'Lotopus helped!'] },
  potchomp: { name: ['อมของ', 'Carry'], about: ['อมของกลับมาเพิ่ม', 'Carries extra things home'], did: ['Potchomp อมกลับมาให้เพิ่ม!', 'Potchomp carried more home!'] },
  tapillow: { name: ['กินฝัน', 'Slow dream'], about: ['ทำให้มินิเกมสำรวจเดินช้าลง', 'Makes the exploring games run slower'], did: ['ช้าลงแล้ว', 'Slower now'] },
  pangem: { name: ['ขุดหา', 'Dig'], about: ['ขุดหาของหายาก', 'Digs up rare things'], did: ['Pangem ขุดเจอ!', 'Pangem dug it up!'] },
  axorain: { name: ['เมฆเรียกเพื่อน', 'Rain call'], about: ['ชวน Monster ตามอากาศออกมาได้โดยไม่ต้องรออากาศ', 'Calls out weather monsters in any weather'], did: ['Axorain ชวนออกมาแล้ว!', 'Axorain called it out!'] },
};
const LIGHT: Record<SpotGame, L> = {
  basket: ['เห็นจุดที่ของจะตก สีแดงคือผึ้ง', 'See where things will land. Red means a bee'], pop: ['เห็นแสงก่อนของโผล่ สีแดงคือเห็ดหนาม', 'Stumps glow before something pops up. Red means spiky'], fish: ['เห็นเงาว่าปลากำลังจะไปทางไหน', 'See a shadow of where the fish is heading'],
  match: ['ได้ดูคริสตัลทุกใบก่อนเริ่มนานขึ้น', 'A longer look at every crystal before the start'], echo: ['ถ้านึกไม่ออก รอสักครู่ ดอกถัดไปจะเรืองแสง รอบละครั้ง', 'Stuck? Wait a moment and the next flower glows, once a round'],
};
const GRACE: Record<SpotGame, (n: number) => L> = {
  basket: (n) => [`รับของที่คุณพลาดให้ ${n} ชิ้น`, `Catches ${n} things you miss`], pop: (n) => [`เก็บของที่คุณแตะไม่ทันให้ ${n} ชิ้น`, `Grabs ${n} things you are too late for`], fish: () => ['ช่องจับปลากว้างขึ้น', 'A wider catch zone'],
  match: (n) => [`เปิดผิดคู่ ${n} ครั้งแรกไม่นับ`, `The first ${n} wrong pairs do not count`], echo: (n) => [n > 2 ? `แตะผิด ${n - 1} ครั้งแรกไม่นับ` : 'แตะผิดครั้งแรกไม่นับ', n > 2 ? `The first ${n - 1} wrong taps do not count` : 'The first wrong tap does not count'],
};
/** What a pet does in one particular game. */
export function skillAt(p: PetId, game: SpotGame, evo: boolean): L {
  const a = aidOf(p, evo); if (a.light) return LIGHT[game]; if (a.grace) return GRACE[game](a.grace);
  if (p === 'potchomp') return [`อมของหลักของที่นี่กลับมาเพิ่มอีก ${CARRY[+evo]} ชิ้น`, `Carries home ${CARRY[+evo]} more of the main thing here`];
  if (p === 'tapillow') return game === 'match' ? ['ได้ดูคริสตัลทุกใบก่อนเริ่มนานขึ้น', 'A longer look at every crystal before the start'] : [`เวลาในเกมนี้เดินช้าลง ${Math.round((1 - a.pace) * 100)}%`, `Time runs ${Math.round((1 - a.pace) * 100)}% slower in this game`];
  if (p === 'pangem') return [`ได้ 2 ดาวขึ้นไป มีโอกาส ${Math.round(DIG[+evo] * 100)}% ขุดเจอของที่หายากขึ้นอีกขั้น แม้ระดับปกติ`, `With two stars or more, a ${Math.round(DIG[+evo] * 100)}% chance to dig up something one step rarer, even on Normal`];
  if (p === 'axorain') return [`มีโอกาส ${Math.round(CALL[+evo] * 100)}% ชวน Monster ตามอากาศที่ยังไม่เคยเจอออกมา โดยไม่ต้องรออากาศ`, `A ${Math.round(CALL[+evo] * 100)}% chance to call out a weather monster you have not met, in any weather`];
  return p === 'mandro' ? [`กัดกับดักทิ้งให้ ${a.guard} ครั้ง ระดับปกติไม่มีกับดัก`, `Bites away ${a.guard === 1 ? 'one trap' : `${a.guard} traps`}. Normal has none`] : evo ? ['พาไปเจอ Monster ที่ยังไม่เคยเจอแน่นอน ถ้ามีอยู่ตอนนี้', 'Always finds a monster you have not met, if one is about'] : ['มีโอกาสสูงที่จะเจอ Monster ตัวใหม่ ถ้ามีอยู่ตอนนี้', 'Very likely to find a new monster, if one is about'];
}
