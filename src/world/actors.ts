import Phaser from 'phaser';
import { bakeDoll, FH, FRAMES, FW, FX, FY, type Look } from '../draw/doll';
import { PETS, type PetId } from '../data/pets';
import type { Ground } from '../systems/walk';

type Scene = Phaser.Scene; type Img = Phaser.GameObjects.Image;
let serial = 0;
/** Turns drawn frames into a texture and returns its key. */
function dollTexture(scene: Scene, look: Look, k: number) {
  const key = `doll${++serial}`, w = Math.ceil(FW * k), h = Math.ceil(FH * k), tex = scene.textures.addCanvas(key, bakeDoll(look, k))!;
  for (let f = 0; f < FRAMES; f++) tex.add(f, 0, (f % 6) * w, Math.floor(f / 6) * h, w, h);
  return key;
}
const IDLE = [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 3, 1];

/** Naru and every visitor: a dressed character that walks. */
export class Person {
  readonly sprite: Phaser.GameObjects.Sprite;
  private shadow: Phaser.GameObjects.Ellipse; private key = ''; private bubble: Phaser.GameObjects.Container | null = null; private bubbleT = 0;
  private goal: { x: number; y: number; reach: number; then?: () => void; t: number } | null = null; private side = 0; private t = Math.random() * 3; private squash = 0;
  constructor(private scene: Scene, public ground: Ground, public x: number, public y: number, look: Look, readonly size = 0.4, private speed = 300, private detail = 0.8) {
    this.shadow = scene.add.ellipse(x, y, 58, 20, 0x3c4614, 0.3); this.key = dollTexture(scene, look, detail);
    this.sprite = scene.add.sprite(x, y, this.key, 0).setOrigin(FX / FW, FY / FH);
    scene.events.once('shutdown', () => scene.textures.remove(this.key));
  }
  dress(look: Look) { const old = this.key; this.key = dollTexture(this.scene, look, this.detail); this.sprite.setTexture(this.key, 0); this.scene.textures.remove(old); this.pop(); }
  set pace(k: number) { this.speed = 300 * k; }
  get moving() { return !!this.goal; }
  get h() { return FH * this.size * 0.94; }
  walkTo(x: number, y: number, reach = 4, then?: () => void) { this.goal = { x, y, reach, then, t: 0 }; this.side = 0; }
  stop() { this.goal = null; }
  lookAt(x: number) { if (Math.abs(x - this.x) > 4) this.face(x < this.x); }
  private face(left: boolean) { this.sprite.setFlipX(left).setOrigin(left ? 1 - FX / FW : FX / FW, FY / FH); }
  pop() { this.squash = 1; }
  emote(e: string) {
    this.bubble?.destroy(); const b = this.scene.add.graphics().fillStyle(0xfffdf6).lineStyle(3, 0x5a3318).fillRoundedRect(-27, -58, 54, 50, 17).strokeRoundedRect(-27, -58, 54, 50, 17).fillTriangle(-7, -9, 7, -9, 0, 2);
    this.bubble = this.scene.add.container(this.x, this.y - this.h, [b, this.scene.add.text(0, -33, e, { fontSize: '28px', padding: { x: 4, y: 6 } }).setOrigin(0.5).setResolution(2)]).setDepth(9450).setScale(0.2);
    this.scene.tweens.add({ targets: this.bubble, scale: 1, duration: 220, ease: 'Back.easeOut' }); this.bubbleT = 2.2;
  }
  update(dt: number, kx = 0, ky = 0) {
    let moving = false; this.t += dt; this.squash = Math.max(0, this.squash - dt * 3.2);
    if (kx || ky) {
      this.goal = null; const l = Math.hypot(kx, ky), dx = (kx / l) * this.speed * dt, dy = (ky / l) * this.speed * dt;
      if (this.ground.free(this.x + dx, this.y)) this.x += dx; if (this.ground.free(this.x, this.y + dy)) this.y += dy;
      if (kx) this.face(kx < 0); moving = true;
    } else if (this.goal) {
      const g = this.goal, d = Math.hypot(g.x - this.x, g.y - this.y); g.t += dt;
      const n = d > g.reach && g.t < 9 ? this.ground.step(this.x, this.y, g.x, g.y, Math.min(this.speed * dt, d), this.side) : null;
      if (n) { if (Math.abs(n.x - this.x) > 0.4) this.face(n.x < this.x); this.x = n.x; this.y = n.y; this.side = n.side; moving = true; }
      else { this.goal = null; g.then?.(); } // arrived, or as close as the ground allows: never leave the player stuck
    }
    const s = this.size / this.detail, q = Math.sin(this.squash * Math.PI * 2) * 0.1 * this.squash;
    this.sprite.setFrame(moving ? 4 + (Math.floor(this.t * (this.speed / 24)) % 8) : IDLE[Math.floor(this.t * 4) % IDLE.length]).setPosition(this.x, this.y).setDepth(this.y).setScale(s * (1 - q), s * (1 + q));
    this.shadow.setPosition(this.x, this.y - 2).setDepth(this.y - 1);
    if (this.bubble) { this.bubble.setPosition(this.x, this.y - this.h - 4); if ((this.bubbleT -= dt) <= 0) { this.bubble.destroy(); this.bubble = null; } }
  }
  destroy() { this.sprite.destroy(); this.shadow.destroy(); this.bubble?.destroy(); }
}

