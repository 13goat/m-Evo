import { sheet } from './art';
import { canvas, type Ctx } from './pen';

/** The guide's pointing hand with its fingertip at (x, y): lifted, or pressing with a ripple. `s` is its height. Painted by tools/build_art.py; drawn by code if that picture is missing. */
export function putHand(g: Ctx, x: number, y: number, s: number, down: boolean) {
  const k = s / 100, INK = '#5a3318'; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
  if (down) for (const [r, a] of [[15, 1], [26, 0.55]] as const) { g.globalAlpha = a; g.strokeStyle = '#ffd24a'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
  const art = sheet('guide_hand'); if (art) { g.drawImage(art, down ? 300 : 0, 0, 300, 280, -10 / 2.8, -75 / 2.8, 300 / 2.8, 100); g.restore(); return; }
  if (!down) g.translate(7, 12); g.rotate(-0.42);
  const reach = down ? 6 : 0; // a pressing finger looks shorter
  const parts: (() => void)[] = [
    () => g.roundRect(-9, 0, 19, 58 - reach, 9.5), // pointing finger
    () => g.roundRect(8, 32 - reach, 17, 30, 8.5), () => g.roundRect(22, 35 - reach, 16, 28, 8), () => g.roundRect(35, 40 - reach, 14, 26, 7), // folded fingers
    () => g.roundRect(-10, 44 - reach, 59, 40, 18), // palm
    () => g.ellipse(-15, 56 - reach, 9, 17, -0.55, 0, 7), // thumb
  ];
  const cuff = () => { g.beginPath(); g.roundRect(-3, 78 - reach, 46, 17, 8); };
  g.strokeStyle = INK; g.lineWidth = 8; cuff(); g.stroke(); for (const p of parts) { g.beginPath(); p(); g.stroke(); }
  g.fillStyle = '#ff8f6b'; cuff(); g.fill(); const q = g.createLinearGradient(-20, 0, 40, 90); q.addColorStop(0, '#fffdf4'); q.addColorStop(1, '#f6d9b4'); g.fillStyle = q; for (const p of parts) { g.beginPath(); p(); g.fill(); }
  g.strokeStyle = '#c99a6a'; g.lineWidth = 2.5; for (const fx of [9, 23.5, 36.5]) { g.beginPath(); g.moveTo(fx, 46 - reach); g.lineTo(fx, 58 - reach); g.stroke(); }
  g.restore();
}

/** Makes the guide's hand the mouse pointer over everything that can be pressed: pointing, and bent while the button is down. The browser's own hand stays if the picture is missing. */
export function handCursor() {
  const art = sheet('guide_hand'), css = document.documentElement.style; if (!art || css.getPropertyValue('--hand')) return;
  const W = 40, H = 38, k = 36 / 300, make = (f: number, x: number, y: number) => {
    const url = (d: number) => { const c = canvas(W * d, H * d), g = c.getContext('2d')!; g.scale(d, d); g.shadowColor = '#3a1c08'; g.shadowBlur = 1.6 * d; for (let i = 0; i < 2; i++) g.drawImage(art, f * 300, 0, 300, 280, 2, 2, 300 * k, 280 * k); return `url(${c.toDataURL()})`; };
    const at = `${Math.round(x * k + 2)} ${Math.round(y * k + 2)}, pointer`, one = url(1), sharp = `image-set(${one} 1x, ${url(2)} 2x) ${at}`; return CSS.supports('cursor', sharp) ? sharp : `${one} ${at}`;
  };
  css.setProperty('--hand', make(0, 32, 22)); css.setProperty('--hand-down', make(1, 20, 56));
}
