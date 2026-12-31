import type Phaser from 'phaser';
import type { FurnId } from '../data/furniture';
import { iso } from './iso';
import { canvas } from './pen';

/** What is held off the ground by legs, a post or ropes, and the ground straight below it at r = 0, in cells: [x0, y0, x1, y1]. Only these cast a shadow: a piece that sits flat on the ground covers its own. */
const RAISED: Partial<Record<FurnId, [number, number, number, number]>> = {
  stool: [0.12, 0.12, 0.9, 0.9], table: [0.1, 0.1, 1.88, 1.88], bench: [0.08, 0.12, 1.92, 0.92], swing: [0.36, 0.26, 1.64, 0.82], arch: [0.05, 0.32, 1.95, 0.78], fence: [0, 0.42, 2, 0.66], mailbox: [0.2, 0.2, 0.96, 0.96], birdhouse: [0.34, 0.34, 1.06, 1.06],
};
/** Shadow pictures are drawn at this size per screen px. */
const K = 2, PAD = 8;

/** Bakes (once) the shadow of a raised piece: one flat, clear-edged shape on the ground right under it, seen between its legs. White, to be tinted. Null if it stands flat on the ground. */
export function shadowOf(tex: Phaser.Textures.TextureManager, id: FurnId, r: number) {
  const f = RAISED[id]; if (!f) return null; const turn = r % 2, key = `shade_${id}_${turn}`, [a, b, u, v] = f, pts = [[a, b], [u, b], [u, v], [a, v]].map(([x, y]) => (turn ? iso(y, x) : iso(x, y))), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs) - PAD, y0 = Math.min(...ys) - PAD, w = Math.ceil(Math.max(...xs) + PAD - x0), h = Math.ceil(Math.max(...ys) + PAD - y0);
  if (!tex.exists(key)) {
    const c = canvas(w * K, h * K), g = c.getContext('2d')!; g.scale(K, K); g.translate(-x0, -y0); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.lineWidth = 4;
    g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); if (id !== 'fence') g.stroke(); tex.addCanvas(key, c); // fences join, so theirs end square
  }
  return { key, ox: -x0 / w, oy: -y0 / h, scale: 1 / K };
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
