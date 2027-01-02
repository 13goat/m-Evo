import type { L } from './lang';
import { ITEMS, type Bag, type ItemId } from './items';
import { PIECE_IDS, pieceCost, pieceName, SETS, setOf, type PieceId } from './costume';
import { FURN, NEST, type Furn, type FurnId } from './furniture';
import type { PetId } from './pets';
import type { CraftId } from './crafts';
import { HANDMADE } from './hand';
import { ART_LV } from './god';

export type Kind = 'sew' | 'fire' | 'wood' | 'clay' | 'carve' | 'paint';
export type Tab = 'cook' | 'home' | 'yard' | 'wear';
export type Out = { item: ItemId; n: number } | { furn: FurnId } | { piece: PieceId } | { story: 'bed' | 'bed_fire' | 'lamp' };
export interface Recipe { id: string; name: L; tab: Tab; kind: Kind; cost: Bag; out: Out; /** Orders delivered before it is known. */ at: number; /** Known once this pet has evolved. */ evo?: PetId; /** Known once this pet has come. */ pet?: PetId; /** The LV it takes in each skill, the main skill first. */ needs?: Partial<Record<CraftId, number>> }

const story = (id: 'bed' | 'bed_fire' | 'lamp', name: L, kind: Kind, cost: Bag, evo?: PetId): Recipe => ({ id, name, tab: 'yard', kind, cost, out: { story: id }, at: 0, evo });
const make = (item: ItemId, kind: Kind, cost: Bag, at: number, n = 1): Recipe => ({ id: item, name: ITEMS[item].name, tab: 'cook', kind, cost, out: { item, n }, at });
/** Things for the lawn, and where the pets sleep, are found together with the things of the camp. */
export const shelfOf = (f: FurnId): Tab => ((FURN[f] as Furn).place === 'out' || Object.values(NEST).some((n) => n.id === f) ? 'yard' : 'home');
const furn = (f: FurnId, kind: Kind, cost: Bag, at: number, evo?: PetId): Recipe => ({ id: 'f_' + f, name: FURN[f].name, tab: shelfOf(f), kind, cost, out: { furn: f }, at, evo });
/** The bed of a pet that is earned: it brings the idea along. */
const nest = (pet: PetId, kind: Kind, cost: Bag): Recipe => ({ ...furn(NEST[pet]!.id, kind, cost, 0), pet });
/** A design that takes several skills. Anyone may see it; making it is what needs practice. */
const art = (f: FurnId, kind: Kind, cost: Bag, at: number, needs: Recipe['needs']): Recipe => ({ ...furn(f, kind, cost, at), needs });

