import Phaser from 'phaser';
import { MAPS, BED as BED_AT, BUY, GIFT, HOUSE, PEN, PLOT_AT, SELL, STAGE, type ZoneMap } from '../data/zones';
import { FURN, FLOORS, WALLS, SURFACE, type FurnId, type Spot, NEST } from '../data/furniture';
import { YARD, YARD_N, yardOpen } from '../data/yard';
import { hms } from '../data/time';
import { WEATHER, type Weather } from '../data/weather';
import { CROPS, ITEMS, PAINTED_CROP, type CropId, type ItemId } from '../data/items';
import { t as tr } from '../data/lang';
import { PET_IDS, PETS, type PetId } from '../data/pets';
import { CRITTER_IDS, FAIRIES, isSpot, SPOT_IDS, type CritterId, type Place, type SpotId } from '../data/places';
import { PIECE_IDS, SETS, setOf, SLOTS, slotOf, type PieceId, type Worn } from '../data/costume';
import { Ground, type Pt } from '../systems/walk';
import { clampTo, riders, size, turn, under, type Placed } from '../systems/room';
import { around, Balloons, Roam, type Yard } from '../systems/company';
import type { Done, Game, Step, Task } from '../systems/game';
import { JOBS, type Job } from '../data/jobs';
import type { Hud } from '../ui/hud';
import { drawCrop, drawIcon, DRAWN, oldFile, PAINTED } from '../draw/icons';
import { drawCritter } from '../draw/critter';
import { drawSulk } from '../draw/sulk';
import { BENCHES, benchSize } from '../data/workshop';
import { CRAFTS, craftsOf } from '../data/crafts';
import { RECIPE } from '../data/recipes';
import { drawBench, drawRoom, HH, HW, HZ, iso, unIso } from '../draw/iso';
import { gloomAt } from '../data/day';
import { Night, shadowOf, type Light } from '../draw/light';
import { canvas, dark, flower, oval, type Ctx } from '../draw/pen';
import { Double, EMOTE, Fairy, Person, PetActor, petTextures } from './actors';
import { bedArt, putRim, FAIRY_CELL, has, put, putBalloon, putMid, sheet } from '../draw/art';
import type { Look } from '../draw/doll';
import { drawMade } from '../draw/adorn';
import { ALTAR, GOD } from '../data/god';
import { Shrine } from './shrine';
import type { Shape } from '../data/clay';
import { sfx } from '../audio';
import { pref } from '../systems/save';

type Img = Phaser.GameObjects.Image; type Emit = Phaser.GameObjects.Particles.ParticleEmitter;
const DYE = ['cream', 'olive', 'rose', 'navy'] as const;
/** The painted bed is twice as large as the first one and a little taller, so it hangs from the same ground line. */
const BED = () => (has('bed_back') ? 0.215 : 0.43), BED_Y = () => (has('bed_back') ? 0.57 : 0.5);
/** Pictures that now come from the atlas: name in the game, name in the atlas, size. */
const REDONE: [string, string, number, number][] = [['plant_cotton', 'gr_cotton', 240, 240], ['plant_picked', 'gr_picked', 240, 240], ['p_star', 'fx_spark', 64, 64], ['p_heart', 'fx_heart', 64, 64], ['p_z', 'fx_z', 64, 64], ['p_flame', 'fx_flame', 80, 96]];
export const IMAGES = ['bg', 'farm', 'plaza', 'lamp', 'plant_cotton', 'plant_picked', 'stall', 'sign', 'bench', 'house', 'm_mandro', 'm_purrpost', 'm_lotopus', 'p_flame', 'p_heart', 'p_star', 'p_glow', 'p_z', ...new Set(Object.values(PAINTED) as string[]), ...['open', 'sleep', 'happy'].flatMap((m) => [`slime1_${m}`, `slime2_${m}`]), ...DYE.flatMap((d) => [`bed_${d}_back`, `bed_${d}_front`, `bed_${d}_fire_front`])];
export const EMOJI = ['😊', '👋', '❤️', '✨', '😂', '🎉', '👍', '🌸'], REPLIES = ['😊', '😄', '🥰', '👋', '❤️', '✨', '🎉', '😆', '🌸', '🍓', '🎵', '😮', '🥕', '⭐', '🫶'];
const HAIR = ['#f3dcc0', '#6b4630', '#3f3244', '#e58aa0', '#d98a4a', '#8fb7d8', '#b89ae0', '#f2c86a'], SKIN = ['#ffe3cc', '#fbd3b0', '#e8b48c', '#c68a5e', '#8f5c3c'];
/** How far past the top and bottom of a map the sky, dusk and rain still reach. */
const PAST = 440;
const pick = <T>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];

