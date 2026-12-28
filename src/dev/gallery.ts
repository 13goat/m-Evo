import { drawDoll, FW } from '../draw/doll';
import { SET_IDS, SLOTS, type Worn } from '../data/costume';
const c = document.getElementById('c') as HTMLCanvasElement, g = c.getContext('2d')!; c.width = 1560; c.height = 1000;
const full = (s: string) => Object.fromEntries(SLOTS.map((k) => [k, `${s}_${k}`])) as Worn;
SET_IDS.forEach((s, i) => { g.setTransform(1, 0, 0, 1, i * FW, 0); drawDoll(g, { worn: full(s) }); g.setTransform(0.7, 0, 0, 0.7, i * 190, 340); drawDoll(g, { worn: full(s) }, 6); });
g.setTransform(1, 0, 0, 1, 5 * FW, 0); drawDoll(g, { worn: {} });
const ms = [{ worn: { hat: 'post_hat', body: 'lotus_body', legs: 'garden_legs', feet: 'slime_feet', wings: 'garden_wings' }, hair: '#6b4630', style: 1 }, { worn: { body: 'slime_body', feet: 'fox_feet', tail: 'post_tail' }, dyes: { slime_body: 'navy' }, hair: '#e58aa0', style: 2, skin: '#e8b48c' }, { worn: { ...full('slime') }, dyes: Object.fromEntries(SLOTS.map((k) => ['slime_' + k, 'flame'])) }] as never[];
ms.forEach((m, i) => { g.setTransform(0.9, 0, 0, 0.9, 960 + i * 200, 340); drawDoll(g, m, i === 1 ? 3 : 0, i === 2); });
