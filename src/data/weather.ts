import type { L } from './lang';
export type Weather = 'sun' | 'rain' | 'wind' | 'mist';
export const WEATHER_IDS: Weather[] = ['sun', 'rain', 'wind', 'mist'];
export const WEATHER: Record<Weather, L> = { sun: ['แดดใส', 'Sunny'], rain: ['ฝนตก', 'Rain'], wind: ['ลมแรง', 'Windy'], mist: ['หมอกลง', 'Misty'] };
/** Each weather lasts this long. Every four spells hold all four kinds once, so nothing is ever more than a short wait away. */
export const SPELL = 4 * 60_000;
const ORDERS: Weather[][] = [['sun', 'rain', 'wind', 'mist'], ['sun', 'wind', 'rain', 'mist'], ['sun', 'mist', 'wind', 'rain'], ['sun', 'rain', 'mist', 'wind'], ['sun', 'mist', 'rain', 'wind'], ['sun', 'wind', 'mist', 'rain']];
export function weatherAt(now: number): Weather { const n = Math.floor(now / SPELL); return ORDERS[(Math.floor(n / 4) * 5 + 1) % ORDERS.length][n % 4]; }
export const weatherLeft = (now: number) => SPELL - (now % SPELL);