export type Mood = 'open' | 'sleep' | 'happy';
const ART: Record<PetId, { key?: string; w: number; h: number; ox: number; s: [number, number] }> = {
  slime: { w: 300, h: 179, ox: 0.483, s: [0.42, 0.54] }, mandro: { key: 'm_mandro', w: 232, h: 300, ox: 0.5, s: [0.25, 0.34] },
  purr: { key: 'm_purrpost', w: 239, h: 300, ox: 0.47, s: [0.28, 0.37] }, loto: { key: 'm_lotopus', w: 283, h: 300, ox: 0.5, s: [0.24, 0.33] },
};
/** A pet. Ember Slime has painted faces; the others show moods by how they move. After evolving they grow and wear a wreath. */
export class PetActor {
  readonly sprite: Img; private shadow: Phaser.GameObjects.Ellipse; private wreath: Img | null; private flames: Phaser.GameObjects.Particles.ParticleEmitter;
  private goal: { x: number; y: number; then?: () => void; high: number } | null = null; private hop = 0; private t = Math.random() * 5; private tip = new Phaser.Math.Vector2();
  stage: 1 | 2 = 1; /** Being carried by the player. */ held = false; /** Put down on purpose: waits here until it is asked to follow again. */ stay = false; /** Seconds to stand still, so whoever walks up can reach it. */ rest = 0; mood: Mood = 'open'; inBed = false; /** Extra stretch driven by tweens. */ puff = 1;
  constructor(scene: Scene, readonly id: PetId, public x: number, public y: number, evo: boolean) {
    const a = ART[id]; this.shadow = scene.add.ellipse(x, y, 74, 24, 0x3c4614, 0.32);
    this.sprite = scene.add.image(x, y, a.key ?? 'slime1_open').setOrigin(a.ox, 0.97);
    this.wreath = a.key ? scene.add.image(x, y, 'wreath_' + id).setVisible(false) : null;
    this.flames = scene.add.particles(0, 0, id === 'slime' ? 'p_flame' : 'p_star', { lifespan: 650, frequency: id === 'slime' ? 70 : 380, tint: id === 'slime' ? 0xffffff : Phaser.Display.Color.HexStringToColor(PETS[id].color).color, scale: { start: 0.34, end: 0.05 }, alpha: { start: 0.95, end: 0 }, speedY: { min: -70, max: -35 }, speedX: { min: -8, max: 8 }, emitting: false }).startFollow(this.tip);
    if (evo) this.setStage(2);
  }
  setStage(s: 1 | 2) { this.stage = s; this.flames.emitting = s === 2; this.wreath?.setVisible(s === 2); }
  get h() { return ART[this.id].h * ART[this.id].s[this.stage - 1]; }
  get half() { return (ART[this.id].w * ART[this.id].s[this.stage - 1]) / 2; }
  goTo(x: number, y: number, then?: () => void, high = 24) { this.goal = { x, y, then, high }; this.inBed = false; }
  get busy() { return !!this.goal; }
  stop() { this.goal = null; this.hop = 0; }
  destroy() { this.sprite.destroy(); this.shadow.destroy(); this.wreath?.destroy(); this.flames.destroy(); }
  update(dt: number) {
    this.t += dt; this.rest = Math.max(0, this.rest - dt); const a = ART[this.id]; let lift = 0, sq = 1 + Math.sin(this.t * (this.mood === 'sleep' ? 1.8 : 3.4)) * 0.03;
    if (this.held) { lift = 34; sq = 1.08 + Math.sin(this.t * 14) * 0.03; }
    else if (this.goal) {
      const g = this.goal, d = Math.hypot(g.x - this.x, g.y - this.y), was = Math.floor(this.hop); this.hop += dt * 2.7;
      const m = Math.min(d, 210 * dt); if (d > 1) { this.x += ((g.x - this.x) / d) * m; this.y += ((g.y - this.y) / d) * m; if (Math.abs(g.x - this.x) > 6) this.sprite.setFlipX(g.x > this.x); }
      const p = this.hop % 1; lift = Math.sin(p * Math.PI) * g.high; sq = 1 + Math.sin(p * Math.PI) * 0.1 - (p < 0.12 || p > 0.9 ? 0.14 : 0);
      if (d <= 1 && Math.floor(this.hop) !== was) { this.hop = 0; this.goal = null; g.then?.(); }
    } else if (!a.key || this.mood !== 'sleep') lift = 0;
    const s = a.s[this.stage - 1], fx = this.sprite.flipX;
    if (!a.key) this.sprite.setTexture(`slime${this.stage}_${this.mood}`);
    this.sprite.setOrigin(fx ? 1 - a.ox : a.ox, 0.97).setScale((s * this.puff) / Math.sqrt(sq), s * this.puff * sq).setPosition(this.x, this.y - lift).setDepth(this.held ? 8900 : this.y);
    this.shadow.setVisible(!this.inBed).setPosition(this.x, this.y - 3).setDepth(this.y - 1).setScale((1 - lift / 90) * (this.stage === 2 ? 1.25 : 1));
    this.wreath?.setPosition(this.x, this.y - lift - this.h * sq * this.puff * (this.id === 'mandro' ? 0.6 : 0.93)).setScale(0.5 * this.puff).setDepth(this.y + 0.1);
    if (this.stage === 2) { const f = fx ? -1 : 1; this.flames.setDepth(this.y + 0.2); if (a.key) this.tip.set(this.x + Phaser.Math.Between(-this.half, this.half), this.y - Phaser.Math.Between(10, this.h)); else this.tip.set(this.x + f * a.w * s * 0.43 + Phaser.Math.Between(-5, 5), this.y - lift - this.h * 0.86); }
  }
}
