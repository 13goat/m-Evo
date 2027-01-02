import Phaser from 'phaser';
import { bakeDoll, FH, FRAMES, FW, FX, FY, type Look } from '../draw/doll';
import { PETS, type PetId } from '../data/pets';
import { FAIRY_CELL, painted, PET_SHEET, sheet } from '../draw/art';
import { FAIRIES, type SpotId } from '../data/places';
import type { Ground } from '../systems/walk';
import { canvas } from '../draw/pen';

type Scene = Phaser.Scene; type Img = Phaser.GameObjects.Image;
let serial = 0;
/** Turns drawn frames into a texture and returns its key. */
function dollTexture(scene: Scene, look: Look, k: number) {
  const key = `doll${++serial}`, w = Math.ceil(FW * k), h = Math.ceil(FH * k), tex = scene.textures.addCanvas(key, bakeDoll(look, k))!;
  for (let f = 0; f < FRAMES; f++) tex.add(f, 0, (f % 6) * w, Math.floor(f / 6) * h, w, h);
  return key;
}
/** Standing still. The painted sheet has a happy face as frame 2, the drawn one a blink as frame 3. */
const idle = () => (painted() ? [0, 0, 1, 1, 0, 0, 3, 3, 0, 0, 2, 2] : [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 3, 1]);

/** Naru and every visitor: a dressed character that walks. */
export class Person {
  readonly sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse; private key = ''; private bubble: Phaser.GameObjects.Container | null = null; private bubbleT = 0;
  private goal: { x: number; y: number; reach: number; then?: () => void; t: number; via: [number, number][] } | null = null; private side = 0; private t = Math.random() * 3; private squash = 0; private readonly idle = idle();
  constructor(private scene: Scene, public ground: Ground, public x: number, public y: number, look: Look, readonly size = 0.4, private speed = 300, private detail = 0.8) {
    this.shadow = scene.add.ellipse(x, y, 58, 20, 0x3c4614, 0.3); this.key = dollTexture(scene, look, detail);
    this.sprite = scene.add.sprite(x, y, this.key, 0).setOrigin(FX / FW, FY / FH);
    scene.events.once('shutdown', () => scene.textures.remove(this.key));
  }
  dress(look: Look) { const old = this.key; this.key = dollTexture(this.scene, look, this.detail); this.sprite.setTexture(this.key, 0); this.scene.textures.remove(old); this.pop(); }
  set pace(k: number) { this.speed = 300 * k; }
  get moving() { return !!this.goal; }
  get h() { return 310 * this.size; }
  walkTo(x: number, y: number, reach = 4, then?: () => void) { this.goal = { x, y, reach, then, t: 0, via: this.ground.route(this.x, this.y, x, y).slice(0, -1) }; this.side = 0; }
  stop() { this.goal = null; }
  lookAt(x: number) { if (Math.abs(x - this.x) > 4) this.face(x < this.x); }
  private face(left: boolean) { this.sprite.setFlipX(left).setOrigin(left ? 1 - FX / FW : FX / FW, FY / FH); }
  pop() { this.squash = 1; }
  emote(e: string) {
    this.bubble?.destroy(); const face = 'em_' + (EMOTE[e] ?? '');
    if (this.scene.textures.exists('balloon') && this.scene.textures.exists(face)) this.bubble = this.scene.add.container(this.x, this.y - this.h, [this.scene.add.image(0, 5, 'balloon').setOrigin(0.5, 1).setScale(1 / 3), this.scene.add.image(0, -35, face).setScale(40 / 128)]).setDepth(9450).setScale(0.2);
    else { const b = this.scene.add.graphics().fillStyle(0xfffdf6).lineStyle(3, 0x5a3318).fillRoundedRect(-27, -58, 54, 50, 17).strokeRoundedRect(-27, -58, 54, 50, 17).fillTriangle(-7, -9, 7, -9, 0, 2);
      this.bubble = this.scene.add.container(this.x, this.y - this.h, [b, this.scene.add.text(0, -33, e, { fontSize: '28px', padding: { x: 4, y: 6 } }).setOrigin(0.5).setResolution(2)]).setDepth(9450).setScale(0.2); }
    this.scene.tweens.add({ targets: this.bubble, scale: 1, duration: 220, ease: 'Back.easeOut' }); this.bubbleT = 2.2;
  }
  update(dt: number, kx = 0, ky = 0) {
    let moving = false; this.t += dt; this.squash = Math.max(0, this.squash - dt * 3.2);
    if (kx || ky) {
      this.goal = null; const l = Math.hypot(kx, ky), dx = (kx / l) * this.speed * dt, dy = (ky / l) * this.speed * dt;
      if (this.ground.free(this.x + dx, this.y)) this.x += dx; if (this.ground.free(this.x, this.y + dy)) this.y += dy;
      if (kx) this.face(kx < 0); moving = true;
    } else if (this.goal) {
      const g = this.goal; while (g.via.length && Math.hypot(g.via[0][0] - this.x, g.via[0][1] - this.y) < 7) { g.via.shift(); g.t = 0; this.side = 0; }
      if (g.via.length && g.t > 5) g.via = []; const [gx, gy] = g.via[0] ?? [g.x, g.y], d = Math.hypot(gx - this.x, gy - this.y), last = !g.via.length; g.t += dt;
      const n = (!last || d > g.reach) && g.t < 9 ? this.ground.step(this.x, this.y, gx, gy, Math.min(this.speed * dt, d), this.side) : null;
      if (n) { if (Math.abs(n.x - this.x) > 0.4) this.face(n.x < this.x); this.x = n.x; this.y = n.y; this.side = n.side; moving = true; }
      else { this.goal = null; g.then?.(); } // arrived, or as close as the ground allows: never leave the player stuck
    }
    const s = this.size / this.detail, q = Math.sin(this.squash * Math.PI * 2) * 0.1 * this.squash + (moving || !painted() ? 0 : Math.sin(this.t * 2.4) * 0.007); // the painted figure stands in one pose, so it breathes here
    this.sprite.setFrame(moving ? 4 + (Math.floor(this.t * (this.speed / 48)) % 4) : this.idle[Math.floor(this.t * 4) % this.idle.length]).setPosition(this.x, this.y).setDepth(this.y).setScale(s * (1 - q), s * (1 + q));
    this.shadow.setPosition(this.x, this.y - 2).setDepth(this.y - 1);
    if (this.bubble) { this.bubble.setPosition(this.x, this.y - this.h - 4); if ((this.bubbleT -= dt) <= 0) { this.bubble.destroy(); this.bubble = null; } }
  }
  destroy() { this.sprite.destroy(); this.shadow.destroy(); this.bubble?.destroy(); }
}

