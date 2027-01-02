import { HEAD_IDS, HEADS } from '../data/heads';
import { DISH } from '../data/steps';
import { BED_DYES, DYES, SET_IDS, SETS, SLOTS, SLOT_NAME, pieceName, setOf, slotOf, type BedDye, type Dye, type PieceId, type SetId, type Slot } from '../data/costume';
import { pickForm, WARE, type Shape } from '../data/clay';
import { BLESSINGS, blessed, blessOf, HANDMADE, MOTIFS, pickAt, SCENES } from '../data/hand';
import { ALTAR, ART_LV, ARTS, GOD, type Art } from '../data/god';
import { FLOORS, FURN, FURN_IDS, goes, WALLS, type Furn, type FurnId } from '../data/furniture';
import { CROPS, ITEM_IDS, ITEMS, RARE_IDS, type Bag, type CropId, type ItemId } from '../data/items';
import { getLang, setLang, t as tr, type L } from '../data/lang';
import { PET_IDS, PETS, type PetId } from '../data/pets';
import { SKILLS, skillAt } from '../data/skills';
import { CRAFT_IDS, CRAFTS, craftsOf, LV_AT, LV_GIFT, MAX_LV, spotCraft, type CraftId } from '../data/crafts';
import { JOB_IDS, JOBS, type Job } from '../data/jobs';
import { hms } from '../data/time';
import { clock, course, DAY_NAME, HOUR, turnIn, type Face } from '../data/day';
import { WEATHER, weatherLeft, type Weather } from '../data/weather';
import { BENCHES, WORK_LV } from '../data/workshop';
import { CRITTERS, FAIRIES, habitat, isSpot, SPOT_IDS, SPOTS, ZONES, type CritterId, type Place, type SpotId, type Zone } from '../data/places';
import { kindAt, handmade, RECIPE, RECIPES, type Recipe, type Tab } from '../data/recipes';
import { cozyOf } from '../systems/room';
import { crafted } from '../draw/adorn';
import { COZY_STEPS, FRIEND_COINS, FRIEND_EVERY, fresh, type Game, type Gift, type News, type Offer, type Way, type Work } from '../systems/game';
import { mock, type Platform } from '../systems/platform';
import { cloud, fromCode, pref, store, toCode } from '../systems/save';
import { TIERS, type Stars, type Tier } from '../systems/mini';
import { drawIcon, oldFile } from '../draw/icons';
import { handCursor } from '../draw/hand';
import { setMuted, sfx } from '../audio';
import { EMOJI, ZOOM, type World } from '../world/World';
import { EMOTE } from '../world/actors';
import { has, PET_SHEET, sheet } from '../draw/art';
import { MiniGame, TIER } from './minigame';
import { bedUrl, critterUrl, cutUrl, dollInto, fairyUrl, furnInto, furnUrl, godUrl, headUrl, iconUrl, mapUrl, petUrl, pieceUrl, skyUrl, ballUrl } from './art';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
type Kid = Node | string | null | false | undefined;
const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...(kids.filter(Boolean) as Node[])); return e; };
const pic = (src: string, cls = '') => { const m = h('img', cls); m.src = src; m.alt = ''; m.draggable = false; return m; };
const icon = (id: string, cls = 'ic') => pic(iconUrl(id), cls);
const btn = (cls: string, label: Kid | Kid[], go: () => void, off = false) => { const b = h('button', cls, ...(Array.isArray(label) ? label : [label])); b.disabled = off; b.onclick = () => { sfx.tap(); go(); }; return b; };
const need = (bag: Bag, have?: Record<ItemId, number>) => h('div', 'need', ...(Object.entries(bag) as [ItemId, number][]).map(([k, n]) => { const d = h('div', have ? (have[k] >= n ? 'ok' : 'no') : '', icon(k), h('span', '', tr(ITEMS[k].name)), h('b', '', have ? `${Math.min(have[k], 99)}/${n}` : `+${n}`)); d.title = tr(ITEMS[k].from); return d; }));
/** One to three stars as small pictures, or as letters without them. */
const starRow = (n: number) => { const on = cutUrl('mi_star_on', 48), i = h('i', 'st'); if (on) { i.append(...[1, 2, 3].map((k) => pic(k <= n ? on : cutUrl('mi_star_off', 48), 'one' + (k <= n ? '' : ' no')))); i.ariaLabel = `${n}/3`; } else i.textContent = starsOf(n); return i; };
const starsOf = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);

/** The picture that stands for a place on the map and on the shortcut. */
const placeIcon = (p: Place) => (isSpot(p) ? SPOTS[p].loot[0][0] : { camp: 'paw', farm: 'sprout', home: 'hammer', market: 'coin', workshop: 'k_carve' }[p]), placeName = (p: Place) => (isSpot(p) ? SPOTS[p].name : ZONES[p].name), PLACES = [...Object.keys(ZONES), ...SPOT_IDS] as Place[];

const T = {
  craft: ['คราฟต์', 'Craft'], bag: ['กระเป๋า', 'Bag'], costume: ['แต่งตัว', 'Costume'], orders: ['ออเดอร์', 'Orders'], map: ['แผนที่', 'Map'], emoji: ['ทักทาย', 'Emoji'], book: ['สมุดสะสม', 'Collection'], settings: ['ตั้งค่า', 'Settings'], close: ['ปิด', 'Close'], sound: ['เสียง', 'Sound'],
  sewIt: ['เย็บเลย', 'Sew it'], fireIt: ['จุดไฟเลย', 'Fire it up'], clayIt: ['เริ่มปั้น', 'Shape it'], woodIt: ['ตอกเลย', 'Build it'], carveIt: ['เริ่มแกะสลัก', 'Carve it'], paintIt: ['เริ่มวาด', 'Paint it'], toShop: ['ไปทำที่ Workshop', 'Make it in the workshop'], lack: ['ของยังไม่พอ', 'Need more materials'], again: ['เล่นเก็บดาวอีกครั้ง', 'Play again for stars'], owned: ['มีแล้ว', 'Owned'], keep: ['เก็บดาว', 'Keep the stars'], take: ['รับของ', 'Take it'], place: ['เอาไปวาง', 'Go place it'], wearIt: ['ใส่เลย', 'Wear it'],
  yard: ['แคมป์และสวน', 'Camp and garden'], cook: ['อาหารและผ้า', 'Food and cloth'], home: ['ของแต่งบ้าน', 'Furniture'], wear: ['ชุด', 'Costume'], none: ['ยังไม่มีอะไรตรงนี้', 'Nothing here yet'], wearLocked: ['ทำให้ Pet วิวัฒนาการก่อน แล้วชุดของเขาจะเย็บได้', 'Evolve a pet and its costume can be sewn'],
  head: ['หัว', 'Head'], sets: ['ครบเซ็ต', 'Sets'], off: ['ถอดชิ้นนี้', 'Take off'], wearSet: ['ใส่ทั้งเซ็ต', 'Wear all'], fullNow: ['ครบเซ็ตแล้ว', 'Full set'], mixed: ['ผสมเซ็ตอยู่ ใส่ครบ 7 ชิ้นจากเซ็ตเดียวจะได้พลังพิเศษ', 'Mixed look. Seven pieces from one set give a perk'],
  allOrders: ['ดูออเดอร์ของทุกตัว', 'See every order'], stay: ['ให้รอตรงนี้', 'Wait here'], palHint: ['"พาไปด้วย" คือเลือก Pet ที่จะไปตลาดและออกสำรวจกับคุณ เลือกได้ทีละตัว ส่วนที่แคมป์กับฟาร์ม ทุกตัวเดินเล่นเอง ลากไปวางที่อื่นได้ด้วย', '"Take along" picks the pet that comes to the market and on trips, one at a time. At camp and on the farm every pet goes its own way. You can also drag a pet and set it down'], houseIn: ['เข้าบ้าน', 'Home'], houseOut: ['ออกบ้าน', 'Go out'], weather: ['สภาพอากาศ', 'Weather'], fav: ['ทางลัด', 'Shortcut'], favPick: ['เลือกที่ไปของปุ่มทางลัด', 'Pick where the shortcut leads'], favSet: ['ตั้งทางลัด', 'Shortcut'],
  swap: ['ขอเปลี่ยน', 'Another wish'], evolve: ['วิวัฒนาการ!', 'Evolve!'], pal: ['พาไปด้วย', 'Take along'], call: ['เรียกมาหา', 'Call over'], bond: ['ความผูกพัน', 'Bond'], evolved: ['วิวัฒนาการแล้ว', 'Evolved'],
  sell: ['ขายของ', 'Sell'], buy: ['ซื้อของ', 'Shop'], sellAll: ['ขายหมด', 'Sell all'], packets: ['เมล็ดพันธุ์ใหม่ ซื้อครั้งเดียวปลูกได้ตลอด', 'New seeds. Buy once, plant forever'], today: ['ของเข้าใหม่รอบนี้', 'In stock now'], sold: ['ซื้อแล้ว', 'Sold'], restock: ['ดูโฆษณาเพื่อเปลี่ยนของใหม่', 'Watch an ad for new stock'],
  go: ['ไปเลย', 'Go'], here: ['อยู่ที่นี่', 'You are here'], explore: ['ออกสำรวจ', 'Explore'], back: ['กลับ', 'Back'], nice: ['เยี่ยมเลย', 'Lovely'], double: ['ดูโฆษณา รับของสองเท่า', 'Watch an ad for double loot'], meet: ['เข้าไปทักทาย', 'Say hello'], rustle: ['มีเสียงกุกกักในพุ่มไม้...', 'Something rustles in the bushes...'], letgo: ['ปล่อยไปก่อน', 'Leave it be'],
  edit: ['แต่งบ้าน', 'Decorate'], editYard: ['แต่งสวน', 'Garden'], emptyYard: ['คราฟต์ของแต่งสวน เช่น รั้วไม้ แล้วของจะมาอยู่ตรงนี้', 'Craft things for the garden, such as a fence, and they will appear here'], tapYard: ['แตะของเพื่อย้าย ลากพื้นเพื่อเลื่อนแผนที่', 'Tap a thing to move it, drag the ground to look around'], done: ['เสร็จแล้ว', 'Done'], turn: ['หมุน', 'Rotate'], put: ['วาง', 'Place'], store: ['เก็บ', 'Store'], wall: ['ผนัง', 'Walls'], floor: ['พื้น', 'Floor'], emptyStock: ['คราฟต์หรือซื้อเฟอร์นิเจอร์ แล้วของจะมาอยู่ตรงนี้', 'Craft or buy furniture and it will appear here'], tapMove: ['แตะของในห้องเพื่อย้าย', 'Tap something in the room to move it'], cozy: ['ความน่าอยู่', 'Cozy'], full: ['ไม่มีที่ว่างแล้ว', 'No room left'],
  zoom: ['มุมกล้อง 1 ใกล้สุด 5 ไกลสุด', 'Camera: 1 is closest, 5 is farthest'], zoomIn: ['ซูมเข้า', 'Zoom in'], zoomOut: ['ซูมออก', 'Zoom out'],
  chore: ['ทำทั้งแปลง', 'Tend all'], free: ['ฟรี', 'Free'], ad: ['โฆษณาจำลอง (MockUp)', 'Pretend ad (MockUp)'], adText: ['ตรงนี้จะเป็นโฆษณาจริงเมื่อขึ้นเว็บเกม ตอนนี้ยังไม่ได้โหลดอะไรจากภายนอก', 'A real ad will go here on the game portal. Nothing is loaded from outside for now'], adGo: ['รับรางวัล', 'Claim reward'], wait: ['อีก', 'Wait'], sec: ['วินาที', 's'], open: ['เปิดกล่อง', 'Open it'], newTitle: ['เปิดใหม่!', 'Now open!'],
} as const satisfies Record<string, L>;
const M_LEVEL: L = ['ระดับ', 'Level: '];
const WISH: Record<string, L> = {
  meet: ['ไปหาสไลม์ตัวน้อย แตะที่ตัวเขา', 'Go and meet the little slime. Tap it'], gather: ['เก็บฝ้ายกับขนนกมาทำที่นอน', 'Gather cotton and a feather for a bed'], craftBed: ['กดคราฟต์ เย็บเบาะนอนนุ่ม', 'Press Craft and sew a soft bed'], placeBed: ['แตะพื้นหญ้าเพื่อวางเบาะ', 'Tap the grass to place the bed'], gift: ['เก็บใยไฟที่เขาให้', 'Pick up the ember fiber'], craftHood: ['เย็บฮู้ดหัวสไลม์ใส่คู่กัน', 'Sew a slime hood to match'], pet: ['ลูบหัวเขาหน่อย', 'Give it a pat'], evolve: ['เกิดอะไรขึ้นนะ!', 'Something is happening!'], flame: ['ใช้พลังไฟทำของชิ้นแรก', 'Make something with fire'],
};

/** Everything on top of the canvas is ordinary HTML: Thai text stays sharp, and keyboard and screen readers work. */
export class Hud {
  world!: World; speaker: PetId | null = null; platform: Platform = mock((why) => this.showAd(why));
  private muted = pref('mute') === '1'; private mini = new MiniGame((k) => this.img(k)); private page: (() => Kid[]) | null = null; private title: L = T.bag;
  private back: HTMLElement | null = null; private lineTimer = 0; private toastTimer = 0; private bannerTimer = 0;
  private pick = 'bed'; private tab: Tab = 'yard'; private dye: BedDye = 'rose'; private slot: Slot | 'sets' | 'head' = 'hat'; private bookTab: 'critters' | 'progress' | 'furn' | 'finds' | 'fairies' | 'skills' = 'progress'; private craftAt: CraftId = 'wood'; private seen: CritterId | PetId | 'god' | FurnId | ItemId | null = null; private tier: Partial<Record<SpotId, Tier>> = {}; private dim: FurnId | null = null; /** The bench Naru works at: only its designs are listed. */ private bench: CraftId | null = null; private trackItem: ItemId | null = null; /** The pet whose order the guide is following. */ track: PetId | null = null; private onClose: (() => void) | null = null;