/** The arrow that says "here". Hot coral with a white rim and a dark edge, so it stands out on grass, plaza, cave and night alike. Points right. */
function drawPointer(g: Ctx) {
  const path = () => { g.beginPath(); g.moveTo(148, 72); g.lineTo(86, 18); g.lineTo(86, 48); g.lineTo(24, 48); g.lineTo(24, 96); g.lineTo(86, 96); g.lineTo(86, 126); g.closePath(); }; g.lineJoin = 'round';
  for (const [c, w] of [['#4a1420', 34], ['#ffffff', 24], ['#ff3b5c', 6]] as const) { path(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
  const q = g.createLinearGradient(0, 18, 0, 126); q.addColorStop(0, '#ff7a5c'); q.addColorStop(1, '#f01f4e'); path(); g.fillStyle = q; g.fill();
}
/** A thing on the ground the player can walk to and use. */
interface Thing { x: number; y: number; w: number; h: number; go: () => void; on?: () => boolean; stand?: Pt; reach?: number }
/** Light round something lying on the ground, so a small thing is still easy to spot. */
type Aura = Phaser.GameObjects.Container;
interface Node { item: ItemId; n: number; x: number; y: number; img: Img; glow: Aura; shade: Phaser.GameObjects.Ellipse; grow: number; gone: boolean }
/** How much closer than the old view each step looks: 1 is the old view, the last one is the farthest. */
export const ZOOM = [1, 0.85, 0.72, 0.62, 0.52] as const;
/** The step a new player starts with (0 is the closest): 3/5 on a touch screen, 2/5 with a mouse. */
export const zoomStart = () => matchMedia('(pointer: coarse)').matches ? 2 : 1;
/** What gives light in the yard at night: how high above the ground, and how far it reaches. */
const GLOW: Partial<Record<FurnId, [number, number]>> = { lampf: [58, 230], lotusl: [18, 170], campfire: [22, 280] };
export interface Edit { p: Placed; index: number }
/** The big bed or the lantern in the hand. They stand anywhere on the grass, not on the cells. */
export interface Haul { what: 'bed' | 'lamp'; at: Pt; off: Pt }

/** Draws whichever zone Naru is in and turns taps into rules. Rebuilt from the saved state every time a zone is entered. */
export class World extends Phaser.Scene {
  zone: Place = 'camp'; naru!: Person; pets = new Map<PetId, PetActor>(); folk: { p: Person; wait: number; talk: number }[] = [];
  /** Input is ignored while a short scripted moment plays. */
  locked = false; edit: Edit | null = null; editing = false; seed: CropId = 'carrot';
  private ground!: Ground; private map: ZoneMap | null = null; private things: Thing[] = []; private nodes: Node[] = []; private plots: { soil: Img; crop: Img; water: Img; badge: Img; clock: Phaser.GameObjects.Text; key: string }[] = [];
  private bedBack: Img | null = null; private bedFront: Img | null = null; private lamp: Img | null = null; private lampGlow: Img | null = null; private ghost!: Phaser.GameObjects.Container; private glows: Img[] = [];
  private gift: { img: Img; pet: PetId; glow: Aura } | null = null; private giftWait = 8; private box: Img | null = null;
  private arrow!: Img; private ring!: Phaser.GameObjects.Ellipse; private stars!: Emit; private hearts!: Emit; private glints!: Emit; private zz!: Emit; private trail!: Emit; private trailAt = new Phaser.Math.Vector2();
  private keys!: Record<string, Phaser.Input.Keyboard.Key>; private zoomed = 1; private dragging = false; private heartWait = 0; private shine = 0; private asks = new Map<PetId, Phaser.GameObjects.Container>();
  /** Where the pets stroll and when their balloons are up. Kept while changing zones. */
  /** Seconds each pet still sleeps, and the front of the bed drawn over it. */ private naps = new Map<PetId, number>(); private rims = new Map<PetId, Img>();
  private strolls = new Roam(); private balloons = new Balloons(); private asked = ''; private ready: Set<PetId> | null = null;
  private furn: Img[] = []; private yardGlow: Img[] = []; private yardLights: Light[] = []; /** Mist lies thinner at night: lit from below it would turn everything near a lamp white. */ private fog: Phaser.GameObjects.Container | null = null; private night: Night | null = null; /** How dark it is now. It follows the time of day, and catches up softly when the lamp skips ahead. */ private gloom = 0; private beat = 0; private shades: Img[] = []; private lawn: Phaser.GameObjects.Graphics | null = null; private room: Img | null = null; private cursor: Img | null = null; private cells: Phaser.GameObjects.Graphics | null = null; haul: Haul | null = null; private lampSpot: Pt = [0, 0]; private hand = ''; private roomKey = ''; private chores: { i: number; do: 'harvest' | 'plant' | 'water' }[] = []; private animals: { c: CritterId; img: Img; tx: number; ty: number; t: number }[] = []; private look = ''; private built = false; private leaving = false;
  /** The garden behind the room, always filling the screen. */ private view: Img | null = null;
  frames = { n: 0, t: 0, worst: 0 };
  /** Which step of ZOOM the player chose. */
  zoomStep = Math.max(0, Math.min(ZOOM.length - 1, Number(pref('zoom') ?? zoomStart()) || 0));
  /** Something to do for a pet once Naru stands next to it. Kept while changing zones. */
  private fairy: Fairy | null = null;
  /** Doubles of the fairies that work in this zone, what each is on its way to, and the dust at home. */
  private doubles = new Map<SpotId, Double>(); private jobs = new Map<SpotId, Task>(); private dust = new Map<number, { x: number; y: number; img: Img }>();
  private errand: { do: 'give' | 'evolve'; pet: PetId } | null = null;
  private grab: { m: PetActor; x: number; y: number } | null = null; private press = { x: 0, y: 0, fresh: false, moved: false }; private placed: { p: Placed; t: number } | null = null;
  private sky: Phaser.GameObjects.GameObject[] = []; private weather: Weather | null = null; private second = 0;

  constructor(private g: Game, private hud: Hud, private dpr: () => number) { super('world'); }
  init(d: { zone?: Place }) {
    this.fairy = null; this.doubles = new Map(); this.jobs = new Map(); this.dust = new Map();
    this.zone = d.zone ?? 'camp'; this.pets = new Map(); this.naps.clear(); this.rims.clear(); this.folk = []; this.things = []; this.nodes = []; this.life.clear(); this.benches = []; this.shrine = null; this.altar = null; this.unseen = false; this.plots = []; this.glows = []; this.furn = []; this.yardGlow = []; this.yardLights = []; this.night = null; this.fog = null; this.shades = []; this.lawn = null; this.animals = []; this.chores = []; this.asks = new Map();
    this.bedBack = this.bedFront = this.lamp = this.lampGlow = this.box = this.room = this.cursor = this.cells = null; this.gift = null; this.edit = this.haul = null; this.hand = ''; this.editing = false; this.locked = false; this.leaving = false; this.roomKey = ''; this.giftWait = 8; this.built = false; this.heartWait = 0; this.grab = null; this.placed = null; this.sky = []; this.weather = null;
  }
  preload() {
    this.load.setPath('./art/'); if (isSpot(this.zone) && !this.textures.exists('map_' + this.zone)) { const k = 'map_' + this.zone, m = sheet(k); if (m) this.textures.addImage(k, m); else this.load.image(k, `v4/${k}.webp`); } // usually fetched ahead by loadLater; if not yet, now
    if (this.textures.exists('bg')) return;
    for (const k of IMAGES) if (!this.replaced(k) && !(k.startsWith('m_') && has('ic_wood') && sheet({ m_mandro: 'pet_mandro', m_purrpost: 'pet_purr', m_lotopus: 'pet_loto' }[k]!))) this.load.image(k, (k === 'farm' && has('soil0') ? 'v4/' : '') + k + '.webp');
    this.load.on('progress', (p: number) => this.hud.loading(p));
  }
  /** Is there a newer painted picture for this file? */
  private replaced(k: string) { const r = REDONE.find(([n]) => n === k), s = /^slime([12])_/.exec(k); return r ? has(r[1]) : s ? !!sheet(s[1] === '1' ? 'pet_slime' : 'pet_slime_evo') : k.startsWith('bed_') ? has('bed_back') : /^i_(cotton|feather|fiber)$/.test(k) && has('ic_cotton'); }
  /** Pictures made by code, drawn once. */
  private bakeOnce() {
    if (this.textures.exists('ic_wood')) return;
    const bake = (k: string, w: number, h: number, f: (g: Ctx) => void) => { const c = canvas(w, h); f(c.getContext('2d')!); this.textures.addCanvas(k, c); };
    for (const d of DRAWN) bake('ic_' + d, 128, 128, (g) => drawIcon(g, d, 128));
    petTextures(this);
    for (const [k, id, w, h] of REDONE) if (has(id)) bake(k, w, h, (g) => putMid(g, id, w / 2, h / 2, Math.max(w, h)));
    for (const id of ['feather', 'stone', 'wood', 'petal']) if (has('gr_' + id)) bake('gr_' + id, 240, 240, (g) => put(g, 'gr_' + id, 0, 0, 240, 240));
    for (const e of Object.values(EMOTE)) if (has('em_' + e)) bake('em_' + e, 128, 128, (g) => put(g, 'em_' + e, 0, 0, 128, 128));
    if (has('em_sulk')) bake('em_sulk', 128, 128, (g) => put(g, 'em_sulk', 0, 0, 128, 128)); else bake('em_sulk', 128, 128, drawSulk); for (const k of ['fly_0', 'fly_1']) if (has(k)) bake(k, 96, 54, (g) => put(g, k, 0, 0, 96, 54)); bake('pointer', 168, 144, drawPointer);
    if (has('ui_bubble')) bake('balloon', 180, 189, (g) => { g.scale(3, 3); putBalloon(g, 2, 0, 56, 54); });
    bake('dust', 132, 116, (g) => { if (putMid(g, 'fx_dust', 66, 58, 128)) return; g.scale(1.375, 1.375); g.translate(0, 10); for (const [x, y, w, c] of [[30, 42, 24, '#b9a890'], [66, 42, 24, '#b9a890'], [48, 34, 28, '#cbbca4'], [38, 30, 15, '#e2d6c2'], [60, 36, 12, '#e2d6c2']] as const) { const q = g.createRadialGradient(x, y, 2, x, y, w); q.addColorStop(0, c); q.addColorStop(0.65, c + 'cc'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, w, w * 0.72, 0, 0, 7); g.fill(); } });
    if (has('bed_back')) for (const d of DYE) for (const f of ['back', 'front', 'fire_front'] as const) bake(`bed_${d}_${f}`, 800, 548, (g) => g.drawImage(bedArt(d, f)!, 0, 0));
    if (has('fx_mist')) bake('mist', 300, 196, (g) => put(g, 'fx_mist', 0, 0, 300, 196)); if (has('fx_stage')) bake('stage', 299, 300, (g) => put(g, 'fx_stage', 0, 0, 299, 300));
    const f = sheet('fairies'), fx = sheet('fairy_fx'); if (f) this.textures.addSpriteSheet('fairies', f, { frameWidth: FAIRY_CELL.w, frameHeight: FAIRY_CELL.h }); if (fx) this.textures.addSpriteSheet('fairy_fx', fx, { frameWidth: FAIRY_CELL.fx, frameHeight: FAIRY_CELL.fx });
    const home = sheet('home'); if (home) this.textures.addImage('home', home);
    for (const c of CRITTER_IDS) for (let f = 0; f < 4; f++) bake(`cr_${c}_${f}`, 164, 164, (g) => drawCritter(g, c, 164, f === 1, f));
    const carrot = this.textures.get('i_carrot').getSourceImage() as CanvasImageSource;
    for (const c of Object.keys(CROPS)) [0.1, 0.6, 1].forEach((k, i) => bake(`crop_${c}_${i}`, 200, 200, (g) => { g.translate(100, 180); g.scale(1.7, 1.7); drawCrop(g, c, k, PAINTED_CROP[c] ? carrot : undefined); }));
    for (const wet of [0, 1]) bake('soil' + wet, 260, 160, (g) => { if (put(g, 'soil' + wet, 0, 0, 260, 160)) return; const c = wet ? '#6b4630' : '#9a6a42'; oval(g, dark('#8fae4a', 0.2), 130, 88, 124, 62, 0, 0); g.save(); g.beginPath(); g.ellipse(130, 82, 116, 54, 0, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 5; g.strokeStyle = dark(c, 0.4); g.stroke(); g.clip(); g.strokeStyle = dark(c, 0.25); g.lineWidth = 7; for (let y = 48; y < 140; y += 24) { g.beginPath(); g.moveTo(10, y); g.quadraticCurveTo(130, y + 13, 250, y); g.stroke(); } g.restore(); });
    const W: Record<string, [string, string]> = { mandro: ['#ffd24a', '#ffffff'], purr: ['#ffe9a0', '#e3b04b'], loto: ['#ffffff', '#ffd6e2'] };
    for (const [p, [a, b]] of Object.entries(W)) bake('wreath_' + p, 180, 70, (g) => { g.strokeStyle = '#5a8a3a'; g.lineWidth = 9; g.beginPath(); g.ellipse(90, 34, 66, 18, 0, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const t = (i / 5) * Math.PI; flower(g, 90 - Math.cos(t) * 66, 36 + Math.sin(t) * 17, 14, i % 2 ? a : b); } });
    if (has('fx_drop')) bake('drop', 12, 32, (g) => put(g, 'fx_drop', 0, 0, 12, 32)); else bake('drop', 6, 44, (g) => { const q = g.createLinearGradient(0, 0, 0, 44); q.addColorStop(0, '#d8f0ff00'); q.addColorStop(1, '#d8f0ff'); g.fillStyle = q; g.fillRect(1, 0, 4, 44); });
    if (has('fx_leaf')) bake('leaf', 34, 34, (g) => { putMid(g, 'fx_leaf', 17, 17, 34); }); else bake('leaf', 36, 24, (g) => oval(g, '#8fc45a', 18, 12, 13, 6, 0.2, 2.5));
    bake('post', 40, 90, (g) => { if (put(g, 'post', 0, 0, 40, 90)) return; g.strokeStyle = '#7a4a26'; g.lineWidth = 3; g.beginPath(); g.roundRect(12, 14, 17, 70, [8, 8, 3, 3]); g.fillStyle = '#d9a05c'; g.fill(); g.stroke(); });
    bake('fence', 80, 90, (g) => { if (put(g, 'fence', 0, 0, 80, 90)) return; for (const y of [32, 56]) { g.fillStyle = '#c98f56'; g.strokeStyle = '#7a4a26'; g.lineWidth = 3; g.beginPath(); g.roundRect(-6, y, 92, 12, 4); g.fill(); g.stroke(); } g.beginPath(); g.roundRect(32, 14, 17, 70, [8, 8, 3, 3]); g.fillStyle = '#d9a05c'; g.fill(); g.stroke(); });
  }
  private tex(id: string) { return oldFile(id) ?? 'ic_' + id; }
  private icon(id: string, x: number, y: number, s: number) { const m = this.add.image(x, y, this.tex(id)); return m.setScale(s / Math.max(m.width, m.height)); }

  create() {
    if (isSpot(this.zone) && !this.textures.exists('map_' + this.zone)) { this.hud.toast(['โหลดแผนที่ไม่สำเร็จ ลองใหม่อีกครั้ง', 'The map did not load. Please try again']); this.scene.restart({ zone: 'camp' }); return; }
    this.bakeOnce(); const s = this.g.s, home = this.indoors, m = (this.map = home ? null : MAPS[this.zone as 'camp']);
    if (m) { this.add.image(0, 0, m.bg).setOrigin(0).setDepth(-10); this.beyond(m); this.ground = Ground.area(m.walk, m.rocks, m.fairy || this.zone === 'camp' ? [m.w, m.h] : null, this.zone === 'camp' ? (x, y) => this.g.s.yard.some((p) => this.covers(p, x, y)) : undefined); } else this.ground = this.homeGround();
    this.arrow = this.add.image(0, 0, 'pointer').setAngle(90).setDepth(9500).setVisible(false);
    this.ring = this.add.ellipse(0, 0, 40, 18).setStrokeStyle(4, 0xffffff, 0.9).setAlpha(0).setDepth(1);
    this.stars = this.add.particles(0, 0, 'p_star', { lifespan: 900, speed: { min: 60, max: 240 }, scale: { start: 0.7, end: 0 }, rotate: { min: 0, max: 180 }, gravityY: 90, emitting: false }).setDepth(9400); this.glints = this.add.particles(0, 0, 'p_star', { lifespan: 800, speed: 6, scale: { start: 0.15, end: 0.5, ease: 'Sine.easeOut' }, alpha: { start: 1, end: 0 }, rotate: { min: -20, max: 20 }, emitting: false }).setDepth(9399);
    this.hearts = this.add.particles(0, 0, 'p_heart', { lifespan: 1100, speedY: { min: -95, max: -55 }, speedX: { min: -45, max: 45 }, scale: { start: 0.42, end: 0.12 }, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(9400);
    this.zz = this.add.particles(0, 0, 'p_z', { lifespan: 1800, frequency: 620, speedY: -30, speedX: { min: 6, max: 18 }, scale: { start: 0.18, end: 0.42 }, alpha: { start: 1, end: 0 }, emitting: false }).setDepth(9400);
    this.trail = this.add.particles(0, 0, 'p_star', { lifespan: 900, frequency: 110, speed: { min: 5, max: 26 }, scale: { start: 0.55, end: 0 }, rotate: { min: 0, max: 180 }, emitting: false }).startFollow(this.trailAt);

    const [nx, ny] = m ? m.naru : this.ground.near(...iso(this.cellsWide - 1.5, this.cellsWide - 1.5)), bed = s.bed?.at;
    this.naru = new Person(this, this.ground, nx, ny, this.myLook()); this.dressUp(true);
    for (const p of PET_IDS.filter((p) => this.belongs(p))) { const at: Pt = m ? m.pets[p] ?? [nx + 90, ny] : iso(...([[0.9, 0.62], [0.2, 0.85], [0.85, 0.25], [0.45, 0.9], [0.6, 0.6], [0.4, 0.5], [0.7, 0.8], [0.3, 0.3]][PET_IDS.indexOf(p)].map((k) => k * this.cellsWide) as Pt)); const [x, y] = this.ground.near(...at); this.pets.set(p, new PetActor(this, p, x, y, s.pets[p].evo)); }
    if (m) this.nodesFor(m);
    if (this.zone === 'camp') this.buildCamp(bed ?? null);
    if (this.zone === 'farm') this.buildFarm();
    if (this.zone === 'market') this.buildMarket();
    if (home) this.buildRoom(); if (this.zone === 'workshop') this.buildWorkshop(); this.gloom = gloomAt(s.hour);
    if (m && this.zone !== 'cave' && this.zone !== 'hill') this.night = new Night(this, m.w, -PAST, m.h + PAST * 2, 9000); // the cave has no sky, and the hill is painted by moonlight
    if (isSpot(this.zone)) this.fairy = new Fairy(this, this.zone, ...m!.fairy!, this.icon(FAIRIES[this.zone].icon, 0, 0, 38));
    if (m && this.g.free) { this.add.image(m.sign[0], m.sign[1], 'sign').setOrigin(0.5, 0.95).setScale(0.32).setDepth(m.sign[1]); this.thing({ x: m.sign[0], y: m.sign[1], w: 90, h: 120, go: () => this.hud.openMap() }); }
    if (this.g.free && m) this.invite(Phaser.Math.Between(...m.folk)); // nobody else comes into the player's home

    const cam = this.cameras.main; cam.setBackgroundColor(home ? '#5d4660' : this.zone === 'cave' ? '#4b3a66' : this.zone === 'hill' ? '#1f2a52' : '#7fae4a'); this.view = home && this.textures.exists('home') ? this.add.image(0, 0, 'home').setDepth(-9000) : null;
    if (m) cam.startFollow(this.naru.sprite, false, 0.09, 0.09, 0, this.eye);
    this.fit(); const fit = () => this.fit(); this.scale.on('resize', fit); cam.fadeIn(260, 60, 40, 30);
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT', false) as typeof this.keys;
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => { if (e.repeat || this.hud.modal) return; if (e.code === 'Space' || e.code === 'KeyE') { if ((document.activeElement as HTMLElement)?.tagName === 'BUTTON' && e.code === 'Space') return; e.preventDefault(); this.act(); } if (e.code === 'KeyR') this.editTurn(); if (e.key === '+' || e.key === '=') this.zoomBy(-1); if (e.key === '-') this.zoomBy(1); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p)); this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.drag(p)); for (const e of ['pointerup', 'pointerupoutside']) this.input.on(e, () => this.release());
    this.events.once('shutdown', () => { this.scale.off('resize', fit); this.built = false; });
    this.built = true; this.enter(s.step, true); this.hud.ready(); const e = this.errand; this.errand = null; if (e) this.time.delayedCall(350, () => this.run(e)); this.hud.arrived();
  }

  /** Everyone who has arrived is at home. At camp and on the farm: whoever strolls there just now. Elsewhere: whoever lives there, and the pet that follows Naru. */
  private belongs(p: PetId) { return this.g.petHere(p) && (this.yard ? this.strolls.where(p) === this.zone : this.zone === 'home' || p === this.g.s.pal || PETS[p].home === this.zone); }
  /** Is this one of the two places where pets go their own way? */
  private get yard(): Yard | null { return this.zone === 'camp' || this.zone === 'farm' ? this.zone : null; }
  /** Where to look for a pet that is not here. */
  yardOf(p: PetId) { return this.strolls.where(p); }
  /** Once a second: pets set off between camp and farm. One that is being looked for, carried or told to wait stays where it is. */
  private stroll() {
    const g = this.g, w = this.hud.way(); if (!g.free || !g.s.orders || this.locked || this.editing || this.leaving || this.hud.modal) return;
    const kept = (p: PetId) => { const m = this.yard && this.pets.get(p); return this.hud.track === p || this.errand?.pet === p || (w?.do === 'gift' && w.pet === p) || (!!m && (m.held || m.stay || m.inBed || m.rest > 0)); };
    for (const p of this.strolls.tick(1, PET_IDS.filter((q) => g.petHere(q)), kept)) {
      if (!this.yard) continue; const [x, y] = this.ground.near(...this.map!.sign), m = this.pets.get(p);
      if (this.strolls.where(p) !== this.zone) { if (m) this.lead(m, x, y, () => { this.pets.delete(p); this.drawAsks(); this.stars.explode(6, m.x, m.y - 20); this.time.delayedCall(0, () => m.destroy()); }); } // not before its own update has ended
      else if (!m) { const n = new PetActor(this, p, x, y, g.s.pets[p].evo); this.pets.set(p, n); this.stars.explode(6, x, y - 20); this.lead(n, ...this.offPlots(...this.wander())); }
    }
  }
  // ---- beds
  /** The bed of a pet, if it stands in this place: where it sits, and how deep that is in the picture. */
  private nestOf(p: PetId) {
    const b = this.g.s.bed?.at; if (p === 'slime') return this.zone === 'camp' && b ? { x: b[0], y: b[1] + 30, z: b[1] + 18, out: [b[0], b[1] + 80] as Pt, q: null } : null;
    const n = NEST[p]; if (!n || (!this.indoors && this.zone !== 'camp')) return null; const i = this.items.findIndex((q) => q.id === n.id); if (i < 0 || this.edit?.index === i) return null;
    const q = this.items[i], [x, y] = this.cell(q.x + 1, q.y + 1); return { x, y: y + n.seat[+this.g.s.pets[p].evo], z: y + 0.3, out: [x, y + 56] as Pt, q };
  }
  /** Lies down at once. */
  private tuck(m: PetActor, secs: number) { const n = this.nestOf(m.id); if (!n) return; m.stop(); m.x = n.x; m.y = n.y; m.bunk = n.z; m.inBed = true; m.mood = 'sleep'; this.naps.set(m.id, secs); this.tweens.add({ targets: m, puff: 0.92, yoyo: true, duration: 130 }); }
  /** Walks to its bed and hops in. */
  private toBed(m: PetActor, secs: number) { const n = this.nestOf(m.id); if (!n) return; this.lead(m, ...this.ground.near(...n.out), () => m.goTo(n.x, n.y, () => { const k = this.nestOf(m.id); if (k && k.x === n.x && k.y === n.y) this.tuck(m, secs); else [m.x, m.y] = this.ground.near(m.x, m.y); }, 40)); }
  /** One moment in bed. By day a nap ends by itself; at night a pet sleeps on until it is called or picked up. */
  private dream(m: PetActor, dt: number, tick: boolean) {
    const n = this.nestOf(m.id), left = (this.naps.get(m.id) ?? 0) - dt, night = this.g.s.night; this.naps.set(m.id, left);
    if (!n || n.x !== m.x || n.y !== m.y) { m.inBed = false; m.mood = 'open'; [m.x, m.y] = this.ground.near(...(n?.out ?? [m.x, m.y])); return; }
    if (m.rest > 0) return; if (night || left > 0) { m.mood = 'sleep'; if (tick) this.zz.setPosition(0, 0).emitParticleAt(m.x + m.half * 0.5, m.y - m.h * 0.9); } else if (!this.editing && !this.locked && !this.hud.modal) { m.mood = 'open'; m.goTo(...this.ground.near(...n.out), undefined, 40); }
  }
  /** Keeps the front rim over each pet that lies in a bed of its own. */
  private drawRims() {
    for (const [p, c] of this.rims) if (!this.pets.get(p)?.inBed) { c.destroy(); this.rims.delete(p); }
    for (const [p, m] of this.pets) { const n = m.inBed && this.nestOf(p); if (!n || !n.q || this.rims.has(p)) continue; const q = n.q, star = this.g.shine('f_' + q.id), key = `rim_${q.id}_${q.r % 2}_${star}`, [x, y] = this.cell(q.x, q.y); if (!this.textures.exists(key)) { const c = canvas(320, 240), g = c.getContext('2d')!; g.scale(2, 2); g.translate(80, 40); putRim(g, q.id, q.r, star); this.textures.addCanvas(key, c); } this.rims.set(p, this.add.image(x, y, key).setOrigin(0.5, 1 / 3).setScale(0.5).setDepth(n.z + 0.3).setAlpha(this.editing ? 0.25 : 1)); }
  }
  /** A pet that has just arrived, or was just asked along, joins at once instead of at the next visit. */
  private arrivals() { for (const p of PET_IDS) if (!this.pets.has(p) && this.belongs(p)) { let n = 0; const spot = () => this.ground.near(...this.offPlots(this.naru.x + 95 + n * 72, this.naru.y + 14 + (n % 2) * 34)), full = ([a, b]: Pt) => [...this.pets.values()].some((q) => Math.hypot(q.x - a, q.y - b) < 56); while (n < 6 && full(spot())) n++; const [x, y] = spot(); // side by side when several come at once
      this.pets.set(p, new PetActor(this, p, x, y, this.g.s.pets[p].evo)); this.stars.explode(18, x, y - 40); } }
  /** The part of the farm the open plots cover: left, top, right, bottom. */
  private get beds() { return [335, 200, 945, 268 + (this.g.plotCount / 4 - 1) * 98 + 85] as const; }
  /** On the farm pets wait beside the plots, never on them. */
  private offPlots(x: number, y: number): Pt {
    if (this.zone !== 'farm') return [x, y]; const [l, t, r, b] = this.beds; if (x < l || x > r || y < t || y > b) return [x, y];
    return ([[l, y], [r, y], [x, t], [x, b]] as Pt[]).sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0];
  }

  // ---- camera
  private fit() {
    const { width: w, height: h } = this.scale, cam = this.cameras.main, d = this.dpr(), m = this.map;
    if (m) { this.zoomed = this.zoomAt(this.zoomStep); cam.zoomEffect.reset(); cam.setZoom(this.zoomed); this.edges(); return; }
    const n = this.cellsWide, W = n * HW * 2 + 50, H = n * HH * 2 + 3.2 * HZ + 40; this.zoomed = Math.min(w / W, (h - (this.editing ? 200 : 170) * d) / H, 2.2 * d); cam.setZoom(this.zoomed); cam.centerOn(0, n * HH - 1.5 * HZ + ((this.editing ? 80 : 20) * d) / this.zoomed);
  }
  /** The camera zoom of one step on this screen. It may look past the top and bottom of a map, never past its sides. */
  private zoomAt(step: number) { const { width: w, height: h } = this.scale, d = this.dpr(), m = this.map!; return Math.max(Math.max(h / (h / d < 460 ? 440 : h > w ? 780 : 610), w / 1500) * ZOOM[step], w / m.w); }
  /** Lets the camera see equally far past the top and bottom when the whole map is lower than the screen. */
  private edges() { const m = this.map, c = this.cameras.main; if (!m) return; const over = Math.max(0, (c.height / c.zoom - m.h) / 2); c.setBounds(0, -over, m.w, m.h + over * 2); }
  /** Is there another step that way, and does it change anything on this screen? */
  canZoom(by: number) { const n = this.zoomStep + by; return !!this.map && n >= 0 && n < ZOOM.length && Math.abs(this.zoomAt(n) - this.zoomAt(this.zoomStep)) > 0.001; }
  zoomBy(by: number) { if (this.locked || !this.canZoom(by)) return; this.zoomStep += by; pref('zoom', String(this.zoomStep)); this.zoomed = this.zoomAt(this.zoomStep); this.cameras.main.zoomTo(this.zoomed, 220, 'Sine.easeOut', true); this.hud.draw(); }
  /** What lies past the painted map: its own edge mirrored, very soft, fading into the distance. */
  private beyond(m: ZoneMap) {
    const src = this.textures.get(m.bg).getSourceImage() as HTMLImageElement, H = 440;
    for (const top of [true, false]) {
      const key = `beyond_${m.bg}_${top}`; if (!this.textures.exists(key)) {
        const c = canvas(96, 24), g = c.getContext('2d')!, k = src.height / m.h, far = this.zone === 'hill' ? '16,22,52' : this.zone === 'cave' ? '44,30,70' : '58,92,44'; g.imageSmoothingQuality = 'high'; g.save(); g.translate(0, 24); g.scale(1, -1); g.drawImage(src, 0, top ? 0 : src.height - 220 * k, src.width, 220 * k, 0, 0, 96, 24); g.restore();
        const q = g.createLinearGradient(0, top ? 24 : 0, 0, top ? 0 : 24); q.addColorStop(0, `rgba(${far},.12)`); q.addColorStop(0.6, `rgba(${far},.8)`); q.addColorStop(1, `rgb(${far})`); g.fillStyle = q; g.fillRect(0, 0, 96, 24); this.textures.addCanvas(key, c)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
      this.add.image(0, top ? 1 : m.h - 1, key).setOrigin(0, top ? 1 : 0).setDisplaySize(m.w, H).setDepth(-11);
    }
  }
  /** How far above Naru the camera looks. The farm looks lower, so the last row clears the seed bar; a spot looks higher, to show the fairy and its balloon. */
  private get eye() { return this.zone === 'farm' ? -45 : this.zone === 'river' ? 160 : isSpot(this.zone) ? 95 : 50; }
  screen(x: number, y: number) { const c = this.cameras.main, d = this.dpr(); return { x: ((x - c.worldView.x) * c.zoom) / d, y: ((y - c.worldView.y) * c.zoom) / d }; }
  private close(x: number, y: number, k = 1.45) { if (!this.map) return; const c = this.cameras.main; c.stopFollow(); c.pan(x, y, 650, 'Sine.easeInOut'); c.zoomTo(this.zoomed * k, 650, 'Sine.easeInOut', true); }
  private open() { if (!this.map) return; const c = this.cameras.main; c.zoomTo(this.zoomed, 600, 'Sine.easeInOut', true); this.time.delayedCall(610, () => c.startFollow(this.naru.sprite, false, 0.09, 0.09, 0, this.eye)); }
  /** Leaves for another zone. */
  travel(z: Place) { if (z === this.zone || this.leaving || !this.g.placeOpen(z)) return; this.leaving = this.locked = true; sfx.door(); this.hud.hush(); const c = this.cameras.main; c.fadeOut(220, 60, 40, 30); c.once('camerafadeoutcomplete', () => this.scene.restart({ zone: z })); }

  // ---- building a zone
  private thing(t: Thing) { this.things.push(t); return t; }
  private nodesFor(m: ZoneMap) {
    this.nodes = m.nodes.map(({ item, n, at: [x, y] }) => {
      const plant = item === 'cotton', big = this.textures.exists('gr_' + item), shade = this.add.ellipse(x, y, plant ? 64 : 24, plant ? 18 : 10, 0x3c4614, 0.28).setDepth(y - 1), glow = this.aura(x, y, plant ? 1.6 : 1);
      const img = plant ? this.add.image(x, y, 'plant_cotton').setOrigin(0.5, 0.95).setScale(0.46) : big ? this.add.image(x, y, 'gr_' + item).setOrigin(0.5, 0.93).setScale(item === 'feather' ? 0.17 : 0.21) : this.icon(item, x, y, 26).setOrigin(0.5, 0.88);
      return { item, n, x, y, img: img.setDepth(y), glow, shade, grow: 0, gone: false };
    });
  }
  private aura(x: number, y: number, k = 1): Aura {
    const pool = this.add.ellipse(0, 0, 58 * k, 28 * k, 0xffe27a, 0.42), ring = this.add.ellipse(0, 0, 58 * k, 28 * k).setStrokeStyle(2.5, 0xfff6c8, 1), beam = this.add.image(0, -14 * k, 'p_glow').setTint(0xffdf70).setBlendMode('ADD').setScale(0.95 * k);
    return this.add.container(x, y, [pool, ring, beam]).setDepth(y - 0.5);
  }
  private pulse(a: Aura, time: number) { const [pool, ring, beam] = a.list as [Phaser.GameObjects.Ellipse, Phaser.GameObjects.Ellipse, Img], u = ((time + a.x * 7) / 1500) % 1; pool.setAlpha(0.8 + Math.sin(time / 300 + a.x) * 0.2); ring.setScale(0.55 + u * 0.75).setAlpha(1 - u); beam.setAlpha(0.42 + Math.sin(time / 300 + a.x) * 0.2); }
  private buildCamp(bed: Pt | null) {
    this.bedBack = this.add.image(0, 0, 'bed_rose_back').setOrigin(0.5, BED_Y()).setScale(BED()).setVisible(false); this.bedFront = this.add.image(0, 0, 'bed_rose_front').setOrigin(0.5, BED_Y()).setScale(BED()).setVisible(false);
    this.lamp = this.add.image(0, 0, 'lamp').setOrigin(0.4, 0.95).setScale(0.32).setVisible(false); this.lampGlow = this.add.image(0, 0, 'p_glow').setTint(0xffc060).setBlendMode('SCREEN').setVisible(false);
    this.ghost = this.add.container(BED_AT[0], BED_AT[1], [this.add.ellipse(0, 6, 190, 104).setStrokeStyle(5, 0xffffff, 0.95).setFillStyle(0xffffff, 0.22), this.add.image(0, 0, 'bed_rose_back').setOrigin(0.5, BED_Y()).setScale(BED()), this.add.image(0, 0, 'bed_rose_front').setOrigin(0.5, BED_Y()).setScale(BED())]).setVisible(false).setDepth(5000).setAlpha(0.85);
    this.glows = [0, 1, 2].map(() => this.add.image(0, 0, 'p_glow').setTint(0xff9a40).setBlendMode('SCREEN').setDepth(9001).setAlpha(0));
    if (bed) { const m = this.pets.get('slime'); if (m) [m.x, m.y] = this.ground.near(bed[0] + 120, bed[1] + 60); [this.naru.x, this.naru.y] = this.ground.near(bed[0] - 60, bed[1] + 110); }
    this.thing({ x: HOUSE[0] - 20, y: HOUSE[1] - 20, w: 170, h: 200, stand: [HOUSE[0], HOUSE[1] + 6], on: () => this.g.free, go: () => { if (this.g.zoneOpen('home')) this.travel('home'); else this.hud.toast(['ส่งออเดอร์แรกก่อน แล้วบ้านจะเปิดให้เข้า', 'Deliver your first order to open the house']); } });
    this.box = this.icon('gift', GIFT[0], GIFT[1], 62).setOrigin(0.5, 0.9).setDepth(GIFT[1]).setVisible(false);
    this.thing({ x: GIFT[0], y: GIFT[1], w: 90, h: 80, on: () => this.g.giftReady, go: () => this.hud.openGift() });
  }
  private buildFarm() {
    this.plots = Array.from({ length: 12 }, (_, i) => { const [x, y] = PLOT_AT(i); return { soil: this.add.image(x, y, 'soil0').setScale(0.5).setDepth(-2), crop: this.add.image(x, y + 8, 'crop_carrot_0').setOrigin(0.5, 0.9).setScale(0.42).setDepth(y + 8), water: this.icon('can', x + 40, y - 26, 26).setDepth(y + 60).setVisible(false), badge: this.icon('lock', x, y - 6, 30).setDepth(y + 60).setVisible(false), clock: this.add.text(x, y + 30, '', { fontFamily: 'Mitr, sans-serif', fontSize: '20px', fontStyle: '600', color: '#fffdf0', stroke: '#4a2a12', strokeThickness: 6 }).setOrigin(0.5).setResolution(2).setDepth(y + 61), key: '' }; });
    this.plots.forEach((_, i) => { const [x, y] = PLOT_AT(i); this.thing({ x, y: y + 34, w: 136, h: 96, stand: [x, y + 30], reach: 46, go: () => this.usePlot(i) }); });
    const [px, py, pw, ph] = PEN; for (let x = px; x < px + pw; x += 38) for (const y of [py, py + ph]) this.add.image(x, y, 'fence').setOrigin(0, 0.95).setScale(0.5).setDepth(y); for (let y = py + 26; y < py + ph; y += 26) for (const x of [px - 6, px + pw - 4]) this.add.image(x, y, 'post').setOrigin(0, 0.95).setScale(0.5).setDepth(y);
    CRITTER_IDS.filter((c) => this.g.s.critters[c]).slice(-8).forEach((c) => this.animal(c));
    this.thing({ x: px + pw / 2, y: py + ph, w: pw, h: ph, stand: [px - 30, py + ph / 2], go: () => { if (this.animals.length) { for (const a of this.animals) this.hearts.explode(1, a.img.x, a.img.y - 40); sfx.love(); } else this.hud.toast(['คอกว่างอยู่ ออกไปสำรวจแล้วพาเพื่อนใหม่กลับมา', 'The pen is empty. Explore and bring a friend home']); } });
  }
  private animal(c: CritterId) { const [px, py, pw, ph] = PEN, x = Phaser.Math.Between(px + 30, px + pw - 30), y = Phaser.Math.Between(py + 40, py + ph - 14); this.animals.push({ c, img: this.add.image(x, y, `cr_${c}_0`).setOrigin(0.5, 0.95).setScale(0.4).setDepth(y), tx: x, ty: y, t: Math.random() * 4 }); }
  private buildMarket() {
    for (const [[x, y], flip, icon] of [[SELL, false, 'coin'], [BUY, true, 'bag']] as const) { this.add.ellipse(x, y - 4, 190, 40, 0x3c2a4a, 0.25).setDepth(y - 2); this.add.image(x, y, 'stall').setOrigin(0.5, 0.95).setScale(0.5).setFlipX(flip).setDepth(y); const b = this.icon(icon, x, y - 200, 44).setDepth(9300); this.tweens.add({ targets: b, y: y - 210, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' }); }
    this.thing({ x: SELL[0], y: SELL[1] + 10, w: 220, h: 200, stand: [SELL[0] + 40, SELL[1] + 34], go: () => this.hud.openSell() }); this.thing({ x: BUY[0], y: BUY[1] + 10, w: 220, h: 200, stand: [BUY[0] - 40, BUY[1] + 34], go: () => this.hud.openBuy() });
    const lit = this.textures.exists('stage'), g = this.add.image(STAGE[0], STAGE[1], lit ? 'stage' : 'p_glow').setTint(lit ? 0xffffff : 0xffe9a0).setBlendMode(lit ? 'NORMAL' : 'ADD').setScale(lit ? 1.05 : 2.6, lit ? 0.46 : 1.1).setAlpha(0.5).setDepth(-5); this.tweens.add({ targets: g, alpha: 0.9, yoyo: true, repeat: -1, duration: 900 });
    const h = this.icon('hanger', STAGE[0], STAGE[1] - 20, 50).setDepth(1); this.tweens.add({ targets: h, y: STAGE[1] - 30, yoyo: true, repeat: -1, duration: 800, ease: 'Sine.easeInOut' });
    this.thing({ x: STAGE[0], y: STAGE[1] + 50, w: 230, h: 110, stand: STAGE, reach: 6, go: () => this.showOff() });
  }

  // ---- home
  private homeGround() {
    return new Ground((sx, sy) => { const [x, y] = unIso(sx, sy), n = this.cellsWide; if (x < 0.25 || y < 0.25 || x > n - 0.25 || y > n - 0.25) return false; return !this.items.some((p) => this.covers(p, sx, sy)) && !(this.zone === 'workshop' && BENCHES.some((o) => { const q = benchSize(o); return x > o.x - 0.12 && x < o.x + q.w + 0.12 && y > o.y - 0.12 && y < o.y + q.d + 0.12; })); });
  }
  /** One bench for each skill. Standing at it opens the designs of that skill. */
  private benches: Phaser.GameObjects.Container[] = [];
  private buildWorkshop() {
    this.benches = BENCHES.map((o) => {
      const key = `bench_${o.craft}_${o.r}`, q = benchSize(o); if (!this.textures.exists(key)) { const c = canvas(480, 440), g = c.getContext('2d')!; g.scale(2, 2); g.translate(120, 130); drawBench(g, o.craft, o.r); this.textures.addCanvas(key, c); }
      const [x, y] = iso(o.x, o.y), [mx, my] = iso(o.x + q.w / 2, o.y + q.d / 2); this.add.image(x, y, key).setOrigin(0.5, 130 / 220).setScale(0.5).setDepth(my);
      this.thing({ x: mx, y: my + 24, w: 112, h: 120, stand: o.r ? iso(o.x + 1.6, o.y + 1) : iso(o.x + 1, o.y + 1.6), reach: 20, go: () => this.hud.openBench(o.craft) });
      return this.add.container(mx, my - 98, [this.balloon(48, false), this.icon(CRAFTS[o.craft].icon, 0, -24, 32)]).setDepth(9100);
    });
  }
  // ---- the altar of art and its god
  private shrine: Shrine | null = null; private altar: Thing | null = null; private unseen = false;
  /** Keeps the works, the god and the spot to tap on the altar, wherever it stands. */
  private drawShrine() {
    if (this.zone !== 'workshop') return; const i = this.items.findIndex((p) => p.id === ALTAR), p = i < 0 || this.edit?.index === i ? null : this.items[i]; this.shrine ??= new Shrine(this); this.shrine.sync(p, this.g.s, (id) => this.g.shine(id), this.editing, this.unseen);
    this.altar ??= this.thing({ x: 0, y: 0, w: 130, h: 130, reach: 20, on: () => this.g.altarUp && !this.editing, go: () => { this.cheerGod(); this.hud.openAltar(); } }); if (p) { const [x, y] = iso(p.x + 2, p.y + 2); Object.assign(this.altar, { x, y: y + 4, stand: iso(p.x - 0.2, p.y + 3) }); }
  }
  private cheerGod() { const q = this.shrine; if (!q?.here) return; q.glad(); this.hearts.explode(3, ...q.heart); sfx.love(); }
  /** The player pets the god. */
  petGod() { this.cheerGod(); this.hud.toast(this.g.s.god.rest ? ['เทพกำลังพัก แต่ก็ดีใจที่แวะมา', 'The god is resting, but glad you came'] : ['เทพแห่งศิลปะชอบให้ลูบ', 'The God of Art likes that']); }
  /** Gold light over the altar after a blessing. */
  blessGod() { const q = this.shrine; if (!q?.here) return; q.bless(); sfx.reveal(); this.time.addEvent({ delay: 120, repeat: 10, callback: () => { const [x, y] = q.heart; this.stars.explode(3, x + Phaser.Math.Between(-50, 50), y + Phaser.Math.Between(-40, 50)); } }); }
  /** The three works are on the altar: the god of art comes. */
  godScene(then: () => void) {
    const q = this.shrine; if (!q) { then(); return; } const c = this.cameras.main, [x, y] = q.heart, { x: bx, y: by } = { x: c.midPoint.x, y: c.midPoint.y }, z = c.zoom; this.locked = true; this.unseen = true; this.hud.hush(); this.naru.stop(); this.naru.lookAt(x); this.drawShrine();
    c.pan(x, y + 20, 700, 'Sine.easeInOut'); c.zoomTo(z * 1.45, 700, 'Sine.easeInOut', true); sfx.charge(); const glow = this.add.image(x, y, 'p_glow').setTint(0xffd27a).setBlendMode('ADD').setDepth(q.y + 2).setScale(0.3); this.tweens.add({ targets: glow, scale: 3.6, duration: 1800, ease: 'Cubic.easeIn' });
    this.time.addEvent({ delay: 110, repeat: 15, callback: () => this.stars.explode(2, x + Phaser.Math.Between(-70, 70), y + Phaser.Math.Between(-10, 90)) });
    this.time.delayedCall(1800, () => { c.flash(420, 255, 244, 214); sfx.evo(); this.unseen = false; this.drawShrine(); q.bless(); this.stars.explode(46, x, y); this.tweens.add({ targets: glow, alpha: 0, scale: 5, duration: 700, onComplete: () => glow.destroy() }); this.hud.banner([`${GOD.name[0]}มาแล้ว!`, `The ${GOD.name[1]} is here!`], GOD.hello); });
    this.time.delayedCall(4300, () => { c.pan(bx, by, 500, 'Sine.easeInOut'); c.zoomTo(z, 500, 'Sine.easeInOut', true); }); this.time.delayedCall(4900, () => { this.locked = false; this.fit(); then(); });
  }
  /** Naming a finished piece on show, with its stars. */
  private admire(x: number, y: number) { const p = this.zone === 'workshop' && this.items[this.pickFurn(x, y)]; if (!p) return; const n = this.g.shine('f_' + p.id), l = FURN[p.id].name, ks = craftsOf(RECIPE['f_' + p.id]); this.hud.toast(([0, 1] as const).map((i) => `${l[i]} ${'★'.repeat(n)}\n${ks.map((k) => CRAFTS[k].name[i]).join(' · ')}`) as unknown as [string, string]); }
  /** Home and workshop are rooms built from cells; everywhere else is a painted map. */
  get indoors() { return this.zone === 'home' || this.zone === 'workshop'; }
  /** Which of the places to decorate this is, and what stands there. */
  get spot(): Spot { return this.zone === 'camp' ? 'yard' : this.zone === 'workshop' ? 'work' : 'home'; }
  private get items() { return this.g.placedAt(this.spot); }
  /** From cells to the picture and back: the room starts at 0,0 and the yard lies somewhere on the camp map. */
  private cell(x: number, y: number, z = 0): Pt { const [a, b] = iso(x, y, z); return this.zone === 'camp' ? [a + YARD[0], b + YARD[1]] : [a, b]; }
  private unCell(x: number, y: number): Pt { return this.zone === 'camp' ? unIso(x - YARD[0], y - YARD[1]) : unIso(x, y); }
  /** Does this thing stand in the way at a point? Rugs and stepping stones never do. */
  private covers(p: Placed, sx: number, sy: number) { if (FURN[p.id].layer !== 'floor' && FURN[p.id].layer !== 'top') return false; const [x, y] = this.unCell(sx, sy), q = size(p.id, p.r); return x > p.x - 0.12 && x < p.x + q.w + 0.12 && y > p.y - 0.12 && y < p.y + q.d + 0.12; }
  private furnTex(id: Placed['id'], r: number, s?: Shape, laid = false) {
    const shine = this.g.shine('f_' + id), key = `f_${id}_${r}_${shine}${s ?? ''}${laid ? '_laid' : ''}`, { w, d } = size(id, r), pad = 40, W = (w + d + 1) * HW + pad * 2, H = (w + d + 1) * HH + 3 * HZ + pad * 2, ox = (Math.max(d, 1) + 0.5) * HW + pad, oy = 3 * HZ + pad;
    if (!this.textures.exists(key)) { const c = canvas(W * 2, H * 2), g = c.getContext('2d')!; g.scale(2, 2); g.translate(ox, oy); drawMade(g, id, r, shine, s, laid); this.textures.addCanvas(key, c); }
    return { key, ox: ox / W, oy: oy / H };
  }
  /** Three-star pieces that move: light and embers for the lamp, a butterfly round the flowers. */
  private life = new Map<string, Phaser.GameObjects.Container>();
  private liven(time: number) {
    const on = new Set<string>();
    if (!this.edit) for (const p of this.items) {
      if ((p.id !== 'lampf' && p.id !== 'pot') || this.g.shine('f_' + p.id) < 3) continue; const k = `${p.id}_${p.x}_${p.y}`, [x, y] = this.cell(p.x + 0.5, p.y + 0.5), t = time / 1000 + p.x * 1.7 + p.y; on.add(k); let c = this.life.get(k);
      if (p.id === 'lampf') {
        if (!c) { const pool = this.add.image(0, 0, 'p_glow').setTint(0xffa850).setBlendMode('ADD').setAlpha(0.5), glow = this.add.image(0, -62, 'p_glow').setTint(0xffa840).setBlendMode('ADD'), sparks = [0, 1, 2, 3].map(() => this.add.circle(0, 0, 1.8, 0xffe08a)); this.life.set(k, (c = this.add.container(x, y, [pool, glow, ...sparks]).setDepth(y - 0.5))); }
        const [pool, glow, ...sparks] = c.list as (Phaser.GameObjects.Ellipse & Img)[], fl = 1 + Math.sin(t * 5) * 0.04 + Math.sin(t * 11) * 0.02; const soft = this.zone === 'camp' ? 0.3 : 1; pool.setScale(2.4 * fl, 1.2 * fl).setAlpha(0.5 * soft); glow.setScale(1.9 * fl).setAlpha(0.7 * soft); // outdoors the sun, or the pool of light at night, does most of it
        sparks.forEach((q, i) => { const u = (t * 0.35 + i / 4) % 1; q.setPosition(Math.sin(t * 1.6 + i * 2.1) * (6 + u * 12), -58 - u * 44).setAlpha(1 - u); });
      } else {
        if (!c) { const wing = (s: number) => this.add.ellipse(s * 3.4, 0, 7, 9, 0xffc65a).setStrokeStyle(1, 0x9a5a20); this.life.set(k, (c = this.add.container(x, y, this.textures.exists('fly_0') ? [this.add.image(0, 0, 'fly_0').setScale(24 / 96)] : [wing(-1), wing(1), this.add.ellipse(0, 0, 2, 8, 0x6a4020)]))); }
        const flap = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65; if (c.list.length === 1) (c.list[0] as Img).setTexture('fly_' + (Math.sin(t * 13) > -0.2 ? 0 : 1)); else (c.list as Img[]).forEach((q, i) => { if (i < 2) q.setScale(flap, 1).setX((i ? 1 : -1) * 3.4 * flap); });
        c.setPosition(x + Math.sin(t * 0.9) * 26, y - 46 + Math.sin(t * 1.9) * 11).setAngle(Math.cos(t * 0.9) * 22).setDepth(y + Math.cos(t * 0.9) * 8 + 4);
      }
    }
    for (const [k, c] of this.life) if (!on.has(k)) { c.destroy(); this.life.delete(k); }
  }
  private placeImg(m: Img | null, p: Placed, z = 0): Img {
    const f = FURN[p.id], laid = !!SURFACE[p.id] && riders(this.items, p === this.edit?.p ? this.edit.index : this.items.indexOf(p)).length > 0, t = this.furnTex(p.id, p.r, p.s, laid), wall = f.layer === 'wall', [x, y] = wall ? (p.r % 2 ? iso(p.x, 0) : iso(0, p.x)) : this.cell(p.x, p.y), q = size(p.id, p.r), [, cy] = this.cell(p.x + q.w / 2, p.y + q.d / 2), on = this.tableOf(p), low = on ? this.cell(on.x + 1, on.y + 1)[1] + 0.2 + (p.x + p.y) * 0.01 : cy;
    m ??= this.add.image(0, 0, t.key); return m.setTexture(t.key).setOrigin(t.ox, t.oy).setScale(0.5).setPosition(x, y - this.lift(p)).setDepth((wall ? -6 : f.layer === 'rug' ? -5 : low) + z);
  }
  /** The table a small thing stands on. One that is in the hand counts where it is held. */
  private tableOf(p: Placed) { if (FURN[p.id].layer !== 'top') return null; const e = this.edit; return under(e && e.index >= 0 ? this.items.filter((_, i) => i !== e.index) : this.items, p); }
  private lift(p: Placed) { const t = this.tableOf(p); return t ? SURFACE[t.id]! * HZ : 0; }
  /** Things on a table stay on it while it is carried. */
  private carryRiders() { const e = this.edit; if (!e || e.index < 0) return; const from = this.items[e.index]; for (const k of riders(this.items, e.index)) { const o = this.items[k], m = this.furn[k]; if (m) this.placeImg(m, { ...o, x: o.x + e.p.x - from.x, y: o.y + e.p.y - from.y }).setDepth(9001 + (o.x + o.y) * 0.01).setAlpha(0.85); const [x, y] = this.cell(o.x + e.p.x - from.x, o.y + e.p.y - from.y); m?.setPosition(x, y - SURFACE[from.id]! * HZ); } }
  private buildRoom() {
    const s = this.g.roomAt(this.spot), n = this.cellsWide, key = `room_${n}_${s.wall}_${s.floor}_${this.editing}`;
    if (key !== this.roomKey) { this.roomKey = key; const W = n * HW * 2 + 60, H = n * HH * 2 + 3 * HZ + 60; if (!this.textures.exists(key)) { const c = canvas(W * 2, H * 2), g = c.getContext('2d')!; g.scale(2, 2); g.translate(W / 2, 3 * HZ + 24); drawRoom(g, n, WALLS[s.wall], FLOORS[s.floor], this.editing); this.textures.addCanvas(key, c); } this.room ??= this.add.image(0, 0, key); this.room.setTexture(key).setOrigin(0.5, (3 * HZ + 24) / H).setScale(0.5).setDepth(-10); this.fit(); }
    this.drawPlaced(); this.drawShrine();
  }
  private drawPlaced() {
    const list = this.items; while (this.furn.length > list.length) this.furn.pop()!.destroy();
    list.forEach((p, i) => { this.furn[i] = this.placeImg(this.furn[i] ?? null, p).setAlpha(this.edit?.index === i ? 0 : 1); }); this.carryRiders();
    const down = list.flatMap((p, i) => { const t = this.edit?.index === i ? null : shadowOf(this.textures, p.id, p.r); return t ? [{ p, t }] : []; }), out = this.zone === 'camp'; while (this.shades.length > down.length) this.shades.pop()!.destroy();
    down.forEach(({ p, t }, i) => { const [x, y] = this.cell(p.x, p.y); (this.shades[i] ??= this.add.image(0, 0, t.key)).setTexture(t.key).setOrigin(t.ox, t.oy).setScale(t.scale).setPosition(x, y).setTint(out ? 0x2f3a1c : 0x43241c).setAlpha(out ? 0.26 : 0.19).setDepth(-4); });
    if (this.built && !this.editing) for (const a of [this.naru, ...this.folk.map((f) => f.p), ...[...this.pets.values()].filter((p) => !p.inBed && !p.held)]) if (!this.ground.free(a.x, a.y)) [a.x, a.y] = this.ground.near(a.x, a.y);
  }
  /** What stands on the lawns at camp: light round the lamps at night, and the open grass while decorating. */
  private drawYard() {
    this.drawPlaced(); const lit: Pt[] = []; this.yardLights = [];
    this.items.forEach((p, i) => { const l = GLOW[p.id]; if (!l || this.edit?.index === i) return; const q = size(p.id, p.r), [x, y] = this.cell(p.x + q.w / 2, p.y + q.d / 2); lit.push([x, y - l[0]]); this.yardLights.push({ x, y: y - l[0] * 0.4, reach: l[1], power: 0.8 }); });
    while (this.yardGlow.length > lit.length) this.yardGlow.pop()!.destroy(); lit.forEach(([x, y], i) => { (this.yardGlow[i] ??= this.add.image(0, 0, 'p_glow').setTint(0xffa850).setBlendMode('SCREEN').setDepth(9001).setScale(1.4)).setPosition(x, y); });
    if (!this.editing) { this.lawn?.destroy(); this.lawn = null; } else if (!this.lawn) { const g = (this.lawn = this.add.graphics().setDepth(-3)).fillStyle(0xffffff, 0.16).lineStyle(1.5, 0xffffff, 0.4), bed = this.g.s.bed?.at ?? undefined; for (let x = 0; x < YARD_N; x++) for (let y = 0; y < YARD_N; y++) if (yardOpen(x, y, bed, this.g.s.lampAt)) { const v = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => new Phaser.Math.Vector2(...this.cell(x + a, y + b))); g.fillPoints(v, true).strokePoints(v, true, true); } }
  }
  /** Is there a place to decorate here? */
  get canEdit() { return this.indoors || (this.zone === 'camp' && this.g.zoneOpen('home')); }
  /** Takes something from stock: indoors to the middle of the room, in the yard to the free grass nearest to what is on screen. */
  take(id: FurnId, s?: Shape) {
    const c = this.cameras.main, yard = this.zone === 'camp', p = yard ? this.g.yardSpot(id, c.worldView.centerX, c.worldView.centerY - (70 * this.dpr()) / c.zoom) : this.g.freeSpot(id, this.spot); if (!p) return false; this.hold(s ? { ...p, s } : p);
    if (yard) { const [x, y] = this.over(p, 0); if (!Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(c.worldView), -90, -120).contains(x, y)) c.pan(x, y + (70 * this.dpr()) / c.zoom, 300, 'Sine.easeInOut', true); } return true;
  }
  /** While something is carried to the edge of the screen, the map moves along under it. */
  private carryOn(dt: number) {
    const p = this.input.activePointer, c = this.cameras.main, d = this.dpr(), m = 56 * d, low = c.height - 200 * d; if (!(this.edit || this.haul) || !this.dragging || !p.isDown || !this.press.moved) return;
    const dx = p.x < m ? -1 : p.x > c.width - m ? 1 : 0, dy = p.y < m ? -1 : p.y > low ? 1 : 0; if (!dx && !dy) return; this.scrollBy((dx * 420 * dt * d) / c.zoom, (dy * 300 * dt * d) / c.zoom); const q = c.getWorldPoint(p.x, p.y); if (this.haul) this.haulTo(q.x, q.y); else this.editTo(q.x, q.y);
  }
  private scrollBy(x: number, y: number) { const c = this.cameras.main; c.setScroll(c.clampX(c.scrollX + x), c.clampY(c.scrollY + y)); }
  startEdit() { if (!this.canEdit || this.locked) return; for (const q of this.benches) q.setVisible(false); if (this.map) this.cameras.main.stopFollow(); this.editing = true; this.placed = null; this.edit = null; this.naru.stop(); for (const o of [this.naru.sprite, ...[...this.pets.values()].map((p) => p.sprite), ...this.folk.map((f) => f.p.sprite)]) o.setAlpha(0.25); this.refresh(); }
  stopEdit() { this.dropEdit(); for (const q of this.benches) q.setVisible(true); this.editing = false; this.placed = null; for (const o of [this.naru.sprite, ...[...this.pets.values()].map((p) => p.sprite), ...this.folk.map((f) => f.p.sprite)]) o.setAlpha(1); if (this.map) this.cameras.main.startFollow(this.naru.sprite, false, 0.09, 0.09, 0, this.eye); this.refresh(); }
  /** Picks up a new thing from stock, or one already in the room (index). */
  hold(p: Placed, index = -1) { this.dropEdit(); this.placed = null; this.edit = { p: { ...p }, index }; sfx.pick(); this.drawEdit(); this.redraw(); this.hud.draw(); }
  private redraw() { if (this.room) this.buildRoom(); else if (this.zone === 'camp') this.drawYard(); }
  private dropEdit() { this.edit = null; if (this.haul) { this.haul = null; this.layCamp(); } this.cursor?.destroy(); this.cursor = null; this.cells?.clear(); }
  /** Where the big bed and the lantern are drawn: in the hand while one is carried, else where the rules have them. */
  private layCamp() {
    const s = this.g.s, h = this.haul; if (!this.bedBack || !s.bed) return; const home = s.bed.at ?? BED_AT, [x, y] = h?.what === 'bed' ? h.at : home, on = !!s.bed.at, d = s.bed.dye, ok = !h || this.haulFits(), tint = (w: Haul['what']) => (h?.what === w && !ok ? 0xff9a90 : 0xffffff);
    this.bedBack.setTexture(`bed_${d}_back`).setPosition(x, y).setDepth(y - 25).setVisible(on).setTint(tint('bed')); this.bedFront!.setTexture(`bed_${d}${s.bed.fire ? '_fire' : ''}_front`).setPosition(x, y).setDepth(y + 25).setVisible(on).setTint(tint('bed'));
    if (!h) this.lampSpot = s.lampAt ?? [home[0] + (this.ground.free(home[0] + 125, home[1] + 12) ? 125 : -125), home[1] + 12];
    const [lx, ly] = h?.what === 'lamp' ? h.at : this.lampSpot; this.lamp!.setPosition(lx, ly).setDepth(ly).setVisible(s.lamp).setTint(tint('lamp')); this.lampGlow!.setPosition(lx + 13, ly - 72).setDepth(9002).setVisible(s.lamp);
    if (h) { const [a, b, rx, ry] = h.what === 'bed' ? [x, y + 8, 200, 112] : [lx, ly - 3, 78, 42]; (this.cells ??= this.add.graphics().setDepth(8999)).clear().setDepth(-2).fillStyle(ok ? 0x9fe070 : 0xff6a5a, 0.5).lineStyle(3, 0xffffff, 0.9).fillEllipse(a, b, rx, ry).strokeEllipse(a, b, rx, ry); } else this.cells?.setDepth(8999);
  }
  private pickCamp(x: number, y: number): Haul['what'] | null {
    if (this.zone !== 'camp' || !this.g.free) return null; const s = this.g.s, [lx, ly] = this.lampSpot, b = s.bed?.at;
    if (s.lamp && Math.abs(x - lx - 8) < 36 && y < ly + 8 && y > ly - 132) return 'lamp'; return b && ((x - b[0]) / 92) ** 2 + ((y - b[1]) / 56) ** 2 < 1 ? 'bed' : null;
  }
  private grabCamp(what: Haul['what'], x: number, y: number) { const at: Pt = what === 'bed' ? [...this.g.s.bed!.at!] : [...this.lampSpot]; this.dropEdit(); this.placed = null; this.haul = { what, at, off: [at[0] - x, at[1] - y] }; sfx.pick(); this.layCamp(); this.hud.draw(); }
  private haulTo(x: number, y: number) { const h = this.haul!; const was = this.haulFits(); h.at = [x + h.off[0], y + h.off[1]]; this.layCamp(); if (was !== this.haulFits()) this.hud.draw(); }
  haulFits() { const h = this.haul; return !!h && (h.what === 'bed' ? this.bedFits(...h.at) : h.at[1] > 130 && [[-14, 0], [14, 0], [0, 0]].every(([a, b]) => this.ground.free(h.at[0] + a, h.at[1] + b))) && this.g.campFits(h.what, h.at, this.lampSpot); }
  haulPlace() {
    const h = this.haul; if (!h) return; if (!this.haulFits() || !this.g.moveCamp(h.what, h.at, this.lampSpot)) { sfx.nope(); this.hud.toast(['วางตรงนี้ไม่ได้ ลองสนามหญ้าโล่ง ๆ', 'It does not fit here. Try open grass']); return; }
    const m = this.pets.get('slime'), slept = h.what === 'bed' && !!m?.inBed; this.dropEdit(); this.lawn?.destroy(); this.lawn = null; sfx.place(); this.refresh(); if (slept) this.tuck(m!, Math.max(20, this.naps.get('slime') ?? 0)); this.stars.explode(12, h.at[0], h.at[1] - 30);
  }
  /** Puts it back where it was. */
  haulBack() { this.dropEdit(); sfx.tap(); this.hud.draw(); }
  editFits() { const e = this.edit; return !!e && this.g.fits(e.p, this.spot, e.index); }
  private get cellsWide() { return this.zone === 'camp' ? YARD_N : this.g.sizeOf(this.spot); }
  editTurn() { const e = this.edit; if (!e) return; e.p = clampTo(turn(e.p), this.cellsWide); sfx.tap(); this.drawEdit(); this.hud.draw(); }
  editPlace() { const e = this.edit; if (!e) return; if (!(e.index < 0 ? this.g.put(e.p, this.spot) : this.g.move(e.index, e.p, this.spot))) { sfx.nope(); this.hud.toast(this.zone === 'camp' ? ['วางตรงนี้ไม่ได้ ลองสนามหญ้าโล่ง ๆ', 'It does not fit here. Try open grass'] : ['ตรงนี้มีของอยู่แล้ว', 'Something is already here']); return; } const i = e.index < 0 ? this.items.length - 1 : e.index; sfx.place(); this.dropEdit(); this.placed = { p: { ...e.p }, t: 1.5 }; this.refresh();
    const m = this.furn[i], y = m.y; this.tweens.add({ targets: m, y: { from: y - 22, to: y }, duration: 340, ease: 'Bounce.easeOut' }); this.stars.explode(12, ...this.over(e.p, 0.5)); this.hud.cozyCheck();
  }
  /** A point over a piece of furniture, for its label. */
  private over(p: Placed, up = 1): Pt { const q = size(p.id, p.r); if (FURN[p.id].layer === 'wall') return p.r % 2 ? iso(p.x + q.w / 2, 0, 2.7) : iso(0, p.x + q.w / 2, 2.7); const [x, y] = this.cell(p.x + q.w / 2, p.y + q.d / 2); return [x, y - (FURN[p.id].layer === 'rug' ? 34 : 92) * up - this.lift(p)]; }
  editStore() { const e = this.edit; if (!e) return; const i = e.index; this.dropEdit(); if (i >= 0) this.g.store(i, this.spot); sfx.pick(); this.refresh(); }
  private drawEdit() {
    const e = this.edit; if (!e) return; const ok = this.editFits(), f = FURN[e.p.id], q = size(e.p.id, e.p.r); this.cursor = this.placeImg(this.cursor, e.p).setDepth(9000).setTint(ok ? 0xffffff : 0xff9a90).setAlpha(0.85); this.cursor.setData('y', this.cursor.y); this.carryRiders();
    const g = (this.cells ??= this.add.graphics().setDepth(8999)); g.clear().fillStyle(ok ? 0x9fe070 : 0xff6a5a, 0.5).lineStyle(3, 0xffffff, 0.9);
    const P = f.layer === 'wall' ? [[e.p.x, 0], [e.p.x + q.w, 0], [e.p.x + q.w, 2.6], [e.p.x, 2.6]].map(([u, v]) => (e.p.r % 2 ? iso(u, 0, v) : iso(0, u, v))) : [this.cell(e.p.x, e.p.y), this.cell(e.p.x + q.w, e.p.y), this.cell(e.p.x + q.w, e.p.y + q.d), this.cell(e.p.x, e.p.y + q.d)];
    const v = P.map(([x, y]) => new Phaser.Math.Vector2(x, y)); g.fillPoints(v, true).strokePoints(v, true, true);
  }
  private editTo(x: number, y: number) { const e = this.edit!, f = FURN[e.p.id], q = size(e.p.id, e.p.r); let p: Placed; if (f.layer === 'wall') { const r = x > 0 ? 1 : 0; p = { ...e.p, r, x: Math.round(Math.abs(x) / HW - q.w / 2), y: 0 }; } else { const [cx, cy] = this.unCell(x, y); p = { ...e.p, x: Math.round(cx - q.w / 2), y: Math.round(cy - q.d / 2) }; } p = clampTo(p, this.cellsWide); if (p.x !== e.p.x || p.y !== e.p.y || p.r !== e.p.r) { e.p = p; this.drawEdit(); this.hud.draw(); } }
  private pickFurn(x: number, y: number) {
    const [cx, cy] = this.unCell(x, y), items = this.items; let best = -1, score = -1e9;
    items.forEach((p, i) => { const f = FURN[p.id], q = size(p.id, p.r); let ok: boolean, k = 0; if (f.layer === 'wall') { const u = Math.abs(x) / HW, v = (u * HH - y) / HZ; ok = x > 0 === (p.r % 2 === 1) && u >= p.x && u <= p.x + q.w && v > 0.8 && v < 2.6; } else { const on = this.tableOf(p), base = on ? SURFACE[on.id]! : 0, tall = base + (f.layer === 'rug' ? 0 : 1); ok = false; for (let z = base; z <= tall; z += 0.25) if (cx + z >= p.x && cx + z <= p.x + q.w && cy + z >= p.y && cy + z <= p.y + q.d) ok = true; k = f.layer === 'rug' ? -100 : p.x + p.y + (on ? 3 : 0); } if (ok && k > score) { score = k; best = i; } }); return best;
  }

  // ---- looks
  private myLook(): Look { return { head: this.g.s.head, worn: this.g.s.worn, dyes: this.g.s.dyes, shine: this.g.wornShine }; }
  private dressUp(first = false) {
    const now = JSON.stringify([this.g.s.head, this.g.s.worn, this.g.s.dyes, this.g.wornShine]); if (now === this.look && !first) return; if (!first) this.naru.dress(this.myLook()); this.look = now;
    const set = this.g.set; this.naru.pace = set === 'fox' ? 1.2 : 1; this.trail.emitting = !!set; if (set) this.trail.setParticleTint(SETS[set].spark);
  }
  /** Simulated visitors. There is no multiplayer: they are here so the place feels lived in. */
  private invite(n: number) {
    for (let i = 0; i < n; i++) { const [x, y] = this.wander(), worn: Worn = {}; const base = pick(['fox', 'slime', 'garden', 'post', 'lotus'] as const), mixed = Math.random() < 0.55; for (const k of SLOTS) { if ((k === 'wings' || k === 'tail' || k === 'hat') && Math.random() < 0.3) continue; const p = mixed ? pick(PIECE_IDS.filter((q) => slotOf(q) === k)) : (`${base}_${k}` as PieceId); worn[k] = p; }
      const dyes = Object.fromEntries(Object.values(worn).filter(() => Math.random() < 0.25).map((p) => [p, pick(['rose', 'cream', 'olive', 'navy'] as const)])); void setOf;
      this.folk.push({ p: new Person(this, this.ground, x, y, { worn, dyes, hair: pick(HAIR), skin: pick(SKIN), eyes: pick(['#b4602a', '#4a7ab0', '#4a8a5a', '#7a5ab0']), style: pick([0, 1, 2] as const) }, 0.37 + Math.random() * 0.03, 120 + Math.random() * 60, 0.55), wait: Math.random() * 3, talk: 2 + Math.random() * 6 }); }
  }
  private wander(): Pt { if (!this.map) { const n = this.cellsWide; return this.ground.near(...iso(0.6 + Math.random() * (n - 1.2), 0.6 + Math.random() * (n - 1.2))); } const w = this.map.walk, x0 = Math.min(...w.map((p) => p[0])), x1 = Math.max(...w.map((p) => p[0])), y0 = Math.min(...w.map((p) => p[1])), y1 = Math.max(...w.map((p) => p[1])); for (let i = 0; i < 30; i++) { const p: Pt = [Phaser.Math.Between(x0, x1), Phaser.Math.Between(y0, y1)]; if (this.ground.free(...p)) return p; } return this.map.naru; }

  /** What shines at night away from camp: Naru's own little light, an evolved slime, the fairy, the stalls of the market. */
  private nightLights(time: number): Light[] {
    const beat = (i: number) => 1 + Math.sin(time / 130 + i * 2.1) * 0.025, m = this.pets.get('slime'), f = this.fairy, at: Light[] = [{ x: this.naru.x, y: this.naru.y - 35, reach: 170, power: 0.45 }];
    if (m && this.g.s.pets.slime.evo) at.push({ x: m.x, y: m.y - 25, reach: 170, power: 0.55 }); if (f) at.push({ x: f.x, y: f.y, reach: 300, power: 0.8 });
    if (this.zone === 'market') for (const [x, y] of [SELL, BUY, STAGE]) at.push({ x, y: y - 40, reach: 260, power: 0.75 });
    return at.map((l, i) => ({ ...l, reach: l.reach * beat(i) }));
  }
  /** Redraws whatever the rules changed. */
  refresh() {
    if (!this.built) return; const s = this.g.s; this.dressUp();
    this.nodes.forEach((n, i) => { const camp = this.zone === 'camp', live = camp ? !s.picked[i] : !n.gone, plant = n.item === 'cotton'; if (plant) n.img.setTexture(live ? 'plant_cotton' : 'plant_picked'); n.img.setVisible(plant || live); n.shade.setVisible(plant || live); n.glow.setVisible(live && (!plant || s.step === 'gather')); });
    if (this.bedBack && s.bed) {
      const [x, y] = s.bed.at ?? BED_AT, on = !!s.bed.at, d = s.bed.dye; this.layCamp(); const [lx, ly] = this.lampSpot;
      (this.ghost.list[1] as Img).setTexture(`bed_${d}_back`); (this.ghost.list[2] as Img).setTexture(`bed_${d}_front`);
      for (const t of this.things) if (t.w === 171) Object.assign(t, { x, y: y + 40, stand: [x, y + 74] }); else if (t.w === 71) Object.assign(t, { x: lx, y: ly + 4 }); // they may have been moved
      if (on && !this.things.some((t) => t.w === 171)) { this.thing({ x, y: y + 40, w: 171, h: 90, on: () => this.g.free, stand: [x, y + 74], go: () => this.hud.openBed() }); }
      if (s.lamp && !this.things.some((t) => t.w === 71)) this.thing({ x: lx, y: ly + 4, w: 71, h: 130, on: () => this.g.free, go: () => { if (!this.g.skip()) return; sfx.fire(); this.hud.toast(this.g.s.night ? ['จุดตะเกียง ข้ามไปหัวค่ำ 19:00', 'Lamp lit. On to the evening, 19:00'] : ['ดับตะเกียง ข้ามไปเช้า 05:30', 'Lamp out. On to the morning, 05:30']); } });
    }
    this.redraw(); if (this.zone === 'camp' && !this.editing && !this.locked) for (const a of [this.naru, ...this.folk.map((f) => f.p), ...[...this.pets.values()].filter((p) => !p.inBed && !p.held)]) if (!('moving' in a ? a.moving : a.busy) && this.g.s.yard.some((p) => this.covers(p, a.x, a.y))) [a.x, a.y] = this.ground.near(a.x, a.y);
    this.gatherDoubles(); this.drawDust();
    for (const [p, a] of this.pets) if (s.pets[p].evo && a.stage === 1 && !this.locked) a.setStage(2);
    if (this.g.free && !this.locked && !this.leaving) this.arrivals();
    this.drawAsks(); this.hud.draw();
  }
  private balloon(w: number, ok: boolean) {
    if (has('ui_bubble')) { const k = `balloon${w}${ok}`; if (!this.textures.exists(k)) { const c = canvas((w + 4) * 3, 156), g = c.getContext('2d')!; g.scale(3, 3); putBalloon(g, 2, 0, w, 42, ok); this.textures.addCanvas(k, c); } return this.add.image(0, 5, k).setOrigin(0.5, 1).setScale(1 / 3); }
    const b = this.add.graphics(); return b.fillStyle(ok ? 0xe4ffc8 : 0xfffdf6, 1).lineStyle(3, ok ? 0x4c8a2c : 0x5a3318, 1).fillRoundedRect(-w / 2, -44, w, 40, 14).strokeRoundedRect(-w / 2, -44, w, 40, 14).fillTriangle(-6, -5, 6, -5, 0, 4);
  }
  /** What a pet is wishing for, floating over its head while its balloon is up. */
  private drawAsks() {
    for (const c of this.asks.values()) c.destroy(); this.asks.clear(); if (!this.g.free || this.editing) return;
    const s = this.g.s, was = this.ready, full = PET_IDS.filter((p) => s.ask[p] && this.g.has(s.ask[p]!.needs)); this.ready = new Set(full); if (was) for (const p of full) if (!was.has(p)) this.balloons.now(p); // everything it wants is in the bag
    this.asked = this.askKey();
    for (const [p] of this.pets) {
      if (!this.shows(p)) continue; if (this.g.sulky(p)) { this.asks.set(p, this.add.container(0, 0, [this.balloon(52, false), this.add.image(0, -24, 'em_sulk').setScale(36 / 128)]).setDepth(9200)); continue; }
      const o = s.ask[p]; if (!o) continue; const ids = Object.keys(o.needs) as ItemId[], ok = this.g.has(o.needs), w = ids.length * 34 + 14, b = this.balloon(w, ok); const c = this.add.container(0, 0, [b, ...ids.map((k, i) => this.icon(k, (i - (ids.length - 1) / 2) * 34, -24, 30))]).setDepth(9200); this.asks.set(p, c);
    }
  }
  /** Now and then a pet shows its wish, or a sulky face when nobody has cared for it in a long time. The very first wish stays up until it is met. */
  private shows(p: PetId) { return !this.g.s.orders || this.balloons.up(p); }
  private askKey() { return [...this.pets.keys()].map((p) => `${p}${this.shows(p)}${this.g.sulky(p)}`).join(); }

  // ---- the first minute, told in small scenes
  enter(step: Step, resumed = false) {
    if (!this.built) return; const slime = this.pets.get('slime'); if (this.zone === 'camp') this.ghost.setVisible(step === 'placeBed'); this.refresh();
    if (this.zone !== 'camp' || !slime) return;
    if (step === 'craftBed' || step === 'craftHood' || step === 'flame') this.time.delayedCall(resumed ? 300 : step === 'flame' ? 1300 : 450, () => this.hud.openCraft());
    if (step === 'placeBed') { this.cameras.main.stopFollow(); this.cameras.main.pan(BED_AT[0], BED_AT[1] + 90, resumed ? 1 : 500, 'Sine.easeInOut'); }
    if (step === 'gift') { if (resumed) this.dropGift('slime'); else this.sleepScene(slime); }
    if (step === 'pet') { if (resumed) this.come(slime); else this.wearScene(slime); }
    if (step === 'evolve') this.time.delayedCall(resumed ? 300 : 500, () => this.evolveScene('slime'));
    if (step === 'meet') this.hud.say(['ง่วงจัง แต่พื้นแข็งไปหมดเลย', 'So sleepy, but the ground is so hard'], 'slime', true);
    if (step === 'free' && !resumed) this.time.delayedCall(1500, () => this.hud.welcome());
  }
  private sleepScene(m: PetActor) {
    const [x, y] = this.g.s.bed!.at!, beds = [this.bedBack!, this.bedFront!]; this.locked = true; for (const b of beds) b.setScale(BED() * 0.3);
    this.tweens.add({ targets: beds, scale: BED(), duration: 380, ease: 'Back.easeOut' }); this.stars.explode(16, x, y); sfx.made(); this.close(x, y - 20);
    const [nx, ny] = this.ground.near(x - 105, y + 85); this.naru.walkTo(nx, ny, 6, () => this.naru.lookAt(x));
    m.goTo(x, y + 30, () => {
      m.inBed = true; m.mood = 'happy'; this.hud.say(['นุ่มมาก!', 'So soft!'], 'slime'); sfx.squish(); this.tweens.add({ targets: beds, scaleY: BED() * 0.88, yoyo: true, duration: 120 }); this.love(m, 4);
      this.time.delayedCall(950, () => { m.mood = 'sleep'; this.zz.setPosition(x + 30, y - 40); this.zz.emitting = true; });
      this.time.delayedCall(2500, () => { this.hud.say(['ใยไฟนี้ให้นะ', 'Ember fiber, for you'], 'slime'); m.mood = 'happy'; this.zz.emitting = false; this.dropGift('slime'); this.locked = false; this.open(); });
    }, 40);
  }
  private dropGift(p: PetId) {
    const m = this.pets.get(p); if (this.gift || !m) return; const b = this.g.s.bed?.at, first = this.g.s.step === 'gift';
    const [x, y] = first && b ? this.ground.near(b[0] - 30, b[1] + 78) : this.ground.near(m.x - 50, m.y + 12);
    if (first && b && !m.inBed && !m.busy) { m.x = b[0]; m.y = b[1] + 30; m.inBed = true; m.mood = 'happy'; }
    const img = this.icon(PETS[p].gift, m.x, m.y - 30, 25).setDepth(y + 30), s = img.scale; img.setScale(s * 0.3); this.gift = { img, pet: p, glow: this.aura(x, y - 4) }; this.tweens.add({ targets: img, x, scale: s, duration: 480 }); this.tweens.add({ targets: img, y: y - 14, duration: 480, ease: 'Bounce.easeOut' }); sfx.pick();
  }
  private wearScene(m: PetActor) { const n = this.naru; this.locked = true; n.stop(); this.close(n.x, n.y - 50, 1.5); this.time.delayedCall(420, () => { this.stars.explode(26, n.x, n.y - 70); sfx.made(); }); this.time.delayedCall(900, () => this.come(m, () => { this.locked = false; this.hud.say(['เหมือนหนูเลย!', 'You look like me!'], 'slime'); this.love(m, 3); this.open(); })); }
  private come(m: PetActor, then?: () => void) {
    const side = m.x > this.naru.x ? 1 : -1, beside = (k: number) => this.ground.near(...this.offPlots(this.naru.x + k * (50 + m.half), this.naru.y + 12)); let [x, y] = beside(side); if (Math.hypot(x - this.naru.x, y - this.naru.y) < 45) [x, y] = beside(-side);
    if (this.g.free && Math.hypot(m.x - x, m.y - y) < 24) return; this.zz.emitting = false; m.mood = 'happy'; this.lead(m, x, y, then); }
  /** Sends a pet the way feet would go, so it uses the bridge too. */
  private lead(m: PetActor, x: number, y: number, then?: () => void) { const via = this.zone === 'farm' ? around(this.beds, [m.x, m.y], [x, y]) : this.ground.route(m.x, m.y, x, y), next = () => { const p = via.shift()!; m.goTo(p[0], p[1], via.length ? next : then); }; next(); }
  evolveScene(p: PetId) {
    const m = this.pets.get(p); if (!m) { this.g.evolve(p); this.hud.evolved(p); return; }
    this.locked = true; this.hud.hush(); this.naru.stop(); this.naru.lookAt(m.x); this.close(m.x, m.y - 40, 1.65); sfx.charge(); m.goTo(m.x, m.y);
    const glow = this.add.image(m.x, m.y - 36, 'p_glow').setTint(0xffa040).setBlendMode('ADD').setDepth(m.y - 0.5).setScale(0.4); this.tweens.add({ targets: glow, scale: 3.4, duration: 1700, ease: 'Cubic.easeIn' }); this.tweens.add({ targets: m, puff: 1.16, yoyo: true, repeat: 5, duration: 140 });
    this.time.addEvent({ delay: 110, repeat: 14, callback: () => this.stars.explode(2, m.x + Phaser.Math.Between(-50, 50), m.y - Phaser.Math.Between(0, 80)) }); this.time.delayedCall(1100, () => m.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL));
    this.time.delayedCall(1700, () => { this.cameras.main.flash(420, 255, 244, 214); sfx.evo(); m.setStage(2); m.mood = 'open'; m.puff = 0.5; this.tweens.add({ targets: m, puff: 1, duration: 620, ease: 'Back.easeOut' }); this.time.delayedCall(260, () => m.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY)); this.stars.explode(46, m.x, m.y - 40); this.tweens.add({ targets: glow, alpha: 0, scale: 5, duration: 700, onComplete: () => glow.destroy() }); this.hud.banner([`${tr(PETS[p].evoName)}!`, `${tr(PETS[p].evoName)}!`], p === 'slime' ? ['ปลดล็อกเทคนิคไฟ คราฟต์ของใหม่ได้แล้ว', 'Fire crafting unlocked'] : ['ปลดล็อกชุดและของแต่งบ้านใหม่', 'New costume and furniture unlocked']); });
    this.time.delayedCall(2600, () => { m.mood = 'happy'; this.hud.say(p === 'slime' ? ['หนูพ่นไฟได้แล้ว!', 'I can breathe fire!'] : ['ขอบคุณนะ!', 'Thank you!'], p); }); this.time.delayedCall(3300, () => { this.locked = false; this.open(); this.g.evolve(p); if (p !== 'slime') this.hud.evolved(p); });
  }
  /** A little cheer where it matters after something was made. */
  cheer(where: 'naru' | 'bed') { const b = this.g.s.bed?.at; if (where === 'naru' || !b || this.zone !== 'camp') { this.naru.pop(); this.stars.explode(24, this.naru.x, this.naru.y - 60); } else this.stars.explode(24, b[0], b[1] - 20); }
  private love(m: PetActor, n: number) { this.hearts.explode(n, m.x, m.y - m.h * 0.8); sfx.love(); }

  // ---- the doubles of the fairies
  /** Which double is seen in this zone while it visits: farm hands on the farm, cleaners at home, gatherers at camp and on the farm. */
  private works(job: Job | null | undefined) { return job === 'farm' ? this.zone === 'farm' : job === 'clean' ? this.zone === 'home' : job === 'gather' ? this.zone === 'camp' || this.zone === 'farm' : false; }
  private gatherDoubles() {
    for (const k of SPOT_IDS) { const on = this.g.s.visit.who === k && this.works(this.g.s.doubles[k]?.job) && !this.editing, a = this.doubles.get(k); if (on && !a) this.doubles.set(k, new Double(this, k, ...this.roam(), () => this.roam())); else if (!on && a) { a.destroy(); this.doubles.delete(k); this.jobs.delete(k); } }
  }
  /** Somewhere to float to while there is nothing to do: near Naru more often than not, so the player sees it. */
  private roam(): Pt { if (this.map && Math.random() < 0.6) return this.ground.near(this.naru.x + Phaser.Math.Between(-230, 230), this.naru.y + Phaser.Math.Between(-90, 90)); return this.wander(); }
  /** Once a second: whoever is rested starts on the next piece of work. In sight it flies there first; elsewhere it is simply done. An open sheet waits, so no button moves under the finger. */
  private helpers() {
    const g = this.g; if (!g.free || this.locked || this.editing || (this.hud.modal && this.hud.modal.id !== 'mini')) return; g.settle(); this.greet();
    for (const k of SPOT_IDS) {
      if (this.jobs.has(k) || !g.due(k)) continue; const job = g.s.doubles[k]!.job!, key = (t: Task) => JSON.stringify(t), busy = new Set([...this.jobs.values()].map(key)), t = g.task(job, (q) => busy.has(key(q))); if (!t) continue;
      const a = this.doubles.get(k); if (!a || this.hud.modal) { g.work(k, t); continue; }
      const node = t.do === 'gather' ? this.nodes.find((n, i) => n.item === t.item && this.live(n, i)) : undefined, [x, y]: Pt = t.do === 'gather' ? (node ? [node.x, node.y + 6] : this.wander()) : t.do === 'sweep' ? this.dustAt(t.id) : [PLOT_AT(t.i)[0], PLOT_AT(t.i)[1] + 24];
      this.jobs.set(k, t); a.goTo(x, y, () => { this.jobs.delete(k); const r = g.work(k, t); if (!r) return; a.twirl(); if (node && this.live(node, this.nodes.indexOf(node))) this.empty(node); this.show(r, x, y, t.do === 'water'); });
    }
  }
  /** Tells the player when a double comes to help and when it goes back. During a mini-game it stays quiet. */
  private greet() {
    const who = this.g.s.visit.who, a = who && this.doubles.get(who), at: Pt | null = a ? [a.x, a.y - 62] : null, { came, left } = this.g.visits(); if (!came && !left) return; this.gatherDoubles();
    if (left && at) this.stars.explode(16, ...at); const d = came && this.doubles.get(came); if (d) { this.stars.explode(16, d.x, d.y - 62); d.twirl(); } if (this.hud.modal) return;
    if (came) { const j = JOBS[this.g.s.doubles[came]!.job!].name; sfx.love(); this.hud.toast([`${FAIRIES[came].name[0]}แวะมาช่วย${j[0]}`, `The ${FAIRIES[came].name[1]} came to help: ${j[1].toLowerCase()}`]); }
    else if (left) this.hud.toast([`${FAIRIES[left].name[0]}กลับไปพักแล้ว ไว้มาใหม่นะ`, `The ${FAIRIES[left].name[1]} went home to rest. See you soon`]);
  }
  private live(n: Node, i: number) { return this.zone === 'camp' ? !this.g.s.picked[i] : !n.gone; }
  /** A plant or branch that a double has just taken. It grows back as usual. */
  private empty(n: Node) { n.gone = true; n.grow = this.zone === 'camp' ? 9 : 18; if (this.zone === 'camp') this.g.s.picked[this.nodes.indexOf(n)] = true; this.refresh(); }
  /** What a piece of work brought, rising from the spot. */
  private show(r: Done, x: number, y: number, water = false) {
    this.stars.explode(6, x, y - 20); const ids = [...(r.item ? [r.item as string] : []), ...(r.coins ? ['coin'] : []), ...(water ? ['can'] : [])];
    ids.forEach((id, i) => { const m = this.icon(id, x + (i - (ids.length - 1) / 2) * 34, y - 40, 32).setDepth(9300); this.tweens.add({ targets: m, y: y - 96, alpha: { from: 1, to: 0 }, duration: 1300, ease: 'Sine.easeOut', onComplete: () => m.destroy() }); });
  }
  private dustAt(id: number): Pt { const d = this.dust.get(id); return d ? [d.x, d.y] : [this.naru.x, this.naru.y]; }
  /** Dust on the floor at home, moved aside when furniture stands on it. */
  private drawDust() {
    if (this.zone !== 'home') return; const list = this.g.s.dust.list, n = this.g.roomSize; for (const [id, d] of this.dust) if (!list.some((q) => q.id === id)) { d.img.destroy(); this.dust.delete(id); }
    for (const q of list) { const [x, y] = this.ground.near(...iso(q.x * n, q.y * n)); let d = this.dust.get(q.id); if (!d) { this.dust.set(q.id, (d = { x, y, img: this.add.image(x, y, 'dust').setOrigin(0.5, 0.8).setScale(0.36) })); } d.x = x; d.y = y; d.img.setPosition(x, y).setDepth(y - 1).setAlpha(this.editing ? 0.25 : 1); }
  }
  private goDust(id: number) { const [x, y] = this.dustAt(id); sfx.tap(); this.naru.walkTo(...this.ground.near(x + (this.naru.x < x ? -26 : 26), y + 6), 14, () => { this.naru.lookAt(x); this.takeDust(id); }); }
  private takeDust(id: number) { const [x, y] = this.dustAt(id), r = this.g.sweep(id); if (!r) return; this.naru.pop(); sfx.coin(); this.show(r, x, y); if (r.item) this.hud.toast([`เจอ${tr(ITEMS[r.item].name)}ใต้ฝุ่น!`, `${tr(ITEMS[r.item].name)} under the dust!`]); }
  /** The fairy shares itself: light gathers, then a second, paler spirit flies out of it and round Naru. */
  splitScene(k: SpotId, then: () => void) {
    const f = this.fairy; if (!f || this.zone !== k) { then(); return; } this.locked = true; this.naru.stop(); this.naru.lookAt(f.x); f.greet(this.naru.x); sfx.charge(); const x = f.x, y = f.y;
    const glow = this.add.image(x, y - 90, 'p_glow').setTint(0xfff0b0).setBlendMode('ADD').setDepth(y + 2).setScale(0.4); this.tweens.add({ targets: glow, scale: 4, duration: 1500, ease: 'Cubic.easeIn' }); this.time.addEvent({ delay: 110, repeat: 12, callback: () => this.stars.explode(2, x + Phaser.Math.Between(-60, 60), y - Phaser.Math.Between(40, 140)) });
    this.time.delayedCall(1500, () => {
      this.cameras.main.flash(380, 255, 248, 220); sfx.evo(); this.stars.explode(40, x, y - 90); this.tweens.add({ targets: glow, alpha: 0, duration: 600, onComplete: () => glow.destroy() });
      const d = new Double(this, k, x, y, () => [this.naru.x, this.naru.y]); this.doubles.set(k, d); const n = this.naru, side = n.x < x ? 1 : -1; d.goTo(n.x + side * 60, n.y + 4, () => { d.twirl(); n.pop(); this.hearts.explode(8, n.x, n.y - 90); sfx.love(); });
    });
    this.time.delayedCall(3600, () => { this.locked = false; this.doubles.get(k)?.destroy(); this.doubles.delete(k); then(); });
  }

  // ---- using things
  private usePlot(i: number) {
    const g = this.g, p = g.s.plots[i], [x, y] = PLOT_AT(i);
    if (i >= g.plotCount) { this.hud.toast([`ส่งออเดอร์ให้ครบ ${i < 9 ? 5 : 9} ครั้งเพื่อเปิดแปลงนี้`, `Deliver ${i < 9 ? 5 : 9} orders to open this plot`]); sfx.nope(); return; }
    if (!p) { if (g.plant(i, this.seed)) { sfx.plant(); this.naru.pop(); this.stars.explode(5, x, y); } else { sfx.nope(); this.hud.toast(['เหรียญไม่พอซื้อเมล็ด', 'Not enough coins for this seed']); } }
    else if (g.ripe(i)) { const got = g.harvest(i); if (got) { sfx.pick(); this.naru.pop(); this.stars.explode(9, x, y - 20); const q = this.screen(x, y - 40); this.hud.fly(got.item, got.n, q.x, q.y); } }
    else if (g.water(i)) { sfx.water(); this.naru.pop(); this.hearts.explode(1, x, y - 30); } else this.hud.toast([`อีก ${this.hud.time(p.ripe - g.now())} จะโต`, `Ready in ${this.hud.time(p.ripe - g.now())}`]);
  }
  /** Harvest, plant and water everything, one plot after another. */
  chore() {
    const g = this.g, job = (i: number): 'harvest' | 'plant' | 'water' | null => { const p = g.s.plots[i]; return !p ? (g.s.coins >= CROPS[this.seed].price ? 'plant' : null) : g.ripe(i) ? 'harvest' : p.wet ? null : 'water'; };
    const next = () => { const list = Array.from({ length: g.plotCount }, (_, i) => i).filter((i) => job(i)); if (!list.length || this.zone !== 'farm') { this.chores = []; return; } const i = list.sort((a, b) => Math.hypot(PLOT_AT(a)[0] - this.naru.x, PLOT_AT(a)[1] - this.naru.y) - Math.hypot(PLOT_AT(b)[0] - this.naru.x, PLOT_AT(b)[1] - this.naru.y))[0]; this.chores = [{ i, do: job(i)! }]; const [x, y] = PLOT_AT(i); this.naru.walkTo(x, y + 30, 46, () => { if (job(i)) this.usePlot(i); this.time.delayedCall(130, () => { if (this.chores.length) next(); }); }); };
    if (!Array.from({ length: g.plotCount }, (_, i) => job(i)).some(Boolean)) this.hud.toast(['ทุกแปลงเรียบร้อยแล้ว รอโตได้เลย', 'All done. Now they just need time']); next();
  }
  private goNode(n: Node) {
    sfx.tap(); this.hud.hush(); if (this.g.s.step === 'meet') this.g.meet();
    this.naru.walkTo(n.x + (this.naru.x < n.x ? -34 : 34), n.y + 8, 14, () => { this.naru.lookAt(n.x); this.takeNode(n); });
  }
  private takeNode(n: Node) {
    if (!(this.zone === 'camp' ? this.g.gather(this.nodes.indexOf(n), n.item, n.n) : !n.gone && this.g.forage(n.item, n.n))) return; this.naru.pop(); n.grow = this.zone === 'camp' ? 9 : this.fairy ? 45 : 18; n.gone = true; this.refresh(); sfx.pick(); this.stars.explode(9, n.x, n.y - 40); this.tweens.add({ targets: n.img, angle: { from: -9, to: 0 }, duration: 320, ease: 'Bounce.easeOut' }); const p = this.screen(n.x, n.y - 50); this.hud.fly(n.item, n.n + this.g.extra, p.x, p.y);
  }
  /** Whatever lies on the ground is picked up by walking into it. Only while walking: standing on a spot where something grows back must not harvest it over and over. */
  private touch() {
    const { x, y } = this.naru, hit = (tx: number, ty: number, w: number, h: number) => Math.abs(tx - x) < w && Math.abs(ty - y) < h;
    if (this.g.free || this.g.s.step === 'gather') for (const [i, n] of this.nodes.entries()) if (this.live(n, i) && hit(n.x, n.y, n.item === 'cotton' ? 44 : 32, 24)) this.takeNode(n);
    const f = this.gift; if (f && hit(f.glow.x, f.glow.y + 4, 32, 24)) this.takeGift(f);
    if (this.g.free) for (const [id, d] of [...this.dust]) if (hit(d.x, d.y, 26, 18)) this.takeDust(id);
  }
  private goGift() { const f = this.gift; if (!f) return; const g = f.img; sfx.tap(); this.naru.walkTo(...this.ground.near(g.x + (this.naru.x < g.x ? -30 : 30), g.y + 18), 14, () => { this.takeGift(f); }); }
  private takeGift(f: NonNullable<World['gift']>) { if (this.gift !== f) return; const g = f.img, p = this.screen(g.x, g.y); this.gift = null; const item = this.g.takeGift(f.pet); if (!item) { this.gift = f; return; } this.giftWait = 16; this.tweens.killTweensOf(g); g.destroy(); f.glow.destroy(); sfx.pick(); this.naru.pop(); this.hud.fly(item, 1, p.x, p.y); }
  /** Walks to a pet, then hands over its order or lets it evolve. A pet that is somewhere else is met where it strolls. */
  run(e: { do: 'give' | 'evolve'; pet: PetId }) {
    const m = this.pets.get(e.pet); if (!m) { this.errand = e; this.travel(this.yardOf(e.pet)); return; } if (this.locked) return;
    m.stop(); m.rest = 12; this.chores = []; this.hud.hush(); const side = this.naru.x < m.x ? -1 : 1;
    this.naru.walkTo(...this.ground.near(m.x + side * (30 + m.half * 0.8), m.y + 10), 16, () => { m.rest = 1.5; this.naru.lookAt(m.x); if (e.do === 'evolve') { this.evolveScene(e.pet); return; } if (this.hud.hand(e.pet)) { this.naru.pop(); this.love(m, 9); m.mood = 'happy'; this.stars.explode(16, m.x, m.y - m.h * 0.6); this.tweens.add({ targets: m, puff: 1.16, yoyo: true, duration: 150, repeat: 2 }); } });
  }
  /** The balloon over a pet: hand over what it wants, or see how to get it. */
  private goAsk(p: PetId) { if (this.g.sulky(p)) return this.goPet(this.pets.get(p)!); sfx.tap(); if (this.g.has(this.g.s.ask[p]!.needs)) this.run({ do: 'give', pet: p }); else this.hud.openPet(p); }
  /** Pets come when called where they live: at camp, on the farm and at home. */
  get canCall() { return this.g.free && (!!this.yard || this.zone === 'home') && !this.editing; }
  /** Calls a pet over. One that strolls in the other place comes in by the signpost, and then stays near for a while. */
  call(p: PetId) {
    if (!this.canCall || this.locked || this.leaving || !this.g.petHere(p)) return; if (this.yard) this.strolls.settle(p, this.yard);
    let m = this.pets.get(p); if (!m) { const [x, y] = this.ground.near(...this.map!.sign); m = new PetActor(this, p, x, y, this.g.s.pets[p].evo); this.pets.set(p, m); this.stars.explode(6, x, y - 20); this.drawAsks(); }
    const q = m; q.stop(); q.stay = false; q.rest = 0; q.mood = 'happy'; sfx.squish(); this.hud.toast([`${tr(PETS[p].name)} กำลังมาหา`, `${tr(PETS[p].name)} is on its way`]);
    const here = () => { q.rest = 12; q.face(this.naru.x); this.love(q, 5); }; this.come(q, here); if (!q.busy) here(); this.hud.draw();
  }
  follows(p: PetId) { return this.g.s.pal === p && !this.pets.get(p)?.stay; }
  setFollow(p: PetId, on: boolean) { const m = this.pets.get(p); if (on) { if (m) m.stay = false; if (this.g.choosePal(p) && this.yard) this.hud.toast([`${tr(PETS[p].name)} จะไปด้วยตอนออกไปตลาดหรือสำรวจ`, `${tr(PETS[p].name)} will come along to the market and on trips`]); } else if (m) { m.stop(); m.stay = true; this.hud.draw(); } }
  private goPet(m: PetActor) {
    const side = this.naru.x < m.x ? -1 : 1, step = this.g.s.step; sfx.tap(); if (this.g.free) { m.stop(); m.rest = 8; }
    this.naru.walkTo(...this.ground.near(m.x + side * (30 + m.half * 0.8), m.y + 10), 16, () => {
      this.naru.lookAt(m.x); m.face(this.naru.x);
      if (step === 'meet') { this.hud.say(['ถ้ามีเบาะนุ่ม ๆ ก็คงดี', 'A soft bed would be nice'], 'slime'); sfx.squish(); this.tweens.add({ targets: m, puff: 1.12, yoyo: true, duration: 140 }); this.g.meet(); return; }
      if (this.gift && step === 'gift') return this.goGift(); if (this.heartWait > 0) return;
      this.heartWait = 0.7; const sulky = this.g.free && this.g.care(m.id); this.love(m, sulky ? 12 : 5); m.mood = 'happy'; if (sulky) { this.drawAsks(); this.hud.toast([`${tr(PETS[m.id].name)} หายงอนแล้ว!`, `${tr(PETS[m.id].name)} is happy again!`]); } this.tweens.add({ targets: m, puff: 1.1, yoyo: true, duration: 150, repeat: 1 }); this.g.pet();
      if (this.g.free) this.time.delayedCall(420, () => { m.rest = 2; this.hud.openPet(m.id); });
    });
  }
  private goFolk(f: World['folk'][number]) { sfx.tap(); f.p.stop(); f.wait = 4; const side = this.naru.x < f.p.x ? -1 : 1; this.naru.walkTo(...this.ground.near(f.p.x + side * 62, f.p.y + 4), 18, () => { this.naru.lookAt(f.p.x); f.p.lookAt(this.naru.x); this.emote(pick(EMOJI)); }); }
  /** Naru says it with an emoji; whoever is close answers with one of their own. */
  emote(e: string) {
    this.naru.emote(e); this.naru.pop(); sfx.squish(); const near = this.folk.filter((f) => Math.hypot(f.p.x - this.naru.x, f.p.y - this.naru.y) < 330);
    near.forEach((f, i) => { f.p.stop(); f.wait = 2.6; f.p.lookAt(this.naru.x); this.time.delayedCall(450 + i * 240 + Math.random() * 300, () => { f.p.emote(pick(REPLIES)); f.p.pop(); f.talk = 5 + Math.random() * 6; }); });
    for (const m of this.pets.values()) if (Math.hypot(m.x - this.naru.x, m.y - this.naru.y) < 260) this.time.delayedCall(300, () => { this.hearts.explode(2, m.x, m.y - m.h * 0.8); this.tweens.add({ targets: m, puff: 1.1, yoyo: true, duration: 150 }); });
  }
  private showOff() {
    const r = this.g.show(); if (!r) { this.hud.toast(['ใส่ชุดสักชิ้นก่อนขึ้นเวที', 'Wear something first']); return; }
    this.locked = true; this.naru.stop(); this.close(STAGE[0], STAGE[1] - 40, 1.25); this.naru.pop(); sfx.reveal(); this.stars.explode(36, this.naru.x, this.naru.y - 70);
    this.folk.forEach((f, i) => { const a = (i / this.folk.length) * Math.PI * 2; f.wait = 6; f.p.walkTo(...this.ground.near(STAGE[0] + Math.cos(a) * 190, STAGE[1] + 20 + Math.sin(a) * 100), 10, () => f.p.lookAt(STAGE[0])); this.time.delayedCall(1300 + i * 170, () => { f.p.emote(pick(['😍', '👏', '✨', '🎉', '🥰', '❤️'])); this.hearts.explode(3, f.p.x, f.p.y - 90); sfx.hit(i, true); }); });
    this.time.delayedCall(3000, () => { this.locked = false; this.open(); if (r.coins) sfx.coin(); this.hud.banner([`ได้ ${r.likes} ใจ`, `${r.likes} hearts`], r.coins ? [`รางวัลเวที ${r.coins} เหรียญ`, `${r.coins} coins from the stage`] : ['โชว์ได้เรื่อย ๆ รางวัลเหรียญรอบใหม่ทุก 1 นาที', 'Come back in a minute for more coins']); });
  }

  // ---- weather
  private setWeather(w: Weather) {
    const first = !this.weather, m = this.map!; this.weather = w; for (const o of this.sky) o.destroy(); this.sky = []; this.fog = null; const keep = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.sky.push(o); return o; }, area = (x: number, y: number, W: number, H: number) => ({ type: 'random' as const, source: new Phaser.Geom.Rectangle(x, y, W, H) as unknown as Phaser.Types.GameObjects.Particles.RandomZoneSource });
    if (this.zone === 'cave') { this.hud.draw(); return; } // no weather under ground
    if (w === 'rain') { keep(this.add.rectangle(0, -PAST, m.w, m.h + PAST * 2, 0x2f4f86, 0.17).setOrigin(0).setDepth(8950)); keep(this.add.particles(0, 0, 'drop', { lifespan: 620, frequency: 16, quantity: 4, speedY: 760, speedX: -90, angle: 0, rotate: 7, alpha: { start: 0.85, end: 0.2 }, scale: 0.8, emitZone: area(0, -260, m.w + 120, m.h) }).setDepth(8960)); }
    if (w === 'wind') keep(this.add.particles(0, 0, 'leaf', { lifespan: 4200, frequency: 150, speedX: { min: 260, max: 430 }, speedY: { min: -20, max: 60 }, rotate: { start: 0, end: 720 }, scale: { min: 0.5, max: 0.95 }, alpha: { start: 1, end: 0.6 }, emitZone: area(-200, 0, m.w * 0.8, m.h) }).setDepth(8960));
    if (w === 'mist') { const fog = (this.fog = keep(this.add.container(0, 0).setDepth(8955))); fog.add(this.add.rectangle(0, -PAST, m.w, m.h + PAST * 2, 0xe6eef6, 0.13).setOrigin(0)); const cloud = this.textures.exists('mist'); for (let i = 0; i < 9; i++) { const f = cloud ? this.add.image((i / 8) * m.w, Phaser.Math.Between(60, m.h - 40), 'mist').setScale(1.9, 1.5).setAlpha(0.42).setFlipX(i % 2 > 0) : this.add.image((i / 8) * m.w, Phaser.Math.Between(60, m.h - 40), 'p_glow').setTint(0xf4f8ff).setScale(7, 2.6).setAlpha(0.35); fog.add(f); this.tweens.add({ targets: f, x: f.x + 190, alpha: 0.18, yoyo: true, repeat: -1, duration: 5200 + i * 500, ease: 'Sine.easeInOut' }); } }
    if (!first) this.hud.toast([`อากาศเปลี่ยน: ${tr(WEATHER[w])}`, `The weather turns: ${tr(WEATHER[w])}`]); this.hud.draw();
  }

  // ---- input
  private at(p: Phaser.Input.Pointer) { return this.cameras.main.getWorldPoint(p.x, p.y); }
  private tap(p: Phaser.Input.Pointer) {
    if (this.locked || this.hud.modal) return; const { x, y } = this.at(p), s = this.g.s; this.chores = [];
    this.press = { x: p.x, y: p.y, fresh: false, moved: false };
    if (this.editing) {
      if (this.haul) { const h = this.haul; if (this.pickHaul(x, y)) h.off = [h.at[0] - x, h.at[1] - y]; else { h.off = [0, 0]; this.haulTo(x, y); } this.dragging = true; return; } if (this.edit) { this.dragging = true; this.editTo(x, y); return; }
      const what = this.pickCamp(x, y), i = what === 'lamp' ? -1 : this.pickFurn(x, y); if (i >= 0) this.hold(this.items[i], i); else if (what) this.grabCamp(what, x, y); else return; this.dragging = this.press.fresh = true; return;
    }
    if (s.step === 'placeBed') return this.placeBed(x, y);
    const hit = this.hit(x, y, p); if (hit) return hit(); this.admire(x, y); this.dragging = true; this.walk(x, y, true);
  }
  private pickHaul(x: number, y: number) { const h = this.haul!, [a, b] = h.at; return h.what === 'bed' ? ((x - a) / 92) ** 2 + ((y - b) / 56) ** 2 < 1 : Math.abs(x - a - 8) < 36 && y < b + 8 && y > b - 132; }
  /** What a tap at this point would do, apart from walking there. The pointer turns into a hand over it. */
  private hit(x: number, y: number, p: Phaser.Input.Pointer): (() => void) | null {
    const s = this.g.s; if (this.gift && Math.hypot(x - this.gift.img.x, y - this.gift.img.y) < 50) return () => this.goGift();
    for (const [q, c] of this.asks) if (Math.abs(x - c.x) < 44 * c.scale && y > c.y - 48 * c.scale && y < c.y + 4) return () => this.goAsk(q);
    const pet = [...this.pets.values()].sort((a, b) => b.y - a.y).find((m) => Math.abs(x - m.x) < Math.max(38, m.half * 0.85) && y < m.y + 14 && y > m.y - m.h - 10); if (pet) return () => { if (this.g.free) this.grab = { m: pet, x: p.x, y: p.y }; else this.goPet(pet); };
    if (this.fairy?.hit(x, y)) return () => this.goFairy(); if (this.altar?.on?.() && this.shrine?.hit(x, y)) return () => this.goThing(this.altar!);
    if (this.g.free) { for (const [k, d] of this.doubles) if (d.hit(x, y)) return () => { sfx.tap(); d.twirl(); this.hud.openDouble(k); }; for (const [id, d] of this.dust) if (Math.abs(x - d.x) < 26 && Math.abs(y - d.y + 6) < 20) return () => this.goDust(id); }
    const f = this.folk.find((q) => Math.abs(x - q.p.x) < 36 && y < q.p.y + 10 && y > q.p.y - q.p.h); if (f) return () => this.goFolk(f);
    const n = this.nodes.find((q, k) => (this.zone === 'camp' ? !s.picked[k] : !q.gone) && Math.abs(x - q.x) < 48 && y < q.y + 30 && y > q.y - 90); if (n && (s.step === 'meet' || s.step === 'gather' || this.g.free)) return () => this.goNode(n);
    const t = this.things.find((q) => (q.on?.() ?? true) && Math.abs(x - q.x) < q.w / 2 && y < q.y + 14 && y > q.y - q.h); return t ? () => this.goThing(t) : null;
  }
  /** Walks up to the fairy of this spot, which then offers its mini-game. */
  goFairy() { const f = this.fairy, k = this.zone; if (!f || !isSpot(k) || this.locked) return; sfx.tap(); this.hud.hush(); this.naru.walkTo(...this.ground.near(...this.map!.meet!), 14, () => { this.naru.lookAt(f.x); f.greet(this.naru.x); sfx.squish(); this.hud.openSpot(k); }); }
  private goThing(t: Thing) { sfx.tap(); this.hud.hush(); const [x, y] = t.stand ?? [t.x + (this.naru.x < t.x ? -50 : 50), t.y + 14]; this.naru.walkTo(...this.ground.near(x, y), t.reach ?? 14, () => { this.naru.lookAt(t.x); t.go(); }); }
  private drag(p: Phaser.Input.Pointer) {
    const { x, y } = this.at(p); if (Math.hypot(p.x - this.press.x, p.y - this.press.y) > 9 * this.dpr()) this.press.moved = true;
    if (this.grab && p.isDown) { const m = this.grab.m; if (!m.held && this.press.moved && !this.hud.modal && !this.locked) { m.held = true; m.stop(); m.inBed = false; m.mood = 'happy'; this.naru.stop(); sfx.pick(); } if (m.held) { m.x = x; m.y = y + 34 + m.h / 2; } return; }
    if (this.editing && !this.edit && !this.haul && this.map && p.isDown) { const c = this.cameras.main; this.scrollBy((p.prevPosition.x - p.position.x) / c.zoom, (p.prevPosition.y - p.position.y) / c.zoom); return; }
    if (this.editing) { if (this.dragging && p.isDown && (!this.press.fresh || this.press.moved)) { if (this.haul) this.haulTo(x, y); else if (this.edit) this.editTo(x, y); } }
    else if (this.g.s.step === 'placeBed' && this.zone === 'camp') { if (!this.locked) this.ghost.setPosition(x, y).setAlpha(this.bedFits(x, y) ? 0.85 : 0.35); }
    else if (this.dragging && p.isDown && !this.locked && !this.hud.modal) this.walk(x, y, false);
  }
  /** Letting go: a carried pet is set down, a dragged piece of furniture is placed, a plain tap on a pet visits it. */
  private release() {
    const g = this.grab, was = this.dragging; this.grab = null; this.dragging = false;
    if (g) { const m = g.m; if (!m.held) { if (!this.locked && !this.hud.modal) this.goPet(m); return; } m.held = false; m.stay = true; if (this.g.care(m.id)) this.drawAsks(); sfx.squish(); const bed = this.g.free ? this.nestOf(m.id) : null; if (bed && Math.hypot(m.x - bed.x, (m.y - 24 - bed.y) * 1.4) < 70) { m.stay = false; this.tuck(m, 45); this.love(m, 3); this.hud.toast([`${tr(PETS[m.id].name)} ชอบที่นอนนี้มาก`, `${tr(PETS[m.id].name)} loves this bed`]); return; } [m.x, m.y] = this.ground.near(m.x, m.y); this.stars.explode(8, m.x, m.y - 8); this.tweens.add({ targets: m, puff: 0.86, yoyo: true, duration: 110 }); this.hud.toast([`${tr(PETS[m.id].name)} จะรออยู่ตรงนี้`, `${tr(PETS[m.id].name)} will wait here`]); return; }
    if (this.editing && was && !(this.press.fresh && !this.press.moved)) { if (this.haul) this.haulPlace(); else if (this.edit) this.editPlace(); }
  }
  /** The mouse pointer: the guide's hand over whatever can be tapped. */
  private point() {
    const p = this.input.activePointer, HAND = 'var(--hand, pointer)'; let c = ''; if (this.grab?.m.held || ((this.edit || this.haul) && this.dragging)) c = 'grabbing';
    else if (!p.wasTouch && !this.hud.modal && !this.locked) { const { x, y } = this.at(p); c = this.editing ? ((this.haul ? this.pickHaul(x, y) : this.edit || this.pickFurn(x, y) >= 0 || this.pickCamp(x, y)) ? HAND : this.map ? 'grab' : '') : this.g.s.step === 'placeBed' ? (this.bedFits(x, y) ? HAND : '') : this.hit(x, y, p) ? HAND : ''; }
    if (c !== this.hand) this.input.manager.canvas.style.cursor = this.hand = c;
  }
  private walk(x: number, y: number, mark: boolean) { const [wx, wy] = this.ground.near(x, y); this.naru.walkTo(wx, wy); if (mark) { sfx.tap(); this.ring.setPosition(wx, wy).setScale(1).setAlpha(1); this.tweens.killTweensOf(this.ring); this.tweens.add({ targets: this.ring, scale: 1.7, alpha: 0, duration: 420 }); } }
  private bedFits(x: number, y: number) { return [[-70, 0], [70, 0], [0, 40], [0, -36], [0, 0]].every(([a, b]) => this.ground.free(x + a, y + b)) && y > 170; }
  private placeBed(x: number, y: number) { if (!this.bedFits(x, y)) { sfx.nope(); this.hud.toast(['วางตรงนี้ไม่ได้ ลองพื้นหญ้าโล่ง ๆ', "It won't fit here. Try open grass"]); return; } this.g.placeBed(x, y); }
  /** Where the guide points in this zone. Null when the next step is a button of the interface. */
  guide(): { x: number; y: number; go: () => void } | null {
    const w = this.hud.way(), s = this.g.s; if (!w || this.locked || this.editing) return null; const sign = (z: Place) => { const q = this.map?.sign; return q ? { x: q[0], y: q[1] - 122, go: () => (isSpot(z) ? this.hud.goSpot(z) : this.travel(z)) } : null; };
    if (w.do === 'craft') return null; if (w.do === 'trip') return w.spot !== this.zone ? sign(w.spot) : this.fairy ? { x: this.fairy.x, y: this.fairy.top - 78, go: () => this.goFairy() } : null;
    if (w.do === 'deliver') { const p = this.hud.track!, m = this.pets.get(p), go = () => this.run({ do: 'give', pet: p }); return m ? { x: m.x, y: m.y - m.h - 74, go } : sign(this.yardOf(p)); }
    if (w.do === 'gift') { const f = this.gift, m = this.pets.get(w.pet); return f && f.pet === w.pet ? { x: f.img.x, y: f.img.y - 44, go: () => this.goGift() } : m ? null : sign(this.yardOf(w.pet)); }
    const z = w.do === 'pick' ? w.zone : 'farm'; if (z !== this.zone) return sign(z);
    if (w.do === 'pick') { const n = this.nodes.filter((q, k) => q.item === w.item && (z === 'camp' ? !s.picked[k] : !q.gone)).sort((a, b) => Math.hypot(a.x - this.naru.x, a.y - this.naru.y) - Math.hypot(b.x - this.naru.x, b.y - this.naru.y))[0]; return n ? { x: n.x, y: n.y - (n.item === 'cotton' ? 118 : 66), go: () => this.goNode(n) } : null; }
    const open = s.plots.slice(0, this.g.plotCount), of = (f: (p: (typeof open)[number], i: number) => boolean) => open.findIndex(f); let i = w.do === 'harvest' ? of((p, k) => p?.crop === w.crop && this.g.ripe(k)) : w.do === 'wait' ? of((p) => p?.crop === w.crop && !p.wet) : of((p) => !p); if (w.do === 'plant' && i < 0) i = of((_, k) => this.g.ripe(k)); if (i < 0) return null;
    const [x, y] = PLOT_AT(i); return { x, y: y - 62, go: () => { if (w.do === 'plant') { this.seed = w.crop; this.hud.draw(); } this.naru.walkTo(x, y + 30, 46, () => this.usePlot(i)); } };
  }
  /** The thing the current step wants, for the arrow and the Space key. */
  private target(): { x: number; y: number; go: () => void } | null {
    const s = this.g.s, m = this.pets.get('slime'); if (this.g.free) return this.guide(); if (this.locked || this.zone !== 'camp' || !m) return null;
    if (s.step === 'placeBed') return { x: this.ghost.x, y: this.ghost.y - 62, go: () => this.placeBed(this.ghost.x, this.ghost.y) };
    if (s.step === 'gather') { const n = this.nodes.filter((_, k) => !s.picked[k]).sort((a, b) => Math.hypot(a.x - this.naru.x, a.y - this.naru.y) - Math.hypot(b.x - this.naru.x, b.y - this.naru.y))[0]; return n ? { x: n.x, y: n.y - (n.item === 'cotton' ? 118 : 66), go: () => this.goNode(n) } : null; }
    if (this.gift && s.step === 'gift') return { x: this.gift.img.x, y: this.gift.img.y - 44, go: () => this.goGift() };
    if (s.step === 'meet' || s.step === 'pet') return { x: m.x, y: m.y - m.h - 24, go: () => this.goPet(m) };
    return null;
  }
  act() {
    if (this.locked) return; if (this.haul) return this.haulPlace(); if (this.edit) return this.editPlace(); if (this.editing) return; const t = this.target(); if (t && !this.g.free) return t.go(); if (!this.g.free) return this.hud.openCraft(); if (this.gift) return this.goGift();
    const N = this.naru, near = [...this.nodes.filter((n, k) => (this.zone === 'camp' ? !this.g.s.picked[k] : !n.gone)).map((n) => ({ x: n.x, y: n.y, go: () => this.goNode(n) })), ...this.things.filter((q) => q.on?.() ?? true).map((q) => ({ x: q.stand?.[0] ?? q.x, y: q.stand?.[1] ?? q.y, go: () => this.goThing(q) })), ...[...this.pets.values()].map((m) => ({ x: m.x, y: m.y, go: () => this.goPet(m) })), ...this.folk.map((f) => ({ x: f.p.x, y: f.p.y, go: () => this.goFolk(f) })), ...[...this.dust].map(([id, d]) => ({ x: d.x, y: d.y, go: () => this.goDust(id) })), ...(this.fairy ? [{ x: this.map!.meet![0], y: this.map!.meet![1], go: () => this.goFairy() }] : [])].map((q) => ({ ...q, d: Math.hypot(q.x - N.x, q.y - N.y) })).sort((a, b) => a.d - b.d)[0];
    if (near && near.d < 170) near.go(); else if (t) t.go(); else this.hud.openCraft();
  }

  update(time: number, ms: number) {
    if (!this.built) return; const dt = Math.min(0.05, ms / 1000), g = this.g, s = g.s, k = this.keys, play = !this.locked && !this.hud.modal && !this.editing; s.clock += Math.min(1, ms / 1000); const real = Math.min(1, (performance.now() - this.beat) / 1000); this.beat = performance.now(); this.fog?.setAlpha(1 - this.gloom * 0.6); g.pass(real, this.zone === 'hill'); /* the real time that went by, also on a slow phone; a page left in the background does not jump ahead */ this.gloom += Phaser.Math.Clamp(gloomAt(s.hour) - this.gloom, -real / 1.2, real / 1.2);
    if (this.view) { const c = this.cameras.main; this.view.setPosition(c.scrollX + c.width / 2, c.scrollY + c.height / 2).setScale(Math.max(c.width / 1200, c.height / 800) / c.zoom); }
    this.frames.n++; this.frames.t += ms; if (this.frames.n > 60) this.frames.worst = Math.max(this.frames.worst, ms);
    const kx = play ? +(k.D.isDown || k.RIGHT.isDown) - +(k.A.isDown || k.LEFT.isDown) : 0, ky = play ? +(k.S.isDown || k.DOWN.isDown) - +(k.W.isDown || k.UP.isDown) : 0; if (kx || ky) this.chores = [];
    const [ox, oy] = [this.naru.x, this.naru.y]; if (!this.hud.modal) this.naru.update(dt, kx, ky); if (play && !this.hud.modal && Math.hypot(this.naru.x - ox, this.naru.y - oy) > 0.3) this.touch(); this.trailAt.set(this.naru.x + Phaser.Math.Between(-28, 28), this.naru.y - Phaser.Math.Between(0, 90)); this.trail.setDepth(this.naru.y - 0.5);
    this.edges(); const px = this.dpr() / this.cameras.main.zoom; // one screen pixel in world units: the arrow keeps its size at every zoom
    // near a fairy the camera shows both, also on a phone
    if (this.fairy) { const f = this.fairy, far = Math.hypot(f.x - this.naru.x, f.y - this.naru.y), o = this.cameras.main.followOffset; f.update(dt, far); o.x += ((far < 340 ? (this.naru.x - f.x) / 2 : 0) - o.x) * Math.min(1, dt * 2.5); } this.heartWait -= dt; const now = Date.now(), tick = (this.second -= dt) <= 0; if (tick) { this.second = 1; this.hud.tick(); this.helpers(); this.stroll(); if (g.free && this.map && g.weather !== this.weather) this.setWeather(g.weather); }
    this.point();
    for (const [p, m] of this.pets) {
      m.update(dt); if (!this.pets.has(p)) continue; if (this.yard && this.strolls.where(p) !== this.zone && !m.busy) this.strolls.settle(p, this.yard); // called back on its way out
      if (g.free && m.inBed) { this.dream(m, dt, tick); continue; }
      if (!g.free || !play || m.busy || m.held || m.stay || m.rest > 0) continue; if (Math.random() < dt * (s.night ? 0.5 : 0.012) && this.nestOf(p)) { this.toBed(m, 25 + Math.random() * 25); continue; }
      const own = !!this.yard || p !== s.pal, [rx, ry] = this.yard ? [280, 130] : [120, 60]; if (!own && Math.hypot(m.x - this.naru.x, m.y - this.naru.y) > 190) this.come(m); else if (own && Math.random() < dt * 0.14) this.lead(m, ...this.offPlots(...this.ground.near(m.x + Phaser.Math.Between(-rx, rx), m.y + Phaser.Math.Between(-ry, ry))));
    }
    this.drawRims(); this.shrine?.update(dt);
    if (g.free && !this.hud.modal && !this.editing) { for (const p of this.pets.keys()) this.balloons.tick(dt, p, g.sulky(p)); if (this.askKey() !== this.asked) this.drawAsks(); }
    if (!this.hud.modal) for (const d of this.doubles.values()) d.update(dt);
    for (const [p, c] of this.asks) { const m = this.pets.get(p)!; c.setScale(Math.max(1, Math.min(1.4, 0.9 * px))).setPosition(m.x, m.y - m.h - (m.held ? 46 : 12) + Math.sin(time / 380) * 3); }
    for (const f of this.folk) { f.p.update(dt); f.wait -= dt; f.talk -= dt; if (f.wait <= 0 && !f.p.moving && !this.editing) { f.wait = 2 + Math.random() * 5; f.p.walkTo(...this.wander(), 8); } if (f.talk <= 0) { f.talk = 6 + Math.random() * 9; f.p.emote(pick(REPLIES)); } }
    for (const a of this.animals) { a.t -= dt; const d = Math.hypot(a.tx - a.img.x, a.ty - a.img.y); if (a.t <= 0) { const [px, py, pw, ph] = PEN; a.t = 2 + Math.random() * 5; a.tx = Phaser.Math.Between(px + 30, px + pw - 30); a.ty = Phaser.Math.Between(py + 40, py + ph - 14); } if (d > 3) { a.img.x += ((a.tx - a.img.x) / d) * 60 * dt; a.img.y += ((a.ty - a.img.y) / d) * 60 * dt; a.img.setFlipX(a.tx < a.img.x); } const f = d > 3 ? [0, 2, 0, 3][Math.floor(time / 130) % 4] : a.t % 3 < 0.7 ? 1 : 0; a.img.setTexture(`cr_${a.c}_${f}`).setOrigin(0.5, f > 1 && a.c !== 'snail' ? 0.985 : 0.95).setDepth(a.img.y).setAngle(0); } // each step lifts a little, so small feet still read as walking
    if (g.free) {
      this.nodes.forEach((n, i) => { if (n.gone || (this.zone === 'camp' && s.picked[i])) { if ((n.grow -= dt) <= 0) { n.gone = false; if (this.zone === 'camp') g.regrow(i); this.refresh(); this.tweens.add({ targets: n.img, scale: { from: n.img.scale * 0.6, to: n.img.scale }, duration: 400, ease: 'Back.easeOut' }); } } });
      if (!this.gift && !this.editing && (this.giftWait -= dt) <= 0) { const p = pick([...this.pets.keys()]); this.giftWait = 16; if (p && s.inv[PETS[p].gift] < 12 && !this.pets.get(p)!.busy && !this.pets.get(p)!.held) this.dropGift(p); }
      this.box?.setVisible(g.giftReady).setAngle(Math.sin(time / 200) * 4);
    }
    if (g.rained.length) { const l = g.rained.splice(0); sfx.water(); for (const i of l) { const q = this.plots[i]?.soil; if (q) this.hearts.explode(1, q.x, q.y - 30); } this.hud.toast([`เช้าแล้ว โอ่งน้ำฝนรดน้ำให้ ${l.length} แปลง`, `Good morning. The rain jar watered ${l.length} plot${l.length > 1 ? 's' : ''}`]); }
    this.plots.forEach((q, i) => {
      const p = s.plots[i], open = i < g.plotCount, f = p ? 1 - (p.ripe - now) / Math.max(1, p.ripe - p.start) : 0, st = !p ? -1 : now >= p.ripe ? 2 : f > 0.4 ? 1 : 0, key = `${open}${p?.crop}${st}${p?.wet}`;
      if (key !== q.key) { const grown = q.key && st > 0; q.key = key; q.soil.setTexture(p?.wet ? 'soil1' : 'soil0').setAlpha(open ? 1 : 0.35); q.badge.setVisible(!open); q.crop.setVisible(!!p); q.water.setVisible(!!p && !p.wet && st < 2); if (p) { q.crop.setTexture(`crop_${p.crop}_${st}`); if (grown) this.tweens.add({ targets: q.crop, scale: { from: 0.3, to: 0.5 }, duration: 350, ease: 'Back.easeOut' }); } this.hud.draw(); }
      const left = p && st < 2 ? hms(p.ripe - now) : ''; if (q.clock.text !== left) q.clock.setText(left);
      if (st === 2) q.crop.setAngle(Math.sin(time / 260 + i) * 4); else q.crop.setAngle(0);
    });
    const t = this.target(), v = this.cameras.main.worldView, bob = Math.sin(time / 170) * 6 * px; this.arrow.setVisible(!!t && !this.hud.modal).setScale(px * (0.4 + Math.sin(time / 170) * 0.02));
    if (t) { const x = Phaser.Math.Clamp(t.x, v.x + 46 * px, v.right - 88 * px), y = Phaser.Math.Clamp(t.y - 34 * px + 20, v.y + (this.fairy ? 125 : 40) * px, v.bottom - 110 * px); this.arrow.setPosition(x, y + bob).setRotation(Math.abs(x - t.x) + Math.abs(y - t.y) > 30 + 34 * px ? Math.atan2(t.y - y, t.x - x) : Math.PI / 2); }
    for (const n of this.nodes) { if (n.glow.visible) this.pulse(n.glow, time); if (n.item !== 'cotton') n.img.setY(n.y - 5 + Math.sin(time / 300 + n.x) * 2.5); } if (this.gift) { this.pulse(this.gift.glow, time); this.gift.img.setAngle(Math.sin(time / 240) * 8); }
    if (this.indoors || this.zone === 'camp') this.liven(time); if (this.editing && this.map) this.carryOn(dt); this.yardGlow.forEach((q, i) => q.setAlpha(this.gloom * (0.3 + Math.sin(time / 110 + i * 2) * 0.04)));
    if ((this.shine -= dt) <= 0) { this.shine = 0.45; if (Object.values(s.worn).some((p) => s.stars[p!] === 3)) this.stars.setParticleTint(0xffe27a).emitParticleAt(this.naru.x + Phaser.Math.Between(-30, 30), this.naru.y - Phaser.Math.Between(20, 110), 1);
      // a spark rises now and then from what lies on the ground
      const f = this.nodes.filter((n) => n.glow.visible && n.item !== 'cotton').map((n): Pt => [n.x, n.y]); if (this.gift) f.push([this.gift.glow.x, this.gift.glow.y]); if (f.length) { const [x, y] = pick(f); this.glints.emitParticleAt(x + Phaser.Math.Between(-20, 20), y - Phaser.Math.Between(4, 30), 1); } }
    if (this.zone === 'camp') { const night = this.gloom, fl = 1 + Math.sin(time / 90) * 0.05, m = this.pets.get('slime'); this.lampGlow!.setScale((1.1 + night * 0.5) * fl).setAlpha(0.42 - night * 0.08); const at: Pt[] = [m ? [m.x, m.y - 45] : [0, 0], [this.naru.x, this.naru.y - 60], s.bed?.at ?? [0, 0]], on = [!!m && s.pets.slime.evo, true, !!s.bed?.fire]; this.glows.forEach((q, i) => q.setPosition(...at[i]).setScale(1.9 * fl).setAlpha(on[i] ? night * 0.12 : 0));
      const beat = (i: number) => 1 + Math.sin(time / 130 + i * 2.1) * 0.025 + Math.sin(time / 57 + i) * 0.012, L = this.lampGlow!, [bx, by] = at[2];
      this.night!.draw(night, [...(s.lamp ? [{ x: L.x, y: L.y + 34, reach: 330, power: 0.85 }] : []), ...(on[0] ? [{ x: at[0][0], y: at[0][1] + 20, reach: 170, power: 0.55 }] : []), { x: at[1][0], y: at[1][1] + 25, reach: 150, power: 0.4 }, ...(on[2] ? [{ x: bx, y: by, reach: 230, power: 0.6 }] : []), { x: HOUSE[0] - 10, y: HOUSE[1] - 20, reach: 200, power: 0.55 }, ...this.yardLights].map((l, i) => ({ ...l, reach: l.reach * beat(i) }))); }
    else if (this.night) this.night.draw(this.gloom * 0.72, this.nightLights(time)); // lighter than at camp: there are few lamps out here
    if (this.edit && this.cursor) this.cursor.y = this.cursor.getData('y') - (this.dragging ? 20 : 11 + Math.sin(time / 170) * 5);
    if (this.placed && (this.placed.t -= dt) <= 0) this.placed = null;
    const tag = this.edit ?? this.placed; if (this.haul) { const h = this.haul, q = this.screen(h.at[0], h.at[1] - (h.what === 'bed' ? 80 : 140)); this.hud.tag(!this.haulFits() ? 'blocked' : this.dragging ? 'held' : 'loose', q.x, q.y); } else if (tag) { const [x, y] = this.over(tag.p), q = this.screen(x, y); this.hud.tag(!this.edit ? 'placed' : !this.editFits() ? 'blocked' : this.dragging ? 'held' : 'loose', q.x, q.y); } else this.hud.tag(null);
    const who = this.hud.speaker && this.pets.get(this.hud.speaker); if (who) { const p = this.screen(who.x, who.y - who.h - (this.arrow.visible && Math.abs(this.arrow.x - who.x) < 60 * px ? 20 + 78 * px : this.asks.has(who.id) ? 62 : 8)); this.hud.follow(p.x, p.y); }
  }
}