/** Painted faces for the emoji, by name in the atlas. */
export const EMOTE: Record<string, string> = { '😊': 'smile', '😄': 'grin', '😆': 'laugh', '😂': 'joy', '🥰': 'loving', '😍': 'eyes', '😮': 'wow', '👋': 'wave', '👍': 'thumb', '👏': 'clap', '🫶': 'hands', '❤️': 'heart', '✨': 'sparkles', '⭐': 'star', '🎉': 'party', '🌸': 'blossom', '🍓': 'berry', '🥕': 'carrot', '🎵': 'music' };
export type Mood = 'open' | 'sleep' | 'happy';
/** `s` is the size before and after evolving. Every pet stays well below Naru, who is 124 tall, so it hides neither the player nor the ground. */
const ART: Record<PetId, { key?: string; w: number; h: number; ox: number; s: [number, number] }> = {
  slime: { w: 300, h: 179, ox: 0.483, s: [0.31, 0.36] }, mandro: { key: 'm_mandro', w: 232, h: 300, ox: 0.5, s: [0.185, 0.24] },
  purr: { key: 'm_purrpost', w: 239, h: 300, ox: 0.47, s: [0.2, 0.26] }, loto: { key: 'm_lotopus', w: 283, h: 300, ox: 0.5, s: [0.18, 0.235] }, potchomp: { w: 283, h: 300, ox: 0.5, s: [0.18, 0.28] }, tapillow: { w: 400, h: 300, ox: 0.5, s: [0.17, 0.24] }, pangem: { w: 350, h: 300, ox: 0.5, s: [0.21, 0.25] }, axorain: { w: 330, h: 300, ox: 0.5, s: [0.24, 0.28] },
};
/** Makes the painted sheets of a pet available to the scene: 4 standing, 4 walking, 2 asleep, 2 cheering. */
export function petTextures(scene: Scene) { for (const p of ['mandro', 'purr', 'loto', 'slime', 'potchomp', 'tapillow', 'pangem', 'axorain'] as const) for (const k of [`pet_${p}`, `pet_${p}_evo`]) { const m = sheet(k); if (m && !scene.textures.exists(k)) scene.textures.addSpriteSheet(k, m, { frameWidth: PET_SHEET[k][0], frameHeight: PET_SHEET[k][1] }); } }
/** A pet. Ember Slime has painted faces; the others show moods by how they move. After evolving they grow and wear a wreath. */
export class PetActor {
  readonly sprite: Img; private shadow: Phaser.GameObjects.Ellipse; private wreath: Img | null; private flames: Phaser.GameObjects.Particles.ParticleEmitter;
  private goal: { x: number; y: number; then?: () => void; high: number } | null = null; private hop = 0; private t = Math.random() * 5; private tip = new Phaser.Math.Vector2();
  stage: 1 | 2 = 1; /** Being carried by the player. */ held = false; /** Put down on purpose: waits here until it is asked to follow again. */ stay = false; /** Seconds to stand still, so whoever walks up can reach it. */ rest = 0; mood: Mood = 'open'; inBed = false; /** How deep in the picture it lies in bed, if not just behind its own feet. */ bunk: number | null = null; /** Extra stretch driven by tweens. */ puff = 1;
  /** Painted sheets face right and have their own evolved look; the older single pictures face left. */ private readonly rich: boolean;
  constructor(scene: Scene, readonly id: PetId, public x: number, public y: number, evo: boolean) {
    this.rich = scene.textures.exists('pet_' + id);
    const a = ART[id]; this.shadow = scene.add.ellipse(x, y, 55, 18, 0x3c4614, 0.32);
    this.sprite = scene.add.image(x, y, this.rich ? 'pet_' + id : a.key ?? 'slime1_open').setOrigin(a.ox, 0.97);
    this.wreath = a.key && !this.rich ? scene.add.image(x, y, 'wreath_' + id).setVisible(false) : null;
    this.flames = scene.add.particles(0, 0, id === 'slime' ? 'p_flame' : 'p_star', { lifespan: 650, frequency: id === 'slime' ? 70 : 380, tint: id === 'slime' ? 0xffffff : Phaser.Display.Color.HexStringToColor(PETS[id].color).color, scale: { start: 0.25, end: 0.04 }, alpha: { start: 0.95, end: 0 }, speedY: { min: -70, max: -35 }, speedX: { min: -8, max: 8 }, emitting: false }).startFollow(this.tip);
    if (evo) this.setStage(2);
  }
  setStage(s: 1 | 2) { this.stage = s; this.flames.emitting = s === 2; this.wreath?.setVisible(s === 2); }
  get h() { return ART[this.id].h * ART[this.id].s[this.stage - 1]; }
  get half() { return (ART[this.id].w * ART[this.id].s[this.stage - 1]) / 2; }
  /** Turns towards a point. */
  face(x: number) { this.sprite.setFlipX(this.rich ? x < this.x : x > this.x); }
  goTo(x: number, y: number, then?: () => void, high = 24) { this.goal = { x, y, then, high }; this.inBed = false; }
  get busy() { return !!this.goal; }
  stop() { this.goal = null; this.hop = 0; }
  destroy() { this.sprite.destroy(); this.shadow.destroy(); this.wreath?.destroy(); this.flames.destroy(); }
  update(dt: number) {
    this.t += dt; this.rest = Math.max(0, this.rest - dt); const a = ART[this.id]; let lift = 0, sq = 1 + Math.sin(this.t * (this.mood === 'sleep' ? 1.8 : 3.4)) * 0.03;
    if (this.held) { lift = 34; sq = 1.08 + Math.sin(this.t * 14) * 0.03; }
    else if (this.goal) {
      const g = this.goal, d = Math.hypot(g.x - this.x, g.y - this.y), was = Math.floor(this.hop); this.hop += dt * (this.rich && g.high <= 24 ? 2.2 : 2.7);
      const m = Math.min(d, 210 * dt); if (d > 1) { this.x += ((g.x - this.x) / d) * m; this.y += ((g.y - this.y) / d) * m; if (Math.abs(g.x - this.x) > 6) this.face(g.x); }
      const p = this.hop % 1; lift = Math.sin(p * Math.PI) * (this.rich && g.high <= 24 ? (this.id === 'loto' ? 7 : this.id === 'slime' ? 0 : 3) : g.high); if (!this.rich || g.high > 24) sq = 1 + Math.sin(p * Math.PI) * 0.1 - (p < 0.12 || p > 0.9 ? 0.14 : 0);
      if (d <= 1 && Math.floor(this.hop) !== was) { this.hop = 0; this.goal = null; g.then?.(); }
    } else if (!a.key || this.mood !== 'sleep') lift = 0;
    const s = a.s[this.stage - 1], fx = this.sprite.flipX;
    if (!a.key && !this.rich) this.sprite.setTexture(`slime${this.stage}_${this.mood}`);
    let ox = a.ox, oy = 0.97, z = s;
    if (this.rich) {
      const k = this.stage === 2 ? `pet_${this.id}_evo` : `pet_${this.id}`, [, , x, y, tall] = PET_SHEET[k], t = this.t; ox = x; oy = y; z = (a.h * s) / tall;
      const f = this.held ? 10 + (Math.floor(t * 5) % 2) : this.goal ? 4 + (Math.floor(this.hop * 4) % 4) : this.mood === 'sleep' ? 8 + (Math.floor(t * 0.9) % 2) : this.puff > 1.03 ? 10 + (Math.floor(t * 6) % 2) : this.mood === 'happy' && t % 4 < 1.6 ? 3 : t % 3.4 < 0.16 ? 2 : Math.floor(t * 1.6) % 2;
      this.sprite.setTexture(k, f); if (!this.goal && !this.held) sq = 1 + (sq - 1) * 0.4; // the frames already breathe
    }
    this.sprite.setOrigin(fx ? 1 - ox : ox, oy).setScale((z * this.puff) / Math.sqrt(sq), z * this.puff * sq).setPosition(this.x, this.y - lift).setDepth(this.held ? 8900 : this.inBed ? this.bunk ?? this.y - 12 : this.y); // under the front rim of the bed
    this.shadow.setVisible(!this.inBed).setPosition(this.x, this.y - 3).setDepth(this.y - 1).setScale((1 - lift / 90) * (this.stage === 2 ? 1.25 : 1));
    this.wreath?.setPosition(this.x, this.y - lift - this.h * sq * this.puff * (this.id === 'mandro' ? 0.6 : 0.93)).setScale(0.5 * this.puff).setDepth(this.y + 0.1);
    if (this.stage === 2) { const f = fx ? -1 : 1; this.flames.setDepth(this.y + 0.2); if (a.key) this.tip.set(this.x + Phaser.Math.Between(-this.half, this.half), this.y - Phaser.Math.Between(10, this.h)); else this.tip.set(this.x + f * (this.rich ? -1 : 1) * a.w * s * 0.42 + Phaser.Math.Between(-5, 5), this.y - lift - this.h * 0.86); }
  }
}