  constructor(private g: Game) {
    setLang(pref('lang') === 'en' ? 'en' : 'th'); setMuted(this.muted);
    if (has('ic_close')) for (const id of ['sClose', 'mClose']) $(id).replaceChildren(icon('close'));
    const on = (id: string, f: () => void) => { $(id).onclick = () => { sfx.tap(); f(); }; };
    document.querySelectorAll<HTMLImageElement>('[data-i]').forEach((m) => (m.src = iconUrl(m.dataset.i!)));
    on('bCraft', () => this.openCraft()); on('bBag', () => this.openBag()); on('bWear', () => this.openCostume()); on('bOrders', () => this.openOrders()); on('bMap', () => this.openMap()); on('bFav', () => this.goFav()); on('bGear', () => this.openSettings()); on('bBook', () => this.openBook());
    on('bIn', () => this.world.zoomBy(-1)); on('bOut', () => this.world.zoomBy(1));
    on('bSound', () => this.mute()); on('goal', () => { if (!this.g.free || this.blocked()) return; const { who, evo } = this.focus(); if (evo) this.world.run({ do: 'evolve', pet: who }); else if (this.s.ask[who]) this.lead(who, this.track === who ? this.trackItem : null); });
    on('bWeather', () => this.openWeather()); on('bTime', () => { const n = this.s.night, w = this.time(turnIn(this.s.hour) * HOUR * 1000); this.look('smile', 1600); this.toast([`${clock(this.s.hour)} น. · อีก ${w} จะ${n ? 'เช้า' : 'ค่ำ'}`, `${clock(this.s.hour)} · ${n ? 'morning' : 'night'} in ${w}`]); }); on('bHome', () => { if (this.blocked()) return; const z: Zone = this.world.zone === 'home' ? 'camp' : 'home'; if (this.g.zoneOpen(z)) this.world.travel(z); else this.toast(['ส่งออเดอร์แรกก่อน แล้วบ้านจะเปิดให้เข้า', 'Deliver your first order to open the house']); }); on('bWork', () => { if (this.blocked()) return; if (this.g.zoneOpen('workshop')) this.world.travel('workshop'); else this.toast(this.workWhy()); }); on('bEmoji', () => { $('emojis').hidden = !$('emojis').hidden; });
    $('emojis').append(...EMOJI.map((e) => btn('', has('em_' + EMOTE[e]) ? (() => { const m = pic(cutUrl('em_' + EMOTE[e])); m.alt = e; return m; })() : e, () => { $('emojis').hidden = true; this.world.emote(e); })));
    $('sClose').onclick = () => this.close(); $('mClose').onclick = () => { this.mini.stop(); $('mini').hidden = true; this.unfocus(); this.draw(); };
    addEventListener('keydown', (e) => {
      const m = this.modal; if (!m) return;
      if (e.key === 'Escape' && m.id !== 'ad') { if (m.id === 'mini') { if (!$('mClose').hidden) $('mClose').click(); } else this.close(); }
      if (e.key === 'Tab') { const f = [...m.querySelectorAll<HTMLElement>('button:not(:disabled),textarea')].filter((b) => b.offsetParent), i = f.indexOf(document.activeElement as HTMLElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); }
    });
  }
  private get s() { return this.g.s; }
  /** What still has to happen before the workshop opens. */
  private workWhy(): L { return this.g.zoneOpen('home') ? [`ฝึกงานไม้ให้ถึง LV ${WORK_LV} เพื่อเปิด Workshop ตอนนี้ LV ${this.g.lv('wood')}`, `Reach woodwork LV ${WORK_LV} to open the workshop. Now LV ${this.g.lv('wood')}`] : ['ส่งออเดอร์แรกก่อน', 'Deliver your first order']; }
  private img(k: string): CanvasImageSource { const id = oldFile(k) ?? k, t = this.world.textures; return (t.exists(id) ? t.get(id).getSourceImage() : null) as unknown as CanvasImageSource; }
  get modal(): HTMLElement | null { return ['ad', 'mini', 'sheet'].map((i) => $(i)).find((m) => !m.hidden) ?? null; }
  loading(p: number) { const i = document.querySelector<HTMLElement>('#load i'); if (i) i.style.width = 66 + p * 34 + '%'; }
  ready() { handCursor(); document.getElementById('load')?.remove(); $('ui').hidden = false; this.draw(); if (this.g.news.length) setTimeout(() => { if (!this.modal) this.showNews(); }, 1200); }
  time(ms: number) { return hms(ms); }
  private mute() { this.muted = !this.muted; pref('mute', this.muted ? '1' : '0'); setMuted(this.muted); this.draw(); }

  // ---- always on screen
  draw() {
    if (!this.world?.naru) return; const s = this.s, free = this.g.free, w = this.world, edit = w.editing; document.documentElement.lang = getLang();
    for (const [id, l] of [['bCraft', T.craft], ['bBag', T.bag], ['bWear', T.costume], ['bOrders', T.orders], ['bMap', T.map], ['bEmoji', T.emoji], ['bHome', w.zone === 'home' ? T.houseOut : T.houseIn]] as const) $(id).lastElementChild!.textContent = tr(l);
    for (const [id, l] of [['bBook', T.book], ['bGear', T.settings], ['bSound', T.sound], ['zoom', T.zoom], ['bIn', T.zoomIn], ['bOut', T.zoomOut], ['sClose', T.close], ['mClose', T.close]] as const) $(id).title = $(id).ariaLabel = tr(l);
    { const im = $('bSound').firstElementChild as HTMLImageElement | null, u = has('ic_sound'); $('bSound').classList.toggle('off', this.muted && !u); if (u) { const src = iconUrl(this.muted ? 'mute' : 'sound'); if (!im) $('bSound').replaceChildren(pic(src)); else if (im.getAttribute('src') !== src) im.src = src; } } $('bSound').setAttribute('aria-pressed', String(!this.muted));
    $('dock').classList.toggle('early', !free); $('dock').hidden = edit; $('top').hidden = edit; $('goal').hidden = edit; $('purse').hidden = !free; $('bBook').hidden = $('bWeather').hidden = !free; $('bTime').hidden = !free || edit; $('bHome').classList.toggle('shut', !this.g.zoneOpen('home')); $('bHome').classList.toggle('out', w.zone === 'home'); $('coins').textContent = String(s.coins); $('shards').textContent = String(s.inv.shard); if (!free || edit) $('emojis').hidden = true;
    const ready = PET_IDS.filter((p) => s.ask[p] && this.g.petHere(p) && this.g.has(s.ask[p]!.needs)).length; $('bOrders').dataset.n = ready ? String(ready) : '';
    $('early').hidden = free; if (!free) $('early').replaceChildren(...(['cotton', 'feather', 'fiber'] as ItemId[]).map((k) => { const d = h('div', 'slot' + (s.inv[k] ? '' : ' empty'), icon(k), h('b', '', String(s.inv[k])), h('small', '', tr(ITEMS[k].name))); d.id = 'slot-' + k; return d; }));
    const can = this.g.recipes().length; $('bCraft').hidden = !can; $('bCraft').classList.toggle('hot', !!can && !free && !this.modal && (['craftBed', 'craftHood', 'flame'].includes(s.step))); const way = this.way(); if (way?.do === 'craft' && !this.modal && !edit) $('bCraft').classList.add('hot'); $('bMap').classList.toggle('hot', way?.do === 'trip' && !this.modal);
    $('zoom').hidden = w.indoors; $('bWork').hidden = w.zone !== 'home' || edit; $('bWork').lastElementChild!.textContent = tr(ZONES.workshop.name); $('bWork').classList.toggle('shut', !this.g.zoneOpen('workshop')); $('zNow').textContent = `${w.zoomStep + 1}/${ZOOM.length}`; $<HTMLButtonElement>('bIn').disabled = !w.canZoom(-1); $<HTMLButtonElement>('bOut').disabled = !w.canZoom(1);
    this.drawGoal(); this.drawFav(); this.drawWeather(); this.drawTime(); this.drawFarm(); this.drawEdit(); if (this.page && !$('sheet').hidden) this.drawSheet();
  }
  /** Whose wish the card in the corner shows: the one being followed, else whoever is ready, else the pet that walks along. */
  private focus(): { who: PetId; evo: boolean } {
    const s = this.s, g = this.g, evo = PET_IDS.find((p) => g.canEvolve(p)); if (evo && !this.track) return { who: evo, evo: true }; if (this.track && s.ask[this.track]) return { who: this.track, evo: false };
    const asks = PET_IDS.filter((p) => s.ask[p] && g.petHere(p)); return { who: asks.find((p) => g.has(s.ask[p]!.needs)) ?? (s.ask[s.pal] ? s.pal : asks[0]) ?? 'slime', evo: false };
  }
  private drawWeather() { const w = this.g.weather, b = $('bWeather'), im = b.firstElementChild as HTMLImageElement, src = iconUrl('w_' + w); if (im.getAttribute('src') !== src) im.src = src; b.title = b.ariaLabel = `${tr(T.weather)}: ${tr(WEATHER[w])}`; }
  /** The clock: the sun or the moon goes once round the little sky god, who sleeps while the moon is out. */
  private drawTime() {
    const { hour, night } = this.s, at = course(hour), b = $('bTime'), ball = $('tBall').firstElementChild as HTMLImageElement, src = ballUrl(night);
    b.classList.toggle('night', night); b.style.setProperty('--at', `${at * 360}deg`); $('tArc').style.strokeDasharray = `${at * 100} 100`; if (ball.getAttribute('src') !== src) ball.src = src; $('tNow').textContent = clock(hour);
    b.title = b.ariaLabel = `${tr(DAY_NAME)}: ${clock(hour)}`; if (!this.faceTimer || night !== this.asleep) { const woke = this.asleep && !night; this.asleep = night; this.look(woke ? 'smile' : 'open', woke ? 2500 : 0); }
  }
  private faceTimer = 0; private asleep = false;
  /** Shows a face for a while. Awake, it then blinks or smiles again at some odd moment; asleep, it stays asleep. */
  private look(f: Face, ms = 0) {
    clearTimeout(this.faceTimer); if (this.asleep) f = 'sleep'; const src = skyUrl(f), im = $<HTMLImageElement>('tFace'); if (im.getAttribute('src') !== src) im.src = src;
    this.faceTimer = window.setTimeout(() => { if (f !== 'open') this.look('open'); else if (Math.random() < 0.3) this.look('smile', 1500 + Math.random() * 1500); else this.look('blink', 150); }, f === 'sleep' ? 60_000 : ms || (Math.random() < 0.15 ? 220 : 1500 + Math.random() * 4500));
  }
  private drawGoal() {
    const s = this.s, g = this.g; let who: PetId = 'slime', text = '', sub = '';
    if (!g.free) text = tr(WISH[s.step]);
    else {
      const f = this.focus(), o = s.ask[f.who]; who = f.who; const ok = !!o && g.has(o.needs);
      if (f.evo) text = tr(['พร้อมวิวัฒนาการแล้ว แตะตรงนี้', 'Ready to evolve. Tap here']); else if (ok) text = tr(['ของครบแล้ว แตะเพื่อส่ง', 'You have everything. Tap to deliver']); else if (s.ask[who]) text = tr(['อยากได้ ', 'Wants ']) + (Object.entries(s.ask[who]!.needs) as [ItemId, number][]).map(([k, n]) => `${tr(ITEMS[k].name)} ${Math.min(s.inv[k], n)}/${n}`).join(', ');
      if (!f.evo && !ok && o) { const w = (this.track === who ? this.way() : null) ?? g.way(o.needs); sub = tr(['แตะเพื่อไป: ', 'Tap to go: ']) + tr(this.stepText(w)) + (w.do === 'wait' ? ` (${this.time(w.ripe - g.now())})` : ''); }
    }
    const p = PETS[who], q = s.pets[who], max = p.bond, src = petUrl(who, q.evo, true); const im = $<HTMLImageElement>('gPic'); if (im.getAttribute('src') !== src) im.src = src;
    $('gName').textContent = tr(q.evo ? p.evoName : p.name); $('gText').textContent = text; $('gSub').textContent = sub; $('gSub').hidden = !sub;
    $('gBond').hidden = q.evo; $('gBond').replaceChildren(...Array.from({ length: max }, (_, i) => h('i', i < q.bond ? 'on' : ''))); $('gBond').ariaLabel = `${tr(T.bond)} ${Math.min(q.bond, max)}/${max}`;
  }
  private drawFarm() {
    const w = this.world, on = w.zone === 'farm' && this.g.free; $('farm').hidden = !on; if (!on) return;
    $('farm').replaceChildren(...this.s.packets.map((c) => { const b = btn('seed' + (c === w.seed ? ' on' : ''), [icon(CROPS[c].item), h('small', '', CROPS[c].price ? h('span', 'cost', icon('coin'), String(CROPS[c].price)) : tr(T.free)), h('small', 'secs', this.time(CROPS[c].secs * 1000))], () => { w.seed = c; this.draw(); }); b.title = b.ariaLabel = `${tr(ITEMS[CROPS[c].item].name)} ${this.time(CROPS[c].secs * 1000)}`; b.ariaPressed = String(c === w.seed); return b; }), btn('go small', tr(T.chore), () => w.chore()));
  }
  private drawEdit() {
    const w = this.world, home = w.indoors; $('bEdit').hidden = !w.canEdit || w.editing; $('bEdit').textContent = tr(w.zone === 'workshop' ? ['จัดห้องโชว์ผลงาน', 'Arrange the display'] : home ? T.edit : T.editYard); $('bEdit').onclick = () => { sfx.tap(); w.startEdit(); };
    $('editor').hidden = !w.editing; if (!w.editing) return; const e = w.edit, s = this.s, score = this.g.cozyScore, next = COZY_STEPS[s.cozyPaid];
    const strip = h('div', 'strip'), old = $('editor').querySelector('.strip')?.scrollLeft ?? 0;
    if (w.haul) strip.append(h('b', '', tr(RECIPE[w.haul.what === 'lamp' ? 'lamp' : s.bed!.fire ? 'bed_fire' : 'bed'].name), h('small', '', tr(w.haulFits() ? ['ลากไปวางที่ใหม่ หรือกดวาง', 'Drag it to a new place, or press Place'] : ['ตรงนี้ไม่ว่าง ลองที่อื่น', 'No room here. Try elsewhere']))), btn('go', [icon('check'), tr(T.put)], () => w.haulPlace(), !w.haulFits()), btn('alt', tr(['ไว้ที่เดิม', 'Put back']), () => w.haulBack()));
    else if (e) strip.append(h('b', '', tr(FURN[e.p.id].name), h('small', '', tr(w.editFits() ? ['ยังไม่ได้วาง ลากแล้วปล่อย หรือกดวาง', 'Not placed yet. Drag and let go, or press Place'] : ['ตรงนี้ไม่ว่าง ลองที่อื่น', 'No room here. Try elsewhere']))), btn('alt', [icon('turn'), tr(T.turn)], () => w.editTurn()), btn('go', [icon('check'), tr(T.put)], () => w.editPlace(), !w.editFits()), btn('alt', [icon('crate'), tr(T.store)], () => w.editStore()));
    else {
      const stock = FURN_IDS.filter((f) => goes(f, w.spot) && this.g.stock(f) > 0);
      // a piece with a shape of its own has its own tile, next to the plain ones
      const tile = (f: FurnId, n: number, s?: Shape) => btn('tile', [pic(furnUrl(f, this.g.shine('f_' + f), s)), h('small', '', tr(FURN[f].name)), this.g.shine('f_' + f) > 1 ? starRow(this.g.shine('f_' + f)) : null, h('em', '', `×${n}`)], () => { if (!w.take(f, s)) this.toast(T.full); });
      strip.append(...stock.flatMap((f) => [...(this.g.plain(f) ? [tile(f, this.g.plain(f))] : []), ...s.clay.filter((c) => c.id === f).map((c) => tile(f, 1, c.s))]));
      if (!stock.length) strip.append(h('p', '', tr(home ? T.emptyStock : T.emptyYard)));
      if (home) for (const [k, l, list] of [['wall', T.wall, WALLS], ['floor', T.floor, FLOORS]] as const) strip.append(h('div', 'paints', h('small', '', tr(l)), h('div', '', ...list.map((c, i) => { const b = btn('dot' + (this.g.roomAt(w.spot)[k] === i ? ' on' : ''), '', () => { this.g.paintRoom(k, i, w.spot); }); b.style.setProperty('--c', c); b.ariaLabel = `${tr(l)} ${i + 1}`; return b; }))));
    }
    $('editor').replaceChildren(h('div', 'bar', h('span', '', `${tr(T.cozy)} ${score}${next ? `/${next}` : ''}`), h('p', '', e || w.haul ? '' : tr(home ? T.tapMove : T.tapYard)), btn('go small', tr(T.done), () => { w.stopEdit(); this.draw(); })), strip); strip.scrollLeft = old;
  }
  cozyCheck() { const n = this.g.cozyGift(this.g.cozyScore); if (n) { sfx.coin(); this.banner([`บ้านน่าอยู่ขึ้น! +${n} เหรียญ`, `Cozier home! +${n} coins`], ['แต่งด้วยของหลายแบบจะได้คะแนนเพิ่ม', 'Different things count, copies do not']); } }

  /** The label over furniture: is it in the hand, loose, blocked or down? */
  tag(state: 'held' | 'loose' | 'blocked' | 'placed' | null, x = 0, y = 0) {
    const e = $('tag'); e.hidden = !state; if (!state) return;
    if (e.dataset.k !== state + getLang()) { e.dataset.k = state + getLang(); e.className = state; (e.firstElementChild as HTMLImageElement).src = iconUrl({ held: 'fist', loose: 'palm', blocked: 'no', placed: 'check' }[state]); e.lastElementChild!.textContent = tr(({ held: ['ปล่อยเพื่อวาง', 'Let go to place'], loose: ['ยังไม่ได้วาง', 'Not placed yet'], blocked: ['วางไม่ได้', 'No room'], placed: ['วางแล้ว', 'Placed'] } as Record<string, L>)[state]); }
    e.style.transform = `translate(${Math.max(70, Math.min($('ui').clientWidth - 70, x))}px,${Math.max(50, y)}px) translate(-50%,-100%)`;
  }

