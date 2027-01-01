import Phaser from 'phaser';
import { ARTS, GOD_FACES, type Art, type GodFace } from '../data/god';
import type { Placed } from '../systems/room';
import type { Gift, State } from '../systems/game';
import type { Stars } from '../systems/mini';
import { HZ, iso } from '../draw/iso';

import { furnInto, godInto } from '../ui/art';
import { canvas } from '../draw/pen';

type Img = Phaser.GameObjects.Image;
/** Where each art lies on the altar, in cells from its corner, and how high. */
const SPOT: Record<Art, [x: number, y: number, z: number]> = { paint: [0.3, 1.74, 0.42], clay: [1.76, 1.76, 0.42], carve: [1.74, 0.3, 0.42] };
/** How high the god floats over the floor, and how tall it is. */
const FLOAT = 1.72 * HZ, TALL = 96, /** Its feet are left of the middle of the picture, for the tail. */ SIDE = 12, GIFT = 44;

/** What is on the altar of art: the works laid there and the god floating over it. */
export class Shrine {
  x = 0; y = 0; private works = new Map<Art, { img: Img; key: string }>(); private god: Img | null = null; private halo: Img | null = null; private foot = 0; private t = 0; private joy = 0; private magic = 0; private low = 0; private rest = false;
  constructor(private scene: Phaser.Scene) { for (const f of GOD_FACES) if (!scene.textures.exists('god_' + f)) { const c = canvas(240, 240); godInto(c.getContext('2d')!, f); scene.textures.addCanvas('god_' + f, c); } }
  /** Brings the picture in line with the rules. `p` is null while no altar stands here or it is being carried. */
  sync(p: Placed | null, s: State, shine: (id: string) => Stars, dim: boolean, hide = false) {
    for (const k of ARTS) {
      const q: Gift | undefined = p ? s.altar[k] : undefined, was = this.works.get(k), key = q ? `gift_${q.id}_${shine('f_' + q.id)}${q.s ?? ''}` : ''; if (was && was.key !== key) { was.img.destroy(); this.works.delete(k); } if (!q || !p) continue;
      if (!this.scene.textures.exists(key)) { const c = canvas(176, 176); furnInto(c.getContext('2d')!, q.id, 0, 176, 176, shine('f_' + q.id), q.s ?? undefined); this.scene.textures.addCanvas(key, c); }
      const o = this.works.get(k) ?? { img: this.scene.add.image(0, 0, key).setOrigin(0.5, 0.93), key }; this.works.set(k, o); const [a, b, z] = SPOT[k], [x, y] = iso(p.x + a, p.y + b, z); o.img.setPosition(x, y + 4).setScale(GIFT / 176).setDepth(iso(p.x + 1, p.y + 1)[1] + 0.4 + (a + b) * 0.1).setAlpha(dim ? 0.4 : 1);
    }
    const on = !!p && s.god.here && !hide; if (!on) { this.god?.destroy(); this.halo?.destroy(); this.god = this.halo = null; if (p) [this.x, this.y] = iso(p.x + 1, p.y + 1); return; }
    [this.x, this.y] = iso(p.x + 1, p.y + 1); this.foot = this.y; this.rest = s.god.rest; this.halo ??= this.scene.add.image(0, 0, 'p_glow').setTint(0xffd27a).setBlendMode('ADD'); this.god ??= this.scene.add.image(0, 0, 'god_open').setOrigin(0.5, 0.96).setScale(TALL / 240);
    this.god.setAlpha(dim ? 0.25 : 1); this.halo.setVisible(!dim).setDepth(this.foot + 0.9); this.god.setDepth(this.foot + 1);
  }
  get here() { return !!this.god; }
  /** The middle of the god, for sparks and hearts. */
  get heart(): [number, number] { return [this.x, this.y - FLOAT - TALL / 2]; }
  hit(x: number, y: number) { return !!this.god && Math.abs(x - this.x) < 46 && y < this.y - FLOAT + 8 && y > this.y - FLOAT - TALL - 8; }
  glad() { this.joy = 2.2; }
  bless() { this.magic = 2; this.joy = 3.6; }
  update(dt: number) {
    if (!this.god || !this.halo) return; this.t += dt; this.joy = Math.max(0, this.joy - dt); this.magic = Math.max(0, this.magic - dt); const t = this.t, nap = this.rest && !this.joy && !this.magic; this.low += ((nap ? 1 : 0) - this.low) * Math.min(1, dt * 2);
    const f: GodFace = this.magic ? 'bless' : this.joy ? 'happy' : nap || t % 4.6 < 0.16 ? 'blink' : 'open', y = this.foot - FLOAT + Math.sin(t * 1.6) * 4 * (1 - this.low * 0.7) + this.low * 7 - Math.abs(Math.sin(t * 7)) * (this.joy && !this.magic ? 7 : 0);
    this.god.setTexture('god_' + f).setPosition(this.x + SIDE, y).setAngle(Math.sin(t * 0.9) * 2); this.halo.setPosition(this.x, y - TALL / 2).setScale((2.1 + Math.sin(t * 2) * 0.08) * (this.magic ? 1.6 : 1)).setAlpha(0.45 - this.low * 0.2);
  }
}
