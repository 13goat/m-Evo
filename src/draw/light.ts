import type Phaser from 'phaser';
import { FURN, type FurnId } from '../data/furniture';
import { HH, HW, iso } from './iso';
import { canvas } from './pen';

/** Where a piece touches the ground at r = 0, in cells: [x0, y0, x1, y1] for a block, [x, y, radius] for something round. Anything not listed fills its cells. */
const FEET: Partial<Record<FurnId, number[][]>> = {
  cushion: [[0.5, 0.5, 0.42]], stool: [[0.6, 0.6, 0.36]], pot: [[0.62, 0.62, 0.32]], lampf: [[0.7, 0.7, 0.36]], lotusl: [[0.68, 0.68, 0.42]], vase: [[0.58, 0.58, 0.28]],
  mailbox: [[0.64, 0.64, 0.2]], birdhouse: [[0.72, 0.72, 0.2]], campfire: [[0.64, 0.64, 0.5]], fountain: [[1.24, 1.24, 1.02]], nestm: [[1.06, 1.06, 0.98]], nestp: [[1.06, 1.06, 0.98]], nestl: [[1.06, 1.06, 0.98]],
  swing: [[0, 0.05, 0.22, 0.95], [1.78, 0.05, 2, 0.95]], arch: [[0, 0.3, 0.3, 0.75], [1.7, 0.3, 2, 0.75]], fence: [[-0.08, 0.4, 2.08, 0.66]], screen: [[0.06, 0.24, 1.94, 0.76]],
  stones: [[0.08, 0.14, 0.94, 0.9], [1.08, 0.14, 1.94, 0.9]],
};
/** A shadow picture is drawn at this size per screen px. It is soft, so half is plenty. */
const K = 0.5, PAD = 30;
const span = (id: FurnId) => { const { w, d } = FURN[id]; return { x: d * HW + PAD, y: PAD, w: (w + d) * HW + PAD * 2, h: (w + d) * HH + PAD * 2 }; };

/** Bakes (once) the shadow of a piece: a dark line where it meets the ground, and a wider soft one falling to the lower right, away from the light. White, to be tinted. */
export function shadowOf(tex: Phaser.Textures.TextureManager, id: FurnId, r: number) {
  const turn = r % 2, key = `shade_${id}_${turn}`, s = span(id), ox = turn ? s.w - s.x : s.x;
  if (!tex.exists(key)) {
    const c = canvas(Math.ceil(s.w * K), Math.ceil(s.h * K)), g = c.getContext('2d')!, far = 4000;
    // Safari has no canvas blur filter, so the shape is drawn far outside and only its shadow lands here.
    const cast = (grow: number, dx: number, dy: number, blur: number, a: number) => {
      g.shadowColor = `rgba(255,255,255,${a})`; g.shadowBlur = blur * K; g.shadowOffsetX = (far + dx) * K; g.shadowOffsetY = dy * K; g.fillStyle = '#fff'; g.beginPath();
      for (const f of FEET[id] ?? [[0.1, 0.1, FURN[id].w - 0.1, FURN[id].d - 0.1]]) {
        const at = (x: number, y: number) => { const [a, b] = turn ? iso(y, x) : iso(x, y); return [(a + ox - far) * K, (b + s.y) * K] as const; };
        if (f.length === 3) { const [x, y] = at(f[0], f[1]), q = (f[2] + grow) * Math.SQRT2; g.moveTo(x + q * HW * K, y); g.ellipse(x, y, q * HW * K, q * HH * K, 0, 0, 7); }
        else { const [a, b, u, v] = [f[0] - grow, f[1] - grow, f[2] + grow, f[3] + grow]; [[a, b], [u, b], [u, v], [a, v]].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...at(x, y))); g.closePath(); }
      }
      g.fill();
    };
    cast(0.08, 15, 7, 15, 0.72); cast(0.05, 3, 3, 7, 0.9); tex.addCanvas(key, c);
  }
  return { key, ox: ox / s.w, oy: s.y / s.h, scale: 1 / K };
}

/** One light at night: where, how far it reaches over the ground, and how strong it is (0 to 1). */
export interface Light { x: number; y: number; reach: number; power: number; tint?: number }
const NIGHT = 0x4e4c94, SMALL = 0.25;
/** The dark of the night with soft round pools of light in it. It is multiplied over the picture, so what stands in the light keeps its own colours. */
export class Night {
  private rt: Phaser.GameObjects.RenderTexture; private y: number;
  constructor(scene: Phaser.Scene, w: number, y: number, h: number, depth: number) {
    if (!scene.textures.exists('pool')) { const c = canvas(128, 128), g = c.getContext('2d')!, q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 16; i++) { const t = i / 16; q.addColorStop(t, `rgba(255,255,255,${(Math.cos(t * Math.PI) + 1) / 2})`); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); scene.textures.addCanvas('pool', c); }
    this.y = y; this.rt = scene.add.renderTexture(0, y, Math.ceil(w * SMALL), Math.ceil(h * SMALL)).setOrigin(0).setScale(1 / SMALL).setBlendMode('MULTIPLY').setDepth(depth).setVisible(false);
  }
  /** `night` runs from 0 (day) to 1. */
  draw(night: number, lights: Light[]) {
    this.rt.setVisible(night > 0.005); if (night <= 0.005) return;
    const fade = (sh: number) => Math.round(255 + (((NIGHT >> sh) & 255) - 255) * night); this.rt.clear().fill((fade(16) << 16) | (fade(8) << 8) | fade(0));
    for (const l of lights) this.rt.stamp('pool', undefined, l.x * SMALL, (l.y - this.y) * SMALL, { alpha: l.power * night, tint: l.tint ?? 0xffc486, scaleX: (l.reach * SMALL) / 64, scaleY: (l.reach * 0.72 * SMALL) / 64, blendMode: 1 });
    this.rt.render();
  }
}
