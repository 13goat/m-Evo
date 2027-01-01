import { t as tr, type L } from '../data/lang';
import type { Kind } from '../data/recipes';
import { CRITTER_IDS, SPOTS, type CritterId, type SpotId } from '../data/places';
import { type Form, type Shape, type Ware } from '../data/clay';
import { Basket, Clay, Echo, Fire, Fish, GRACE, Match, MAX_LEVEL, Nail, Pop, Ring, Sew, HEARTS, type Hit, type Stars, type Tier } from '../systems/mini';
import { Carve, Paint } from '../systems/handwork';
import { toStars } from '../systems/mini';
import { Grill, Hoop, Mix, Saw } from '../systems/steps';
import type { Dish } from '../data/steps';
import { food, grate, hoop, larder, plank, saw, TILT, vessel } from '../draw/steps';
import { MOTIFS, PAINTS, SCENES } from '../data/hand';
import { area, carved, face, figure, hint, painting, trace } from '../draw/handwork';
import { aidOf, SKILLS } from '../data/skills';
import { PETS, type PetId } from '../data/pets';
import { drawCritter } from '../draw/critter';
import { drawIcon } from '../draw/icons';
import { clothArt, has, PET_SHEET, put, putFrame, putMid, putRows, ratio, sheet } from '../draw/art';
import { box, dark, dot, light, line, mix, oval, poly, shape } from '../draw/pen';
import { hushAll, hushMusic, sfx } from '../audio';
import { putHand } from '../draw/hand';

type Ctx = CanvasRenderingContext2D;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const GOLD = '#ffc83a', INK = '#5a3318';
interface Bit { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; r: number }

type Trips = Basket | Pop | Fish | Match | Echo;
type Step = Saw | Hoop | Mix | Grill;
type Rules = Step | Sew | Fire | Nail | Clay | Carve | Paint | Basket | Pop | Fish | Match | Echo | Ring;
const M = {
  level: ['ระดับ', 'Level'], hard: ['ความยาก', 'Difficulty'], combo: ['ต่อเนื่อง', 'Combo'], keys: ['หรือใช้ Space', 'or use Space'], perfect: ['เป๊ะ!', 'Perfect!'], good: ['ดี', 'Good'], miss: ['หลุด', 'Missed'], stray: ['เร็วไป', 'Too soon'], hot: ['กำลังดี', 'Just right'], cold: ['เบาไป', 'Too low'], burn: ['แรงไป', 'Too hot'], off: ['พลาดนิดเดียว', 'Just off'],
  clay: ['กดค้างเพื่อกรีดดินเข้าหารูปทรง ปล่อยเพื่อถอยออก แค่ใกล้เคียงก็พอ', 'Hold to press in towards the shape, let go to draw back. Close is good enough'], deep: ['ลึกไป', 'Too deep'], thick: ['ยังหนา', 'Still thick'],
  carve: ['กดค้างตรงหินที่อยากกะเทาะ แล้วปล่อย ยิ่งค้างยิ่งหลุดก้อนใหญ่ ใกล้รูปให้แตะเบา', 'Hold on the stone and let go. Longer takes a bigger piece; near the figure, just a light tap'], nick: ['โดนรูปแล้ว', 'Into the figure'], bigger: ['ค้างต่อได้', 'Hold on'],
  paint: ['เลือกสี แล้วปาดให้เต็มช่องก่อนสีแห้ง', 'Pick a colour, then brush the area full before the paint dries'], choose: ['เลือกสี', 'Pick a colour'], full: ['เต็มพอดี', 'All filled'], dried: ['สีแห้งแล้ว', 'It dried'],
  sew: ['แตะตอนรอยเย็บมาถึงเข็ม', 'Tap when a stitch mark reaches the needle'], fire: ['กดค้างเพื่อเป่าไฟ ให้เปลวอยู่ในช่องสีทอง', 'Hold to blow. Keep the flame in the gold band'], wood: ['แตะตอนค้อนอยู่ตรงหัวตะปู', 'Tap when the hammer is right over the nail'],
  saw: ['กดค้างแล้วลากเลื่อยไปตามเส้น ไม่ต้องรีบ', 'Hold and pull the saw along the line. No need to rush'], hoop: ['กดค้างแล้วลากเข็มไปหารูที่เรืองแสง ลากตรงได้ฝีเข็มตึง', 'Hold and lead the needle to the glowing hole. Straight makes a tight stitch'], mix: ['แตะเครื่องปรุงที่สูตรขอ แล้วกดค้างและวนช้อนให้เข้ากัน', 'Tap what the recipe asks for, then hold and stir round'], grill: ['แตะเพื่อพลิกปลาตอนสีเหลืองทอง', 'Tap to turn the fish when it is golden'],
  arrows: ['หรือใช้ปุ่มลูกศร', 'or use the arrow keys'], offline: ['ออกนอกเส้น', 'Off the line'], tight: ['ฝีเข็มตึงดี', 'Nice and tight'], loose: ['ด้ายหย่อน', 'Loose thread'], putIn: ['ใส่', 'Add'], stirNow: ['คนให้เข้ากัน', 'Stir it in'], slow: ['ช้าไป', 'Too slow'], fast: ['เร็วไป กระเด็นแล้ว', 'Too fast, it spills'], wrong: ['ไม่ใช่อันนี้', 'Not that one'], late: ['ช้าไปนิด', 'A bit late'], raw: ['ยังไม่สุก', 'Still raw'], golden: ['เหลืองทอง!', 'Golden!'], burnt: ['เกรียมแล้ว', 'A bit burnt'], next: ['ขั้นต่อไป', 'Next step'],
  basket: ['เลื่อนตะกร้าไปรับของที่ตกลงมา', 'Slide the basket under what falls'], pop: ['แตะของที่โผล่มาให้ทัน', 'Tap things as they pop up'], fish: ['กดค้างให้ทุ่นลอยขึ้น ปล่อยให้จมลง ตามตัวปลาไว้', 'Hold to rise, let go to sink. Stay with the fish'], match: ['เปิดทีละ 2 ใบ หาคู่ที่เหมือนกัน', 'Turn over two at a time and find the pairs'], echo: ['ดูดอกไม้เรืองแสง แล้วแตะตามลำดับ', 'Watch the flowers glow, then tap them in order'], ring: ['แตะตอนวงแหวนแตะหัวใจ ครบ 3 ครั้งได้เพื่อนใหม่', 'Tap when the ring meets the heart. Three times makes a friend'],
  bee: ['หลบผึ้ง อย่าให้ตกใส่ตะกร้า', 'Keep the bees out of the basket'], spiky: ['อย่าแตะเห็ดหนาม', 'Leave the spiky ones alone'], urchin: ['หลบเม่นทะเลในราง', 'Keep the float off the urchins'], spider: ['จำตำแหน่งตอนเปิดให้ดู แล้วเลี่ยงแมงมุม', 'Remember the first look and avoid the spiders'], redbud: ['ดอกที่เรืองแสงสีแดงคือกับดัก ให้ข้ามไป', 'Skip the flowers that glow red'],
  ouch: ['โดนกับดัก!', 'A trap!'], out: ['โดนกับดักครบ 3 ครั้ง รอบนี้จบก่อน แต่ยังมีของกลับบ้าน', 'Three traps. The round ends here, but you still bring something home'], peek: ['จำให้ดี', 'Remember them'],
  watch: ['ดูก่อน', 'Watch'], yours: ['ตาคุณ', 'Your turn'], round: ['เยี่ยม!', 'Great!'], again: ['ลองดูใหม่อีกรอบ', 'Watch once more'], stop: ['พอแค่นี้', 'Finish now'], start: ['แตะเพื่อเริ่มเล่น', 'Tap to start'],
} as const satisfies Record<string, L>;
const STAR: L[] = [['', ''], ['เสร็จแล้ว ใช้ได้ดีเหมือนกัน', 'Done, and it works just as well'], ['ฝีมือดีมาก', 'Lovely work'], ['งานประณีต!', 'Masterwork!']];
/** Names of the exploring levels. */
export const TIER: Record<Tier, L> = { 0: ['ปกติ', 'Normal'], 1: ['ยาก', 'Hard'], 2: ['ยากมาก', 'Expert'] };
export interface CraftJob { /** The work takes two steps. The first things at camp take only one. */ two?: boolean; /** How this dish is made. */ dish?: Dish; /** For the chisel and for the brush: the design, and the LV of that skill. */ carve?: { motif: number; lv: number }; brush?: { scene: number; lv: number }; /** What these stars did, in words. */ note?: (s: Stars, shape?: Shape) => string | null; /** For the potter's wheel: the shape to aim for and the pottery LV. */ clay?: { ware: Ware; form: Form; lv: number }; /** The finished thing as these stars made it. */ shine?: (c: HTMLCanvasElement, s: Stars, shape?: Shape) => void; title: string; kind: Kind; level: number; /** How much wider the perfect mark is, and the fewest stars, thanks to the player's skill. */ ease: number; least: Stars; dye: string; use: string; auto: string | null; autoStars: Stars; paint: (c: HTMLCanvasElement) => void; bare?: (c: HTMLCanvasElement) => void; done: (s: Stars, byPet: boolean, shape?: Shape) => void }

/** How far down its picture the point of the potter's knife is. */
const TIP = 0.52;
/** Seconds of guide before a tap can start the round, so the tap that opened the game does not skip it. */
const READY = 0.9;
/** Steps whose guide was already seen. Only kept on this device; a second step explains itself once. */
const SEEN = 'mevo-steps';
const knows = (id: string) => { try { return (localStorage.getItem(SEEN) ?? '').split(' ').includes(id); } catch { return false; } };
const learn = (id: string) => { try { if (!knows(id)) localStorage.setItem(SEEN, `${localStorage.getItem(SEEN) ?? ''} ${id}`.trim()); } catch { /* private windows keep nothing */ } };
/** The dish takes its colour as more goes in. */
const mixed = (q: Mix) => mix(q.dish.way === 'pot' ? '#e9e2c4' : '#fff6e4', q.dish.c, 0.25 + q.progress * 0.75);
/** Build-up, then release: a short test of timing or control, a held breath, and the finished thing bursts into colour. */
export class MiniGame {
  private raf = 0; private last = 0; private t = 0;
  private game!: Rules; private done!: (s: Stars, byPet: boolean, shape?: Shape) => void; private byPet = false; private autoStars: Stars = 1; private trip = false; private critter: CritterId | null = null; private spot: SpotId | null = null; private cool = 0; private px = 0.5; private icons: string[] = []; private trap = ''; private job: CraftJob | null = null;
  /** How the round really went. `stars` is what the player sees. */ private raw: Stars = 1;
  private stars: Stars | 0 = 0; private phase: 'guide' | 'play' | 'reveal' = 'play'; private use = '';
  private dye = '#f590ab';
  /** The round the player is about to play, waiting while a sample round plays itself. */
  private real!: Rules; private sample!: () => Rules; private guideT = 0; private hand = { x: 0, y: 0, down: 0 }; private pause = 0;
  /** The pet that came along, and how lively it is after helping. */
  private pal: { id: PetId; evo: boolean } | null = null; private joy = 0;
  /** The steps of this piece of work, which one is on, and how the ones before went. */
  private steps: { make: (l: number) => Rules; hint: L; id: string }[] = []; private step = 0; private scores: number[] = [];
  /** Where the hand was in the last frame, the arrow keys that are down, and how long a finished step has been shown. */
  private from: [number, number] = [0, 0]; /** The hand, also when it has left the picture. */ private hx = 0.5; private arrows = new Set<string>(); private rest = 0;
  private hold = false; private beats = 0; private hum = 0; private shown = 0;
  private word: { text: string; c: string; t: number; mid?: boolean } | null = null; private bits: Bit[] = [];
  private kick = 0; private shake = 0;
  private item = document.createElement('canvas'); private under = document.createElement('canvas'); private white = document.createElement('canvas'); private mix = document.createElement('canvas');

