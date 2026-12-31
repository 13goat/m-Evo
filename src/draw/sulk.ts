import { type Ctx, line, oval } from './pen';
/** A pouting face in the colours of the painted emoji, which has no unhappy one. 128 by 128. */
export function drawSulk(g: Ctx) {
  oval(g, '#e0962c', 64, 66, 56, 55, 0, 3); const q = g.createRadialGradient(48, 42, 4, 64, 66, 56); q.addColorStop(0, '#fff6dd'); q.addColorStop(0.6, '#fbdfa6'); q.addColorStop(1, '#f0bd6c'); g.fillStyle = q; g.beginPath(); g.ellipse(64, 66, 50, 49, 0, 0, 7); g.fill();
  for (const [x, k] of [[43, 1], [85, -1]] as const) {
    const c = g.createRadialGradient(x - 14 * k, 84, 1, x - 14 * k, 84, 15); c.addColorStop(0, '#ff8a6ac0'); c.addColorStop(1, '#ff8a6a00'); g.fillStyle = c; g.fillRect(x - 14 * k - 15, 69, 30, 30);
    oval(g, '#fffaf0', x, 65, 11, 12, 0, 0); oval(g, '#c96a14', x + 2 * k, 66, 7.5, 9.5, 0, 0); oval(g, '#4a1f0e', x + 2 * k, 67, 4.5, 6.5, 0, 0); oval(g, '#ffffff', x - 1, 62, 2.4, 2.8, 0, 0);
    g.fillStyle = '#fbdfa6'; g.beginPath(); g.moveTo(x - 15 * k, 48); g.lineTo(x + 14 * k, 48); g.lineTo(x + 14 * k, 63); g.lineTo(x - 15 * k, 56); g.fill(); line(g, '#5a2a12', 4.5, () => { g.moveTo(x - 13 * k, 56); g.lineTo(x + 12 * k, 62); });
    line(g, '#8a4a1c', 5.5, () => { g.moveTo(x - 13 * k, 41); g.quadraticCurveTo(x, 42, x + 12 * k, 50); });
  }
  line(g, '#8a2f1c', 5.5, () => { g.moveTo(50, 98); g.quadraticCurveTo(64, 84, 78, 98); });
}