/** The spirit that lives in a spot: small, wrapped in a flame of its own colour, floating over its shrine. Its eyes stay closed until someone comes near. Frames: wings up, wings down, eyes closed. */
export class Fairy {
  private sprite: Img; private shade: Phaser.GameObjects.Ellipse; private halo: Img; private flames: Img[]; private sign: Phaser.GameObjects.Container; private trail: Phaser.GameObjects.Particles.ParticleEmitter; private wisps: Phaser.GameObjects.Particles.ParticleEmitter; private tip = new Phaser.Math.Vector2(); private heart = new Phaser.Math.Vector2();
  x: number; y: number; private t = Math.random() * 6; private hold = 0; private readonly row: number; private readonly art: boolean;
  constructor(scene: Scene, id: SpotId, private hx: number, hy: number, icon: Img) {
    const f = FAIRIES[id], [deep, pale] = AURA[id]; this.row = f.row; this.x = hx; this.y = hy; this.art = scene.textures.exists('fairies'); flameTexture(scene);
    this.shade = scene.add.ellipse(hx, hy, 40, 13, 0x2c2a3c, 0.3);
    this.halo = scene.add.image(hx, hy, 'p_glow').setTint(deep).setBlendMode('ADD');
    this.flames = [deep, deep, pale].map((c, i) => scene.add.image(hx, hy, 'aura').setOrigin(0.5, 0.68).setTint(c));
    this.wisps = scene.add.particles(0, 0, 'aura', { tint: [deep, pale], lifespan: { min: 600, max: 1050 }, frequency: 70, speedX: { min: -9, max: 9 }, speedY: { min: -62, max: -34 }, scale: { start: 0.2, end: 0.03 }, alpha: { start: 0.8, end: 0 } }).startFollow(this.heart);
    this.sprite = scene.add.image(hx, hy, this.art ? 'fairies' : 'p_glow', this.art ? this.row * 3 : undefined).setOrigin(0.5, 0.5); if (this.art) this.sprite.setScale(f.h / FAIRY_CELL.tall);
    const fx = scene.textures.exists('fairy_fx'); this.trail = scene.add.particles(0, 0, fx ? 'fairy_fx' : 'p_star', { ...(fx ? { frame: f.fx } : { tint: deep }), lifespan: { min: 1100, max: 1900 }, frequency: 120, speedX: { min: -16, max: 16 }, speedY: { min: 8, max: 28 }, scale: { start: 0.3, end: 0.06 }, alpha: { start: 1, end: 0 }, rotate: { min: 0, max: 360 } }).startFollow(this.tip);
    const b = scene.textures.exists('balloon') ? scene.add.image(0, 5, 'balloon').setOrigin(0.5, 1).setScale(1 / 3) : scene.add.graphics().fillStyle(0xfffdf6).lineStyle(3, 0x5a3318).fillRoundedRect(-27, -58, 54, 50, 17).strokeRoundedRect(-27, -58, 54, 50, 17);
    this.sign = scene.add.container(hx, hy, [b, icon.setPosition(0, -35)]).setDepth(9200);
  }
  /** Tapped, on the spirit or on its balloon? */
  hit(x: number, y: number) { return Math.abs(x - this.x) < 56 && y < this.y + 24 && y > this.top - 66; }
  /** Where the flame ends and the balloon begins. */
  get top() { return this.y - 46 - TALL - 20; }
  /** Stops drifting and turns to whoever came. */
  greet(x: number) { this.hold = 5; this.sprite.setFlipX(x < this.x); }
  update(dt: number, near: number) {
    this.t += dt; this.hold = Math.max(0, this.hold - dt); const t = this.t, ox = this.x;
    if (!this.hold) { const gx = this.hx + Math.sin(t * 0.55) * 24, k = Math.min(1, dt * 2.4); this.x += (gx - this.x) * k; if (Math.abs(this.x - ox) > 0.12) this.sprite.setFlipX(this.x < ox); }
    const up = this.y - 46 - TALL / 2 + Math.sin(t * 1.7) * 6, awake = near < 330 || this.hold > 0, shut = awake ? t % 4.3 < 0.17 : t % 7 > 0.9;
    if (this.art) this.sprite.setFrame(this.row * 3 + (shut ? 2 : Math.floor(t * 4) % 2));
    const d = this.y, beat = 1 + Math.sin(t * 2.1) * 0.05; this.sprite.setPosition(this.x, up).setDepth(d); this.shade.setPosition(this.x, this.y).setDepth(d - 1);
    this.halo.setPosition(this.x, up).setDepth(d - 0.6).setScale(2.5 * beat).setAlpha(0.35);
    this.flames.forEach((q, i) => { const w = t * (5 + i * 1.7) + i * 2; q.setPosition(this.x + Math.sin(w * 0.7) * 1.5, up + 12).setDepth(d - 0.5 + i * 0.05).setAlpha([0.62, 0.6, 0.62][i]).setAngle(Math.sin(w * 0.6) * (3 + i * 2)).setScale([1.12, 0.92, 0.6][i] * beat * (1 + Math.sin(w) * 0.04), [1.08, 0.96, 0.66][i] * (1 + Math.sin(w * 1.3) * 0.08)); });
    this.heart.set(this.x + Phaser.Math.Between(-24, 24), up + Phaser.Math.Between(-24, 14)); this.wisps.setDepth(d - 0.3); this.tip.set(this.x + Phaser.Math.Between(-24, 24), up + Phaser.Math.Between(6, 30)); this.trail.setDepth(d - 0.2);
    this.sign.setPosition(this.x, this.top + Math.sin(t * 1.7 + 0.6) * 4);
  }
}
/** How tall every fairy stands in the world. The size in `FAIRIES` is larger where wide wings make the drawing low. */
const TALL = 86;
/** What a fairy lends: the same spirit, smaller and see-through, that flies to its work. It has no balloon and casts no shadow on what it tends. */
export class Double {
  private sprite: Img; private halo: Img; private flame: Img; private trail: Phaser.GameObjects.Particles.ParticleEmitter; private tip = new Phaser.Math.Vector2(); private t = Math.random() * 6; private wait = 1 + Math.random() * 2; private goal: { x: number; y: number; then?: () => void } | null = null; private readonly row: number; private readonly art: boolean; private spin = 0;
  constructor(scene: Scene, readonly id: SpotId, public x: number, public y: number, private roam: () => [number, number]) {
    const [deep, pale] = AURA[id], fx = scene.textures.exists('fairy_fx'); flameTexture(scene); this.row = FAIRIES[id].row; this.art = scene.textures.exists('fairies');
    this.halo = scene.add.image(x, y, 'p_glow').setTint(deep).setBlendMode('ADD').setAlpha(0.3).setScale(1.5); this.flame = scene.add.image(x, y, 'aura').setOrigin(0.5, 0.68).setTint(pale).setAlpha(0.4);
    this.sprite = scene.add.image(x, y, this.art ? 'fairies' : 'p_glow', this.art ? this.row * 3 : undefined).setAlpha(0.82).setScale(this.art ? (FAIRIES[id].h * 0.68) / FAIRY_CELL.tall : 0.5);
    this.trail = scene.add.particles(0, 0, fx ? 'fairy_fx' : 'p_star', { ...(fx ? { frame: FAIRIES[id].fx } : { tint: deep }), lifespan: { min: 700, max: 1200 }, frequency: 170, speedX: { min: -12, max: 12 }, speedY: { min: 8, max: 24 }, scale: { start: 0.22, end: 0.04 }, alpha: { start: 0.9, end: 0 }, rotate: { min: 0, max: 360 } }).startFollow(this.tip);
  }
  /** On its way to a piece of work? */ get busy() { return !!this.goal?.then; }
  hit(x: number, y: number) { return Math.abs(x - this.x) < 34 && Math.abs(y - (this.y - 62)) < 40; }
  goTo(x: number, y: number, then?: () => void) { this.goal = { x, y, then }; }
  twirl() { this.spin = 1; }
  update(dt: number) {
    this.t += dt; this.spin = Math.max(0, this.spin - dt * 1.8); const g = this.goal, t = this.t;
    if (g) { const d = Math.hypot(g.x - this.x, g.y - this.y), m = Math.min(d, (g.then ? 230 : 70) * dt); if (d > 1) { this.x += ((g.x - this.x) / d) * m; this.y += ((g.y - this.y) / d) * m; if (Math.abs(g.x - this.x) > 4) this.sprite.setFlipX(g.x < this.x); } if (d <= 2) { this.goal = null; this.wait = 1.5 + Math.random() * 3; g.then?.(); } }
    else if ((this.wait -= dt) <= 0) this.goTo(...this.roam());
    const up = this.y - 62 + Math.sin(t * 2) * 5, d = this.y + 1; if (this.art) this.sprite.setFrame(this.row * 3 + (t % 4.3 < 0.17 ? 2 : Math.floor(t * 5) % 2));
    this.sprite.setPosition(this.x, up).setDepth(d).setAngle(this.spin * 360); this.halo.setPosition(this.x, up).setDepth(d - 0.6); this.flame.setPosition(this.x, up + 8).setDepth(d - 0.5).setScale(0.8 + Math.sin(t * 6) * 0.03, 0.78 + Math.sin(t * 7.3) * 0.05);
    this.tip.set(this.x + Phaser.Math.Between(-16, 16), up + Phaser.Math.Between(4, 20)); this.trail.setDepth(d - 0.2);
  }
  destroy() { for (const o of [this.sprite, this.halo, this.flame, this.trail]) o.destroy(); }
}
/** Flame colours of each fairy: the outer flame and its bright middle. */
const AURA: Record<SpotId, [number, number]> = { meadow: [0xff6fae, 0xfff0d8], river: [0x22a6f5, 0xd8fbff], cave: [0xff8a1e, 0xffe6a0], hill: [0x7c5cff, 0xf0e6ff], forest: [0x58c832, 0xf2ffc8] };
/** A soft round flame that narrows upwards, white so that it can take any colour. */
function flameTexture(scene: Scene) {
  if (scene.textures.exists('aura')) return; const c = canvas(140, 190), g = c.getContext('2d')!;
  const tongue = (x: number, tip: number, lean: number, r: number, a: number) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x + lean, tip); g.bezierCurveTo(x + lean * 0.4 + r * 0.2, tip + (128 - tip) * 0.4, x + r, 128 - r, x + r, 128); g.arc(x, 128, r, 0, Math.PI); g.bezierCurveTo(x - r, 128 - r, x + lean * 0.4 - r * 0.45, tip + (128 - tip) * 0.4, x + lean, tip); g.fill(); };
  for (let i = 0; i < 14; i++) { const k = 1 - i / 14; tongue(70, 128 - 124 * k, 6 * k, 54 * k, 0.16); if (i < 8) { tongue(70 - 24 * k, 128 - 88 * k, -20 * k, 32 * k, 0.1); tongue(70 + 24 * k, 128 - 78 * k, 22 * k, 32 * k, 0.1); } }
  scene.textures.addCanvas('aura', c);
}