export const RECIPES: Recipe[] = [
  story('bed', ['เบาะนอนนุ่ม', 'Soft bed'], 'sew', { cotton: 2, feather: 1 }),
  story('lamp', ['ตะเกียงใยไฟ', 'Ember lantern'], 'fire', { fiber: 1 }, 'slime'),
  story('bed_fire', ['เบาะลายเปลวไฟ', 'Flame bed'], 'fire', { fiber: 1 }, 'slime'),
  make('cloth', 'sew', { cotton: 3 }, 0), make('soup', 'fire', { carrot: 3 }, 0),
  make('stew', 'fire', { mushroom: 2, carrot: 1 }, 3), make('bread', 'fire', { wheat: 3 }, 4), make('grill', 'fire', { fish: 2 }, 6),
  make('jam', 'fire', { berry: 3 }, 5), make('pie', 'fire', { pumpkin: 2, wheat: 2 }, 9),
  furn('cushion', 'sew', { cotton: 2, feather: 1 }, 1), furn('stool', 'wood', { wood: 2 }, 1), furn('table', 'wood', { wood: 4 }, 1), furn('mat', 'sew', { cloth: 1, cotton: 2 }, 1),
  furn('pot', 'clay', { stone: 1, petal: 2 }, 3), furn('shelf', 'wood', { wood: 4, stone: 1 }, 3), furn('rug', 'sew', { cloth: 2 }, 3), furn('picture', 'paint', { wood: 1, petal: 1 }, 3),
  furn('garland', 'sew', { cotton: 1, petal: 3 }, 4), furn('sofa', 'sew', { wood: 2, cloth: 2 }, 5), furn('window', 'wood', { wood: 3, stone: 1 }, 6), furn('bed', 'sew', { wood: 3, cloth: 2 }, 7),
  furn('lampf', 'wood', { wood: 1, fiber: 1 }, 1, 'slime'), furn('hearth', 'carve', { stone: 4, fiber: 2 }, 1, 'slime'),
  furn('planter', 'wood', { wood: 2, carrot: 3 }, 0, 'mandro'), furn('carrotc', 'sew', { cloth: 2, petal: 2 }, 0, 'mandro'),
  furn('mailbox', 'carve', { wood: 2, feather: 2 }, 0, 'purr'), furn('clock', 'carve', { wood: 1, stone: 2, feather: 1 }, 0, 'purr'),
  furn('tank', 'wood', { stone: 2, fish: 1, pearl: 1 }, 0, 'loto'), furn('lotusl', 'sew', { pearl: 1, petal: 3 }, 0, 'loto'),
  furn('stones', 'carve', { stone: 3 }, 2), furn('fence', 'wood', { wood: 3 }, 2), furn('campfire', 'fire', { stone: 3, wood: 2 }, 3), furn('bench', 'wood', { wood: 4, stone: 1 }, 4),
  furn('birdhouse', 'wood', { wood: 2, feather: 2 }, 5), furn('arch', 'wood', { wood: 2, petal: 4 }, 6), furn('swing', 'wood', { wood: 4, cloth: 1, petal: 2 }, 8), furn('fountain', 'carve', { stone: 6, shell: 2, pearl: 1 }, 10),
  furn('nestm', 'clay', { stone: 3, carrot: 1 }, 3), furn('nestp', 'sew', { wood: 3, cloth: 1, feather: 1 }, 5), furn('nestl', 'carve', { stone: 4, petal: 2, shell: 1 }, 9),
  nest('potchomp', 'carve', { stone: 4, wheat: 2 }), nest('tapillow', 'sew', { cloth: 2, cotton: 2, feather: 1 }), nest('pangem', 'carve', { stone: 5, wood: 1, petal: 2 }), nest('axorain', 'sew', { cloth: 2, wood: 2, shell: 1 }),
  furn('vased', 'clay', { stone: 2 }, 2), furn('teaset', 'clay', { stone: 2, wood: 1, petal: 1 }, 4), furn('jar', 'clay', { stone: 5 }, 6),
  art('vase', 'clay', { stone: 2, petal: 3 }, 3, { clay: 2, paint: 2 }), art('shelfc', 'carve', { wood: 5, stone: 2 }, 5, { wood: 3, carve: 2 }), art('screen', 'paint', { wood: 3, cloth: 2, petal: 2 }, 6, { wood: 2, sew: 2, paint: 2 }),
  art('altar', 'carve', { stone: 8, petal: 4, pearl: 2 }, 10, { carve: ART_LV, paint: ART_LV, clay: ART_LV }),
  ...PIECE_IDS.filter((p) => SETS[setOf(p)].pet).map((p): Recipe => ({ id: p, name: pieceName(p), tab: 'wear', kind: 'sew', cost: pieceCost(p), out: { piece: p }, at: 0, evo: SETS[setOf(p)].pet! })),
];
/** The game each bench plays. */
export const BENCH_KIND: Record<CraftId, Kind> = { wood: 'wood', carve: 'carve', paint: 'paint', clay: 'clay', sew: 'sew', cook: 'fire' };
/** The game a design plays at a bench: always the work of that bench. Null when it can only be finished at its own one, like the altar, whose front is carved. Away from the benches the design decides. */
export const kindAt = (r: Recipe, at: CraftId | null): Kind | null => (!at || BENCH_KIND[at] === r.kind ? r.kind : r.id === 'f_altar' ? null : BENCH_KIND[at]);
/** Is it handicraft? Once the workshop is open that is where it is made. */
export const handmade = (r: Recipe) => 'furn' in r.out && !!HANDMADE[r.out.furn];
export const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.id, r])) as Record<string, Recipe>;
