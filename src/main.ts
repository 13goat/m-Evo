import '@fontsource/mitr/thai-400.css';
import '@fontsource/mitr/thai-600.css';
import '@fontsource/mitr/latin-400.css';
import '@fontsource/mitr/latin-600.css';
import './style.css';
import Phaser from 'phaser';
import { Game } from './systems/game';
import { load, store } from './systems/save';
import { Hud } from './ui/hud';
import { World } from './world/World';
import { unlock } from './audio';
import { loadArt, loadLater } from './draw/art';

// iOS puts a page's old zoom back shortly after a reload, so give it a moment before looking.
const settled = new Promise((ok) => setTimeout(ok, navigator.maxTouchPoints ? 250 : 0));
// Pictures first: the interface and the world both draw with them. This is the first two thirds of the loading bar.
await Promise.all([settled, loadArt((p) => { const i = document.querySelector<HTMLElement>('#load i'); if (i) i.style.width = p * 66 + '%'; })]);
// A page that is still zoomed in has its buttons cut off, and nothing but a fresh address puts it back to 1:1. Once only, then the address is tidied.
const url = new URL(location.href), again = url.searchParams.has('fit');
if (!again && (window.visualViewport?.scale ?? 1) > 1.02) { url.searchParams.set('fit', '1'); location.replace(url); await new Promise(() => {}); }
if (again) { url.searchParams.delete('fit'); history.replaceState(null, '', url); }
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const rules = new Game(load(), (step) => { store(rules.s); if (step) world.enter(step); else world.refresh(); });
const hud = new Hud(rules), world = new World(rules, hud, dpr); hud.world = world;
// #game always fills the page. innerWidth is no good here: iOS shrinks it while the page is zoomed in, and the canvas would stop short of the edge.
const stage = document.getElementById('game')!, size = () => [stage.clientWidth * dpr(), stage.clientHeight * dpr()] as const, [width, height] = size();
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#7fae4a', banner: false, width, height,
  scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr() }, input: { activePointers: 2 }, audio: { noAudio: true }, scene: world,
});
/** Behind a mini-game the world goes on but is not drawn: its last picture stays. Drawing both cost about twice as much per frame. `redraw` asks for a few frames anyway, as a canvas that changed size is empty. */
let redraw = 0; const mini = document.getElementById('mini')!, drawn = game.step.bind(game);
game.step = (t, d) => { if (mini.hidden) redraw = 2; if (redraw > 0) { redraw--; drawn(t, d); } else game.headlessStep(t, d); }; // Phaser takes hold of `step` when it starts, which is after this line
const refit = () => { const [w, h] = size(); if (!w || !h || !game.isBooted || (w === game.scale.width && h === game.scale.height)) return; redraw = 2; game.scale.resize(w, h); game.scale.setZoom(1 / dpr()); }; // zoom last: on a 1x screen only setZoom writes the shown size
new ResizeObserver(refit).observe(stage); addEventListener('resize', refit); game.events.once('ready', refit);
for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock);
const keep = () => { if (!rules.hold) store(rules.s); };
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
if (import.meta.env.DEV) Object.assign(window, { mevo: { game, rules, hud, world } });
void loadLater();
