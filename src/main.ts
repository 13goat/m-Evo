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

// Pictures first: the interface and the world both draw with them. This is the first two thirds of the loading bar.
await loadArt((p) => { const i = document.querySelector<HTMLElement>('#load i'); if (i) i.style.width = p * 66 + '%'; });
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const rules = new Game(load(), (step) => { store(rules.s); if (step) world.enter(step); else world.refresh(); });
const hud = new Hud(rules), world = new World(rules, hud, dpr); hud.world = world;
const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'game', backgroundColor: '#7fae4a', banner: false, width: innerWidth * dpr(), height: innerHeight * dpr(),
  scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr() }, input: { activePointers: 2 }, audio: { noAudio: true }, scene: world,
});
addEventListener('resize', () => { game.scale.setZoom(1 / dpr()); game.scale.resize(innerWidth * dpr(), innerHeight * dpr()); });
for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock);
const keep = () => { if (!rules.hold) store(rules.s); };
addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
if (import.meta.env.DEV) Object.assign(window, { mevo: { game, rules, hud, world } });
loadLater();