  constructor(private image: (k: string) => CanvasImageSource) {
    larder.img = (k) => image(k); const v = $('mView');
    v.addEventListener('pointerdown', (e) => { e.preventDefault(); try { v.setPointerCapture(e.pointerId); } catch { /* already lifted */ } this.point(e); this.down(true); });
    v.addEventListener('pointermove', (e) => this.point(e));
    for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => (this.hold = false));
    addEventListener('keydown', (e) => {
      if (this.raf && this.phase !== 'reveal' && /^Arrow/.test(e.code) && (this.game instanceof Saw || this.game instanceof Hoop || this.game instanceof Mix)) { e.preventDefault(); if (this.phase !== 'play') return; if (this.game instanceof Mix && !this.game.stirring) { const n = this.game.bowls.length; if (/Left|Right/.test(e.code)) this.game.cur = (this.game.cur + (e.code === 'ArrowLeft' ? n - 1 : 1)) % n; this.keyed = true; } else this.arrows.add(e.code); return; }
      if (this.raf && this.game instanceof Basket && this.phase === 'play' && /^Arrow(Left|Right)$/.test(e.code)) { this.px = Math.max(0.05, Math.min(0.95, this.px + (e.code === 'ArrowLeft' ? -0.07 : 0.07))); return; }
      if (!this.raf || this.phase === 'reveal' || (e.code !== 'Space' && e.code !== 'Enter') || (document.activeElement as HTMLElement)?.id === 'mAuto' || (document.activeElement as HTMLElement)?.id === 'mClose') return;
      e.preventDefault(); if (!e.repeat) this.down(false);
    });
    addEventListener('keyup', (e) => { this.arrows.delete(e.code); if (!/^Arrow/.test(e.code)) this.hold = false; });
    $('mAuto').onclick = () => { if (this.phase === 'play') { this.byPet = !this.trip; this.finish(this.trip ? this.game.stars : this.autoStars); } };
    $('mGo').onclick = () => { sfx.tap(); this.done(this.raw, this.byPet, this.shape); };
  }

  private clear() { this.arrows.clear(); Object.assign(this, { t: 0, beats: 0, shown: 0, hold: false, word: null, bits: [], kick: 0, shake: 0, joy: 0, cool: 0, px: 0.5, rest: 0, pressed: -1, layerOf: null, charging: false, keyed: false }); }
  /** One step is done: on to the next. Its own guide is shown the first time only. */
  private onward() {
    const s = this.steps[++this.step], level = this.job!.level, taught = knows(s.id); this.clear(); this.real = s.make(level); this.sample = () => s.make(0); this.game = taught ? this.real : this.sample(); this.phase = taught ? 'play' : 'guide'; this.guideT = 0; this.pause = 0.5; this.hint(s.hint, s.id); $('mAuto').hidden = !taught || !$('mAuto').textContent;
    hushAll(!taught); sfx.star(1); this.burst(this.w / 2, this.h * 0.4, 22, GOLD); this.word = { text: tr(M.next), c: '#fff', t: -0.7, mid: true };
  }
  private hint(l: L, id: string) { $('mHint').textContent = `${tr(l)} ${tr(id === 'saw' || id === 'hoop' ? M.arrows : M.keys)}`; $('mView').ariaLabel = $('mHint').textContent; }
  /** How far the whole piece is, when this step is at `p`. */
  private share(p: number) { return (this.step + p) / Math.max(1, this.steps.length); }
  private begin(game: Rules, sample: () => Rules, title: string, sub: string, hint: L, auto: string | null, use: string, done: (s: Stars, byPet: boolean, shape?: Shape) => void) {
    this.clear(); Object.assign(this, { real: game, sample, game: sample(), use, done, byPet: false, stars: 0, phase: 'guide', guideT: 0, pause: 0.5, hand: { x: $('mView').clientWidth * 0.6, y: $('mView').clientHeight * 0.8, down: 0 } }); hushAll(true);
    $('mTitle').textContent = title; $('mLevel').textContent = sub; $('mHint').textContent = `${tr(hint).replace(/ +([·.])/g, ' $1').replace(/ \./g, '.').trim()}${this.trip && !this.critter ? '' : ' ' + tr(M.keys)}`;
    $('mAuto').textContent = auto ?? ''; $('mAuto').hidden = true; $('mGo').hidden = true; $('mClose').hidden = false; $('mView').ariaLabel = $('mHint').textContent;
    hushMusic(true); cancelAnimationFrame(this.raf); this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
  }
  craft(j: CraftJob) {
    this.steps = []; this.step = 0; this.scores = []; this.trip = false; this.critter = null; this.job = j; this.dye = j.dye; this.autoStars = j.autoStars;
    for (const c of [this.item, this.under, this.white, this.mix]) { c.width = 520; c.height = 440; }
    j.paint(this.item); this.mixOf = '';
    if (j.bare) j.bare(this.under); else this.flood(this.under, this.item, j.kind === 'fire' ? 'rgba(74,54,70,.8)' : 'rgba(236,216,180,.86)');
    this.flood(this.white, this.item, '#fffdf0');
    if (j.clay) { const { form, lv } = j.clay, make = () => new Clay(form, lv, j.ease); this.begin(make(), make, j.title, `LV ${lv} · ${tr(form.name)}`, M.clay, j.auto, j.use, j.done); return; }
    if (j.carve) { const { motif, lv } = j.carve; this.begin(new Carve(motif, lv, j.ease), () => new Carve(motif, lv, j.ease), j.title, `LV ${lv} · ${tr(MOTIFS[motif].name)}`, M.carve, j.auto, j.use, j.done); return; }
    if (j.brush) { const { scene, lv } = j.brush; this.begin(new Paint(scene, lv, j.ease), () => new Paint(scene, lv, j.ease), j.title, `LV ${lv} · ${tr(SCENES[scene].name)}`, M.paint, j.auto, j.use, j.done); return; }
    const e = j.ease, two = !!j.two, d = j.dish, sew = { id: 'sew', hint: M.sew, make: (l: number) => new Sew(l, e, two) }, nail = { id: 'wood', hint: M.wood, make: (l: number) => new Nail(l, e, two) }, fire = { id: 'fire', hint: M.fire, make: (l: number) => new Fire(l, e, d ? 0.65 : 1) };
    this.steps = j.kind === 'sew' ? [sew, ...(two ? [{ id: 'hoop', hint: M.hoop, make: (l: number) => new Hoop(l, e) }] : [])] : j.kind === 'wood' ? [...(two ? [{ id: 'saw', hint: M.saw, make: (l: number) => new Saw(l, e) }] : []), nail] : !d ? [fire] : d.way === 'grill' ? [fire, { id: 'grill', hint: M.grill, make: (l: number) => new Grill(l, e) }] : [{ id: 'mix', hint: M.mix, make: (l: number) => new Mix(d, l, e) }, fire];
    const s = this.steps[0]; this.begin(s.make(j.level), () => s.make(0), j.title, `${tr(M.hard)} ${j.level + 1}/${MAX_LEVEL + 1}`, s.hint, j.auto, j.use, j.done); this.hint(s.hint, s.id);
  }
  /** The same picture in one flat colour. */
  private flood(c: HTMLCanvasElement, src: HTMLCanvasElement, col: string) { const g = c.getContext('2d')!; g.clearRect(0, 0, 520, 440); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, 520, 440); g.globalCompositeOperation = 'source-over'; }
  explore(k: SpotId, tier: Tier, pal: { id: PetId; evo: boolean }, use: string, done: (s: Stars) => void) {
    this.steps = []; this.trip = true; this.critter = null; this.spot = k; this.pal = pal; const s = SPOTS[k], aid = aidOf(pal.id, pal.evo); this.icons = s.loot.map(([i]) => i); this.trap = s.trap;
    const g = s.game, r = Math.random, make = () => (g === 'basket' ? new Basket(r, tier) : g === 'pop' ? new Pop(r, tier) : g === 'fish' ? new Fish(r() * 6, tier) : g === 'match' ? new Match(r, tier) : new Echo(r, tier)).bring(aid), T = M[s.trap as 'bee'], keys = g === 'fish' ? M.keys : ['', ''], hint: L = tier ? [`${M[g][0]} ${keys[0]} · ${T[0]}`, `${M[g][1]} ${keys[1]}. ${T[1]}`] : [`${M[g][0]} ${keys[0]}`, `${M[g][1]} ${keys[1]}`]; this.begin(make(), make, tr(s.name), `${tr(M.level)}${tr(TIER[tier])}`.replace('Level', 'Level: '), hint, tr(M.stop), use, done);
  }
  meet(c: CritterId, k: SpotId, title: string, use: string, done: (caught: boolean) => void) {
    this.steps = []; this.trip = true; this.critter = c; this.spot = k; const g = new Ring((CRITTER_IDS.indexOf(c) % 5) * 1.1); this.begin(g, () => new Ring(), title, '', M.ring, null, use, () => done(g.caught));
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; hushMusic(false); hushAll(false); }

  private say(text: string, c: string) { const q = this.game; this.word = { text, c, t: 0, mid: q instanceof Hoop || q instanceof Mix || q instanceof Grill }; }
  private point(e: PointerEvent) { const r = $('mView').getBoundingClientRect(); this.hx = (e.clientX - r.left) / r.width; this.px = Math.max(0, Math.min(1, this.hx)); this.py = (e.clientY - r.top) / r.height; }
  private py = 0;
  private down(pointer: boolean) { if (this.phase === 'guide') this.start(); else if (this.phase === 'play') this.strike(pointer); }
  /** The tap that ends the guide. It only starts the round, it never counts as a move. */
  private start() { if (this.guideT < READY) return; if (this.steps.length) learn(this.steps[this.step].id); this.clear(); this.game = this.real; this.phase = 'play'; hushAll(false); sfx.tap(); $('mAuto').hidden = !$('mAuto').textContent; }
  private strike(pointer: boolean) {
    this.hold = true; this.keyed = !pointer; this.from = [this.hx, this.py]; const g = this.game;
    if (g instanceof Paint && g.choosing) { const c = pointer ? this.pots().findIndex((q) => Math.hypot(this.px * this.w - q.x, this.py * this.h - q.y) < q.r * 1.3) : g.cur; this.hold = false; if (c >= 0 && g.pick(c)) { sfx.bell(c); this.kick = 1; } return; }
    if (g instanceof Mix) { if (g.stirring || (this.phase === 'play' && this.t < 0.3)) return; const k = pointer ? this.bowls(g).findIndex((q) => Math.hypot(this.px * this.w - q.x, this.py * this.h - q.y) < q.r * 1.15) : g.cur, r = g.add(k), b = this.bowls(g)[k]; if (!r) return; this.hold = false; if (r === 'ok') { sfx.hit(g.i, true); this.kick = 1; this.burst(b.x, b.y, 8, GOLD); const p = this.pan(); this.burst(p.x, p.y, 10, g.dish.c, 150); } else { sfx.nope(); this.shake = 1; this.say(tr(M.wrong), '#fff'); } return; }
    if (g instanceof Grill) { if (this.phase === 'play' && this.t < 0.5) return; const soon = g.cook < 1, r = g.tap(); if (r) this.turned(r, soon); return; }
    if (g instanceof Sew) {
      const now = this.t + Math.min(0.1, (performance.now() - this.last) / 1000);
      if (now < 0.6) return; // the tap that opened the game
      const r = g.tap(now);
      if (r === 'stray') { this.say(tr(M.stray), '#b0563a'); sfx.miss(); return; }
      this.scored(r === 'perfect', g.combo - 1, this.needleX(), this.laneY());
    } else if (g instanceof Nail) {
      if (this.t < 0.5) return; const r = g.tap(); if (!r) return; this.kick = 1;
      if (r === 'miss') { this.say(tr(M.off), '#b0563a'); sfx.miss(); this.shake = 1; } else this.scored(r === 'perfect', g.i, this.w / 2, this.laneY() - 10);
    } else if (g instanceof Ring) {
      const r = g.tap(); if (r === null) return; if (r) { this.kick = 1; sfx.hit(g.hits, true); this.burst(this.w / 2, this.h * 0.45, 14, '#ff7a9a'); } else { this.shake = 1; sfx.miss(); this.say(tr(M.off), '#fff'); }
    } else if (pointer && g instanceof Pop) { const i = this.cells(3, 3).findIndex((c) => this.over1(c)); const p = i >= 0 && g.tap(i); if (p === 'trap') this.ouch(g); else if (p) { const c = this.cells(3, 3)[i]; sfx.hit(g.got, true); this.burst(c.x + c.w / 2, c.y + c.h / 2, 8, GOLD); } }
    else if (pointer && g instanceof Match) { const cs = this.cards(g), i = cs.findIndex((c) => this.over1(c)), r = g.tap(i); if (r === 'open') sfx.tap(); if (r === 'trap') this.ouch(g); if (r === 'wrong') sfx.miss(); if (r === 'pair') { sfx.pick(); const c = cs[i]; this.burst(c.x + c.w / 2, c.y + c.h / 2, 12, GOLD); } }
    else if (pointer && g instanceof Echo) { const i = this.buds().findIndex((b) => Math.hypot(this.px * this.w - b.x, this.py * this.h - b.y) < b.r * 1.25), r = i < 0 ? null : g.tap(i); if (!r) return; this.pressed = i; this.cool = 0.25; if (r === 'wrong') { if (g.saved) return; sfx.nope(); if (g.tier) this.shake = 1; this.say(tr(M.again), '#fff'); } else { sfx.bell(i); if (r === 'round') { this.say(tr(M.round), '#ffe27a'); this.burst(this.w / 2, this.h / 2, 20, GOLD); } } }
  }
  private pressed = -1;
  private scored(perfect: boolean, combo: number, x: number, y: number) { this.kick = 1; sfx.hit(Math.max(0, combo), perfect); this.say(tr(perfect ? M.perfect : M.good), perfect ? '#e07a00' : '#5b8a2c'); this.burst(x, y, perfect ? 12 : 5, perfect ? GOLD : '#fff'); if (perfect && this.phase === 'play') navigator.vibrate?.(12); }
  /** A side is done, and the fish goes over. */
  private turned(r: Hit, soon: boolean) { const { w, h } = this; this.kick = 1; if (r === 'miss') { this.say(tr(soon ? M.raw : M.burnt), '#fff'); sfx.miss(); this.shake = 1; } else { sfx.hit(this.beats++, r === 'perfect'); this.say(tr(r === 'perfect' ? M.golden : M.good), '#fff'); this.burst(w / 2, h * 0.45, r === 'perfect' ? 14 : 5, r === 'perfect' ? GOLD : '#fff'); } }
  /** A trap was touched. Nothing hurts when the pet bit it first. */
  private ouch(q: Trips) { if (q.saved === 'guard') return; this.shake = 1; sfx.nope(); this.say(tr(M.ouch), '#fff'); navigator.vibrate?.(60); }
  /** The pet just helped: it hops, and says so. */
  private helped() { if (!this.pal) return; this.joy = 1; sfx.squish(); this.word = { text: tr(SKILLS[this.pal.id].did), c: '#fff', t: -0.5, mid: true }; const [x, y, s] = this.palAt(); this.burst(x, y - s * 0.6, 12, PETS[this.pal.id].color); }
  private palAt(): [number, number, number] { const s = Math.max(58, Math.min(104, this.h * 0.24, this.w * 0.2)); return [s * 0.62, this.h - 8, s]; }
  /** The pet stands in the corner, behind the game, with what it can still do beside it. */
  private friend(g: Ctx, left = 0) {
    if (!this.pal) return; const k = `pet_${this.pal.id}${this.pal.evo ? '_evo' : ''}`, m = sheet(k); if (!m) return; const [W, H] = PET_SHEET[k], [x, y, s] = this.palAt(), hop = calm.matches ? 0 : Math.abs(Math.sin(this.joy * 9)) * this.joy * s * 0.4, w = (s * W) / H;
    if (this.pal.id === 'slime') { const q = g.createRadialGradient(x, y - s * 0.5, 4, x, y - s * 0.5, s * 1.3); q.addColorStop(0, '#ffd87ab0'); q.addColorStop(1, '#ffd87a00'); g.fillStyle = q; g.fillRect(x - s * 1.3, y - s * 1.8, s * 2.6, s * 2.6); }
    g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, y - 2, w * 0.36, 5, 0, 0, 7); g.fill(); g.drawImage(m, W * (this.joy > 0 ? 3 : calm.matches ? 0 : Math.floor(this.t * 2.5) % 2), 0, W, H, x - w / 2, y - s - hop, w, s);
    if (left) this.text(g, `×${left}`, x + w * 0.42, y - s * 0.72, 24, '#fff', 'left');
  }
  private cards(q: Match) { return this.cells(4, q.rows, q.tier || q.aid.light ? 44 : 16); }
  private cells(cols: number, rows: number, top = 16) { const m = rows > 3 ? 7 : 12, s = Math.min((this.w - m * (cols + 1)) / cols, (this.h - top - m * (rows + 1)) / rows), ox = (this.w - cols * s - (cols - 1) * m) / 2, oy = top + (this.h - top - rows * s - (rows - 1) * m) / 2; return Array.from({ length: cols * rows }, (_, i) => ({ x: ox + (i % cols) * (s + m), y: oy + Math.floor(i / cols) * (s + m), w: s, h: s })); }
  private over1(c: { x: number; y: number; w: number; h: number }) { const x = this.px * this.w, y = this.py * this.h; return x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h; }
  private buds() { const r = Math.min(this.w * 0.095, this.h * 0.15); return Array.from({ length: 5 }, (_, i) => ({ x: this.w * (0.12 + i * 0.19), y: this.h * (0.58 + Math.sin(i * 1.9) * 0.13), r })); }
  private burst(x: number, y: number, n: number, c: string, power = 190) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = power * (0.35 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.4, t: 0, life: 0.5 + Math.random() * 0.6, c, r: 3 + Math.random() * 4 }); }
  }
  /** What the player's own hand made: the cut shape, the carving or the painting. */
  private get shape(): Shape | undefined { const q = this.game; return this.byPet ? undefined : q instanceof Clay ? q.shape : q instanceof Carve || q instanceof Paint ? q.mark : undefined; }
  private finish(stars: Stars) {
    if (this.phase === 'guide') { this.clear(); this.game = this.sample(); this.pause = 0.5; return; } // show it again until the player is ready
    if (this.steps.length > 1 && !this.byPet) { this.scores.push((this.game as Sew).score); if (this.step + 1 < this.steps.length) return this.onward(); stars = toStars(this.scores.reduce((a, b) => a + b, 0) / this.scores.length); }
    this.raw = stars; if (!this.trip && !this.byPet) stars = Math.max(stars, this.job?.least ?? 1) as Stars; // a practised hand never ends below its least
    if (!this.trip) { this.job?.shine?.(this.item, stars, this.shape); if (this.shape) this.flood(this.white, this.item, '#fffdf0'); }
    this.stars = stars; this.phase = 'reveal'; this.t = 0; this.shown = 0; this.word = null; this.hold = false;
    $('mAuto').hidden = $('mClose').hidden = true; $('mHint').textContent = '\u00a0'; sfx.hush();
  }

  // ---- layout, from the size of the canvas on screen
  private w = 0; private h = 0;
  private needleX() { return this.w * 0.3; }
  private laneY() { return this.h - Math.min(70, this.h * 0.2); }

  private loop = (now: number) => {
    const v = $<HTMLCanvasElement>('mView'), r = v.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now; this.raf = requestAnimationFrame(this.loop);
    this.w = r.width; this.h = r.height;
    const pw = Math.round(r.width * dpr), ph = Math.round(r.height * dpr); if (v.width !== pw || v.height !== ph) { v.width = pw; v.height = ph; }
    const g = v.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingQuality = 'high';
    if (this.phase === 'guide') this.coach(dt); this.t += dt; this.kick = Math.max(0, this.kick - dt * 6); this.shake = Math.max(0, this.shake - dt * 3); this.joy = Math.max(0, this.joy - dt * 1.1);
    if (this.phase === 'reveal') this.reveal(g);
    else { const q = this.game; if (q instanceof Sew) this.sew(g, q); else if (q instanceof Fire) this.fire(g, q, dt); else if (q instanceof Nail) this.nail(g, q, dt); else if (q instanceof Saw) this.sawing(g, q, dt); else if (q instanceof Hoop) this.stitch(g, q, dt); else if (q instanceof Mix) this.stir(g, q, dt); else if (q instanceof Grill) this.grill(g, q, dt); else if (q instanceof Clay) this.wheel(g, q, dt); else if (q instanceof Carve) this.chisel(g, q, dt); else if (q instanceof Paint) this.easel(g, q, dt); else this.play(g, q, dt); }
    this.over(g, dt); if (this.phase === 'guide') this.lesson(g);
  };

  /** Plays the sample round the way a good player would, and moves the hand along. */
  private coach(dt: number) {
    const { w, h, hand } = this, q = this.game; this.guideT += dt; this.pause -= dt; hand.down = Math.max(0, hand.down - dt); let x = w / 2, y = h * 0.7, glide = 9;
    const tap = (wait = 0) => { this.px = x / w; this.py = y / h; this.strike(true); this.hold = false; hand.down = 0.24; this.pause = wait; };
    if (q instanceof Sew) { x = this.needleX() + 50; y = this.laneY() + 6; const o = q.holes.find((k) => !k.hit); if (o && this.t >= o.t) tap(); }
    else if (q instanceof Nail) { x = w / 2 + 46; y = this.laneY() + 6; if (this.pause <= 0 && Math.abs(q.pos) < 0.09) tap(0.5); }
    else if (q instanceof Fire) { x = w * 0.36; y = h * 0.58; this.hold = q.heat + q.v * 0.25 < q.zone; if (this.hold) hand.down = 0.06; }
    else if (q instanceof Saw) { if (this.pause <= 0 && !q.over) { q.auto(dt); hand.down = 0.06; } const b = this.beam(); x = b.x + q.x * b.w - 34; y = b.y + q.y * b.h + 30; glide = 30; }
    else if (q instanceof Hoop) { if (this.pause <= 0 && !q.over) { q.auto(dt); hand.down = 0.06; } const b = this.ring(); x = b.x + q.x * b.R + 16; y = b.y + q.y * b.R + 22; glide = 30; }
    else if (q instanceof Mix) { if (q.stirring) { const p = this.pan(), a = q.a + 0.3; x = p.x + Math.cos(a) * p.R * 0.7; y = p.y + Math.sin(a) * p.R * 0.7 * TILT; hand.down = 0.06; glide = 30; this.pause = 0.5; } else if (!q.over) { const b = this.bowls(q)[q.bowls.indexOf(q.now)]; x = b.x + 6; y = b.y + 8; if (this.pause <= 0 && Math.hypot(hand.x - x, hand.y - y) < 12) tap(); } }
    else if (q instanceof Grill) { x = w / 2 + 50; y = h * 0.62; if (q.cook >= 1) tap(); }
    else if (q instanceof Clay) { x = w * 0.78; y = h * 0.72; this.hold = q.x > q.goal(q.y + 0.02) + 0.02; if (this.hold) hand.down = 0.06; if (q.over && this.kick === 0) this.finish(3); }
    else if (q instanceof Carve) { const { cx, cy, R } = this.slab(), [a, b] = this.charging ? this.spotAt : q.aim(); x = cx + a * R; y = cy + b * R; glide = 14; if (this.charging) { this.px = x / w; this.py = y / h; this.hold = !q.ripe(a, b); hand.down = 0.06; if (!this.hold) this.pause = 0.25; } else if (this.pause <= 0 && Math.hypot(hand.x - x, hand.y - y) < 12) { this.px = x / w; this.py = y / h; this.hold = true; hand.down = 0.06; } }
    else if (q instanceof Paint) { if (q.over) { /* the finished picture stays a moment */ } else if (q.choosing) { const p = this.pots()[[0, 4, 2, 5, 7][q.i] ?? 0]; x = p.x; y = p.y + p.r * 0.3; this.hold = false; if (this.pause <= 0 && Math.hypot(hand.x - x, hand.y - y) < 10) { tap(0.35); } } else { const { x: X, y: Y, w: W, h: H } = this.board(), [a, b] = q.auto(this.pause > 0 ? 0 : dt); x = X + a * W; y = Y + b * H; this.px = x / w; this.py = y / h; this.hold = this.pause <= 0; if (this.hold) hand.down = 0.06; glide = 40; } }
    else if (q instanceof Fish) { x = w * 0.3; y = h * 0.52; this.hold = q.y + q.v * 0.3 < q.fish; if (this.hold) hand.down = 0.06; }
    else if (q instanceof Basket) { const d = q.drops.find((k) => k.hit === null); if (d) this.px += ((d.trap ? (q.pos(d).x > 0.5 ? 0.2 : 0.8) : q.pos(d).x) - this.px) * Math.min(1, dt * 5); x = q.x * w; y = h * 0.84; glide = 30; hand.down = 0.1; }
    else if (q instanceof Pop) { const u = q.ups.find((k) => !k.hit && !k.trap && q.t < k.at + q.stay); if (u) { const c = this.cells(3, 3)[u.hole]; x = c.x + c.w / 2; y = c.y + c.h * 0.5; if (q.t > u.at + 0.5) tap(); } }
    else if (q instanceof Match) { const first = q.open[0], i = q.cards.findIndex((k, n) => !q.found.has(n) && k >= 0 && n !== first && (first === undefined || k === q.cards[first])), c = this.cards(q)[Math.max(0, i)]; if (q.peek > 0) this.pause = 0.4; x = c.x + c.w / 2; y = c.y + c.h * 0.55; if (this.pause <= 0) tap(0.8); }
    else if (q instanceof Echo) { if (q.showing) { this.pause = 0.6; y = h * 0.86; } else { const b = this.buds()[q.seq[q.at]]; x = b.x; y = b.y; if (this.pause <= 0) tap(0.6); } }
    else { x = w / 2 + 34; y = h * 0.66; if (q.r <= 0.31 && q.t > 0.3) tap(); }
    if (hand.down > 0 && !this.hold && !(q instanceof Basket || q instanceof Saw || q instanceof Hoop || (q instanceof Mix && q.stirring))) return; // stays put while it taps
    const k = Math.min(1, dt * glide); hand.x += (x - hand.x) * k; hand.y += (y - hand.y) * k;
  }
  /** Dims the sample round except the part to watch, and lays the hand and the invitation on top. */
  private lesson(g: Ctx) {
    const { w, h, hand } = this, q = this.game, lane = this.laneY(), gw = Math.min(64, w * 0.15), half = Math.min(w * 0.4, 280);
    const see: [number, number, number, number] | null = q instanceof Sew ? [6, lane - 48, w - 12, 96] : q instanceof Nail ? [w / 2 - half - 20, lane - 104, half * 2 + 40, 160] : q instanceof Fire ? [w - gw - 70, 6, gw + 64, h - 12] : q instanceof Fish ? [w * 0.62 - 12, 6, Math.min(110, w * 0.24) + 54, h - 12] : q instanceof Clay ? [8, 8, w - 16, h - 72] : q instanceof Carve ? [8, 8, w - 16, h - 16] : q instanceof Paint || q instanceof Saw || q instanceof Hoop || q instanceof Mix || q instanceof Grill ? [4, 4, w - 8, h - 8] : null;
    g.fillStyle = see ? 'rgba(24,12,20,.62)' : 'rgba(24,12,20,.42)'; g.beginPath(); g.rect(0, 0, w, h); if (see) g.roundRect(...see, 16); g.fill('evenodd');
    putHand(g, hand.x, hand.y, Math.min(96, h * 0.3), hand.down > 0);
    if (this.guideT < READY) return; const beside = q instanceof Fire || q instanceof Fish, room = beside ? see![0] : w, s = tr(M.start), beat = 1 + (calm.matches ? 0 : Math.sin(this.guideT * 5) * 0.03), low = q instanceof Clay || q instanceof Carve || q instanceof Hoop || q instanceof Grill || (!see && !(q instanceof Basket));
    g.font = '600 24px Mitr, sans-serif'; const k = Math.min(1, (room - 44) / g.measureText(s).width) * beat, W = g.measureText(s).width + 36; g.save(); g.translate(room / 2, low ? h - 32 : h * 0.26); g.scale(k, k); g.fillStyle = '#ff3b5c'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.roundRect(-W / 2, -23, W, 46, 23); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 1); g.restore();
  }
  private back(g: Ctx, a: string, b: string) { const q = g.createRadialGradient(this.w / 2, this.h * 0.4, 10, this.w / 2, this.h * 0.4, Math.max(this.w, this.h) * 0.75); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, this.w, this.h); }
  /** Pictures that stay the same from frame to frame, each drawn once at the size it is shown and only copied after that. Resizing a large painting every frame was the slowest thing a mini-game did. `key` says what is on it: a new key draws it again. */
  private keep = new Map<string, { c: HTMLCanvasElement; key: string }>();
  private kept(g: Ctx, name: string, key: string, x: number, y: number, w: number, h: number, draw: (q: Ctx) => void) {
    const k = g.canvas.width / this.w, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), full = `${key} ${W} ${H}`; let o = this.keep.get(name); if (!o) this.keep.set(name, (o = { c: document.createElement('canvas'), key: '' }));
    if (o.key !== full) { o.key = full; o.c.width = W; o.c.height = H; const q = o.c.getContext('2d')!; q.scale(W / w, H / h); q.imageSmoothingQuality = 'high'; draw(q); }
    g.imageSmoothingEnabled = false; g.drawImage(o.c, x, y, w, h); g.imageSmoothingEnabled = true; // it is already the right size, so a plain copy will do
  }
  private backdrop(g: Ctx, k: string, draw: (q: Ctx) => void) { this.kept(g, 'back', k, 0, 0, this.w, this.h, draw); }
  /** The painted workshop behind a craft game. A veil keeps the item easy to see. */
  private room(g: Ctx, k: string, a: string, b: string, veil: string, at = 0.5) {
    const m = sheet('scene_' + k) ?? (k === 'carve' || k === 'paint' ? sheet('scene_wood') : undefined); if (!m) return this.back(g, a, b); const z = Math.max(this.w / m.width, this.h / m.height);
    this.backdrop(g, k + veil, (q) => { q.drawImage(m, (this.w - m.width * z) / 2, (this.h - m.height * z) * at, m.width * z, m.height * z); q.fillStyle = veil; q.fillRect(0, 0, this.w, this.h); });
  }
  private glow = document.createElement('canvas'); private glowMade = false; private mixOf = '';
  /** The item, unfinished except for the part already worked on. */
  private wip(g: Ctx, cx: number, cy: number, k: number, p: number, up: boolean) {
    const m = this.mix.getContext('2d')!;
    if (this.mixOf !== `${p} ${up}`) { this.mixOf = `${p} ${up}`; m.clearRect(0, 0, 520, 440); m.save(); m.beginPath(); if (up) m.rect(0, 440 * (1 - p), 520, 440 * p); else m.rect(0, 0, 520 * p, 440); m.clip(); m.drawImage(this.item, 0, 0); m.restore(); }
    if (sheet('scene_sew') && !(this.game instanceof Fire)) { const r = 250 * k, c = this.glow; if (!this.glowMade) { this.glowMade = true; c.width = c.height = 256; const o = c.getContext('2d')!, q = o.createRadialGradient(128, 128, 25.6, 128, 128, 128); q.addColorStop(0, '#fffdf4f0'); q.addColorStop(0.7, '#fffdf4b0'); q.addColorStop(1, '#fffdf400'); o.fillStyle = q; o.fillRect(0, 0, 256, 256); } g.drawImage(c, cx - r, cy - r, r * 2, r * 2); }
    g.drawImage(this.under, cx - 260 * k, cy - 220 * k, 520 * k, 440 * k); g.drawImage(this.mix, cx - 260 * k, cy - 220 * k, 520 * k, 440 * k);
  }

  private sew(g: Ctx, s: Sew) {
    if (s.update(this.t)) { this.say(tr(M.miss), '#a0826a'); sfx.miss(); this.shake = 1; }
    const first = s.holes[0].t, b = Math.floor((this.t - first) / s.beat + 1e-6);
    if (this.t > first - s.beat * 2 && b >= this.beats - 2) { this.beats = b + 3; if (this.t < s.end - 0.3) sfx.beat(); }
    const tense = s.progress, { w } = this, y = this.laneY(), nx = this.needleX(), px = Math.min(170, w * 0.3) / 0.6; // pixels per second
    this.room(g, 'sew', '#fffef8', tense > 0.6 ? '#f6cf9c' : '#f2dcae', tense > 0.6 ? '#ffe2b440' : '#fff8e840', 0.75);
    const ih = y - 46, k = Math.min(ih / 400, (w * 0.62) / 520), z = 1 + this.kick * 0.03;
    this.wip(g, w / 2, ih / 2 + 6, k * z, this.share(tense), false);
    // cloth running under the needle
    const cy = y + (calm.matches ? 0 : Math.sin(this.t * 50) * this.shake * 3), top = cy - 34;
    const cloth = clothArt(this.dye), knots = has('mi_hole_0'); if (cloth) { const W = (cloth.width / cloth.height) * 72; for (let x = -((this.t * px) % W); x < w; x += W) g.drawImage(cloth, x, top - 2, W + 0.5, 72); } else {
    g.fillStyle = this.dye; g.fillRect(0, top, w, 68); g.fillStyle = '#ffffff38'; g.fillRect(0, top, w, 9); g.fillStyle = '#0000001f'; g.fillRect(0, top + 60, w, 8);
    g.strokeStyle = '#ffffff30'; g.lineWidth = 1; g.beginPath(); for (let x = -((this.t * px) % 14); x < w; x += 14) { g.moveTo(x, top); g.lineTo(x + 8, top + 68); } g.stroke(); }
    const X = (t: number) => nx + (t - this.t) * px;
    g.lineCap = 'round'; g.lineWidth = 6; let from: number | null = null;
    for (const o of s.holes) { // thread behind the needle
      const x = X(o.t); if (!o.hit) break;
      if (from !== null) { g.strokeStyle = o.hit === 'miss' ? '#ffffff80' : '#fff'; g.beginPath(); g.moveTo(from, cy); if (o.hit === 'miss') g.quadraticCurveTo((from + x) / 2, cy + 30, x, cy); else g.lineTo(x, cy); g.stroke(); }
      from = x;
    }
    for (const o of s.holes) {
      const x = X(o.t); if (x < -30 || x > w + 30) continue; if (knots) { if (o.hit === 'miss') g.globalAlpha = 0.45; putMid(g, o.hit === 'perfect' ? 'mi_hole_2' : o.hit === 'good' ? 'mi_hole_1' : 'mi_hole_0', x, cy, o.hit ? 36 : 40); g.globalAlpha = 1; continue; }
      g.beginPath(); g.arc(x, cy, o.hit === 'perfect' ? 10 : 9, 0, 7); g.fillStyle = o.hit === 'perfect' ? GOLD : o.hit === 'good' ? '#fff' : o.hit ? '#00000030' : INK; g.fill();
      if (!o.hit) { g.lineWidth = 4; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, cy, 16, 0, 7); g.stroke(); }
    }
    // needle: dips on a hit, and a ring shows where the mark must be
    g.lineWidth = 5; g.strokeStyle = GOLD; g.beginPath(); g.arc(nx, cy, 24 + this.kick * 9, 0, 7); g.stroke();
    const ny = cy - 26 + this.kick * 26, len = Math.min(120, cy - 30);
    if (has('p_needle')) { const nh = Math.min(len + 12, 130), nw = Math.max(11, nh * ratio('p_needle')); put(g, 'p_needle', nx - nw / 2, ny + 12 - nh, nw, nh); } else {
    const q = g.createLinearGradient(nx - 6, 0, nx + 6, 0); q.addColorStop(0, '#8d97a8'); q.addColorStop(0.45, '#fff'); q.addColorStop(1, '#7b8596');
    g.fillStyle = q; g.strokeStyle = '#4f586a'; g.lineWidth = 2; g.beginPath(); g.moveTo(nx, ny + 12); g.lineTo(nx - 6, ny - 14); g.lineTo(nx - 6, ny - len); g.lineTo(nx + 6, ny - len); g.lineTo(nx + 6, ny - 14); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.ellipse(nx, ny - 14, 2, 6, 0, 0, 7); g.fill(); }
    if (s.combo > 1) this.text(g, `${tr(M.combo)} ${s.combo}`, w - 16, 32, 20 + Math.min(12, s.combo), s.combo > 4 ? '#e05a00' : INK, 'right');
    if (this.t > s.end) this.finish(s.stars);
  }

  private fire(g: Ctx, f: Fire, dt: number) {
    f.update(dt, this.hold);
    const { w, h } = this;
    if (this.hold && (this.hum -= dt) <= 0) { this.hum = 0.11; sfx.blow(f.heat); }
    const beat = Math.floor(f.t / (0.75 - f.progress * 0.35)); if (beat !== this.beats) { this.beats = beat; sfx.beat(); }
    this.room(g, 'cook', f.hot ? '#ffe9b0' : '#6c4a5c', f.hot ? '#c2491f' : '#2e1d33', f.hot ? '#ffb04040' : '#2e1d3366', 0.9);
    const gw = Math.min(64, w * 0.15), gx = w - gw - 22, gt = 22, gh = h - 44, iw = gx - 10, k = Math.min((h - 40) / 440, iw / 520);
    this.wip(g, iw / 2, h / 2, k * (1 + (f.hot ? 0.015 * Math.sin(f.t * 18) : 0)), this.share(f.progress), true);
    // flames under the item follow the heat
    if (has('mi_fire_0')) { const n = Math.max(4, Math.round(iw / 90)); g.globalAlpha = f.hot ? 0.95 : 0.7; for (let i = 0; i < n; i++) { const H = (46 + f.heat * h * 0.4) * (i % 2 ? 0.8 : 1), W = H * ratio('mi_fire_0'); put(g, `mi_fire_${(Math.floor(this.t * 9) + i * 3) % 4}`, (iw * (i + 0.5)) / n - W / 2, h - H + 5, W, H); } g.globalAlpha = 1; }
    else { const n = 9; for (let i = 0; i < n; i++) { const fx = (iw * (i + 0.5)) / n, fh = (24 + f.heat * h * 0.42) * (0.65 + 0.35 * Math.sin(f.t * 9 + i * 2.1)), a = f.hot ? 0.85 : 0.45;
      for (const [s, c] of [[1, `rgba(255,96,24,${a})`], [0.55, `rgba(255,206,70,${a})`]] as const) { const W = (iw / n) * 0.95 * s, H = fh * s; g.fillStyle = c; g.beginPath(); g.moveTo(fx - W / 2, h); g.quadraticCurveTo(fx - W * 0.6, h - H * 0.5, fx, h - H); g.quadraticCurveTo(fx + W * 0.6, h - H * 0.5, fx + W / 2, h); g.fill(); } } }
    // gauge
    const Y = (v: number) => gt + gh * (1 - v);
    if (!this.gauge(g, 'mi_gauge', gx, gt, gw, gh)) { g.fillStyle = '#00000066'; g.beginPath(); g.roundRect(gx - 5, gt - 5, gw + 10, gh + 10, 20); g.fill();
    const q = g.createLinearGradient(0, gt, 0, gt + gh); q.addColorStop(0, '#e2371c'); q.addColorStop(0.5, '#f39a2c'); q.addColorStop(1, '#5a6ab0'); g.fillStyle = q; g.beginPath(); g.roundRect(gx, gt, gw, gh, 15); g.fill(); }
    const lo = Math.min(1, f.zone + f.width / 2), hi = Math.max(0, f.zone - f.width / 2);
    if (has('mi_heat')) { g.fillStyle = f.hot ? '#fff3a8a0' : '#fff3a850'; g.beginPath(); g.roundRect(gx + 2, Y(lo) + 4, gw - 4, Y(hi) - Y(lo) - 8, 8); g.fill(); putFrame(g, 'mi_heat', gx - 7, Y(lo) - 3, gw + 14, Y(hi) - Y(lo) + 6, 56, 20); } else {
    g.fillStyle = f.hot ? '#fff3a8' : '#ffd65acc'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.roundRect(gx - 2, Y(lo), gw + 4, Y(hi) - Y(lo), 12); g.fill(); g.stroke(); }
    const my = Y(f.heat); if (!put(g, 'mi_pointer', gx - 42, my - 20, 53, 40)) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(gx + 8, my); g.lineTo(gx - 18, my - 15); g.lineTo(gx - 18, my + 15); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = INK; g.fillRect(gx + 8, my - 2, gw - 16, 4);
    // how much of the pattern has taken
    g.fillStyle = '#0006'; g.beginPath(); g.roundRect(18, 18, iw - 46, 16, 8); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(18, 18, Math.max(16, (iw - 46) * f.progress), 16, 8); g.fill();
    if (f.t > GRACE) this.text(g, tr(f.hot ? M.hot : f.heat < f.zone ? M.cold : M.burn), 18, 62, 21, '#fff', 'left');
    if (f.hot && Math.random() < 0.3) this.burst(Math.random() * iw, h - 30, 1, GOLD, 160);
    if (f.over) this.finish(f.stars);
  }

  private nail(g: Ctx, n: Nail, dt: number) {
    n.update(dt); const { w } = this, y = this.laneY(), ih = y - 74, k = Math.min(ih / 420, (w * 0.62) / 520);
    this.room(g, 'wood', '#fffef8', '#e8cf9c', '#fff4dc59', 0.9); this.wip(g, w / 2, ih / 2 + 4, k * (1 + this.kick * 0.03), this.share(n.progress), false);
    const cy = y + (calm.matches ? 0 : Math.sin(this.t * 60) * this.shake * 3), half = Math.min(w * 0.4, 280);
    if (!put(g, 'p_plank', w / 2 - half - 26, cy - 2, half * 2 + 52, 52)) box(g, '#d9a05c', w / 2 - half - 26, cy, half * 2 + 52, 46, 12);
    if (!has('p_plank')) line(g, '#a9713f', 2, () => { for (let i = 0; i < 3; i++) { g.moveTo(w / 2 - half, cy + 12 + i * 11); g.lineTo(w / 2 + half, cy + 12 + i * 11); } });
    const good = n.good * 1.6 * half, per = n.perfect * 1.6 * half; g.fillStyle = '#8fcf6a'; g.beginPath(); g.roundRect(w / 2 - good, cy - 16, good * 2, 12, 6); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(w / 2 - per, cy - 16, per * 2, 12, 6); g.fill();
    for (let i = 0; i < n.n; i++) { const x = w / 2 + (i - (n.n - 1) / 2) * 24, h = n.hits[i]; dot(g, h === 'perfect' ? GOLD : h === 'good' ? '#fff' : h ? '#b98a5a' : '#8a5a30', x, cy + 34, 7); }
    if (has('p_nail')) { const nh = 46, y0 = cy - 27 + this.kick * 16; g.save(); g.beginPath(); g.rect(0, 0, w, cy + 3); g.clip(); put(g, 'p_nail', w / 2 - (nh * ratio('p_nail')) / 2, y0, nh * ratio('p_nail'), nh); g.restore(); }
    else { box(g, '#9aa2b4', w / 2 - 3, cy - 20 + this.kick * 16, 6, 24, 2, 1.5); box(g, '#b8c0d0', w / 2 - 10, cy - 25 + this.kick * 16, 20, 7, 3, 1.5); }
    const hx = w / 2 + n.pos * half, hy = cy - 66 + this.kick * 34; g.save(); g.translate(hx, hy); g.rotate(-0.12 + this.kick * 0.2); if (!put(g, 'p_hammer_side', -17, -28, 104, 104 / ratio('p_hammer_side'))) { box(g, '#b9783c', 8, -9, 74, 13, 6); box(g, '#8790a6', -17, -22, 34, 40, 7); } g.restore();
    if (n.over && this.kick === 0) this.finish(n.stars);
  }
  /** How far the hand moved since the last frame, in pixels. Arrow keys move it too. */
  private moved(dt: number): [number, number] {
    if (this.phase !== 'play') return [0, 0]; const a = this.arrows, v = 150 * dt; if (a.size) return [(+a.has('ArrowRight') - +a.has('ArrowLeft')) * v, (+a.has('ArrowDown') - +a.has('ArrowUp')) * v];
    const [x, y] = this.from; this.from = [this.hx, this.py]; return this.hold && !this.keyed ? [(this.hx - x) * this.w, (this.py - y) * this.h] : [0, 0];
  }
  /** A finished step stays a moment before the next one. */
  private settle(over: boolean, dt: number, time = 0.7) { if (over && this.phase !== 'reveal' && (this.rest += dt) > time) this.finish(1); }
  private clock(g: Ctx, p: number, x: number, y: number, W: number) { g.fillStyle = '#5a331860'; g.beginPath(); g.roundRect(x, y, W, 10, 5); g.fill(); g.fillStyle = p < 0.3 ? '#ff3b5c' : '#4aa8e0'; g.beginPath(); g.roundRect(x, y, Math.max(10, W * Math.max(0, p)), 10, 5); g.fill(); }
  /** Where the plank lies. */
  private beam() { const { w, h } = this, W = Math.min(w * 0.88, 600), H = Math.min(h * 0.46, W * 0.44); return { x: (w - W) / 2, y: h * 0.64 - H / 2, w: W, h: H }; }
  /** Woodwork, first step: the plank is sawn along the line, and the piece below falls off. */
  private sawing(g: Ctx, q: Saw, dt: number) {
    const { w } = this, b = this.beam(), [dx, dy] = this.moved(dt), was = q.x; q.pull(dx / b.w, dy / b.h); q.update(dt); const go = (q.x - was) / Math.max(dt, 0.001), X = (x: number) => b.x + x * b.w, Y = (y: number) => b.y + y * b.h;
    const ih = b.y - 8; this.room(g, 'wood', '#fffef8', '#e8cf9c', '#fff4dc59', 0.9); if (ih > 60) this.wip(g, w / 2, ih / 2, Math.min((ih - 6) / 400, (w * 0.5) / 520), this.share(q.progress), false);
    const edge = (from: number) => { for (let i = from; i < q.cut.length; i++) g.lineTo(X(i / (Saw.COLS - 1)), Y(q.cut[i])); }, done = q.cut.length >= Saw.COLS, fall = done ? Math.min(1, this.rest / 0.6) ** 2 : 0;
    g.fillStyle = '#3a1d1040'; g.beginPath(); g.roundRect(b.x - 4, b.y + 10, b.w + 8, b.h + 4, 12); g.fill();
    for (const s of done ? [1, 0] : [2]) { g.save(); if (s === 1) { g.globalAlpha = 1 - fall; g.translate(0, fall * 60); } g.beginPath(); if (s === 2) g.roundRect(b.x, b.y, b.w, b.h, 9); else { const y = s ? b.y + b.h : b.y; g.moveTo(b.x, y); edge(0); g.lineTo(b.x + b.w, y); g.closePath(); } g.save(); g.clip(); plank(g, b.x, b.y, b.w, b.h); g.restore(); g.lineWidth = 3; g.strokeStyle = '#7a4a22'; g.stroke(); g.restore(); }
    // the line to follow, and what is cut already
    if (!done) { g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(X(i / 60), Y(q.line(i / 60))); g.lineCap = 'round'; g.lineWidth = Math.max(8, 0.1 * q.ease * b.h); g.strokeStyle = '#fff6d870'; g.stroke(); g.setLineDash([9, 8]); g.lineWidth = 3; g.strokeStyle = '#a03a2c'; g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(X(0), Y(q.cut[0] ?? q.y)); edge(1); g.lineTo(X(q.x), Y(q.y)); g.lineWidth = 5; g.strokeStyle = '#4a2412'; g.lineJoin = 'round'; g.stroke(); }
    if (!q.over) { const pullBack = calm.matches ? 0 : Math.sin(q.x * 150) * 9 - 9; g.save(); g.translate(X(q.x), Y(q.y)); g.fillStyle = (q.on ? GOLD : '#ff3b5c') + '70'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.rotate(-0.5); g.translate(pullBack, 0); saw(g, Math.max(110, Math.min(190, b.w * 0.34))); g.restore();
      if (go > 0.02 && Math.random() < 0.7) this.burst(X(q.x), Y(q.y) + 4, 1, '#f2d09a', 130); if (go > 0.02 && Math.floor(this.t * 7) !== this.beats) { this.beats = Math.floor(this.t * 7); sfx.blow(this.beats % 2 ? 0.15 : 0.35); }
      if (q.x > 0.01) this.text(g, tr(q.on ? M.hot : M.offline), 16, 34, 21, q.on ? '#d07a00' : '#d02f3c', 'left'); if (q.t > Saw.LIMIT - 6) this.clock(g, (Saw.LIMIT - q.t) / 6, b.x, b.y - 18, b.w); }
    this.settle(q.over, dt);
  }
  private ring() { const { w, h } = this, R = Math.min(w * 0.4, h * 0.36); return { x: w / 2, y: h * 0.56, R }; }
  /** Sewing, second step: a pattern is embroidered from hole to hole. */
  private stitch(g: Ctx, q: Hoop, dt: number) {
    const { x: cx, y: cy, R } = this.ring(), [dx, dy] = this.moved(dt); q.pull(dx / R, dy / R); const hit = q.update(dt), H = q.holes, n = q.hits.length, thread = dark(this.dye, 0.22);
    if (hit) { const [a, b] = H[n]; this.kick = 1; if (hit === 'miss') { sfx.miss(); this.say(tr(M.loose), '#a0826a'); } else { sfx.hit(n, hit === 'perfect'); this.burst(cx + a * R, cy + b * R, hit === 'perfect' ? 9 : 4, hit === 'perfect' ? GOLD : '#fff', 130); if (hit === 'perfect') this.say(tr(M.tight), '#e07a00'); } }
    this.room(g, 'sew', '#fffef8', '#f2dcae', '#fff8e840', 0.75); g.save(); g.translate(cx, cy); hoop(g, R, light(this.dye, 0.72)); g.scale(R, R); g.lineCap = g.lineJoin = 'round';
    if (q.over && n === q.n) { g.beginPath(); H.forEach(([a, b]) => g.lineTo(a, b)); g.globalAlpha = Math.min(0.55, this.rest * 1.4); g.fillStyle = light(this.dye, 0.25); g.fill(); g.globalAlpha = 1; }
    g.setLineDash([0.035, 0.05]); g.lineWidth = 0.02; g.strokeStyle = dark(this.dye, 0.3) + '90'; g.beginPath(); H.slice(n).forEach(([a, b]) => g.lineTo(a, b)); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < n; i++) { const [a, b] = H[i], [c, d] = H[i + 1], path = () => { g.beginPath(); g.moveTo(a, b); if (q.hits[i] === 'miss') g.bezierCurveTo(a + (d - b) * 0.45, b - (c - a) * 0.45, c - (d - b) * 0.3, d + (c - a) * 0.3, c, d); else g.lineTo(c, d); }; path(); g.lineWidth = 0.085; g.strokeStyle = dark(thread, 0.4); g.stroke(); path(); g.lineWidth = 0.06; g.strokeStyle = q.hits[i] === 'perfect' ? thread : light(thread, 0.3); g.stroke(); path(); g.lineWidth = 0.02; g.setLineDash([0.04, 0.05]); g.strokeStyle = '#ffffff90'; g.stroke(); g.setLineDash([]); }
    if (!q.over) { const [a, b] = H[n]; g.beginPath(); g.moveTo(a, b); g.lineTo(q.x, q.y); g.lineWidth = 0.05; g.strokeStyle = q.loose ? '#d02f3c' : thread; g.stroke(); }
    H.slice(0, q.n).forEach(([a, b]) => { dot(g, '#fff', a, b, 0.045); dot(g, INK, a, b, 0.028); });
    if (!q.over) { const [a, b] = q.next, p = 0.5 + 0.5 * Math.sin(this.t * 6); g.fillStyle = GOLD + '55'; g.strokeStyle = GOLD; g.lineWidth = 0.025; g.beginPath(); g.arc(a, b, Hoop.REACH * (0.85 + p * 0.3), 0, 7); g.fill(); g.stroke(); dot(g, INK, a, b, 0.035); }
    g.restore();
    if (!q.over) { const L = Math.max(54, R * 0.5), X = cx + q.x * R, Y = cy + q.y * R; g.save(); g.translate(X, Y); g.rotate(2.45); if (!put(g, 'p_needle', (-L * ratio('p_needle')) / 2, -L, L * ratio('p_needle'), L)) poly(g, '#e6ebf4', [0, 0, -4, -12, -4, -L, 4, -L, 4, -12], 2); g.restore(); this.clock(g, 1 - q.t / q.limit, cx - R, cy - R * 1.37 - 20, R * 2); }
    this.settle(q.over, dt, 0.9);
  }
  /** Where the pot is, and the bowls under it. */
  private pan() { const { w, h } = this, R = Math.min(w * 0.27, h * 0.235); return { x: w / 2, y: h * 0.36, R }; }
  private bowls(q: Mix) { const { w, h } = this, n = q.bowls.length, r = Math.min((w - 20) / n / 2.25, h * 0.105, 46); return q.bowls.map((_, i) => ({ x: w / 2 + (i - (n - 1) / 2) * r * 2.25, y: h - r - 12, r })); }
  /** Cooking, first step: the right things go in, then the spoon goes round. */
  private stir(g: Ctx, q: Mix, dt: number) {
    const { w, h } = this, p = this.pan(), [x0, y0] = this.from; let turn = 0;
    if (this.phase === 'guide') turn = 6.3 * dt; else if (this.arrows.size) turn = 6.5 * dt; else if (this.keyed) { this.spin += ((this.hold ? 11 : 0) - this.spin) * Math.min(1, dt * 2.2); turn = this.spin * dt; }
    else if (this.hold && this.phase === 'play') { const at = (x: number, y: number): [number, number] => [x * w - p.x, (y * h - p.y) / TILT], a = at(x0, y0), b = at(this.hx, this.py); if (Math.hypot(...a) > 12 && Math.hypot(...b) > 12) { turn = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); } } this.from = [this.hx, this.py];
    const now = q.update(dt, q.stirring ? turn : 0); if (now === 'late') { this.say(tr(M.late), '#fff'); sfx.miss(); } if (now === 'mixed') { sfx.pick(); this.spin = 0; this.burst(p.x, p.y, 14, GOLD); }
    const fast = q.stirring && q.speed > q.hi ? 1 : 0; this.room(g, 'cook', '#ffe9b0', '#c2791f', '#fff0d050', 0.9);
    g.save(); g.translate(p.x + (calm.matches ? 0 : Math.sin(this.t * 60) * this.shake * 4), p.y); vessel(g, q.dish.way, p.R, mixed(q), q.a, fast, q.want.slice(0, q.i + (q.stirring ? 1 : 0)), calm.matches ? 0 : this.t); g.restore();
    if (q.stirring) { // how fast the spoon goes
      const W = Math.min(300, w * 0.66), x = (w - W) / 2, y = Math.max(p.y + p.R * 1.28 + 14, Math.min(p.y + p.R * 1.6 + 12, this.bowls(q)[0].y - this.bowls(q)[0].r - 62)), at = (v: number) => x + Math.min(1, v / 14) * W; g.fillStyle = '#3a1d10a0'; g.beginPath(); g.roundRect(x - 4, y - 4, W + 8, 22, 11); g.fill(); g.fillStyle = q.good ? '#ffd65a' : '#c9a04a'; g.beginPath(); g.roundRect(at(q.lo), y, at(q.hi) - at(q.lo), 14, 7); g.fill(); dot(g, INK, at(q.speed), y + 7, 12); dot(g, '#fff', at(q.speed), y + 7, 9);
      this.text(g, tr(q.good ? M.hot : fast ? M.fast : q.done > 0.6 ? M.slow : M.stirNow), w / 2, y + 46, 21, '#fff', 'center'); if (q.good && Math.floor(q.a / 3.14) !== this.beats) { this.beats = Math.floor(q.a / 3.14); sfx.beat(); }
      if (q.done < 1 && this.phase === 'play') { g.strokeStyle = '#ffffffc0'; g.lineWidth = 4; g.setLineDash([10, 9]); g.beginPath(); g.ellipse(p.x, p.y, p.R * 0.72, p.R * 0.72 * TILT, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    } else if (!q.over) { // what the recipe asks for now
      const s = Math.min(74, h * 0.17), X = Math.max(s * 0.72 + 6, p.x - p.R * 1.2 - s * 0.55), Y = s * 0.95; g.fillStyle = '#fffaf0'; g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.roundRect(X - s * 0.66, Y - s * 0.74, s * 1.32, s * 1.48, 16); g.fill(); g.stroke(); this.text(g, tr(M.putIn), X, Y - s * 0.38, Math.min(19, s * 0.3), INK, 'center'); food(g, q.now, X, Y + s * 0.18, s * 0.85); this.clock(g, q.left / q.wait, X - s * 0.6, Y + s * 0.84, s * 1.2);
    }
    this.bowls(q).forEach((b, i) => { const on = !q.stirring && !q.over, mark = this.keyed && on && q.cur === i; g.globalAlpha = on ? 1 : 0.5; oval(g, '#3a1d1040', b.x, b.y + b.r * 0.5, b.r * 0.95, b.r * 0.45, 0, 0); if (!putMid(g, 'p_dish', b.x, b.y, b.r * 2.1)) { oval(g, '#fffaf0', b.x, b.y, b.r, b.r * 0.9, 0, 3); oval(g, '#eed9b4', b.x, b.y, b.r * 0.82, b.r * 0.72, 0, 0); } food(g, q.bowls[i], b.x, b.y - 2, b.r * 1.35); if (mark) { g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.ellipse(b.x, b.y, b.r + 4, b.r * 0.9 + 4, 0, 0, 7); g.stroke(); } g.globalAlpha = 1; });
    this.settle(q.over, dt, 0.45);
  }
  private spin = 0;
  /** Grilled food, second step: the colour says when to turn it. */
  private grill(g: Ctx, q: Grill, dt: number) {
    const late = q.update(dt); if (late) this.turned(late, false); const { w, h } = this, W = Math.min(w * 0.84, 520, h * 0.54 * (has('p_grill') ? ratio('p_grill') : 9)), H = has('p_grill') ? W / ratio('p_grill') : h * 0.5, x = (w - W) / 2, y = h * 0.41 - H / 2, S = Math.min(H * 1.1, W * 0.62), c = this.layer, n = 300;
    this.room(g, 'cook', '#ffe9b0', '#c2491f', '#2e1d3344', 0.9); grate(g, x, y, W, H, calm.matches ? 0 : this.t);
    if (c.width !== n || c.height !== n) c.width = c.height = n; const k = c.getContext('2d')!, d = this.job?.dish; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, n, n); food(k, d && 'item' in d ? d.item : 'fish', n / 2, n / 2, n * 0.94);
    k.globalCompositeOperation = 'source-atop'; const gold = Math.min(1, q.cook), burn = Math.max(0, q.cook - 1 - q.perfect) / 0.4; k.fillStyle = `rgba(226,140,36,${gold ** 2 * 0.72})`; k.fillRect(0, 0, n, n); if (burn > 0) { k.fillStyle = `rgba(48,24,14,${Math.min(0.85, burn)})`; k.fillRect(0, 0, n, n); } k.globalAlpha = gold * 0.55; k.strokeStyle = '#5a2a12'; k.lineWidth = 9; for (let i = 0; i < 6; i++) { k.beginPath(); k.moveTo(30 + i * 50, 0); k.lineTo(i * 50 - 10, n); k.stroke(); } k.globalAlpha = 1; k.globalCompositeOperation = 'source-over';
    const up = this.kick, flip = q.hits.length % 2 ? -1 : 1; g.fillStyle = '#0005'; g.beginPath(); g.ellipse(w / 2, y + H / 2 + S * 0.16, S * 0.44, S * 0.13, 0, 0, 7); g.fill(); g.save(); g.translate(w / 2 + (calm.matches ? 0 : Math.sin(this.t * 60) * this.shake * 4), y + H / 2 - Math.sin(up * 3.14) * h * 0.14); g.scale(flip, Math.max(0.12, Math.abs(Math.cos(up * 3.14)))); g.drawImage(c, -S / 2, -S / 2, S, S); g.restore();
    if (!calm.matches) for (let i = 0; i < 5; i++) { const p = (this.t * 0.55 + i * 0.21) % 1; g.globalAlpha = (1 - p) * (0.2 + Math.min(1.2, q.cook) * 0.3); dot(g, burn > 0 ? '#6a6068' : '#fff', w / 2 + (i - 2) * S * 0.16 + Math.sin(this.t * 2 + i) * 6, y + H / 2 - p * H * 0.75, 8 + p * 13); g.globalAlpha = 1; }
    if (q.ripe && Math.random() < 0.3) this.burst(w / 2 + (Math.random() - 0.5) * S * 0.7, y + H / 2, 1, GOLD, 120);
    const bw = Math.min(320, w * 0.74), bx = (w - bw) / 2, by = y + H + Math.min(38, h * 0.09), at = (v: number) => bx + Math.min(1, v / Grill.BURNT) * bw, lg = g.createLinearGradient(bx, 0, bx + bw, 0); lg.addColorStop(0, '#f4e0d0'); lg.addColorStop(0.62, '#e89a3a'); lg.addColorStop(1, '#3a2018'); g.fillStyle = '#3a1d10'; g.beginPath(); g.roundRect(bx - 4, by - 4, bw + 8, 26, 13); g.fill(); g.fillStyle = lg; g.beginPath(); g.roundRect(bx, by, bw, 18, 9); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.fillStyle = GOLD; g.beginPath(); g.roundRect(at(1 - q.perfect), by - 3, at(1 + q.perfect) - at(1 - q.perfect), 24, 7); g.fill(); g.stroke(); dot(g, INK, at(q.cook), by + 9, 13); dot(g, '#fff', at(q.cook), by + 9, 9.5);
    for (let i = 0; i < q.n; i++) { const t = q.hits[i]; dot(g, '#3a1d10', w / 2 + (i - (q.n - 1) / 2) * 24, 22, 9); dot(g, t === 'perfect' ? GOLD : t === 'good' ? '#fff' : t ? '#8a5a44' : '#c9a88a60', w / 2 + (i - (q.n - 1) / 2) * 24, 22, 6.5); }
    this.settle(q.over, dt, 0.5);
  }
  /** The painted block, row by row as wide as what is left of it. Kept between frames: only the rows the tool has just touched are painted again. */
  private rows = document.createElement('canvas'); private rowsOf: Rules | null = null; private rowsKey = ''; private rowR: number[] = [];
  private turnedClay(g: Ctx, q: Clay, cx: number, top: number, end: number, wide: (y: number) => number) {
    const c = this.rows, { width, height } = g.canvas, key = `${width} ${height} ${this.w} ${top}`, k = c.getContext('2d')!;
    if (this.rowsOf !== q || this.rowsKey !== key) { this.rowsOf = q; this.rowsKey = key; this.rowR = []; c.width = width; c.height = height; k.scale(width / this.w, height / this.h); k.imageSmoothingQuality = 'high'; }
    for (let y = top, i = 0; y < end; y += 2, i++) { const r = wide(y); if (this.rowR[i] === r) continue; this.rowR[i] = r; k.clearRect(0, y, this.w, 2); putRows(k, 'p_clay', 0.17 + (0.67 * (y - top)) / (end - top), 0.012, cx - r, y, r * 2, 2.6); }
    g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, this.w, this.h); g.imageSmoothingEnabled = true;
  }
  /** The potter's wheel. The clay turns, so what the tool takes off one side is gone all round. */
  private wheel(g: Ctx, q: Clay, dt: number) {
    q.update(dt, this.hold); const { w, h } = this, tall = { pot: 1.3, vase: 1.9, bowl: 0.85, tea: 1, jar: 1.35 }[this.ware], R = Math.min(w * 0.33, h * 0.44, (h * 0.62) / tall), H = R * tall, cx = w / 2, foot = h * 0.8, top = foot - H, tilt = 0.147, spin = calm.matches ? 0 : this.t * 5;
    this.room(g, 'clay', '#fffef8', '#e8cf9c', '#fff4dc48', 0.8);
    // the wheel
    const disc = (y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx, y, r, r * 0.2, 0, 0, 7); g.fill(); }; const D = R * 1.32; if (!put(g, 'p_wheel', cx - D, foot - D * 0.16, D * 2, (D * 2) / ratio('p_wheel'))) disc(foot + 20, D, '#6d4526'); g.strokeStyle = '#ffffff48'; g.lineWidth = 3; for (const a of [0, 3.14]) { g.beginPath(); g.ellipse(cx, foot, D * 0.93, D * 0.93 * 0.147, 0, spin + a, spin + a + 0.7); g.stroke(); }
    // the body: a side line down the right, the foot, and the same line up the left
    const n = Clay.ROWS - 1, Y = (i: number) => top + (i / n) * H, side = (at: (i: number) => number) => { g.beginPath(); const a = at(0) * R, b = at(n) * R; g.ellipse(cx, top, a, a * tilt, 0, Math.PI, 0); for (let i = 1; i <= n; i++) g.lineTo(cx + at(i) * R, Y(i)); g.ellipse(cx, foot, b, b * tilt, 0, 0, Math.PI); for (let i = n; i >= 0; i--) g.lineTo(cx - at(i) * R, Y(i)); g.closePath(); };
    const cut = (i: number) => q.cut[i], goal = (i: number) => q.goal(i / n), wet = g.createLinearGradient(cx - R, 0, cx + R, 0); for (const [p, c] of [[0, '#c9713f'], [0.28, '#eda06c'], [0.45, '#f3b27f'], [0.75, '#cf7a48'], [1, '#a3552c']] as const) wet.addColorStop(p, c);
    side(cut); g.fillStyle = wet; g.fill(); const r0 = q.cut[0] * R;
    // the painted block, squeezed row by row to what is left of it, and its top
    const paint = has('p_clay'); if (paint) { g.save(); side(cut); g.clip(); this.turnedClay(g, q, cx, top, foot + R * tilt, (y) => q.cut[Math.min(n, Math.round(((y - top) / H) * n))] * R); g.restore(); g.save(); g.beginPath(); g.ellipse(cx, top, r0, r0 * tilt, 0, 0, 7); g.clip(); putRows(g, 'p_clay', 0, 0.147, cx - r0, top - r0 * tilt, r0 * 2, r0 * tilt * 2); g.restore(); side(cut); }
    g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#7d3f1f'; g.stroke();
    g.save(); side(cut); g.clip(); g.lineWidth = 1.5; for (let k = 0; k < 13; k++) { const i = Math.round(((k + 0.5) / 13) * n), r = q.cut[i] * R; g.strokeStyle = k % 2 ? '#8f4a2430' : '#ffe0c040'; g.beginPath(); g.ellipse(cx, Y(i), r, r * tilt, 0, 0, Math.PI); g.stroke(); const a = (spin + k * 1.9) % 6.283; if (a < Math.PI) dot(g, '#8f4a2450', cx + Math.cos(a) * r * 0.94, Y(i) + Math.sin(a) * r * tilt, 2.4); } g.restore();
    if (!paint) g.fillStyle = '#b8693c'; if (!paint) { g.beginPath(); g.ellipse(cx, top, r0 * 0.86, r0 * tilt * 0.8, 0, 0, 7); g.fill(); }
    // the shape hidden inside
    side(goal); g.fillStyle = '#fff3cf4d'; g.fill(); g.setLineDash([9, 6]); g.lineWidth = 3; g.strokeStyle = '#fffbe8'; g.stroke(); g.setLineDash([]);
    if (q.over) { if (this.phase === 'play') this.finish(q.stars); return; }
    // the tool, sliding down by itself
    const ty = top + Math.max(-0.1, q.y) * H, tx = cx + q.x * R, off = q.x - q.goal(q.y), on = q.y >= 0 && Math.abs(off) <= 0.07, tip = q.deep ? '#ff3b5c' : on ? GOLD : '#fff'; g.save(); g.translate(tx, ty); g.lineCap = 'round';
    g.strokeStyle = '#ffffffa0'; g.lineWidth = 2; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(0, 12); g.lineTo(0, Math.max(12, foot - ty)); g.stroke(); g.setLineDash([]);
    g.fillStyle = tip + '70'; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.rotate(-0.16); const tw = Math.max(96, Math.min(150, R * 0.95)), th = tw / ratio('p_carver'); if (!put(g, 'p_carver', 0, -th * TIP, tw, th)) { box(g, '#c48a4e', 30, -8, 78, 16, 8); box(g, '#e0b040', 26, -7, 12, 14, 3); g.strokeStyle = '#5b6270'; g.lineWidth = 7; g.beginPath(); g.ellipse(13, 0, 13, 10, 0, 0, 7); g.stroke(); g.strokeStyle = '#d5dbe6'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(13, 0, 13, 10, 0, 0, 7); g.stroke(); } g.restore();
    if (q.y >= 0 && q.x < 0.97 && Math.random() < 0.35) this.burst(tx, ty, 1, '#d98a58', 120);
    if (on && Math.floor(this.t * 5) !== this.beats) { this.beats = Math.floor(this.t * 5); sfx.blow(q.progress * 0.7); if (this.phase === 'play' && Math.random() < 0.5) this.burst(tx, ty, 2, GOLD, 90); }
    if (q.y >= 0 && !on) this.text(g, tr(off < 0 ? M.deep : M.thick), 16, 34, 21, off < 0 ? '#d02f3c' : '#8a5a30', 'left'); else if (on) this.text(g, tr(M.hot), 16, 34, 21, '#d07a00', 'left');
  }
  /** What has been chipped or painted so far, kept as a picture so that only what is new has to be drawn. */
  private layer = document.createElement('canvas'); private layerOf: Rules | null = null; private charging = false; private keyed = false; private spotAt: [number, number] = [0, 0]; private seen = 0;
  private slab() { const { w, h } = this, R = Math.min(w * 0.42, h * 0.43); return { cx: w / 2, cy: h * 0.5, R }; }
  /** Carving: the stone lies over the figure, and every strike opens a hole in it. */
  private chisel(g: Ctx, q: Carve, dt: number) {
    const { w, h } = this, { cx, cy, R } = this.slab(), S = 720, c = this.layer, stone = '#cdbfae';
    if (this.layerOf !== q) { this.layerOf = q; this.seen = 0; this.charging = false; c.width = c.height = S; const k = c.getContext('2d')!, r = S / 2; k.translate(r, r); k.scale(r * 0.98, r * 0.98); k.imageSmoothingQuality = 'high'; if (!put(k, 'p_slab', -1, -1, 2, 2)) { k.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, d = 0.965 + 0.035 * Math.sin(i * 7.3); k.lineTo(Math.cos(a) * d, Math.sin(a) * d); } k.closePath(); const f = k.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.1); f.addColorStop(0, light(stone, 0.4)); f.addColorStop(0.6, stone); f.addColorStop(1, dark(stone, 0.3)); k.fillStyle = f; k.fill(); k.lineWidth = 0.035; k.strokeStyle = dark(stone, 0.55); k.stroke(); k.save(); k.clip(); for (let i = 0; i < 150; i++) { const a = i * 2.4, d = Math.sqrt(i / 150); k.fillStyle = i % 2 ? '#fff6e640' : '#6d5a4838'; k.beginPath(); k.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.03 + (i % 5) * 0.012, 0.018 + (i % 3) * 0.008, a, 0, 7); k.fill(); } k.restore(); } k.setTransform(1, 0, 0, 1, 0, 0); }
    q.update(dt, this.hold && this.charging);
    if (this.phase === 'play' || this.phase === 'guide') {
      if (this.hold && !this.charging && !q.over) { this.charging = true; q.power = 0; }
      if (this.charging) { if (this.keyed) { if (q.power === 0) this.spotAt = q.aim(); } else this.spotAt = [(this.px * w - cx) / R, (this.py * h - cy) / R]; }
      if (this.charging && !this.hold) { this.charging = false; const [x, y] = this.spotAt, r = q.strike(x, y), X = cx + x * R, Y = cy + y * R; if (r === 'nick') { this.shake = 1; sfx.nope(); this.say(tr(M.nick), '#d02f3c'); } else if (r) { this.kick = 1; sfx.hit(q.hits.length, r > 60); this.burst(X, Y, 8 + Math.min(14, r / 8), light(stone, 0.2), 230); this.burst(X, Y, 3, GOLD); if (this.phase === 'play') navigator.vibrate?.(10); } }
    }
    const k = c.getContext('2d')!; for (; this.seen < q.hits.length; this.seen++) { const o = q.hits[this.seen], X = S / 2 + (o.x * S * 0.98) / 2, Y = S / 2 + (o.y * S * 0.98) / 2, r = (o.r * S * 0.98) / 2, path = (e: number) => { k.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, d = r * e * (1 + 0.07 * Math.sin(i * 5.1 + this.seen * 2)), out = Math.hypot(X + Math.cos(a) * d - S / 2, Y + Math.sin(a) * d - S / 2) > S * 0.44 ? 1.18 : 1; k.lineTo(X + Math.cos(a) * d * out, Y + Math.sin(a) * d * out); } k.closePath(); }; k.globalCompositeOperation = 'source-atop'; path(1.09); k.fillStyle = '#5b493aa0'; k.fill(); k.globalCompositeOperation = 'destination-out'; path(1); k.fillStyle = '#000'; k.fill(); k.globalCompositeOperation = 'source-over'; }
    this.room(g, 'carve', '#fffef8', '#d9c9b0', '#fff4dc40', 0.7);
    g.save(); g.translate(cx + (calm.matches ? 0 : Math.sin(this.t * 60) * this.shake * 4), cy);
    const B = R * 1.2, fig = (k: Ctx) => { k.translate(B, B); k.scale(R, R); figure(k, q.motif, '#f1ddb8'); };
    this.kept(g, 'slab', `${q.motif}`, -B, -B, B * 2, B * 2, (k) => { k.save(); k.translate(B, B); k.fillStyle = '#3a1d1040'; k.beginPath(); k.ellipse(0, R * 0.1, R * 1.08, R * 1.05, 0, 0, 7); k.fill(); dot(k, '#7c6654', 0, 0, R * 1.06); dot(k, '#a08a74', 0, 0, R); k.restore(); fig(k); }); g.drawImage(c, -R / 0.98, -R / 0.98, (R * 2) / 0.98, (R * 2) / 0.98);
    g.globalAlpha = q.progress ** 2; this.kept(g, 'figure', `${q.motif}`, -B, -B, B * 2, B * 2, fig); g.globalAlpha = 1; this.kept(g, 'face', `${q.motif}`, -B, -B, B * 2, B * 2, (k) => { k.translate(B, B); k.scale(R, R); face(k, q.motif, '#f1ddb8'); }); if (!q.over) this.kept(g, 'hint', `${q.motif}`, -B, -B, B * 2, B * 2, (k) => { k.translate(B, B); k.scale(R, R); hint(k, q.motif, 3 / R); }); // the figure comes out of the stone as the work goes on
    if (this.charging) { const [x, y] = this.spotAt, r = q.r * R, ok = q.safe(x, y), C = ok ? GOLD : '#ff3b5c'; g.fillStyle = C + '55'; g.strokeStyle = C; g.lineWidth = 4; g.beginPath(); g.arc(x * R, y * R, r, 0, 7); g.fill(); g.stroke(); }
    else if (this.phase === 'play' && !q.over && (this.keyed || q.hits.length === 0)) { const [x, y] = q.aim(); g.setLineDash([6, 6]); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x * R, y * R, 0.14 * R, 0, 7); g.stroke(); g.setLineDash([]); }
    // the chisel stands on the spot, leaning away, and the mallet comes down on it
    if (this.charging || this.kick > 0) { const [x, y] = this.spotAt; g.translate(x * R, y * R); g.rotate(0.62); const L = Math.max(64, R * 0.55), up = this.charging ? 10 + q.power * 34 : 0; if (!put(g, 'p_chisel', (-L * ratio('p_chisel')) / 2, -L, L * ratio('p_chisel'), L)) { poly(g, '#c9d2de', [0, 0, -7, -14, -6, -L * 0.5, 6, -L * 0.5, 7, -14], 2); box(g, '#c48a4e', -9, -L, 18, L * 0.52, 7); } if (!put(g, 'p_mallet', -L * 0.21, -L - (L * 1.05) / ratio('p_mallet') - up, L * 1.05, (L * 1.05) / ratio('p_mallet'))) { box(g, '#a9713f', 8, -L - 26 - up, L * 0.75, 12, 5); box(g, '#8a5a34', -26, -L - 40 - up, 46, 38, 9); } }
    g.restore();
    if (this.charging) { const ok = q.safe(...this.spotAt); this.text(g, tr(!ok ? M.deep : q.power < 1 ? M.bigger : M.hot), 16, 34, 21, ok ? '#8a5a30' : '#d02f3c', 'left'); }
    this.bar(g, q.progress, w); if (q.over && this.kick === 0) this.finish(q.stars);
  }
  /** How far along the piece is, at the lower edge. */
  private bar(g: Ctx, p: number, w: number) { const W = Math.min(260, w * 0.5), x = (w - W) / 2, y = this.h - 16; g.fillStyle = '#5a331860'; g.beginPath(); g.roundRect(x, y, W, 9, 5); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.roundRect(x, y, Math.max(9, W * p), 9, 5); g.fill(); }
  private pots() { const { w, h } = this, n = PAINTS.length, side = w > h * 1.75, r = side ? Math.min(h * 0.12, 30) : Math.min((w - 16) / n / 2.25, 30); return PAINTS.map((_, i) => (side ? { x: w - r * 1.6 - (2 - (i % 3)) * r * 2.45, y: h / 2 + (Math.floor(i / 3) - 1) * r * 2.5, r } : { x: w / 2 + (i - (n - 1) / 2) * r * 2.22, y: h - r - 10, r })); }
  /** Where the paper is. */
  private board() { const { w, h } = this, p = this.pots()[0], side = w > h * 1.75, W = Math.min(side ? p.x - p.r - 60 : w - 44, ((side ? h - 46 : p.y - p.r - 50) * 4) / 3), H = W * 0.75; return { x: (side ? (p.x - p.r) / 2 : w / 2) - W / 2, y: (side ? h / 2 + 10 : 34 + (p.y - p.r - 34) / 2) - H / 2, w: W, h: H }; }
  /** Painting: one area after the other, from the back of the picture to the front. */
  private easel(g: Ctx, q: Paint, dt: number) {
    const { w, h } = this, b = this.board(), c = this.layer, W = 960, H = 720, k = c.getContext('2d')!;
    if (this.layerOf !== q) { this.layerOf = q; c.width = W; c.height = H; k.clearRect(0, 0, W, H); }
    const A = SCENES[q.scene].areas, X = (x: number) => b.x + x * b.w, Y = (y: number) => b.y + y * b.h;
    if (this.phase !== 'reveal' && !q.choosing && !q.over) {
      if (this.hold) { const [x, y] = this.keyed && this.phase === 'play' ? q.auto(dt) : [(this.px * w - b.x) / b.w, (this.py * h - b.y) / b.h], from = q.brush ?? { x, y }; q.stroke(x, y); k.save(); k.scale(W, H); k.beginPath(); for (const o of A[q.i].b) trace(k, o); k.clip(); k.scale(1 / W, 1 / H); k.lineCap = 'round'; k.lineJoin = 'round'; const C = PAINTS[q.cols[q.i]]; for (const [o, col, l] of [[0, C, 2], [-0.45, light(C, 0.45) + '30', 0.5], [0.4, dark(C, 0.25) + '26', 0.4]] as const) { k.strokeStyle = col; k.lineWidth = q.r * W * l; k.beginPath(); k.moveTo(from.x * W, (from.y + o * q.r) * H); k.lineTo(x * W + 0.1, (y + o * q.r) * H); k.stroke(); } k.restore(); if (Math.floor(this.t * 6) !== this.beats) { this.beats = Math.floor(this.t * 6); sfx.blow(q.share * 0.6); } } else q.lift();
    }
    const i = q.i, end = q.update(dt); if (end) { this.hold = false; if (end === 'full') { k.save(); k.scale(W, H); area(k, q.scene, i, PAINTS[q.cols[i]]); k.restore(); } if (this.phase === 'play' || end === 'full') { this.scored(end === 'full', i, b.x + b.w / 2, b.y + b.h / 2); this.say(tr(end === 'full' ? M.full : M.dried), end === 'full' ? '#e07a00' : '#8a5a30'); } }
    this.room(g, 'paint', '#fffef8', '#e6d3ae', '#fff4dc40', 0.7);
    if (!put(g, 'p_easel', b.x - b.w / 16, b.y - b.h / 12, b.w * 1.125, (b.h * 7) / 6)) box(g, '#c08a52', b.x - 12, b.y - 12, b.w + 24, b.h + 24, 8); g.fillStyle = '#fffaf0'; g.fillRect(b.x, b.y, b.w, b.h); g.drawImage(c, b.x, b.y, b.w, b.h);
    // the lines of the drawing: what is still to come is faint, the area to fill now is bright
    g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip(); g.translate(b.x, b.y); g.scale(b.w, b.h); g.lineJoin = 'round';
    for (let n = q.i; n < q.areas; n++) for (const o of A[n].b) { g.beginPath(); trace(g, o); g.setLineDash(n > q.i ? [0.012, 0.012] : []); g.lineWidth = n > q.i ? 0.005 : 0.013; g.strokeStyle = n > q.i ? '#8a644070' : `rgba(255,122,40,${0.65 + 0.35 * Math.sin(this.t * 5)})`; g.stroke(); } g.restore(); g.setLineDash([]);
    if (!q.over && !q.choosing) { const p = q.left / q.dry; g.fillStyle = '#5a331850'; g.beginPath(); g.roundRect(b.x, b.y - 25, b.w, 10, 5); g.fill(); g.fillStyle = p < 0.3 ? '#ff3b5c' : '#4aa8e0'; g.beginPath(); g.roundRect(b.x, b.y - 25, Math.max(10, b.w * p), 10, 5); g.fill(); }
    this.pots().forEach((o, n) => { const on = !q.choosing && q.cols[q.i] === n, aim = q.choosing && (this.keyed || this.phase === 'play') && q.cur === n && this.keyed, bob = q.choosing && !calm.matches ? Math.sin(this.t * 4 + n * 0.7) * 2 : 0, r = o.r * (on || aim ? 1.12 : 0.96); g.globalAlpha = q.choosing || on ? 1 : 0.55; dot(g, '#5a331850', o.x, o.y + 4 + bob, r); if (!putMid(g, 'p_pot', o.x, o.y + bob, r * 2.1)) { dot(g, '#8a5a34', o.x, o.y + bob, r); dot(g, '#f3dcb4', o.x, o.y + bob, r * 0.88); } dot(g, PAINTS[n], o.x, o.y + bob, r * (has('p_pot') ? 0.81 : 0.7)); g.fillStyle = '#ffffff80'; g.beginPath(); g.ellipse(o.x - r * 0.22, o.y - r * 0.28 + bob, r * 0.2, r * 0.11, -0.5, 0, 7); g.fill(); if (on || aim) { g.lineWidth = 4; g.strokeStyle = '#fff'; g.beginPath(); g.arc(o.x, o.y + bob, r, 0, 7); g.stroke(); } g.globalAlpha = 1; });
    if (q.brush) { const x = X(q.brush.x), y = Y(q.brush.y), L = Math.max(70, b.w * 0.24); g.save(); g.translate(x, y); g.rotate(0.6); const C = PAINTS[q.cols[q.i]] ?? '#fff'; if (put(g, 'p_brush', (-L * ratio('p_brush')) / 2, -L, L * ratio('p_brush'), L)) { g.globalCompositeOperation = 'multiply'; g.fillStyle = C; g.beginPath(); g.moveTo(-L * 0.1, -L * 0.24); g.quadraticCurveTo(-L * 0.1, -L * 0.13, 0, -L * 0.01); g.quadraticCurveTo(L * 0.1, -L * 0.13, L * 0.1, -L * 0.24); g.quadraticCurveTo(0, -L * 0.19, -L * 0.1, -L * 0.24); g.fill(); g.globalCompositeOperation = 'source-over'; } else { box(g, '#c48a4e', -5, -L, 10, L * 0.66, 5); box(g, '#d5dbe6', -8, -L * 0.42, 16, L * 0.16, 3); g.fillStyle = C; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-9, -L * 0.27); g.quadraticCurveTo(-13, -8, 0, 4); g.quadraticCurveTo(13, -8, 9, -L * 0.27); g.closePath(); g.fill(); g.stroke(); } g.restore(); }
    if (!q.over) this.text(g, `${tr(A[q.i].name)}${q.choosing ? ' · ' + tr(M.choose) : ''}`, 14, 28, 20, '#8a5a30', 'left');
    if (q.over && this.kick === 0) this.finish(this.phase === 'guide' ? 3 : q.stars);
  }
  private get ware(): Ware { return this.job?.clay?.ware ?? 'pot'; }
  /** A painted upright bar around the box a game measures in. */
  private gauge(g: Ctx, id: string, x: number, y: number, w: number, h: number) { return putFrame(g, id, x - 10, y - 12, w + 20, h + 24, 44, 20); }
  private scene(g: Ctx) {
    const { w, h } = this, k = this.spot ?? 'meadow', bg = sheet('scene_' + k); if (bg) { const z = Math.max(w / bg.width, h / bg.height); this.backdrop(g, k, (q) => q.drawImage(bg, (w - bg.width * z) / 2, (h - bg.height * z) * 0.6, bg.width * z, bg.height * z)); return; }
    const C = { meadow: ['#bfe8f5', '#f3f9d8', '#9fcf5a'], forest: ['#a8d8b0', '#e0f0c0', '#6f9a4a'], river: ['#bfe8f5', '#e8f8f0', '#5ab4d8'], cave: ['#4a3f78', '#7a6ab0', '#5a5078'], hill: ['#2a2f68', '#6a5aa8', '#4a5a88'] }[k];
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, C[0]); q.addColorStop(0.75, C[1]); g.fillStyle = q; g.fillRect(0, 0, w, h);
    if (k === 'cave') for (let i = 0; i < 9; i++) { const x = (w * (i + 0.5)) / 9, s = 26 + ((i * 37) % 30); poly(g, i % 2 ? '#6a5aa0' : '#8f7fd0', [x - 18, 0, x + 18, 0, x + 3, s], 2); poly(g, ['#8fe0f0', '#f0a8e0', '#ffe08a'][i % 3], [x - 12, h, x, h - s, x + 12, h], 2); }
    else { if (k === 'hill') { for (let i = 0; i < 34; i++) dot(g, '#fff6c8', (i * 97.3) % w, (i * 53.7) % (h * 0.5), 1 + (i % 3) * 0.7 + Math.sin(this.t * 2 + i) * 0.4); dot(g, '#fff3c0', w * 0.84, h * 0.17, 30); dot(g, '#454a88', w * 0.84 + 13, h * 0.17 - 7, 25); } else for (let i = 0; i < 3; i++) { const x = ((i * w) / 2.4 + this.t * 6) % (w + 160) - 80; g.fillStyle = '#ffffffb0'; g.beginPath(); g.ellipse(x, 34 + i * 17, 46, 13, 0, 0, 7); g.ellipse(x + 20, 26 + i * 17, 26, 15, 0, 0, 7); g.fill(); }
      if (k === 'forest') for (let i = 0; i < 7; i++) { const x = (w * (i + 0.5)) / 7; g.fillStyle = '#8a6240'; g.fillRect(x - 6, h * 0.26, 12, h * 0.4); oval(g, i % 2 ? '#7fae55' : '#92bf62', x, h * 0.24, w * 0.09, h * 0.15, 0, 0); }
      g.fillStyle = C[2]; g.beginPath(); g.moveTo(0, h * 0.8); g.quadraticCurveTo(w * 0.3, h * 0.68, w * 0.6, h * 0.78); g.quadraticCurveTo(w * 0.85, h * 0.85, w, h * 0.74); g.lineTo(w, h); g.lineTo(0, h); g.fill(); }
  }
  private icon(g: Ctx, id: string, x: number, y: number, s: number, r = 0) { g.save(); g.translate(x, y); g.rotate(r); const m = this.image(id); if (m) { const a = m as HTMLImageElement, W = a.width, H = a.height, q = s / Math.max(W, H); g.drawImage(m, (-W * q) / 2, (-H * q) / 2, W * q, H * q); } else { g.translate(-s / 2, -s / 2); drawIcon(g, id, s); } g.restore(); }
  /** A mischief-maker. Its two pictures share one box, so the body stays put when they change. */
  private foe(g: Ctx, x: number, y: number, s: number, frame = 0, r = 0) { const id = `tr_${this.trap}_`, k = id + (has(id + frame) ? frame : 0); if (!has(k)) return this.icon(g, this.trap, x, y, s, r); g.save(); g.translate(x, y); g.rotate(r); putMid(g, k, 0, 0, s * 1.2); g.restore(); }
  private score(g: Ctx, s: string) { this.text(g, s, this.w - 16, 34, 22, '#fff', 'right'); }
  private play(g: Ctx, q: Basket | Pop | Fish | Match | Echo | Ring, dt: number) {
    const { w, h } = this; this.scene(g); if (!(q instanceof Ring)) this.friend(g, (q.tier ? q.aid.guard : 0) + (q instanceof Fish ? 0 : q.aid.grace)); this.cool = Math.max(0, this.cool - dt);
    if (q instanceof Basket) {
      q.x += (this.px - q.x) * Math.min(1, dt * 16); if (q.aid.light) for (const d of q.landing) { const x = d.x * w, y = h * 0.93, r = d.trap ? 26 : 32, a = g.createRadialGradient(x, y, 2, x, y, r); a.addColorStop(0, d.trap ? '#ff2a3c' : '#fff3a0'); a.addColorStop(1, d.trap ? '#ff2a3c00' : '#fff3a000'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = d.trap ? '#ff2a3c' : '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 0.28, 0, 0, 7); g.stroke(); }
      for (const ok of q.update(dt)) if (ok === 'trap') this.ouch(q); else if (ok === 'got') { sfx.hit(q.got % 10, true); this.kick = 1; this.burst(q.x * w, h * 0.8, 7, '#ffd0e0'); }
      for (const d of q.drops) { if (d.hit) continue; const p = q.pos(d); if (p.y > 0 && p.y < 1.1) { const x = p.x * w, y = p.y * h * 0.94, s = Math.min(54, h * 0.15); if (d.trap) this.foe(g, x, y, s * 1.3, Math.floor(this.t * 9 + d.sway) % 2, Math.sin(this.t * 6 + d.sway) * 0.12); else this.icon(g, this.icons[d.kind], x, y, s, Math.sin(p.y * 9 + d.sway) * 0.5); } }
      const bw = q.half * w * 1.05, y = h * 0.8 + this.kick * 5; if (has('p_basket')) { const W = bw * 2.1, H = W / ratio('p_basket'), k = Math.min(1, (h * 0.42) / H); put(g, 'p_basket', q.x * w - W / 2, h * 0.97 - H * k + this.kick * 5, W, H * k); this.score(g, `${q.got}/${q.n}`); this.lives(g, q); return this.close(q); } line(g, '#8a5a30', 7, () => g.ellipse(q.x * w, y + 2, bw * 0.8, h * 0.13, 0, Math.PI, 0)); shape(g, '#d9a05c', () => { g.moveTo(q.x * w - bw, y); g.lineTo(q.x * w + bw, y); g.lineTo(q.x * w + bw * 0.74, y + h * 0.14); g.lineTo(q.x * w - bw * 0.74, y + h * 0.14); g.closePath(); }, { box: [q.x * w - bw, y, bw * 2, h * 0.14] }); line(g, '#a9713f', 2.4, () => { for (const v of [0.35, 0.7]) { g.moveTo(q.x * w - bw * (1 - v * 0.24), y + h * 0.14 * v); g.lineTo(q.x * w + bw * (1 - v * 0.24), y + h * 0.14 * v); } }); this.score(g, `${q.got}/${q.n}`);
    } else if (q instanceof Pop) {
      q.update(dt); if (q.aid.light) for (const u of q.soon) { const c = this.cells(3, 3)[u.hole], x = c.x + c.w / 2, y = c.y + c.h * 0.62, r = c.w * 0.62, a = g.createRadialGradient(x, y, 3, x, y, r); a.addColorStop(0, u.trap ? '#ff2a3c' : '#ffe98a'); a.addColorStop(1, u.trap ? '#ff2a3c00' : '#ffe98a00'); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = u.trap ? '#ff2a3c' : '#fff'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, c.y + c.h * 0.74, c.w * 0.56, c.h * 0.3, 0, 0, 7); g.stroke(); }
      this.cells(3, 3).forEach((c, i) => { const x = c.x + c.w / 2, y = c.y + c.h * 0.74, u = q.up(i); if (has('p_hole')) { const W = c.w * 1.06; put(g, 'p_hole', x - W / 2, y - W / ratio('p_hole') / 2, W, W / ratio('p_hole')); } else oval(g, '#7a5432', x, y, c.w * 0.42, c.h * 0.17); if (u) { const a = q.t - u.at, up = Math.min(1, a * 7, (q.stay - a) * 7), s = c.w * 0.66; g.save(); g.beginPath(); g.rect(c.x - 20, c.y - 40, c.w + 40, y - c.y + 40); g.clip(); const v = y - s * 0.42 + (1 - up) * s, z = Math.sin(a * 9) * 0.06; if (u.trap) this.foe(g, x, v, s, +(a > 0.35), z); else this.icon(g, this.icons[(u.kind + 1) % this.icons.length], x, v, s, z); g.restore(); } if (has('p_hole')) return; g.strokeStyle = '#5a3a20'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, c.w * 0.42, c.h * 0.17, 0, 0, Math.PI); g.stroke(); });
      this.score(g, `${q.got}/${q.n}`);
    } else if (q instanceof Fish) {
      if (q.update(dt, this.hold)) this.ouch(q); if (q.on && Math.floor(q.t * 5) !== this.beats) { this.beats = Math.floor(q.t * 5); sfx.blow(q.progress); }
      const x0 = w * 0.62, bw = Math.min(110, w * 0.24), top = 22, H = h - 44, Y = (v: number) => top + H * (1 - v), net = has('mi_catch'); if (!this.gauge(g, 'mi_lane', x0, top, bw, H)) { g.fillStyle = '#2f7fa8'; g.beginPath(); g.roundRect(x0, top - 6, bw, H + 12, 18); g.fill(); }
      if (net) { const y = Math.max(top, Y(q.y + q.half)), H2 = Math.min(top + H, Y(q.y - q.half)) - y; if (q.on) { g.fillStyle = '#d8ff9a80'; g.beginPath(); g.roundRect(x0 + 10, y + 5, bw - 20, H2 - 10, 10); g.fill(); } g.globalAlpha = q.on ? 1 : 0.8; putFrame(g, 'mi_catch', x0 + 4, y, bw - 8, H2, 56, 22); g.globalAlpha = 1; } else {
      g.fillStyle = q.on ? '#b8f07a' : '#ffffff80'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.roundRect(x0 + 6, Y(q.y + q.half), bw - 12, H * q.half * 2, 14); g.fill(); g.stroke(); }
      for (const k of q.near) { const r = bw * 0.5; if (!k.live) g.globalAlpha = 0.35 + 0.3 * Math.sin(q.t * 18); else { g.fillStyle = '#ff3b5c55'; g.beginPath(); g.arc(x0 + bw / 2, Y(k.y), r * 0.86, 0, 7); g.fill(); } this.foe(g, x0 + bw / 2, Y(k.y), r * (k.live ? 1.5 : 1.2), +k.live, k.live ? Math.sin(q.t * 7) * 0.08 : 0); g.globalAlpha = 1; }
      if (q.tier) { g.fillStyle = '#ff3b5c'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x0 + bw / 2, Y(q.y), 6, 0, 7); g.fill(); g.stroke(); }
      if (q.aid.light) { g.globalAlpha = 0.4; this.icon(g, 'fish', x0 + bw / 2, Y(q.ahead), bw * 0.5); g.globalAlpha = 1; }
      this.icon(g, 'fish', x0 + bw / 2, Y(q.fish), bw * 0.62, Math.sin(q.t * 8) * 0.15); const px = x0 + bw + 14; g.fillStyle = '#0004'; g.beginPath(); g.roundRect(px, top, 20, H, 10); g.fill(); g.fillStyle = GOLD; const ph = Math.max(20, H * q.progress); g.beginPath(); g.roundRect(px, top + H - ph, 20, ph, 10); g.fill();
      const bx = w * 0.3, by = h * 0.76 + Math.sin(this.t * 3) * 4 + (q.on ? 6 : 0); const tip = w * (has('p_rod') ? 0.2 : 0.05); line(g, '#ffffffc0', 2, () => { g.moveTo(tip, h * 0.12); g.quadraticCurveTo(bx, h * 0.2, bx, by - 14); }); if (has('p_rod')) { const H = h * 0.62, W = H * ratio('p_rod'); put(g, 'p_rod', tip - W * 0.99, h * 0.11, W, H); } else line(g, '#a9713f', 8, () => { g.moveTo(-10, h * 0.5); g.lineTo(w * 0.05, h * 0.12); }); g.strokeStyle = '#ffffff90'; g.lineWidth = 3; for (const r of [26, 42]) { g.beginPath(); g.ellipse(bx, by + 6, r + Math.sin(this.t * 4) * 3, r * 0.3, 0, 0, 7); g.stroke(); } if (!putMid(g, 'p_float', bx, by - 4, 46)) { oval(g, '#fff', bx, by, 12, 15); shape(g, '#e8483c', () => g.ellipse(bx, by, 12, 15, 0, Math.PI, 0), { flat: true }); }
    } else if (q instanceof Match) {
      q.update(dt); const col = ['#8fe0f0', '#f59ad0', '#ffd24a', '#a8e080', '#ff9a5a', '#b8a0ff'];
      this.cards(q).forEach((c, i) => { const up = q.up(i); if (q.found.has(i)) g.globalAlpha = 0.55; if (!up && put(g, 'p_card_back', c.x, c.y, c.w, c.h)) return; box(g, up ? '#fff4dc' : '#8f7fd0', c.x, c.y, c.w, c.h, 14); const x = c.x + c.w / 2, y = c.y + c.h / 2, s = c.w * 0.3; if (up) { const k = q.cards[i], m = col[k]; if (k < 0) { box(g, '#ffc9c0', c.x, c.y, c.w, c.h, 14); this.foe(g, x, y, c.w * 0.72); return; } if (putMid(g, 'mi_gem_' + k, x, y, c.w * 0.74)) { g.globalAlpha = 1; return; } if (k % 3 === 0) poly(g, m, [x, y - s, x + s * 0.75, y, x, y + s, x - s * 0.75, y]); else if (k % 3 === 1) poly(g, m, [x - s * 0.5, y - s * 0.8, x + s * 0.5, y - s * 0.8, x + s, y - s * 0.1, x, y + s, x - s, y - s * 0.1]); else poly(g, m, [x - s * 0.8, y + s * 0.8, x - s * 0.6, y - s * 0.4, x - s * 0.1, y + s * 0.1, x + s * 0.2, y - s, x + s * 0.8, y + s * 0.8]); dot(g, '#ffffffc0', x - s * 0.25, y - s * 0.2, 3.5); } else { line(g, light('#8f7fd0', 0.4), 4, () => { g.moveTo(x, y - s * 0.7); g.lineTo(x, y + s * 0.7); g.moveTo(x - s * 0.7, y); g.lineTo(x + s * 0.7, y); }); } g.globalAlpha = 1; });
    } else if (q instanceof Echo) {
      const was = q.lit; q.update(dt); const lit = q.lit; if (lit && lit.n !== was?.n) { if (lit.trap) sfx.nope(); else sfx.bell(lit.i); } const col = ['#ff9dba', '#ffd24a', '#9fe08a', '#8fd0ff', '#c8a8ff'];
      this.buds().forEach((b, i) => { const red = !!lit?.trap && lit.i === i, on = lit?.i === i || q.hint === i || (this.cool > 0 && this.pressed === i), id = 'p_glow_flower_' + ['pink', 'yellow', 'green', 'blue', 'violet'][i]; if (has(id)) { if (on) { const a = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r * 2.4); a.addColorStop(0, red ? '#ff2a3c' : '#fffbd0'); a.addColorStop(1, red ? '#ff2a3c00' : '#fffbd000'); g.fillStyle = a; g.beginPath(); g.arc(b.x, b.y, b.r * 2.4, 0, 7); g.fill(); } if (red && has('tr_redbud_0')) { this.foe(g, b.x, b.y, b.r * 2.3, 0, Math.sin(this.t * 12) * 0.05); return; } const W = b.r * (on ? 2.5 : 2.2), H = W / ratio(id); g.filter = on ? 'brightness(1.18)' : 'brightness(.78)'; put(g, id, b.x - W / 2, b.y - H * 0.38, W, H); g.filter = 'none'; if (red) this.icon(g, 'no', b.x, b.y, b.r * 1.1); return; } line(g, '#4c7a4a', 7, () => { g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + 8, b.y + 60, b.x, h); }); if (on) { const a = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r * 2.2); a.addColorStop(0, '#fffbd0'); a.addColorStop(1, '#fffbd000'); g.fillStyle = a; g.beginPath(); g.arc(b.x, b.y, b.r * 2.2, 0, 7); g.fill(); } const c = on ? light(col[i], 0.45) : dark(col[i], 0.18); for (let p = 0; p < 6; p++) { const a = (p / 6) * 6.283; oval(g, c, b.x + Math.cos(a) * b.r * 0.56, b.y + Math.sin(a) * b.r * 0.56, b.r * 0.42, b.r * 0.42, 0, 2); } dot(g, on ? '#fffbe0' : '#f0c85a', b.x, b.y, b.r * 0.36); });
      if (!(this.word && this.word.t < 0.6)) this.text(g, tr(q.showing ? M.watch : M.yours), w / 2, 40, 24, '#fff', 'center'); this.score(g, `${Math.min(3, q.round + 1)}/3`); 
    } else {
      if (q.update(dt)) { sfx.miss(); this.shake = 1; }
      const s = Math.min(w * 0.42, h * 0.62), cx = w / 2 + Math.sin(this.t * 40) * this.shake * 5, cy = h * 0.6 - this.kick * 18; g.fillStyle = '#0003'; g.beginPath(); g.ellipse(w / 2, h * 0.6 + s * 0.42, s * 0.4, 10, 0, 0, 7); g.fill(); g.save(); g.translate(cx - s / 2, cy - s / 2); drawCritter(g, this.critter!, s, this.kick > 0.1, [0, 2, 0, 3][Math.floor(this.t * 4) % 4]); g.restore();
      const hx = w / 2, hy = h * 0.45, R = Math.min(w, h) * 0.46; this.icon(g, 'heart', hx, hy, R * 0.6); { const near = Math.abs(q.r - 0.3) <= 0.13, d = Math.max(4, R * q.r); if (near) { g.lineWidth = 12; g.strokeStyle = '#ffd24acc'; g.beginPath(); g.arc(hx, hy, d, 0, 7); g.stroke(); } if (!putMid(g, 'mi_ring', hx, hy, d * 2.36)) { g.lineWidth = 7; g.strokeStyle = near ? GOLD : '#ffffff'; g.beginPath(); g.arc(hx, hy, d, 0, 7); g.stroke(); } }
      for (let i = 0; i < 3; i++) this.icon(g, 'heart', 30 + i * 36, 30, i < q.hits ? 32 : 18);
    }
    if (!(q instanceof Ring)) this.lives(g, q); this.close(q);
  }
  /** Hearts left on the harder levels, and a red edge right after a trap. */
  private lives(g: Ctx, q: Trips) { if (q instanceof Match && q.peek > 0) this.text(g, tr(M.peek), this.w / 2, 32, 22, '#fff', 'center'); if (!q.tier) return; this.sting(g); for (let i = 0; i < HEARTS; i++) { g.globalAlpha = i < q.hearts ? 1 : 0.25; this.icon(g, 'heart', 26 + i * 32, 26, i < q.hearts ? 28 : 20); } g.globalAlpha = 1; }
  private sting(g: Ctx) { if (this.shake <= 0) return; const { w, h } = this, a = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.65); a.addColorStop(0, '#ff2a3c00'); a.addColorStop(1, '#ff2a3c'); g.globalAlpha = this.shake * 0.6; g.fillStyle = a; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  private close(q: Trips | Ring) { if (!(q instanceof Ring) && q.saved) { q.saved = null; this.helped(); } if (q.over && this.kick === 0 && this.shown === 0) this.finish(q.stars); }
  endLine = '';

  private reveal(g: Ctx) {
    if (this.trip) return this.bye(g);
    const { t, w, h } = this, cx = w / 2, cy = h * 0.46, k = Math.min((h * 0.72) / 440, (w * 0.86) / 520), OPEN = 0.95;
    this.back(g, t < OPEN ? '#7a5638' : '#fffbe8', t < OPEN ? '#2f1c10' : '#ffc766');
    if (t < OPEN) { // the held breath
      const p = t / OPEN; g.globalAlpha = 0.25 + p * 0.75; g.drawImage(this.white, cx - 260 * k * (0.7 + p * 0.25), cy - 220 * k * (0.7 + p * 0.25), 520 * k * (0.7 + p * 0.25), 440 * k * (0.7 + p * 0.25)); g.globalAlpha = 1; return;
    }
    if (this.shown === 0) { this.shown = 1; sfx.reveal(); navigator.vibrate?.([20, 40, 60]); for (const c of [GOLD, '#ff7a4a', '#fff', this.dye]) this.burst(cx, cy, 16, c, 360); }
    const q = t - OPEN, turn = calm.matches ? 0 : t * 0.35;
    g.save(); g.translate(cx, cy); g.rotate(turn); g.fillStyle = '#ffffff70'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 0.08, -w); g.lineTo(w * 0.08, -w); g.fill(); } g.restore();
    const z = k * (1 + Math.exp(-q * 5) * Math.cos(q * 16) * 0.28); g.drawImage(this.item, cx - 260 * z, cy - 220 * z, 520 * z, 440 * z);
    // what the hand made, seen from close by
    if (!this.byPet && (this.game instanceof Carve || this.game instanceof Paint)) { const r = Math.min(w * 0.15, h * 0.18) * Math.min(1, q * 4), x = w - r - 16, y = r + 16, s = this.game.mark; g.save(); g.translate(x, y); if (this.game instanceof Carve) { g.scale(r, r); carved(g, s, '#d9c3a0'); } else { box(g, '#c08a52', -r - 5, -r * 0.75 - 5, r * 2 + 10, r * 1.5 + 10, 6); g.translate(-r, -r * 0.75); g.scale(r * 2, r * 1.5); painting(g, s); } g.restore(); }
    if (q < 0.22) { g.globalAlpha = 1 - q / 0.22; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    const sy = h - 40, r = Math.min(26, h * 0.08);
    for (let i = 0; i < 3; i++) {
      const a = q - 0.55 - i * 0.28, on = i < this.stars, x = cx + (i - 1) * r * 2.5;
      this.star(g, x, sy, r, '#c9a56a66', '#8a6440'); if (!on || a < 0) continue;
      if (this.shown === i + 1) { this.shown++; sfx.star(i); this.burst(x, sy, 10, GOLD, 200); }
      this.star(g, x, sy, r * (1 + Math.max(0, 1 - a * 5) * 1.3), GOLD, '#a35a00');
    }
    if (q > 0.55 + this.stars * 0.28 && $('mGo').hidden) { $('mHint').textContent = this.job?.note?.(this.stars as Stars, this.shape) ?? tr(STAR[this.stars as Stars]); $('mGo').textContent = this.use; $('mGo').hidden = false; $('mGo').focus({ preventScroll: true }); }
  }
  /** End of a trip: only the stars, the loot is shown on the next card. */
  private bye(g: Ctx) {
    const { t, w, h } = this, ring = this.game instanceof Ring ? this.game : null; this.scene(g); if (!ring) this.friend(g);
    if (this.shown === 0) { this.shown = 1; if (!ring || ring.caught) sfx.reveal(); else sfx.hush(); if (!ring || ring.caught) for (const c of [GOLD, '#ff9dba', '#fff']) this.burst(w / 2, h * 0.45, 14, c, 320); }
    if (ring) { const s = Math.min(w * 0.5, h * 0.66), y = ring.caught ? -Math.abs(Math.sin(t * 5)) * 16 : 0, x = ring.caught ? 0 : Math.min(w, Math.max(0, t - 0.5) ** 2 * 260); g.save(); g.translate(w / 2 - s / 2 + x, h * 0.54 - s / 2 + y); drawCritter(g, this.critter!, s, ring.caught, [2, 3][Math.floor(t * 8) % 2]); g.restore(); }
    else for (let i = 0; i < 3; i++) { const a = t - 0.25 - i * 0.28, on = i < this.stars, r = Math.min(52, h * 0.13), x = w / 2 + (i - 1) * r * 2.4; this.star(g, x, h * 0.46, r, '#ffffff60', '#8a6440'); if (!on || a < 0) continue; if (this.shown === i + 1) { this.shown++; sfx.star(i); this.burst(x, h * 0.46, 10, GOLD, 200); } this.star(g, x, h * 0.46, r * (1 + Math.max(0, 1 - a * 5) * 1.1), GOLD, '#a35a00'); }
    if (t > (ring ? 1 : 0.4 + this.stars * 0.28) && $('mGo').hidden) { $('mHint').textContent = ring ? this.endLine : 'out' in this.game && this.game.out ? tr(M.out) : tr(STAR[this.stars as Stars]); $('mGo').textContent = this.use; $('mGo').hidden = false; $('mGo').focus({ preventScroll: true }); }
  }
  private star(g: Ctx, x: number, y: number, r: number, fill: string, line: string) { if (fill === GOLD ? putMid(g, 'mi_star_on', x, y, r * 2.3) : putMid(g, 'mi_star_off', x, y, r * 2.3)) return; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = line; g.stroke(); }
  private text(g: Ctx, s: string, x: number, y: number, size: number, c: string, align: CanvasTextAlign) { g.font = `600 ${size}px Mitr, sans-serif`; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = c === '#fff' ? '#3a1d10' : '#fffdf6'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  private over(g: Ctx, dt: number) {
    this.bits = this.bits.filter((b) => (b.t += dt) < b.life);
    for (const b of this.bits) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = 1 - b.t / b.life; if (b.c === GOLD && putMid(g, 'fx_spark', b.x, b.y, b.r * 5)) continue; g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    const o = this.word; if (o && (o.t += dt) < 0.6) { g.globalAlpha = Math.min(1, (0.6 - o.t) * 4); if (o.mid) this.text(g, o.text, this.w / 2, this.h * (this.game instanceof Hoop ? 0.54 : 0.24) - o.t * 24, Math.min(28, this.w * 0.075), o.c, 'center'); else this.text(g, o.text, this.needleX() + 34, this.laneY() - 48 - o.t * 30, 27, o.c, 'left'); g.globalAlpha = 1; }
  }
  /** For automatic play tests: what a player would do right now. */
  get state() { return { game: this.raf ? this.game : null, t: this.t, phase: this.phase, tap: (x: number, y: number) => { this.px = x; this.py = y; this.down(true); this.hold = false; }, cells: (c: number, r: number) => this.cells(c, r).map((q) => [(q.x + q.w / 2) / this.w, (q.y + q.h / 2) / this.h]), buds: () => this.buds().map((b) => [b.x / this.w, b.y / this.h]), hold: (v: boolean) => { this.hold = v; }, slide: (x: number) => { this.px = x; } }; }
}
