/** Every text in the game is a pair: Thai, English. */
export type L = readonly [th: string, en: string];
export type Lang = 'th' | 'en';
let lang: Lang = 'th';
export const setLang = (l: Lang) => { lang = l; };
export const getLang = () => lang;
export const t = (l: L) => l[lang === 'th' ? 0 : 1];