  // ---- speech and notes
  say(l: L, pet: PetId, stay = false) { this.speaker = pet; const b = $('bubble'); b.textContent = tr(l); b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(this.lineTimer); if (!stay) this.lineTimer = window.setTimeout(() => this.hush(), 3200); }
  hush() { this.speaker = null; $('bubble').hidden = true; }
  follow(x: number, y: number) { const b = $('bubble'), w = b.offsetWidth / 2 + 8, g = $('goal').getBoundingClientRect(); let py = Math.max(b.offsetHeight + 8, y); const px = Math.max(w, Math.min($('ui').clientWidth - w, x)); if (!$('goal').hidden && px - w < g.right && py - b.offsetHeight < g.bottom) py = g.bottom + b.offsetHeight + 12; b.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`; }
  toast(l: L) { const e = $('toast'); e.textContent = tr(l); e.hidden = false; clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => (e.hidden = true), 2400); }
  banner(a: L, b: L) { const e = $('banner'); e.replaceChildren(h('b', '', tr(a)), h('span', '', tr(b))); e.hidden = false; clearTimeout(this.bannerTimer); this.bannerTimer = window.setTimeout(() => (e.hidden = true), 2900); }
  fly(item: ItemId, n: number, x: number, y: number) {
    const slot = () => document.getElementById('slot-' + item) ?? $('bBag'), to = slot().getBoundingClientRect();
    for (let i = 0; i < Math.min(n, 4); i++) { const m = icon(item, 'fly'); document.body.append(m); const a = m.animate([{ transform: `translate(${x + i * 26}px,${y}px) scale(1.2)` }, { transform: `translate(${x + i * 26}px,${y - 50}px) scale(1.4)`, offset: 0.35 }, { transform: `translate(${to.x + 8}px,${to.y + 4}px) scale(.8)` }], { duration: 620 + i * 90, easing: 'ease-in-out' }); a.onfinish = () => { m.remove(); slot().animate([{ transform: 'scale(1.2)' }, { transform: 'none' }], 220); }; }
    if (this.g.free) this.toast([`ได้ ${tr(ITEMS[item].name)} +${n}`, `${tr(ITEMS[item].name)} +${n}`]);
  }

  // ---- the one dialog every screen uses
  private unfocus() { this.back = null; (document.activeElement as HTMLElement)?.blur?.(); }
  private open(title: L, page: () => Kid[], cls = '', onClose: (() => void) | null = null) {
    this.hush(); this.world.naru.stop(); $('emojis').hidden = true; this.back ??= document.activeElement as HTMLElement; this.title = title; this.page = page; this.onClose = onClose; $('sheet').hidden = false; $('sCard').className = 'card ' + cls; $('sBody').scrollTop = 0; this.draw();
    ($('sBody').querySelector<HTMLElement>('.go:not(:disabled)') ?? $('sCard')).focus({ preventScroll: true });
  }
  close() { const f = this.onClose; this.onClose = null; this.page = null; $('sheet').hidden = true; this.unfocus(); this.draw(); f?.(); if (!this.modal) this.showNews(); }
  private drawSheet() {
    const b = $('sBody'), top = b.scrollTop, all = () => [...b.querySelectorAll('button')], i = all().indexOf(document.activeElement as HTMLButtonElement);
    $('sTitle').textContent = tr(this.title); $('sPurse').hidden = !this.g.free; $('sPurse').replaceChildren(icon('coin'), String(this.s.coins), icon('shard'), String(this.s.inv.shard));
    b.replaceChildren(...(this.page!().filter(Boolean) as Node[])); b.scrollTop = top; if (i >= 0) (all()[i] ?? $('sClose')).focus({ preventScroll: true });
  }
  private tabs<K extends string>(list: [K, L, string?][], now: K, set: (k: K) => void) { const d = h('div', 'tabs', ...list.map(([k, l, n]) => { const b = btn('', [tr(l), n ? h('em', '', n) : null], () => { set(k); $('sBody').scrollTop = 0; this.drawSheet(); }); b.setAttribute('role', 'tab'); b.ariaSelected = String(k === now); return b; })); d.setAttribute('role', 'tablist'); return d; }
  private canvas(f: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 520, hh = 440) { const c = h('canvas', 'view'); c.width = w; c.height = hh; const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; f(g, w, hh); return c; }

  // ---- bag and collection
  openBag() {
    if (this.blocked()) return; let sel: ItemId | null = null;
    this.open(T.bag, () => { const s = this.s, have = ITEM_IDS.filter((i) => s.inv[i] > 0); return [h('div', 'grid', ...have.map((i) => { const b = btn('tile' + (sel === i ? ' on' : ''), [icon(i), h('small', '', tr(ITEMS[i].name)), h('em', '', String(s.inv[i])), this.fineRow(i)], () => { sel = i; this.drawSheet(); }); return b; })), !have.length && h('p', 'hint', tr(['ยังว่างอยู่ ออกไปเก็บของที่แคมป์หรือฟาร์มกัน', 'Empty for now. Gather at camp or on the farm'])), sel && h('p', 'hint', `${tr(ITEMS[sel].name)}: ${tr(ITEMS[sel].from)}${ITEMS[sel].sell ? tr([` (ขายได้ชิ้นละ ${ITEMS[sel].sell})`, ` (sells for ${ITEMS[sel].sell})`]) : ''}${RARE_IDS.includes(sel) ? tr([' · ให้ Pet ได้จากหน้าออเดอร์', ' · give it to a pet on the orders page']) : ''}`)]; });
  }
  /** How many of a stack are two-star and three-star work. */
  private fineRow(i: ItemId): Kid { const f = this.s.fine[i]; return f ? h('span', 'fine', ...([[2, f[0]], [3, f[1]]] as const).filter(([, n]) => n).map(([k, n]) => h('span', '', starRow(k), `×${n}`))) : null; }
  openBook() {
    if (this.blocked()) return; const NAME: Record<string, L> = { pets: ['Pet ที่วิวัฒนาการ', 'Pets evolved'], pieces: ['ชิ้นส่วนชุด', 'Costume pieces'], critters: ['Monster ที่เจอแล้ว', 'Monsters met'], furn: ['เฟอร์นิเจอร์', 'Furniture'], stars: ['ดาวฝีมือ', 'Craft stars'], finds: ['ของหายาก', 'Rare finds'], fairies: ['ร่างแยกของภูติ', 'Fairy doubles'] };
    this.seen = null; this.open(T.book, () => [this.tabs([['progress', ['ภาพรวม', 'Overview']], ['skills', ['Skill', 'Skills']], ['critters', ['Monster', 'Monsters']], ['furn', ['ของแต่งบ้าน', 'Furniture']], ['finds', ['ของหายาก', 'Rare finds']], ['fairies', ['ภูติ', 'Fairies']]], this.bookTab, (k) => { this.bookTab = k; this.seen = null; }),
      this.bookTab === 'skills' ? this.skillPage() : this.bookTab === 'critters' ? this.monsterPage() : this.bookTab === 'furn' ? this.furnPage() : this.bookTab === 'finds' ? this.findsPage() : this.bookTab === 'fairies' ? this.fairyPage()
        : h('div', 'bars', ...this.g.progress().map(({ k, have, all }) => { const f = h('i'); f.style.width = (have / all) * 100 + '%'; return h('div', '', h('span', '', tr(NAME[k])), h('div', 'meter', f), h('b', '', `${have}/${all}`)); }), h('p', 'hint', tr([`ส่งออเดอร์แล้ว ${this.s.orders} ครั้ง`, `${this.s.orders} orders delivered`])))], 'wide');
  }
  /** One skill's LV and how far it is to the next. */
  private skillBar(k: CraftId): Kid[] { const x = this.s.xp[k], lv = this.g.lv(k), to = LV_AT[lv], from = LV_AT[lv - 1], f = h('i'); f.style.width = (to ? (x - from) / (to - from) : 1) * 100 + '%'; return [h('div', 'meter', f), h('small', '', to ? tr([`อีก ${to - x} แต้มถึง LV ${lv + 1}`, `${to - x} to LV ${lv + 1}`]) : tr(['LV สูงสุดแล้ว', 'Highest LV']))]; }
  /** The six skills. The chosen one tells what it gives and what trains it. */
  private skillPage() {
    const g = this.g, k = this.craftAt, C = CRAFTS[k], lv = g.lv(k), list = g.recipes().filter((r) => craftsOf(r).includes(k) && !g.owned(r)), spot = C.spot;
    return h('div', '', h('p', 'hint next', tr(['ยิ่งทำงานด้านไหน ด้านนั้นยิ่งเก่ง ไม่ต้องเลือกสาย แต้มไม่มีวันลด', 'The more you do a kind of work, the better you get. Nothing to choose, and points never drop'])),
      h('div', 'skills', ...CRAFT_IDS.map((c) => { const b = btn('tile skill' + (c === k ? ' on' : ''), [icon(CRAFTS[c].icon), h('b', '', `${tr(CRAFTS[c].name)} LV ${g.lv(c)}`), ...this.skillBar(c)], () => { this.craftAt = c; this.drawSheet(); }); b.ariaPressed = String(c === k); return b; })),
      h('h3', '', `${tr(C.name)} LV ${lv}`), h('p', 'perk on', tr(LV_GIFT[lv - 1])), lv < MAX_LV ? h('p', 'hint', tr([`LV ${lv + 1}: ${LV_GIFT[lv][0]}`, `LV ${lv + 1}: ${LV_GIFT[lv][1]}`])) : null,
      h('h3', '', tr(['ฝึกได้จาก', 'Trained by'])),
      spot ? h('div', 'about flat', pic(fairyUrl(spot), g.spotOpen(spot) ? '' : 'black'), h('div', '', h('b', '', g.spotOpen(spot) ? tr(SPOTS[spot].name) : '???'), h('p', '', tr(g.spotOpen(spot) ? ['ออกสำรวจได้รอบละ 1 ถึง 4 แต้ม', 'Each trip gives 1 to 4 points'] : [`เปิดเมื่อส่งออเดอร์ครบ ${SPOTS[spot].at} ครั้ง`, `Opens after ${SPOTS[spot].at} orders`])), g.spotOpen(spot) ? btn('go small', tr(T.map), () => { this.close(); if (!this.modal) this.openMap(); }) : null)) : null,
      list.length ? h('div', 'grid', ...list.map((r) => btn('tile' + (g.canCraft(r.id) ? ' can' : ''), [pic(this.recipeUrl(r)), h('small', '', tr(r.name)), g.short(r).length ? icon('lock', 'tag') : null], () => { this.close(); if (!this.modal) this.openCraft(r.id); }))) : h('p', 'hint', tr(['ยังไม่มีสูตรของสายนี้ ส่งออเดอร์เพิ่มแล้วสูตรจะเปิด', 'No design for this yet. Deliver more orders to open some'])),
      h('p', 'hint', tr(['ทำเอง 1 ดาวได้ 1 แต้ม 2 ดาว 2 แต้ม 3 ดาว 4 แต้ม ทำแบบใหม่ครั้งแรกบวกอีก 3 · Pet ทำให้ไม่ได้แต้ม', 'By hand: 1, 2 or 4 points for one, two or three stars, and 3 more for a new design. Work done by a pet gives none'])));
  }
  private toSkill(k: CraftId) { this.close(); if (this.modal) return; this.craftAt = k; this.bookTab = 'skills'; this.openBook(); }
  /** What a design trains, or which skills it still needs and by how much. */
  private skillNote(r: Recipe): Kid {
    const g = this.g, ks = craftsOf(r); if (!g.free || !ks.length) return null;
    const row = h('div', 'need', ...ks.map((k) => { const n = r.needs?.[k], low = !!n && g.lv(k) < n, b = btn(low ? 'no' : n ? 'ok' : '', [icon(CRAFTS[k].icon), h('span', '', tr(CRAFTS[k].name)), h('b', '', n ? `LV ${g.lv(k)}/${n}` : `LV ${g.lv(k)}`)], () => this.toSkill(k)); return b; }));
    const low = g.short(r); return h('div', '', row, low.length ? h('p', 'hint', low.map(({ k, need, lv }) => tr([`${CRAFTS[k].name[0]}ขาดอีก ${need - lv} LV`, `${CRAFTS[k].name[1]} needs ${need - lv} more LV`])).join(' · ') + tr([' แตะชื่อ Skill เพื่อดูที่ฝึก', '. Tap a skill to see where to train'])) : null);
  }
  /** Points just earned, in words. */
  private gained(): string { return this.g.gains.map((x) => `${tr(CRAFTS[x.k].name)} +${x.n}`).join(' · '); }
  /** Every monster. The ones not met yet are black shapes; tapping one tells where and when to look. */
  private monsterPage() {
    const s = this.s, tell = (a: Node, b: string, c: string) => h('div', 'about', a, h('div', '', h('b', '', b), h('p', '', c))), tile = (id: CritterId | PetId | 'god', src: string, name: string | null, tag: Kid) => btn('tile' + (this.seen === id ? ' on' : '') + (name ? '' : ' shade'), [pic(src), h('small', '', name ?? '???'), tag], () => { this.seen = id; this.drawSheet(); });
    const x = this.seen; let top: Kid = h('p', 'hint', tr(['แตะเงาดำเพื่อดูว่าต้องไปหาที่ไหน', 'Tap a black shape to learn where to look']));
    if (x === 'god') top = tell(pic(godUrl(), s.god.here ? '' : 'black'), s.god.here ? tr(GOD.name) : '???', s.god.here ? `${tr(GOD.about)} · ${tr(GOD.helps)}` : tr([`ฝึกวาดรูป แกะสลัก และงานปั้นให้ถึง LV ${ART_LV} ทำแท่นแห่งศิลปะไปวางใน Workshop แล้วถวายงาน 3 ดาวอย่างละชิ้น`, `Reach LV ${ART_LV} in painting, carving and pottery, place an altar of art in the workshop, then offer one three-star work of each`]));
    else if (x && x in PETS) { const p = x as PetId, here = this.g.petHere(p); const m = pic(petUrl(p, s.pets[p].evo), here ? '' : 'black'); top = tell(m, here ? tr(PETS[p].name) : '???', here ? `${tr(PETS[p].about)} · ${tr(PETS[p].helps)} · ${tr(SKILLS[p].about)}` : tr(PETS[p].earn ?? [`จะมาเมื่อส่งออเดอร์ครบ ${PETS[p].at} ครั้ง`, `Arrives after ${PETS[p].at} orders`])); }
    else if (x) { const c = x as CritterId, { spot, weather } = habitat(c), n = s.critters[c] ?? 0, when = weather ? tr(WEATHER[weather]) : tr(['ทุกสภาพอากาศ', 'Any weather']); top = tell(pic(critterUrl(c), n ? '' : 'black'), n ? tr(CRITTERS[c]) : '???', `${tr(SPOTS[spot].name)} · ${when}${n ? tr([` · เจอแล้ว ${n} ครั้ง`, ` · met ${n} times`]) : ''}`); }
    return h('div', '', top, h('section', '', h('h3', '', 'Pet'), h('div', 'grid', ...PET_IDS.map((p) => tile(p, petUrl(p, s.pets[p].evo), this.g.petHere(p) ? tr(PETS[p].name) : null, null)), tile('god', godUrl(), s.god.here ? tr(GOD.name) : null, null))),
      ...SPOT_IDS.map((k) => h('section', '', h('h3', '', tr(SPOTS[k].name)), h('div', 'grid', ...[...SPOTS[k].critters.map((c) => [null, c] as [Weather | null, CritterId]), ...SPOTS[k].rare].map(([w, c]) => tile(c, critterUrl(c), s.critters[c] ? tr(CRITTERS[c]) : null, w ? icon('w_' + w, 'tag') : null))))));
  }
  /** Rare things from the harder exploring levels. Not found yet = a black shape. */
  private findsPage() {
    const s = this.s, x = this.seen as ItemId | null, k = x && SPOT_IDS.find((q) => SPOTS[q].finds.includes(x)), known = !!x && !!s.finds[x];
    return h('div', '', x && k ? h('div', 'about', pic(iconUrl(x), known ? '' : 'black'), h('div', '', h('b', '', known ? tr(ITEMS[x].name) : '???'), h('p', '', `${this.g.spotOpen(k) ? tr(SPOTS[k].name) : '???'} · ${tr(M_LEVEL)}${tr(TIER[SPOTS[k].finds.indexOf(x) === 1 ? 2 : 1])}${known ? tr([` · เคยได้ ${s.finds[x]} ชิ้น`, ` · found ${s.finds[x]}`]) : ''}`))) : h('p', 'hint', tr(['ได้จากมินิเกมสำรวจระดับยากและยากมาก ยิ่งยากยิ่งหายาก', 'From the hard and expert exploring games. The harder, the rarer'])),
      h('div', 'grid', ...SPOT_IDS.flatMap((q) => SPOTS[q].finds).map((i) => btn('tile' + (x === i ? ' on' : '') + (s.finds[i] ? '' : ' shade'), [icon(i, ''), h('small', '', s.finds[i] ? tr(ITEMS[i].name) : '???'), s.inv[i] ? h('em', '', String(s.inv[i])) : null], () => { this.seen = i; this.drawSheet(); }))));
  }
  /** Every fairy: how close it is to being impressed, or what its double is doing. */
  private fairyPage() {
    return h('div', '', h('p', 'hint next', tr(['ทำให้ภูติประทับใจ แล้วเขาจะให้ยืมร่างแยก ร่างแยกจะผลัดกันแวะมาช่วยทีละตัว ตอนเปิดเกมอยู่', 'Impress a fairy and it lends you its double. Doubles drop by to help, one at a time, while the game is open'])),
      ...SPOT_IDS.map((k) => { const open = this.g.spotOpen(k), lent = !!this.s.doubles[k]; return h('article', 'pet fairy', pic(fairyUrl(k), 'face' + (open ? '' : ' black')), h('div', '', h('h3', '', open ? tr(FAIRIES[k].name) : '???'), ...(lent ? this.jobs(k) : open ? this.friendRow(k) : [h('p', '', tr([`อีก ${SPOTS[k].at - this.s.orders} ออเดอร์จะได้พบกัน`, `${SPOTS[k].at - this.s.orders} more orders until you meet`]))]))); }));
  }
  /** What a fairy still waits for, as hearts and a list. */
  private friendRow(k: SpotId): Kid[] {
    const f = this.g.friendship(k), row = h('div', 'hearts', ...Array.from({ length: f.need }, (_, i) => h('i', i < f.have ? 'on' : ''))); row.role = 'img'; row.ariaLabel = `${tr(['ความประทับใจ', 'Friendship'])} ${f.have}/${f.need}`;
    const line = (done: boolean, l: L) => h('div', done ? 'ok' : '', done ? icon('check') : null, tr(l));
    return [row, h('div', 'need', line(f.met >= f.all, [`เจอ Monster ที่นี่ ${f.met}/${f.all} ตัว`, `Monsters met here ${f.met}/${f.all}`]), line(f.levels > 0, ['3 ดาวระดับปกติ', 'Three stars on Normal']), line(f.levels > 1, ['3 ดาวระดับยาก', 'Three stars on Hard']))];
  }
  /** What the double of a fairy does, with the other jobs to choose from. */
  private jobs(k: SpotId): Kid[] {
    const d = this.s.doubles[k]!, tile = (j: Job | null, ic: Kid, l: L) => { const b = btn('tile' + (d.job === j ? ' on' : ''), [ic, h('small', '', tr(l))], () => this.g.setJob(k, j)); b.ariaPressed = String(d.job === j); return b; };
    return [h('div', 'levels jobs', ...JOB_IDS.map((j) => tile(j, icon(JOBS[j].icon), JOBS[j].name)), tile(null, has('fx_z') ? pic(cutUrl('fx_z'), 'ic') : icon('moon'), ['พัก', 'Rest'])), h('p', 'hint', (d.job ? tr(JOBS[d.job].about) + tr(this.s.visit.who === k ? [' · กำลังช่วยอยู่ตอนนี้', ' · helping right now'] : [' · เดี๋ยวจะแวะมา', ' · will drop by']) : tr(['กำลังพักอยู่', 'Taking a rest'])) + (d.n ? tr([` · ช่วยไปแล้ว ${d.n} ครั้ง`, ` · helped ${d.n} times`]) : ''))];
  }
  /** Tapping a double at work. */
  openDouble(k: SpotId) { if (this.blocked()) return; this.open(['ร่างแยก' + FAIRIES[k].name[0], `${FAIRIES[k].name[1]}'s double`], () => [h('div', 'center', pic(fairyUrl(k, true), 'big'), ...this.jobs(k), btn('go', tr(T.nice), () => this.close()))]); }
  /** The moment an impressed fairy shares its double. */
  private borrow(k: SpotId) {
    this.close(); if (this.modal || !this.g.lend(k)) return;
    this.world.splitScene(k, () => { sfx.reveal(); this.open(['ได้ร่างแยกมาช่วยงาน!', 'A double to help you!'], () => [h('div', 'center', pic(fairyUrl(k, true), 'big'), h('p', '', tr([`${FAIRIES[k].name[0]}ประทับใจคุณมาก ร่างแยกจะแวะมาช่วยเป็นครั้งคราว เลือกงานได้เลย เปลี่ยนทีหลังได้ในสมุดสะสม`, `The ${FAIRIES[k].name[1]} is so fond of you. Its double will drop by to help now and then. Choose its job; you can change it later in the collection`])), ...this.jobs(k), btn('go', tr(T.nice), () => this.close()))]); });
  }
  /** Shown after a trip once the fairy has something to give. */
  private thanks(k: SpotId): Kid { return this.g.impressed(k) && !this.s.doubles[k] ? h('div', 'about', pic(fairyUrl(k)), h('div', '', h('b', '', tr([`${FAIRIES[k].name[0]}ประทับใจแล้ว!`, `The ${FAIRIES[k].name[1]} is impressed!`])), btn('go small', tr(['ไปรับร่างแยก', 'Meet its double']), () => this.borrow(k)))) : null; }
  /** Furniture the player may see in full: its recipe is known, or one is already owned. */
  /** Where a thing may stand. */
  private where(f: FurnId) { return tr(f === ALTAR ? ['วางใน Workshop แล้วแตะเพื่อถวายผลงาน', 'Place it in the workshop, then tap it to offer your work'] : f === 'jar' ? ['วางในสวนแล้วเก็บน้ำฝน รดน้ำแปลงผักให้ทุกเช้า วางในบ้านหรือ Workshop เป็นของแต่ง', 'In the garden it gathers rain and waters the plots every morning. At home or in the workshop it is a decoration'] : (FURN[f] as Furn).layer === 'top' ? ['วางบนโต๊ะหรือบนพื้นได้ ทั้งในบ้าน Workshop และสวน', 'On a table or on the floor: home, workshop and garden'] : goes(f, 'yard') ? (goes(f, 'home') ? ['วางได้ในบ้าน Workshop และสวน', 'For the home, the workshop and the garden'] : ['วางในสวนที่แคมป์', 'For the garden at camp']) : ['วางในบ้านและ Workshop', 'For the home and the workshop']); }
  private seenFurn(f: FurnId) { return this.g.known(RECIPE['f_' + f]) || !!this.s.furn[f]; }
  /** What a locked piece tells: its shape and what it is made from. No name, no amounts, no way to get it. */
  private shadow(f: FurnId): Kid { return h('div', 'about', pic(furnUrl(f), 'black'), h('div', '', h('b', '', '???'), h('p', '', tr(['ใช้: ', 'Made from: '])), this.parts(f))); }
  private parts(f: FurnId) { return h('div', 'need', ...(Object.keys(RECIPE['f_' + f].cost) as ItemId[]).map((k) => h('div', '', icon(k), tr(ITEMS[k].name)))); }
  /** Every piece of furniture and what goes into it. The amounts are left for the workbench to tell. */
  private furnPage() {
    const f = this.seen as FurnId | null, r = f && RECIPE['f_' + f]; const need = r ? this.g.known(r) && this.g.short(r).length ? tr(['ต้องใช้ Skill เพิ่มก่อน', 'Needs more skill first']) : this.g.known(r) ? tr(['คราฟต์ได้แล้ว', 'You can craft this']) : tr(['มีแล้ว แต่ยังไม่รู้สูตร', 'Yours, but the recipe is still unknown']) : '';
    return h('div', '', f && !this.seenFurn(f) ? this.shadow(f) : f && r ? h('div', 'about', pic(furnUrl(f)), h('div', '', h('b', '', tr(FURN[f].name)), h('p', '', tr(['ใช้: ', 'Made from: '])), this.parts(f), h('p', 'hint', this.where(f) + ' · ' + need + (FURN[f].price ? tr([' · มีขายที่ตลาดเป็นบางรอบ', ' · sometimes sold at the market']) : '')))) : h('p', 'hint', tr(['แตะเพื่อดูว่าใช้อะไรประกอบ', 'Tap one to see what it is made from'])),
      h('div', 'grid', ...FURN_IDS.map((k) => btn('tile' + (f === k ? ' on' : '') + (this.seenFurn(k) ? '' : ' shade'), [pic(furnUrl(k, this.seenFurn(k) ? this.g.shine('f_' + k) : 1)), h('small', '', this.seenFurn(k) ? tr(FURN[k].name) : '???'), this.s.furn[k] ? icon('check', 'tag') : null], () => { this.seen = k; this.drawSheet(); }))));
  }
  /** What the sky is doing, and who comes out because of it. */
  openWeather() {
    if (this.blocked() || !this.g.free) return; this.open(T.weather, () => { const w = this.g.weather; return [h('div', 'about', icon('w_' + w, ''), h('div', '', h('b', '', tr(WEATHER[w])), h('p', '', tr([`เปลี่ยนในอีก ${this.time(weatherLeft(this.g.now()))}`, `Changes in ${this.time(weatherLeft(this.g.now()))}`])))), h('h3', '', tr(['Monster ที่ออกมาเฉพาะตอนนี้', 'Only out right now'])),
      h('div', 'grid', ...SPOT_IDS.flatMap((k) => SPOTS[k].rare.filter(([q]) => q === w).map(([, c]) => h('div', 'tile' + (this.s.critters[c] ? '' : ' shade'), pic(critterUrl(c)), h('b', '', this.s.critters[c] ? tr(CRITTERS[c]) : '???'), h('small', '', tr(SPOTS[k].name) + (this.g.spotOpen(k) ? '' : tr([' (ยังไม่เปิด)', ' (not open yet)']))))))), h('div', 'center', btn('go', tr(T.map), () => { this.close(); this.openMap(); }))]; });
  }

  // ---- crafting
  private blocked() { return !!this.modal || this.world.locked || this.world.editing; }
  /** The designs of one skill, opened by standing at its bench in the workshop. */
  openBench(k: CraftId) { if (this.benchList(k).length) this.openCraft(undefined, k); else this.toast(['ยังไม่มีสูตรของงานนี้ ส่งออเดอร์เพิ่มแล้วสูตรจะเปิด', 'No design for this bench yet. Deliver more orders to open some']); }
  private benchList(k: CraftId) { return this.g.recipes().filter((r) => craftsOf(r).includes(k) && !this.g.owned(r)); }
  openCraft(id?: string, bench: CraftId | null = null) {
    const can = bench ? this.benchList(bench) : this.g.recipes(); if (!can.length || this.blocked()) return; this.bench = bench;
    if (id) this.pick = id; const now = RECIPE[this.pick]; if (!now || !this.g.known(now) || (!this.g.free && this.g.owned(now)) || (!id && !this.g.canCraft(this.pick)) || (bench && !can.includes(now))) this.pick = (can.find((r) => this.g.canCraft(r.id)) ?? can.find((r) => !this.g.owned(r)) ?? can[0]).id;
    this.dim = null; this.tab = RECIPE[this.pick].tab; this.open(bench ? BENCHES.find((o) => o.craft === bench)!.name : T.craft, () => this.craftPage(), 'wide');
  }
  /** Goes to the bench where a piece of handicraft is made, and opens it there. */
  private toBench(r: Recipe) { const k = HANDMADE[(r.out as { furn: FurnId }).furn]!; this.close(); if (this.modal) return; if (this.world.zone === 'workshop') this.openCraft(r.id, k); else { this.benchFor = [r.id, k]; this.world.travel('workshop'); } }
  private benchFor: [string, CraftId] | null = null;
  private craftPage(): Kid[] {
    const g = this.g, s = this.s, can = g.recipes(), at = this.bench, list = at ? this.benchList(at) : g.free ? can.filter((r) => r.tab === this.tab) : can; if (g.free && !list.some((r) => r.id === this.pick) && list.length) this.pick = list[0].id;
    const r = RECIPE[this.pick], own = g.owned(r), ok = g.canCraft(r.id), kind = kindAt(r, at) ?? r.kind, help = g.helper(kind), st = s.stars[r.id], away = at ? !kindAt(r, at) : g.workshopOnly(r); // handicraft waits at its bench
    const own1 = handmade(r) ? BENCHES.find((o) => o.craft === HANDMADE[(r.out as { furn: FurnId }).furn]) : null;
    const hidden = g.free && !at ? FURN_IDS.filter((f) => RECIPE['f_' + f].tab === this.tab && !g.known(RECIPE['f_' + f])) : []; // shapes of what is still to come
    const tiles = h('div', 'grid mini', ...list.map((q) => { const b = btn('tile' + (q.id === r.id && !this.dim ? ' on' : '') + (g.canCraft(q.id) ? ' can' : ''), [pic(this.recipeUrl(q)), h('small', '', tr(q.name)), s.stars[q.id] ? starRow(s.stars[q.id]) : null, g.short(q).length ? icon('lock', 'tag') : null], () => { this.pick = q.id; this.dim = null; this.drawSheet(); }); return b; }), ...hidden.map((f) => btn('tile shade' + (this.dim === f ? ' on' : ''), [pic(furnUrl(f)), h('small', '', '???')], () => { this.dim = f; this.drawSheet(); })));
    const side = this.dim ? h('div', 'side', this.shadow(this.dim)) : list.length ? h('div', 'side', this.canvas((c, w, hh) => this.paint(c, r, w, hh)), h('h3', '', tr(r.name), st ? starRow(st) : null), g.free ? h('p', 'hint', tr(this.starText(r))) : null, 'furn' in r.out && (goes(r.out.furn, 'yard') || r.out.furn === ALTAR) ? h('p', 'hint', this.where(r.out.furn)) : null, own ? h('p', 'hint', tr(T.owned)) : need(g.cost(r), s.inv), this.skillNote(r),
      r.id === 'bed' && !own ? h('div', 'dyes', ...BED_DYES.map((d) => { const b = btn('dot' + (d === this.dye ? ' on' : ''), '', () => { this.dye = d; this.drawSheet(); }); b.style.setProperty('--c', DYES[d].c); b.ariaLabel = tr(DYES[d].name); return b; })) : null,
      !own && !ok && !g.has(g.cost(r)) ? h('p', 'hint', (Object.entries(g.cost(r)) as [ItemId, number][]).filter(([k, n]) => s.inv[k] < n).map(([k]) => `${tr(ITEMS[k].name)}: ${tr(ITEMS[k].from)}`).join(' · ')) : null,
      handmade(r) && g.free ? h('p', 'hint', tr(at && !['clay', 'carve', 'paint'].includes(kind) ? [`ทำที่โต๊ะนี้จะได้ลายตามภาพ ถ้าอยากได้ลายของตัวเอง ทำที่${own1!.name[0]}`, `Made here it looks like the picture. For a pattern of your own, use the ${own1!.name[1].toLowerCase()}`] : away || at ? ['งานฝีมือ: แต่ละชิ้นไม่ซ้ำกัน', 'Handicraft: no two pieces alike'] : ['งานฝีมือ: แต่ละชิ้นไม่ซ้ำกัน ตอนนี้ทำตรงนี้ได้เลย พอ Workshop เปิดจะย้ายไปทำที่นั่น', 'Handicraft: no two pieces alike. Make it here for now; it moves to the workshop when that opens'])) : null,
      away ? btn('go', tr(at ? ['ไปที่โต๊ะแกะสลัก', 'Go to the carving bench'] : T.toShop), () => this.toBench(r)) : btn('go' + (kind === 'fire' ? ' fire' : ''), tr(own ? T.again : g.short(r).length ? ['Skill ยังไม่ถึง', 'Not skilled enough yet'] : !ok ? T.lack : { sew: T.sewIt, fire: T.fireIt, wood: T.woodIt, clay: T.clayIt, carve: T.carveIt, paint: T.paintIt }[kind]), () => this.play(r), !own && !ok),
      !away && ok && g.free && !g.firstTime(r.id) ? btn('alt', tr([`ให้ ${tr(PETS[help.pet].name)} ทำให้ (${starsOf(help.stars)})`, `Let ${tr(PETS[help.pet].name)} do it (${starsOf(help.stars)})`]), () => this.finishCraft(r, help.stars, true)) : null) : h('p', 'hint', tr(this.tab === 'wear' ? T.wearLocked : T.none));
    return [at ? h('div', 'atbench', icon(CRAFTS[at].icon), h('b', '', `${tr(CRAFTS[at].name)} LV ${g.lv(at)}`), h('div', '', ...this.skillBar(at))) : g.free ? this.tabs((['cook', 'home', 'yard', 'wear'] as Tab[]).map((k) => [k, T[k], String(can.filter((q) => q.tab === k && g.canCraft(q.id)).length || '')] as [Tab, L, string]), this.tab, (k) => { this.tab = k; this.dim = null; }) : null, h('div', 'cols', side, list.length + hidden.length > 1 ? tiles : null)];
  }
  private recipeUrl(r: Recipe) { const o = r.out; return 'item' in o ? iconUrl(o.item) : 'furn' in o ? furnUrl(o.furn, this.g.shine(r.id)) : 'piece' in o ? pieceUrl(o.piece, undefined, this.g.shine(r.id), this.s.head === 'boy') : o.story === 'lamp' ? './art/lamp.webp' : bedUrl(this.s.bed?.dye ?? this.dye, o.story === 'bed_fire'); }
  /** What the stars of a recipe are good for. */
  private starText(r: Recipe): L { return 'item' in r.out ? ['ดาวมากขึ้น ส่งให้ Pet แล้วสนิทเร็วขึ้น · 2 ดาว +1 · 3 ดาว +2', 'More stars, more bond when given to a pet: 2 stars +1, 3 stars +2'] : 'story' in r.out ? ['ของในแคมป์ ดาวเก็บไว้เป็นผลงาน', 'Camp things: stars are for your record'] : 'furn' in r.out ? (([a, b]) => [`ดาวมากขึ้น บ้านน่าอยู่ขึ้น · 2 ดาว +${a} · 3 ดาว +${b}`, `More stars, a cozier home: 2 stars +${a}, 3 stars +${b}`] as L)(([2, 3] as const).map((n) => cozyOf((r.out as { furn: FurnId }).furn, n) - cozyOf((r.out as { furn: FurnId }).furn))) : ['ดาวมากขึ้น ของยิ่งวาว · 2 ดาว วาว · 3 ดาว แวววาวมาก', 'More stars, more shine: 2 stars gleam, 3 stars sparkle']; }
  /** The line under the stars at the end of a craft. */
  private starNote(r: Recipe, st: Stars): string | null { if (st === 1 || 'story' in r.out || !this.g.free) return null; return tr('item' in r.out ? [`${st} ดาว! ส่งให้ Pet แล้วความผูกพันเพิ่มอีก +${st - 1}`, `${st} stars! +${st - 1} extra bond when given to a pet`] : 'furn' in r.out ? (([n, c]) => [`${st} ดาว! ${c ? (st === 3 ? 'งานชิ้นเอก ' : 'มีลวดลายเพิ่ม ') : ''}บ้านน่าอยู่เพิ่มอีก +${n}`, `${st} stars! ${c ? (st === 3 ? 'A masterpiece. ' : 'Extra detail. ') : ''}+${n} cozier home`] as L)([cozyOf(r.out.furn, st) - cozyOf(r.out.furn), +crafted(r.out.furn)]) : st === 3 ? ['3 ดาว! แวววาวมาก', 'Three stars! It sparkles'] : ['2 ดาว! มีความวาว', 'Two stars! It gleams']); }
  /** The finished thing in use, shown before any material is spent. `bare` is the same picture without it. */
  private paint(g: CanvasRenderingContext2D, r: Recipe, w: number, hh: number, bare = false, shine = this.g.shine(r.id), shape?: Shape) {
    const o = r.out, s = this.s, bed = (d: string, fire: boolean) => { const im = (k: string) => { const t = this.img(k) as HTMLCanvasElement; if (t.width > 400) g.drawImage(t, 34, 78, 452, 310); else g.drawImage(t, 34, 118); }; im(`bed_${d}_back`); const m = s.pets.slime.evo ? 'slime2_happy' : 'slime1_sleep', q = s.pets.slime.evo ? 1.2 : 0.98; const ps = 'pet_slime' + (s.pets.slime.evo ? '_evo' : ''), sh = sheet(ps); if (sh) { const [W, H] = PET_SHEET[ps], z = s.pets.slime.evo ? 0.92 : 0.78; g.drawImage(sh, s.pets.slime.evo ? W * 3 : W * 2, s.pets.slime.evo ? 0 : H, W, H, 260 - (W * z) / 2, 300 - H * z, W * z, H * z); } else g.drawImage(this.img(m), 234 - 145 * q, 306 - 179 * q, 300 * q, 179 * q); im(`bed_${d}${fire ? '_fire' : ''}_front`); };
    if ('item' in o) { const m = this.img(o.item) as HTMLImageElement | null, k = 300; if (m) { const q = k / Math.max(m.width, m.height); g.drawImage(m, w / 2 - (m.width * q) / 2, hh / 2 - (m.height * q) / 2, m.width * q, m.height * q); } else { g.save(); g.translate(w / 2 - k / 2, hh / 2 - k / 2); drawIcon(g, o.item, k); g.restore(); } }
    else if ('furn' in o) furnInto(g, o.furn, 0, w, hh, shine, shape);
    else if ('piece' in o) { const worn = { ...s.worn }; if (bare) delete worn[slotOf(o.piece)]; else worn[slotOf(o.piece)] = o.piece; dollInto(g, { head: s.head, worn, dyes: s.dyes, shine: { ...this.g.wornShine, [o.piece]: shine } }, w, hh); }
    else if (o.story === 'bed') bed(this.dye, false); else if (o.story === 'bed_fire') bed(s.bed!.dye, !bare);
    else { const q = g.createRadialGradient(275, 190, 10, 275, 190, 210); q.addColorStop(0, '#ffe08acc'); q.addColorStop(1, '#ffb84000'); g.fillStyle = q; g.fillRect(0, 0, w, hh); g.drawImage(this.img('lamp'), 160, 22, 206, 397); }
  }
  private play(r: Recipe) {
    const g = this.g, kind = kindAt(r, this.bench) ?? r.kind, own = g.owned(r), story = !g.free, help = g.helper(kind), o = r.out, ware = 'furn' in o ? WARE[o.furn] : undefined, hand = 'furn' in o ? HANDMADE[o.furn] : undefined, k = kind === 'clay' || kind === 'carve' || kind === 'paint' ? kind : null, lv = k ? g.lv(k) : 1, own1 = !!hand; this.onClose = null; this.page = null; $('sheet').hidden = true; $('mini').hidden = false; this.draw();
    this.mini.craft({ two: !('story' in o) && kind !== 'fire', dish: 'item' in o && kind === 'fire' ? DISH[o.item] : undefined, title: tr(r.name), kind, level: this.s.skill[kind], ease: g.ease(r, this.bench), least: g.least(r), dye: 'piece' in o ? SETS[setOf(o.piece)].main : DYES[this.dye].c, use: tr(own ? T.keep : 'piece' in o ? T.wearIt : 'story' in o && o.story === 'bed' ? T.place : T.take), autoStars: help.stars, note: (st, shape) => [this.starNote(r, st), own1 && shape ? tr(({ clay: ['รูปทรงนี้เป็นของชิ้นนี้ชิ้นเดียว', 'This shape is this piece\'s own'], carve: ['ลายแกะนี้เป็นของชิ้นนี้ชิ้นเดียว', 'This carving is this piece\'s own'], paint: ['ภาพและสีนี้เป็นของชิ้นนี้ชิ้นเดียว', 'This picture and its colours are this piece\'s own'] } as Record<string, L>)[kind]!) : ''].filter(Boolean).join(' · ') || null, clay: ware && kind === 'clay' ? { ware, form: pickForm(ware, lv, Math.random), lv } : undefined, carve: kind === 'carve' ? { motif: pickAt(MOTIFS, lv, Math.random), lv } : undefined, brush: kind === 'paint' ? { scene: pickAt(SCENES, lv, Math.random), lv } : undefined, shine: 'furn' in o || 'piece' in o ? (c, st, shape) => { const q = c.getContext('2d')!; q.clearRect(0, 0, 520, 440); this.paint(q, r, 520, 440, false, Math.max(st, g.shine(r.id)) as Stars, own1 ? shape : undefined); } : undefined,
      auto: !own && (story || !g.firstTime(r.id)) ? tr([`ให้ ${tr(PETS[help.pet].name)} ช่วยทำต่อ`, `Let ${tr(PETS[help.pet].name)} finish it`]) : null, paint: (c) => this.paint(c.getContext('2d')!, r, 520, 440), bare: 'piece' in o || ('story' in o && o.story === 'bed_fire') ? (c) => this.paint(c.getContext('2d')!, r, 520, 440, true) : undefined,
      done: (st, byPet, shape) => { this.mini.stop(); $('mini').hidden = true; this.unfocus(); if (own) { g.practise(r.id, st, kind); this.openCraft(r.id, this.bench); } else this.finishCraft(r, st, byPet, shape, kind); } });
    $('mView').focus({ preventScroll: true });
  }
  private finishCraft(r: Recipe, st: Stars, byPet: boolean, shape?: Shape, kind = r.kind) {
    const g = this.g, story = !g.free, o = r.out, open = !$('sheet').hidden; if (!byPet) st = Math.max(st, g.least(r)) as Stars; const n = g.craft(r.id, st, byPet, this.dye, shape, kind); if (!n) { sfx.nope(); return; }
    if ('piece' in o) { g.wear(o.piece); this.world.cheer('naru'); } else if ('story' in o) this.world.cheer(o.story === 'lamp' ? 'naru' : 'bed');
    if (story) return; if ('furn' in o) this.cozyCheck(); if (byPet) sfx.made(); const taught = g.gains.length ? `\n${this.gained()}` : '';
    this.toast([`ได้ ${tr(r.name)}${n > 1 ? ` ×${n}` : ''}${st === 3 && 'item' in o ? ' 3 ดาวได้สองเท่า!' : st === 2 ? ' โบนัส +5 เหรียญ' : ''}${taught}`, `${tr(r.name)}${n > 1 ? ` ×${n}` : ''}${st === 3 && 'item' in o ? ' Three stars, double!' : st === 2 ? ' Bonus +5 coins' : ''}${taught}`]);
    if (!open && 'item' in o) this.openCraft(r.id, this.bench); else if (!open) this.showNews();
  }

  // ---- costume
  openCostume() { if (this.blocked()) return; this.open(T.costume, () => this.costumePage(), 'wide'); }
  private costumePage(): Kid[] {
    const g = this.g, s = this.s, set = g.set, k = this.slot, now = k === 'sets' || k === 'head' ? undefined : s.worn[k];
    const left = h('div', 'side', this.canvas((c, w, hh) => dollInto(c, { head: s.head, worn: s.worn, dyes: s.dyes, shine: g.wornShine }, w, hh), 420, 500), h('p', 'perk' + (set ? ' on' : ''), set ? `${tr(T.fullNow)}: ${tr(SETS[set].name)} · ${tr(SETS[set].perk)}` : tr(T.mixed)));
    let right: Kid[];
    if (k === 'head') right = [h('div', 'grid', ...HEAD_IDS.map((id) => { const b = btn('tile' + (s.head === id ? ' on' : ''), [pic(headUrl(id)), h('small', '', tr(HEADS[id].name))], () => { if (g.setHead(id)) this.world.naru.pop(); }); b.ariaPressed = String(s.head === id); return b; }))];
    else if (k === 'sets') right = SET_IDS.map((id) => { const n = SLOTS.filter((q) => s.pieces.includes(`${id}_${q}`)).length, on = set === id, pet = SETS[id].pet; return h('div', 'setrow' + (on ? ' on' : ''), pic(pieceUrl(`${id}_hat`)), h('div', '', h('b', '', `${tr(SETS[id].name)} ${n}/7`), h('p', '', tr(SETS[id].perk)), h('div', 'pips', ...SLOTS.map((q) => { const i = h('i', s.pieces.includes(`${id}_${q}`) ? 'on' : ''); i.title = tr(SLOT_NAME[q]); return i; })), !n && pet ? h('small', '', tr([`เย็บได้เมื่อ ${tr(PETS[pet].name)} วิวัฒนาการ`, `Sew it after ${tr(PETS[pet].name)} evolves`])) : null), btn('alt', tr(on ? T.fullNow : T.wearSet), () => { g.wearSet(id); this.world.naru.pop(); }, !n || on)); });
    else {
      const ids = SET_IDS.map((id): PieceId => `${id}_${k}`);
      right = [h('div', 'grid', ...ids.map((p) => { const own = s.pieces.includes(p), r = RECIPE[p], can = !own && r && g.known(r); return btn('tile' + (now === p ? ' on' : '') + (own ? '' : ' dim'), [pic(pieceUrl(p, s.dyes[p], g.shine(p), s.head === 'boy')), h('small', '', tr(pieceName(p))), own && s.stars[p] ? starRow(s.stars[p]) : null, own ? null : icon(can ? 'plus' : 'lock', 'tag')], () => { if (own) { if (now === p) g.takeOff(k); else g.wear(p); this.world.naru.pop(); } else if (can) { this.close(); this.openCraft(p); } else this.toast(SETS[setOf(p)].pet ? [`ทำให้ ${tr(PETS[SETS[setOf(p)].pet!].name)} วิวัฒนาการก่อน หรือหาซื้อที่ตลาด`, `Evolve ${tr(PETS[SETS[setOf(p)].pet!].name)} first, or look at the market`] : T.none); }); })),
        now ? h('div', 'dyes', ...(Object.keys(DYES) as Dye[]).map((d) => { const off = d === 'flame' && !s.pets.slime.evo, b = btn('dot' + ((s.dyes[now] ?? 'own') === d ? ' on' : ''), d === 'own' ? (has('ic_reset') ? icon('reset') : '↺') : '', () => g.dye(now, d), off); b.style.setProperty('--c', d === 'own' ? SETS[setOf(now)].main : DYES[d].c); b.title = b.ariaLabel = tr(DYES[d].name); return b; })) : null, now ? btn('alt', tr(T.off), () => g.takeOff(k)) : null];
    }
    return [h('div', 'cols', left, h('div', '', this.tabs<Slot | 'sets' | 'head'>([['head', T.head], ...SLOTS.map((q) => [q, SLOT_NAME[q]] as [Slot, L]), ['sets', T.sets]], k, (q) => { this.slot = q; }), ...right))];
  }
  openBed() { if (this.blocked()) return; this.open(['เบาะนอนนุ่ม', 'Soft bed'], () => [h('div', 'side center', this.canvas((c, w, hh) => this.paint(c, RECIPE.bed_fire, w, hh, !this.s.bed!.fire)), h('div', 'dyes', ...BED_DYES.map((d) => { const b = btn('dot' + (d === this.s.bed!.dye ? ' on' : ''), '', () => this.g.recolorBed(d)); b.style.setProperty('--c', DYES[d].c); b.ariaLabel = tr(DYES[d].name); return b; })), this.s.lamp ? btn('alt', tr(this.s.night ? ['ตื่นรับแดดเช้า', 'Wake to morning light'] : ['พักจนถึงกลางคืน', 'Rest until night']), () => { this.g.skip(); this.close(); }) : null)]); }

  // ---- pets and orders
  openOrders() { if (this.blocked() || !this.g.free) return; this.open(T.orders, () => { const n = this.g.next(); return [n ? h('p', 'hint next', tr([`อีก ${n.at - this.s.orders} ออเดอร์ เปิด: `, `${n.at - this.s.orders} more orders open: `]) + n.what.map(tr).join(', ')) : null, ...PET_IDS.map((p) => this.petCard(p))]; }, 'wide'); }
  /** One pet, opened by tapping it. Only its own order is here. */
  openPet(p: PetId) { if (this.blocked() || !this.g.free) return; this.open(this.s.pets[p].evo ? PETS[p].evoName : PETS[p].name, () => [this.petCard(p, true), btn('alt', tr(T.allOrders), () => { this.close(); this.openOrders(); })]); }
  private petCard(p: PetId, alone = false): Kid {
    const g = this.g, s = this.s, P = PETS[p], q = s.pets[p], o = s.ask[p]; if (!g.petHere(p)) return h('article', 'pet dim', pic(petUrl(p, false), 'face'), h('div', '', h('h3', '', '???'), h('p', '', tr(P.earn ?? [`จะมาเมื่อส่งออเดอร์ครบ ${P.at} ครั้ง (ตอนนี้ ${s.orders})`, `Arrives after ${P.at} orders (now ${s.orders})`]))));
    const can = g.canEvolve(p), have = !!o && g.has(o.needs), on = this.world.follows(p), step = o && this.stepText(g.way(o.needs));
    return h('article', 'pet', pic(petUrl(p, q.evo), 'face'), h('div', '', alone ? null : h('h3', '', tr(q.evo ? P.evoName : P.name)), h('p', '', `${tr(P.about)} · ${tr(P.helps)}`), h('p', '', `${tr(T.explore)}: ${tr(SKILLS[p].name)} · ${tr(SKILLS[p].about)}`),
      q.evo ? h('p', 'good', `${tr(T.evolved)} · ${tr(T.bond)} ${q.bond} ${tr([`(ถึง ${(Math.floor(q.bond / FRIEND_EVERY) + 1) * FRIEND_EVERY} ได้ของขวัญ)`, `(a present at ${(Math.floor(q.bond / FRIEND_EVERY) + 1) * FRIEND_EVERY})`])}`) : h('p', '', `${tr(T.bond)} ${Math.min(q.bond, P.bond)}/${P.bond}${P.shards ? ` · Shard ${Math.min(s.inv.shard, P.shards)}/${P.shards}` : ''}`),
      o ? h('div', 'order', this.wants(p), h('div', 'pay', icon('coin'), `+${g.set === 'post' ? Math.round(o.coins * 1.25) : o.coins}`, o.shards ? icon('shard') : null, o.shards ? `+${o.shards}` : null, icon('heart'), `+${g.bondFor(p)}`)) : null, alone ? this.treats(p) : null,
      h('div', 'acts', can ? btn('go fire', tr(T.evolve), () => this.errand('evolve', p)) : null, !o ? null : have ? btn('go', tr([`ส่งให้ ${tr(P.name)}`, `Give to ${tr(P.name)}`]), () => this.errand('give', p)) : btn('go', [icon('guide'), tr(['พาไป: ', 'Guide me: ']) + tr(step!)], () => this.lead(p)), s.orders ? btn('alt', tr(T.swap), () => { this.trackItem = null; g.swapOrder(p); }) : null, this.world.canCall ? btn('alt', tr(T.call), () => { this.close(); if (!this.modal) this.world.call(p); }) : null, on && !this.world.pets.has(p) ? null : btn('alt', tr(on ? T.stay : T.pal), () => this.world.setFollow(p, !on))),
      g.sulky(p) ? h('p', 'hint', tr(['กำลังงอน ไม่ได้เล่นด้วยนานแล้ว ไปลูบหรือส่งของให้หน่อย', 'Sulking: nobody has played with it for a long time. Pet it or bring it something'])) : null,
      alone || p !== PET_IDS[0] ? null : h('p', 'hint', tr(T.palHint))));
  }
  /** Rare finds in the bag, each a button that gives one to this pet. */
  private treats(p: PetId): Kid {
    const have = RARE_IDS.filter((i) => this.s.inv[i] > 0); if (!have.length) return null;
    return h('div', '', h('p', 'hint', tr(['ให้ของหายากเป็นของขวัญ', 'Give a rare find as a present'])), h('div', 'need', ...have.map((i) => { const b = btn('', [icon(i), h('b', '', `×${this.s.inv[i]}`), icon('heart'), h('b', '', `+${this.g.treatBond(i)}`)], () => { const r = this.g.treat(p, i); if (!r) return; sfx.love(); this.toast(r.present ? this.presentText(p) : [`${tr(PETS[p].name)} ชอบ${tr(ITEMS[i].name)}มาก! ความผูกพัน +${r.bond}`, `${tr(PETS[p].name)} loves the ${tr(ITEMS[i].name)}! Bond +${r.bond}`]); }); b.title = b.ariaLabel = `${tr(ITEMS[i].name)} +${this.g.treatBond(i)}`; return b; })));
  }
  private presentText(p: PetId): L { const i = PETS[p].gift; return [`สนิทกันมากขึ้น! ${tr(PETS[p].name)} ให้${tr(ITEMS[i].name)} ×3 และ ${FRIEND_COINS} เหรียญ`, `Closer friends! ${tr(PETS[p].name)} gives ${tr(ITEMS[i].name)} ×3 and ${FRIEND_COINS} coins`]; }
  /** The wishes of one pet. What is still missing is a button that leads to it. */
  private wants(p: PetId) { return h('div', 'need', ...(Object.entries(this.s.ask[p]!.needs) as [ItemId, number][]).map(([k, n]) => { const have = this.s.inv[k], kids = [icon(k), h('span', '', tr(ITEMS[k].name)), h('b', '', `${Math.min(have, 99)}/${n}`)]; if (have >= n) return h('div', 'ok', ...kids, this.fineRow(k)); const b = btn('no', [...kids, icon('guide')], () => this.lead(p, k)); b.title = tr(ITEMS[k].from); return b; })); }
  private errand(what: 'give' | 'evolve', p: PetId) { this.close(); if (!this.modal) this.world.run({ do: what, pet: p }); }
  /** Hands the order over. Called when Naru stands next to the pet. */
  hand(p: PetId): boolean {
    const r = this.g.deliver(p); if (!r) { sfx.nope(); return false; } if (this.track === p) this.track = this.trackItem = null; sfx.coin();
    this.toast([`${tr(PETS[p].name)} ดีใจมาก! +${r.coins} เหรียญ${r.shards ? ` +${r.shards} Shard` : ''} · ความผูกพัน +${r.bond}`, `${tr(PETS[p].name)} is delighted! +${r.coins} coins${r.shards ? ` +${r.shards} Shard` : ''} · Bond +${r.bond}`]); if (r.present) setTimeout(() => { sfx.love(); this.toast(this.presentText(p)); }, 2500); this.say(['ขอบคุณนะ!', 'Thank you!'], p); this.draw();
    setTimeout(() => { if (!this.modal) this.showNews(); }, 1300); return true;
  }

  // ---- the guide
  /** The next step for the order being followed, or null when none is. */
  way(): Way | null { const p = this.track, o = p && this.s.ask[p]; if (!o || !this.g.free) return null; const i = this.trackItem, n = i ? o.needs[i] : 0; if (i && !(n && this.s.inv[i] < n)) this.trackItem = null; return this.g.way(this.trackItem ? { [this.trackItem]: n } : o.needs); }
  stepText(w: Way): L {
    if (w.do === 'deliver') return ['เอาของไปส่ง', 'Deliver it']; const [th, en] = ITEMS[w.item].name;
    switch (w.do) {
      case 'craft': return [`คราฟต์${th}`, `Craft ${en}`]; case 'plant': return [`ปลูก${th}ที่ฟาร์ม`, `Plant ${en} on the farm`]; case 'harvest': return [`เก็บเกี่ยว${th}ที่ฟาร์ม`, `Harvest ${en} on the farm`]; case 'wait': return [`รอ${th}โตที่ฟาร์ม`, `Wait for ${en} to grow`];
      case 'pick': { const z = ZONES[w.zone].name; return [`เก็บ${th}ที่${z[0]}`, `Pick up ${en}: ${z[1]}`]; } case 'gift': return [`รอรับ${th}จาก ${PETS[w.pet].name[0]}`, `Wait for ${PETS[w.pet].name[1]} to give ${en}`]; case 'trip': { const k = SPOTS[w.spot].name; return [`หา${th}ที่${k[0]}`, `Find ${en}: ${k[1]}`]; }
    }
  }
  /** Follows one order: shows the arrow and takes the next step right away. */
  lead(p: PetId, item: ItemId | null = null) {
    this.track = p; this.trackItem = item; if (!$('sheet').hidden) { this.onClose = null; this.close(); } const w = this.way(), W = this.world; if (!w || this.modal) return; this.draw();
    const zone: Zone | null = w.do === 'pick' ? w.zone : w.do === 'plant' || w.do === 'harvest' || w.do === 'wait' ? 'farm' : w.do === 'gift' && !W.pets.has(w.pet) ? W.yardOf(w.pet) : null; if ('crop' in w) W.seed = w.crop;
    if (zone && zone !== W.zone) { W.travel(zone); return; }
    if (w.do === 'deliver') W.run({ do: 'give', pet: p }); else if (w.do === 'craft') this.openCraft(w.id); else if (w.do === 'trip' && w.spot !== W.zone) this.goSpot(w.spot); else { const q = W.guide(); if (q) q.go(); this.explain(w); }
  }
  private explain(w: Way) {
    if (w.do === 'wait') this.toast([`${tr(ITEMS[w.item].name)}จะโตในอีก ${this.time(w.ripe - this.g.now())}`, `${tr(ITEMS[w.item].name)} ready in ${this.time(w.ripe - this.g.now())}`]);
    else if (w.do === 'gift') this.toast([`${tr(PETS[w.pet].name)} จะวาง${tr(ITEMS[w.item].name)}ไว้ข้างตัวเป็นระยะ รอสักครู่`, `${tr(PETS[w.pet].name)} leaves ${tr(ITEMS[w.item].name)} nearby from time to time`]);
    else if (w.do === 'trip' && w.spot === this.world.zone) this.toast([`แตะ${tr(FAIRIES[w.spot].name)}เพื่อเล่นเก็บ${tr(ITEMS[w.item].name)}`, `Tap the ${tr(FAIRIES[w.spot].name)} to play for ${tr(ITEMS[w.item].name)}`]); else if (w.do === 'plant' && !this.world.guide()) this.toast(['แปลงเต็มอยู่ รอเก็บเกี่ยวก่อน', 'Every plot is busy. Harvest first']); else this.toast(this.stepText(w));
  }
  /** Called when a zone has opened, so the guide can say what to do here. */
  arrived() { const e = this.benchFor; this.benchFor = null; if (e && this.world.zone === 'workshop') { setTimeout(() => this.openCraft(...e), 350); return; } const w = this.way(); if (w && w.do !== 'deliver') setTimeout(() => { if (!this.modal) this.explain(w); }, 500); }
  tick() { if (this.g.free) { this.drawGoal(); this.drawWeather(); this.drawTime(); } }
  evolved(p: PetId) { const set = SET_IDS.find((i) => SETS[i].pet === p)!; const list = RECIPES.filter((r) => r.evo === p && r.tab !== 'wear'); this.open(PETS[p].evoName, () => [h('div', 'center', pic(petUrl(p, true), 'big'), h('p', '', tr([`เย็บเซ็ต "${tr(SETS[set].name)}" ได้แล้ว ครบ 7 ชิ้น: ${tr(SETS[set].perk)}`, `You can now sew the ${tr(SETS[set].name)} set. All seven: ${tr(SETS[set].perk)}`])), h('div', 'grid', ...SLOTS.map((k) => h('div', 'tile', pic(pieceUrl(`${set}_${k}`)), h('small', '', tr(pieceName(`${set}_${k}`))))), ...list.map((r) => h('div', 'tile', pic(this.recipeUrl(r)), h('small', '', tr(r.name))))), btn('go', tr(T.nice), () => this.close()))]); }
  /** What the last deliveries opened, all on one card. */
  private showNews() {
    const n = this.g.news.splice(0); if (!n.length || this.world.locked) { this.g.news.unshift(...n); return; }
    sfx.reveal(); const row = (x: News): [string, string, string] => {
      if ('zone' in x) return [iconUrl('map'), tr(ZONES[x.zone].name), tr(x.zone === 'workshop' ? ['ห้องทำงานฝีมือและโชว์ผลงาน เข้าได้จากในบ้านหรือแผนที่', 'A room to craft and to show your work. Enter from the home or the map'] : ['ไปได้จากแผนที่', 'Find it on the map'])]; if ('spot' in x) return [iconUrl('paw'), tr(SPOTS[x.spot].name), tr(SPOTS[x.spot].about)];
      if ('pet' in x) return [petUrl(x.pet, false), tr(PETS[x.pet].name), `${tr(PETS[x.pet].hello)} ${tr(['รออยู่ที่แคมป์', 'Waiting at camp'])}`]; if ('recipe' in x) return [this.recipeUrl(RECIPE[x.recipe]), tr(RECIPE[x.recipe].name), tr(['สูตรคราฟต์ใหม่', 'New recipe'])];
      if ('plots' in x) return [iconUrl('sprout'), tr([`แปลงปลูก ${x.plots} ช่อง`, `${x.plots} farm plots`]), tr(ZONES.farm.name)]; if ('room' in x) return [iconUrl('hammer'), tr(['ห้องกว้างขึ้น', 'A bigger room']), `${x.room}×${x.room}`];
      if ('craft' in x) return [iconUrl(CRAFTS[x.craft].icon), `${tr(CRAFTS[x.craft].name)} LV ${x.lv}!`, tr(LV_GIFT[x.lv - 1])];
      const id = x.set as SetId; return [pieceUrl(`${id}_hat`), tr([`ครบเซ็ต ${tr(SETS[id].name)}!`, `${tr(SETS[id].name)} set complete!`]), tr(SETS[id].perk)];
    };
    this.open(T.newTitle, () => [h('div', 'news', ...n.map(row).map(([src, a, b]) => h('div', '', pic(src), h('div', '', h('b', '', a), h('p', '', b))))), h('div', 'center', btn('go', tr(T.nice), () => this.close()))]);
  }
  welcome() {
    if (this.blocked()) { setTimeout(() => this.welcome(), 800); return; }
    this.open(['โลกของคุณเปิดแล้ว', 'Your world is open'], () => [h('div', 'news', ...([['sprout', ['ปลูกแครอทที่ฟาร์ม', 'Grow carrots on the farm'], ['Ember Slime อยากได้แครอท 2 หัว', 'Ember Slime wants two carrots']], ['orders', ['ส่งของให้ Pet', 'Deliver to pets'], ['แต่ละออเดอร์เปิดโซน สูตร และเพื่อนใหม่', 'Each order opens zones, recipes and friends']], ['hanger', ['แต่งตัว แต่งบ้าน ตามใจ', 'Dress up and decorate'], ['ไม่มีการแพ้ ไม่มีของเน่า เล่นช้าแค่ไหนก็ได้', 'Nothing withers and nobody loses. Take your time']]] as [string, L, L][]).map(([i, a, b]) => h('div', '', icon(i, ''), h('div', '', h('b', '', tr(a)), h('p', '', tr(b)))))), h('div', 'center', btn('go', tr(['ไปฟาร์มกัน', 'To the farm']), () => { this.close(); this.world.travel('farm'); }))]);
  }

  // ---- the altar of art
  private work: Work | null = null; private mark = 0;
  /** What lies on the altar, and what the god can do. */
  openAltar() { if (this.blocked() || !this.g.altarUp) return; this.open(FURN[ALTAR].name, () => this.altarPage()); }
  private altarPage(): Kid[] {
    const g = this.g, s = this.s, on = ARTS.filter((k) => s.altar[k]).length, here = s.god.here, any = g.works().length > 0;
    return [h('div', 'about flat', pic(godUrl(here ? (s.god.rest ? 'blink' : 'happy') : 'open'), here ? '' : 'black'), h('div', '', h('b', '', here ? tr(GOD.name) : '???'), h('p', '', tr(here ? (s.god.rest ? ['วันนี้เติมลวดลายไปแล้ว พักถึงเช้าวันใหม่', 'It gave a pattern today and rests until morning'] : GOD.helps) : ['วางงาน 3 ดาวครบทั้ง 3 Skill แล้วจะมีใครบางคนมาหา', 'Lay down a three-star work of all three skills and someone will come'])))),
      here && h('div', 'row', btn('go', tr(['เติมลวดลายพิเศษ', 'Add a special pattern']), () => this.openBless(), !any), btn('alt', tr(['ลูบ', 'Pet it']), () => { this.close(); this.world.petGod(); })),
      here && !any && h('p', 'hint', tr(['ต้องมีงานฝีมือที่ทำเองก่อน', 'Make a piece of handicraft yourself first'])),
      h('h3', '', `${tr(['ผลงานบนแท่น', 'Works on the altar'])} ${on}/${ARTS.length}`), h('div', 'grid three', ...ARTS.map((k) => { const q = s.altar[k]; return btn('tile', [q ? pic(this.giftUrl(q)) : icon(CRAFTS[k].icon, 'ic'), h('small', '', q ? tr(FURN[q.id].name) : tr(CRAFTS[k].name)), h('small', 'do', tr(q ? ['เปลี่ยนหรือรับคืน', 'Change or take back'] : g.giftsFor(k).length ? ['เลือกผลงาน', 'Choose a work'] : ['ต้องมีงาน 3 ดาว', 'Needs a 3-star work']))], () => this.openGifts(k)); })),
      h('p', 'hint', tr(['ผลงานไม่หาย หยิบคืนได้ตลอด', 'Nothing is used up. Take your works back any time']))];
  }
  private giftUrl(q: Gift) { return furnUrl(q.id, this.g.shine('f_' + q.id), q.s); }
  private openGifts(k: Art) {
    this.open([`ถวายงาน${CRAFTS[k].name[0]}`, `Offer: ${CRAFTS[k].name[1]}`], () => {
      const g = this.g, now = this.s.altar[k], list = g.giftsFor(k), back = () => this.open(FURN[ALTAR].name, () => this.altarPage());
      return [now && h('div', 'about flat', pic(this.giftUrl(now)), h('div', '', h('b', '', tr(FURN[now.id].name)), btn('alt', tr(['รับคืนเข้าคลัง', 'Take it back']), () => { g.takeBack(k); sfx.pick(); back(); }))),
        list.length ? h('p', 'hint', tr(['แตะผลงานเพื่อวางบนแท่น', 'Tap a work to lay it on the altar'])) : h('p', 'hint', tr([`ยังไม่มีงาน${CRAFTS[k].name[0]} 3 ดาวในคลัง ทำใหม่ที่โต๊ะงาน หรือเก็บชิ้นที่วางโชว์อยู่เข้าคลังก่อน`, `No three-star ${CRAFTS[k].name[1].toLowerCase()} work in store. Make one at its bench, or store a piece that is on show`])),
        h('div', 'grid', ...list.map((q) => btn('tile', [pic(this.giftUrl(q)), h('small', '', tr(FURN[q.id].name)), starRow(3)], () => this.offer(k, q, back)))), h('div', 'center', btn('alt', tr(['กลับ', 'Back']), back))];
    });
  }
  private offer(k: Art, q: Gift, back: () => void) { const r = this.g.offer(k, q); if (!r) { sfx.nope(); return; } sfx.place(); if (!r.came) { back(); return; } this.close(); this.world.godScene(() => this.openAltar()); }
  /** Choosing a piece and a pattern for it. */
  private openBless() { this.work = null; this.mark = 0; this.open(['เติมลวดลายพิเศษ', 'Add a special pattern'], () => this.blessPage()); }
  private blessPage(): Kid[] {
    const g = this.g, all = g.works(), w = this.work, rest = this.s.god.rest, AT: Record<Work['at'], L> = { store: ['ในคลัง', 'In store'], work: ['ใน Workshop', 'Workshop'], home: ['ในบ้าน', 'At home'], yard: ['ในสวน', 'Garden'] }, url = (q: Work, s = q.s) => furnUrl(q.id, g.shine('f_' + q.id), s);
    if (!w) return [h('p', 'hint', tr(['เลือกงานฝีมือ 1 ชิ้น', 'Choose one piece of handicraft'])), h('div', 'grid', ...all.map((q) => btn('tile', [pic(url(q)), h('small', '', tr(FURN[q.id].name)), h('small', 'do', tr(AT[q.at]))], () => { this.work = q; this.mark = blessOf(q.s) ?? 0; $('sBody').scrollTop = 0; this.drawSheet(); }))), h('div', 'center', btn('alt', tr(['กลับ', 'Back']), () => this.open(FURN[ALTAR].name, () => this.altarPage())))];
    const had = blessOf(w.s), give = (n: number | null) => { const r = g.bless(w, n); if (!r) { sfx.nope(); return; } this.work = r; if (n === null) { sfx.pick(); this.drawSheet(); return; } this.close(); this.world.blessGod(); this.toast([`${FURN[w.id].name[0]}ได้ลาย${BLESSINGS[n].name[0]}แล้ว`, `${FURN[w.id].name[1]}: ${BLESSINGS[n].name[1]}`]); };
    return [h('div', 'center', pic(url(w, blessed(w.s, this.mark)), 'big'), h('b', '', tr(FURN[w.id].name))), h('div', 'grid four', ...BLESSINGS.map((b, i) => btn('tile' + (i === this.mark ? ' on' : ''), [pic(url(w, blessed(w.s, i))), h('small', '', tr(b.name)), i === had ? icon('check', 'tag') : null], () => { this.mark = i; this.drawSheet(); }))),
      h('p', 'hint', tr(rest ? ['เทพพักอยู่ เติมลายใหม่ได้เช้าวันถัดไปในเกม', 'The god is resting. Ask again next morning in the game'] : ['ผลงานเดิมของคุณยังอยู่ครบ เอาลายออกได้ทุกเมื่อ', 'Your own work stays as it is. The pattern can come off any time'])),
      h('div', 'row', btn('go', tr(['ขอลายนี้', 'Ask for this']), () => give(this.mark), rest || had === this.mark), had !== null && btn('alt', tr(['เอาลายออก', 'Take it off']), () => give(null)), btn('alt', tr(['เลือกชิ้นอื่น', 'Another piece']), () => { this.work = null; this.drawSheet(); }))];
  }

  // ---- map and exploring
  /** The place the shortcut leads to: camp until the player picks another. Kept on this device, like the other settings. */
  private get fav(): Place { const p = pref('fav') as Place; return PLACES.includes(p) && (isSpot(p) ? this.g.spotOpen(p) : this.g.zoneOpen(p)) ? p : 'camp'; }
  /** Straight to the favourite place. Already there, it opens the map to pick another. */
  private goFav() { const p = this.fav; if (this.blocked() || !this.g.free) return; if (p === this.world.zone) this.openMap(); else if (isSpot(p)) this.goSpot(p); else this.world.travel(p); }
  private drawFav() { const p = this.fav, b = $('bFav'), im = b.firstElementChild as HTMLImageElement, src = iconUrl(placeIcon(p)), at = p === this.world.zone; b.hidden = !this.g.free || this.world.editing; b.classList.toggle('low', this.world.indoors); if (im.getAttribute('src') !== src) im.src = src; b.lastElementChild!.textContent = tr(at ? T.favSet : placeName(p)); b.title = b.ariaLabel = at ? tr(T.favPick) : `${tr(T.fav)}: ${tr(placeName(p))}`; }
  /** Under the map: which place the shortcut leads to. */
  private favRow(): Kid { const now = this.fav, row = h('div', 'favs', h('b', '', tr(T.favPick)), ...PLACES.filter((p) => (isSpot(p) ? this.g.spotOpen(p) : this.g.zoneOpen(p))).map((p) => { const b = btn(p === now ? 'on' : '', [icon(placeIcon(p)), tr(placeName(p))], () => { pref('fav', p); this.draw(); }); b.ariaPressed = String(p === now); return b; })); requestAnimationFrame(() => { const on = row.querySelector<HTMLElement>('.on'); if (on && now !== 'camp') row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; }); return row; }
  openMap() {
    if (this.blocked() || !this.g.free) return;
    let at: number | null = null; // on a phone the map is wider than the screen and slides sideways
    this.open(T.map, () => {
      const g = this.g, s = this.s, way = this.way(), box = h('div', 'world'); box.style.backgroundImage = `url(${mapUrl()})`; const pin = (at: [number, number], name: L, ic: Node, ok: boolean, n: number, cls: string, go: () => void, why?: L) => { const b = btn(`pin ${cls}${ok ? '' : ' shut'}`, [ok ? ic : icon('lock'), h('span', '', tr(name)), ok ? null : h('small', '', tr(why ? [`งานไม้ LV ${WORK_LV}`, `Woodwork LV ${WORK_LV}`] : [`อีก ${n - s.orders} ออเดอร์`, `${n - s.orders} more orders`]))], () => (ok ? go() : this.toast(why ?? [`ส่งออเดอร์อีก ${n - s.orders} ครั้งเพื่อเปิด`, `Deliver ${n - s.orders} more orders to open this`]))); b.style.left = at[0] + '%'; b.style.top = at[1] + '%'; box.append(b); };
      for (const [z, q] of Object.entries(ZONES) as [Zone, (typeof ZONES)[Zone]][]) pin(q.map, q.name, icon(placeIcon(z)), g.zoneOpen(z), q.at, z === this.world.zone ? 'zone now' : 'zone', () => { if (z === this.world.zone) this.toast(T.here); else { this.close(); this.world.travel(z); } }, z === 'workshop' ? this.workWhy() : undefined);
      for (const k of SPOT_IDS) pin(SPOTS[k].map, SPOTS[k].name, icon(placeIcon(k)), g.spotOpen(k), SPOTS[k].at, 'spot' + (k === this.world.zone ? ' now' : '') + (way?.do === 'trip' && way.spot === k ? ' aim' : ''), () => { if (k === this.world.zone) this.toast(T.here); else { this.close(); this.goSpot(k); } });
      for (const k of SPOT_IDS) { const r = SPOTS[k].rare.find(([w]) => w === g.weather); if (r && g.spotOpen(k) && !s.critters[r[1]]) { const e = icon('w_' + r[0], 'here'); e.title = tr(['มี Monster เฉพาะอากาศนี้', 'A weather visitor is here']); e.style.left = SPOTS[k].map[0] + '%'; e.style.top = SPOTS[k].map[1] + '%'; box.append(e); } }
      const pan = h('div', 'pan', box); pan.onscroll = () => { at = pan.scrollLeft; }; requestAnimationFrame(() => { const p = pan.querySelector<HTMLElement>('.pin.aim') ?? pan.querySelector<HTMLElement>('.pin.now'); pan.scrollLeft = at ?? (p ? p.offsetLeft - pan.clientWidth / 2 : 0); });
      return [way?.do === 'trip' ? h('p', 'hint next', tr(['แตะจุดที่กะพริบ: ', 'Tap the glowing place: ']) + tr(this.stepText(way))) : null, h('p', 'hint slide', tr(['เลื่อนแผนที่ไปทางซ้ายหรือขวาได้', 'Slide the map left or right'])), h('div', 'mapbox', pan, h('div', 'chip', icon('w_' + g.weather), tr(WEATHER[g.weather]))), this.favRow()];
    }, 'full');
  }
  /** Off to a spot. The moonlit hill only opens at night, so by day the player may rest until dusk first. */
  goSpot(k: SpotId) {
    if (this.g.placeOpen(k)) { this.world.travel(k); return; } if (!this.g.spotOpen(k)) return;
    this.open(SPOTS[k].name, () => [h('div', 'center', icon('moon', 'big'), h('p', '', tr(['ที่นี่มาได้เฉพาะกลางคืน พักรอจนค่ำแล้วไปเลยไหม', 'This place only opens at night. Rest until dusk and go?'])), h('div', 'row', btn('go', tr(['พักจนค่ำแล้วไป', 'Rest, then go']), () => { this.g.dusk(); this.close(); this.world.travel(k); }), btn('alt', tr(T.back), () => { this.close(); this.openMap(); })))]);
  }
  /** After a trip: stay with the fairy if Naru is standing there. */
  private leaveSpot(k: SpotId) { this.close(); if (!this.modal && this.world.zone !== k) this.openMap(); }
  openSpot(k: SpotId) { if (this.blocked()) return; const S = SPOTS[k]; this.open(FAIRIES[k].name, () => [h('div', 'center', this.thanks(k), ...(this.s.doubles[k] ? [h('p', 'perk on', tr(this.s.visit.who === k ? ['สนิทกันแล้ว ร่างแยกกำลังช่วยงานคุณ', 'You are friends. Its double is helping you'] : ['สนิทกันแล้ว ร่างแยกจะแวะมาช่วยเป็นครั้งคราว', 'You are friends. Its double drops by to help now and then']))] : this.g.impressed(k) ? [] : this.friendRow(k)), h('p', '', tr(S.about)), ...this.levels(k), ...this.along(k), h('div', 'need', ...S.loot.map(([i]) => h('div', '', icon(i), tr(ITEMS[i].name)))), h('div', 'grid', ...[...S.critters.map((c) => [null, c] as [Weather | null, CritterId]), ...S.rare].map(([w, c]) => h('div', 'tile' + (this.s.critters[c] ? '' : ' shade') + (w && w === this.g.weather ? ' can' : ''), pic(critterUrl(c)), h('small', '', this.s.critters[c] ? tr(CRITTERS[c]) : '???'), w ? icon('w_' + w, 'tag') : null))), h('p', 'hint', tr([`ตอนนี้: ${tr(WEATHER[this.g.weather])} ตัวที่มีไอคอนอากาศจะออกมาเฉพาะอากาศนั้น`, `Now: ${tr(WEATHER[this.g.weather])}. Those with a weather icon only come out in that weather`])), h('div', 'row stick', btn('go', tr(['เล่นมินิเกม', 'Play']), () => this.trip(k)), btn('alt', tr(T.back), () => this.leaveSpot(k))))]); }
  private level(k: SpotId): Tier { return Math.min(this.tier[k] ?? 0, this.g.tierOf(k)) as Tier; }
  /** The three levels of a mini-game, and what the chosen one is like. */
  private levels(k: SpotId): Kid[] {
    const max = this.g.tierOf(k), now = this.level(k), S = SPOTS[k], shown = (i: ItemId) => h('div', '', pic(iconUrl(i), this.s.finds[i] ? '' : 'black'), this.s.finds[i] ? tr(ITEMS[i].name) : '???');
    const row = h('div', 'levels', ...TIERS.map((q) => { const shut = q > max, b = btn('tile' + (q === now ? ' on' : '') + (shut ? ' dim' : ''), [icon(shut ? 'lock' : q ? S.finds[q - 1] : S.loot[0][0], q && !shut && !this.s.finds[S.finds[q - 1]] ? 'ic black' : 'ic'), h('b', '', tr(TIER[q]))], () => { if (shut) { this.toast([`ได้ 3 ดาวที่ระดับ${tr(TIER[(q - 1) as Tier])}ก่อน แล้วระดับนี้จะเปิด`, `Get three stars on ${tr(TIER[(q - 1) as Tier])} to open this`]); return; } this.tier[k] = q; this.drawSheet(); }); b.ariaPressed = String(q === now); return b; }));
    return [row, now ? h('div', 'need', h('div', '', icon(S.trap), tr(['มีกับดัก โดน 3 ครั้งจบรอบ', 'Traps! Three hits end the round'])), shown(S.finds[now - 1])) : null, h('p', 'hint', tr(now === 0 ? (max ? ['ระดับปกติ ไม่มีกับดัก', 'Normal has no traps'] : ['ได้ 3 ดาวเพื่อเปิดระดับยาก ซึ่งมีของหายาก', 'Get three stars to open Hard, where rare things are']) : now === 1 ? ['3 ดาวได้ของหายากแน่นอน 2 ดาวมีลุ้น', 'Three stars always bring the rare find, two stars sometimes'] : ['3 ดาวได้ของหายากที่สุด 2 ดาวได้ของหายากของระดับยาก', 'Three stars bring the rarest find, two stars the one from Hard']))];
  }
  /** Which pet comes along on the trip, and what it does in this game. It is the pet that follows Naru. */
  private along(k: SpotId): Kid[] {
    const g = this.g, s = this.s, p = s.pal, best = g.advise(k), { now, later } = g.unmet(k), sky = later.map((w) => tr(WEATHER[w])).join(tr([' หรือ ', ' or ']));
    const row = h('div', 'levels jobs', ...PET_IDS.map((q) => { const here = g.petHere(q), b = btn('tile' + (q === p ? ' on' : '') + (here ? '' : ' shade'), [pic(petUrl(q, s.pets[q].evo)), h('b', '', here ? tr(SKILLS[q].name) : '???'), q === best ? icon('heart', 'tag') : null], () => { if (here) this.world.setFollow(q, true); else this.toast(PETS[q].earn ?? [`จะมาเมื่อส่งออเดอร์ครบ ${PETS[q].at} ครั้ง`, `Arrives after ${PETS[q].at} orders`]); this.drawSheet(); }); b.title = b.ariaLabel = here ? `${tr(PETS[q].name)}: ${tr(SKILLS[q].name)}` : '???'; b.ariaPressed = String(q === p); return b; }));
    const scent: L = now.length ? [`ตอนนี้มีตัวที่ยังไม่เคยเจอ ${now.length} ตัว`, `${now.length} you have not met ${now.length > 1 ? 'are' : 'is'} about now`] : later.length ? [`ตัวที่เหลือออกมาเฉพาะตอน${sky}`, `The rest only come out when it is: ${sky}`] : ['ที่นี่เจอครบทุกตัวแล้ว', 'You have met everyone here'];
    return [h('h3', '', tr(['พา Pet ไปด้วย', 'Bring a pet'])), h('p', 'perk on', `${tr(PETS[p].name)}: ${tr(skillAt(p, SPOTS[k].game, s.pets[p].evo))}${p === 'purr' || p === 'axorain' ? ` · ${tr(scent)}` : ''}`), row, best && best !== p ? h('p', 'hint', tr([`หัวใจ = ${PETS[best].name[0]} ช่วยเติมหัวใจที่ภูติยังรออยู่ได้ดีที่สุด`, `Heart = ${PETS[best].name[1]} helps most with the hearts this fairy waits for`])) : null];
  }
  private miniOn() { this.onClose = null; this.page = null; $('sheet').hidden = true; $('mini').hidden = false; this.draw(); }
  private miniOff() { this.mini.stop(); $('mini').hidden = true; this.unfocus(); }
  private trip(k: SpotId) { const sky = this.g.weather, lv = this.level(k), p = this.s.pal; this.miniOn(); this.mini.explore(k, lv, { id: p, evo: this.s.pets[p].evo }, tr(T.take), (st) => { this.miniOff(); const r = this.g.explore(k, st, sky, lv); if (r) this.tripEnd(k, r.loot, r.critter, r.find, r.opened, r.sniffed ? 'purr' : r.called ? 'axorain' : null, r.dug ? 'pangem' : r.carried ? 'potchomp' : null); }); $('mView').focus({ preventScroll: true }); }
  private tripEnd(k: SpotId, loot: Bag, c: CritterId | null, find: ItemId | null, opened: Tier | null, led: PetId | null, got: PetId | null) {
    let doubled = false; const learnt = spotCraft(k), taught = this.gained(); sfx.pick(); this.open(SPOTS[k].name, () => [h('div', 'center', this.thanks(k), h('p', '', tr(['ได้ของกลับมา', 'You brought home'])), need(doubled ? (Object.fromEntries(Object.entries(loot).map(([i, n]) => [i, n! * 2])) as Bag) : loot), got ? h('p', 'perk on', tr(SKILLS[got].did)) : null, find ? h('div', 'about', icon(find, ''), h('div', '', h('b', '', tr(['ของหายาก! ', 'Rare find! ']) + tr(ITEMS[find].name)), h('p', '', tr(['ให้ Pet เป็นของขวัญ หรือขายที่ตลาดก็ได้', 'Give it to a pet, or sell it at the market'])))) : null, learnt ? h('div', 'skill line', icon(CRAFTS[learnt].icon), h('b', '', `${taught} · LV ${this.g.lv(learnt)}`), ...this.skillBar(learnt)) : null, opened ? h('p', 'perk on', tr([`เปิดระดับ${tr(TIER[opened])}แล้ว!`, `${tr(TIER[opened])} is now open!`])) : null, c ? h('div', 'rustle', pic(critterUrl(c), this.s.critters[c] ? 'big' : 'big dark'), h('p', '', tr(led ? SKILLS[led].did : T.rustle))) : null,
      h('div', 'row', c ? btn('go', tr(T.meet), () => this.critter(k, c)) : btn('go', tr(['เล่นอีกครั้ง', 'Play again']), () => this.trip(k)), opened ? btn('alt', tr([`ลองระดับ${tr(TIER[opened])}`, `Try ${tr(TIER[opened])}`]), () => { this.tier[k] = opened; this.trip(k); }) : null, doubled ? null : btn('alt ad', tr(T.double), async () => { if (await this.platform.rewardedAd(tr(T.double))) { doubled = true; this.g.double(loot); sfx.coin(); } }), btn('alt', tr(c ? T.letgo : T.back), () => this.leaveSpot(k))))]);
  }
  private critter(k: SpotId, c: CritterId) {
    this.miniOn(); this.mini.endLine = ''; this.mini.meet(c, k, this.s.critters[c] ? tr(CRITTERS[c]) : '???', tr(T.nice), (caught) => { this.miniOff(); if (!caught) { this.leaveSpot(k); return; } const r = this.g.befriend(c); sfx.love(); this.open(CRITTERS[c], () => [h('div', 'center', this.thanks(k), pic(critterUrl(c), 'big'), h('p', '', tr(r.first ? ['เพื่อนใหม่! ไปเจอกันได้ที่คอกในฟาร์ม', 'A new friend! Meet it in the pen on your farm'] : ['ดีใจที่ได้เจอกันอีก', 'Good to see you again'])), h('div', 'pay', icon('coin'), `+${r.coins}`), h('div', 'row', btn('go', tr(['เล่นมินิเกม', 'Play']), () => this.trip(k)), btn('alt', tr(T.back), () => this.leaveSpot(k))))]); });
    this.mini.endLine = tr(['ได้เจอกันแล้ว', 'You met']); $('mView').focus({ preventScroll: true });
  }

  // ---- market
  openSell() {
    if (this.blocked()) return; this.open(T.sell, () => { const s = this.s, l = ITEM_IDS.filter((i) => ITEMS[i].sell && s.inv[i] > 0), asked = new Set(PET_IDS.flatMap((p) => (s.ask[p] && this.g.petHere(p) ? Object.keys(s.ask[p]!.needs) : [])));
      const sell = (i: ItemId, n: number) => { const c = this.g.sell(i, n); if (c) { sfx.coin(); this.toast([`+${c} เหรียญ`, `+${c} coins`]); } };
      return l.length ? l.map((i) => h('div', 'shoprow', icon(i, ''), h('div', '', h('b', '', `${tr(ITEMS[i].name)} ×${s.inv[i]}`), asked.has(i) ? h('small', 'warn', tr(['Pet กำลังอยากได้', 'A pet wants this'])) : null), btn('alt', [icon('coin'), `${this.g.worth(i, 1)}`], () => sell(i, 1)), btn('alt', [tr(T.sellAll), ' ', icon('coin'), `${this.g.worth(i, s.inv[i])}`], () => sell(i, s.inv[i])))) : [h('p', 'hint', tr(['ไม่มีของขาย ปลูกผัก ทำอาหาร หรือออกสำรวจก่อน', 'Nothing to sell yet. Grow, cook or explore first']))]; });
  }
  openBuy() {
    if (this.blocked()) return; const name = (o: Offer): [string, string] => (o.kind === 'packet' ? [iconUrl(CROPS[o.id].item), tr(ITEMS[CROPS[o.id].item].name)] : o.kind === 'furn' ? [furnUrl(o.id), tr(FURN[o.id].name)] : o.kind === 'piece' ? [pieceUrl(o.id, undefined, 1, this.s.head === 'boy'), tr(pieceName(o.id))] : [iconUrl(o.id), `${tr(ITEMS[o.id].name)} ×${o.n}`]);
    this.open(T.buy, () => { const g = this.g, s = this.s, tile = (o: Offer, i: number) => { const [src, l] = name(o), gone = i >= 0 && s.shop.bought.includes(i), own = o.kind === 'piece' && s.pieces.includes(o.id), p = g.price(o); return btn('tile' + (gone || own ? ' dim' : ''), [pic(src), h('small', '', l), h('b', s.coins < p && !gone && !own ? 'no' : '', gone ? tr(T.sold) : own ? tr(T.owned) : `${p}`)], () => { if (gone || own) return; if (g.buy(o, i)) { sfx.coin(); this.toast([`ได้ ${l}`, `Got ${l}`]); } else { sfx.nope(); this.toast(['เหรียญยังไม่พอ', 'Not enough coins']); } }); };
      const packs = g.packetsForSale(); return [packs.length ? h('section', '', h('h3', '', tr(T.packets)), h('div', 'grid', ...packs.map((id: CropId) => tile({ kind: 'packet', id }, -1)))) : null, h('section', '', h('h3', '', tr(T.today)), h('div', 'grid', ...g.offers().map(tile))), h('div', 'center', btn('alt ad', tr(T.restock), async () => { if (await this.platform.rewardedAd(tr(T.restock))) this.g.restock(); }))]; }, 'wide');
  }

  // ---- ads (pretend), gift box
  openGift() { if (this.blocked() || !this.g.giftReady) return; this.open(['กล่องของขวัญ', 'Gift box'], () => [h('div', 'center', icon('gift', 'big'), h('p', '', tr(['ดูโฆษณาสั้น ๆ แล้วเปิดกล่องได้ ไม่เปิดก็เล่นได้ครบทุกอย่าง', 'Watch a short ad to open it. You never need it to enjoy the game'])), h('div', 'row', btn('go ad', tr(T.open), async () => { if (!(await this.platform.rewardedAd(tr(T.open)))) return; const r = this.g.openGift(); if (!r) return; sfx.reveal(); this.open(['กล่องของขวัญ', 'Gift box'], () => [h('div', 'center', need(r.bag), h('div', 'pay', icon('coin'), `+${r.coins}`), btn('go', tr(T.nice), () => this.close()))]); }), btn('alt', tr(T.back), () => this.close())))]); }
  private showAd(_why: string): Promise<boolean> {
    return new Promise((ok) => { let n = 3; const box = $('adBody'), go = btn('go', '', () => end(true), true), x = btn('alt', tr(T.close), () => end(false)); const end = (v: boolean) => { clearInterval(timer); $('ad').hidden = true; ok(v); }; const say = () => { go.disabled = n > 0; go.textContent = n > 0 ? `${tr(T.wait)} ${n} ${tr(T.sec)}` : tr(T.adGo); if (!n) go.focus(); }; box.replaceChildren(h('h2', '', tr(T.ad)), h('p', '', tr(T.adText)), h('div', 'fake', pic(petUrl('slime', true))), h('div', 'row', go, x)); say(); $('ad').hidden = false; x.focus(); const timer = window.setInterval(() => { n--; say(); if (n <= 0) clearInterval(timer); }, 1000); });
  }

  // ---- settings
  private use(s: ReturnType<typeof fresh>) { this.g.s = s; store(s); this.g.hold = true; location.reload(); }
  openSettings() {
    if (this.blocked()) return; let sure = false, code = '', note = '';
    this.open(T.settings, () => { const at = cloud.peek(), area = h('textarea'); area.value = code; area.placeholder = tr(['วางรหัสเซฟตรงนี้', 'Paste a save code here']); area.ariaLabel = area.placeholder; area.oninput = () => { code = area.value; };
      const f = this.world.frames; return [h('div', 'opts',
        h('h3', '', tr(['ตัวละคร', 'Character'])), h('div', 'levels who', ...HEAD_IDS.map((id) => { const on = this.s.head === id, b = btn('tile' + (on ? ' on' : ''), [pic(headUrl(id)), h('small', '', tr(HEADS[id].who))], () => { if (this.g.setHead(id)) this.world.naru.pop(); }); b.ariaPressed = String(on); return b; })), h('p', '', tr(['สลับได้ทุกเมื่อ ชุดและเซฟไม่เปลี่ยน', 'Switch any time. Clothes and progress stay the same'])),
        h('div', 'row', btn('alt', getLang() === 'th' ? 'English' : 'ภาษาไทย', () => { setLang(getLang() === 'th' ? 'en' : 'th'); pref('lang', getLang()); this.draw(); }), btn('alt', `${tr(T.sound)}: ${this.muted ? tr(['ปิด', 'off']) : tr(['เปิด', 'on'])}`, () => this.mute())),
        h('h3', '', tr(['เซฟเกม', 'Save'])), h('p', '', tr(['เกมบันทึกเองในเบราว์เซอร์นี้ ใช้รหัสเซฟเพื่อย้ายไปเครื่องอื่น', 'The game saves itself in this browser. Use a code to move to another device'])), area,
        h('div', 'row', btn('alt', tr(['คัดลอกรหัสเซฟ', 'Copy save code']), async () => { code = toCode(this.s); note = tr(['คัดลอกแล้ว', 'Copied']); try { await navigator.clipboard.writeText(code); } catch { note = tr(['เลือกข้อความในกล่องแล้วคัดลอกเอง', 'Select the text and copy it']); } this.drawSheet(); }), btn('alt', tr(['ใช้รหัสนี้', 'Use this code']), () => { const s = fromCode(code); if (s) this.use(s); else { note = tr(['รหัสไม่ถูกต้อง เซฟเดิมยังอยู่ครบ', 'That code does not work. Your save is untouched']); this.drawSheet(); } })), h('p', 'good', note),
        h('h3', '', tr(['Cloud Save (MockUp)', 'Cloud save (MockUp)'])), h('p', '', at ? tr([`บันทึกล่าสุด ${new Date(at).toLocaleString('th-TH')}`, `Last saved ${new Date(at).toLocaleString('en-GB')}`]) : tr(['จำลองไว้ในเครื่องนี้ก่อน รอเชื่อมกับเว็บเกม', 'Pretend cloud on this device until a portal is connected'])), h('div', 'row', btn('alt', tr(['บันทึกขึ้น Cloud', 'Save to cloud']), () => { cloud.save(this.s); this.drawSheet(); }), btn('alt', tr(['โหลดจาก Cloud', 'Load from cloud']), () => { const s = cloud.load(); if (s) this.use(s); }, !at)),
        h('div', 'row', btn(sure ? 'go fire' : 'alt', tr(sure ? ['แน่ใจ ลบแล้วเริ่มใหม่', 'Yes, erase and start over'] : ['เริ่มเกมใหม่', 'Start over']), () => { if (sure) this.use(fresh()); else { sure = true; this.drawSheet(); } })), h('small', '', `FPS ${f.t ? Math.round((f.n / f.t) * 1000) : 0} · ${$('ui').clientWidth}×${$('ui').clientHeight}`))]; });
  }
}
