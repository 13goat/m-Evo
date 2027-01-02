import { expect, it } from 'vitest';
import { fresh, Game } from '../src/systems/game';
import { PET_IDS, PETS, type PetId } from '../src/data/pets';
import { SPOT_IDS, SPOTS } from '../src/data/places';
import { RECIPE } from '../src/data/recipes';
import { CROP_IDS, type Bag, type CropId, type ItemId } from '../src/data/items';
import { SLOTS } from '../src/data/costume';

/** Plays from nothing with modest skill (two stars) and never touches an ad or cheats an item in. */
it('a patient player can evolve every pet and finish a costume set', () => {
  for (const seed of [1, 22, 333, 4444]) {
    let clock = 1e6; const g = new Game(fresh(seed), () => {}, () => clock), s = () => g.s; let ticks = 0;
    g.meet(); g.gather(0, 'cotton', 2); g.gather(1, 'feather', 1); g.gather(2, 'cotton', 2); g.craft('bed', 2); g.placeBed(900, 400); g.takeGift('slime'); g.craft('slime_hat', 2); g.pet(); g.pet(); g.evolve('slime'); g.craft('lamp', 2);
    expect(g.free).toBe(true);
    const get = (i: ItemId, n: number, depth = 0): void => {
      let guard = 0; while (s().inv[i] < n && guard++ < 60 && depth < 5) {
        clock += 20_000; ticks++;
        const pet = PET_IDS.find((p) => PETS[p].gift === i && g.petHere(p));
        if ((CROP_IDS as string[]).includes(i) && s().packets.includes(i as CropId)) { while (s().coins < 12 && i !== 'carrot' && i !== 'cotton') { get('carrot', 6, depth + 1); g.sell('carrot', 6); } for (let k = 0; k < g.plotCount; k++) if (!s().plots[k]) g.plant(k, i as CropId); clock += 460_000; for (let k = 0; k < 12; k++) g.harvest(k); }
        else if (RECIPE[i]) { for (const [k, m] of Object.entries(g.cost(RECIPE[i])) as [ItemId, number][]) get(k, m, depth + 1); g.craft(i, 2); }
        else if (i === 'wood' || i === 'stone') g.forage(i, 2);
        else if (pet) g.takeGift(pet);
        else { const k = SPOT_IDS.find((q) => g.spotOpen(q) && SPOTS[q].loot.some(([x]) => x === i)); if (k) { const r = g.explore(k, 2); if (r?.critter) g.befriend(r.critter); } else { g.regrow(1); g.gather(1, 'feather', 1); } }
      }
    };
    const need = (b: Bag) => { for (let i = 0; i < 8 && !g.has(b); i++) for (const [k, n] of Object.entries(b) as [ItemId, number][]) get(k, n); }; // cooking may use up what was just gathered
    const all = (who: readonly PetId[]) => { let rounds = 0; while (who.some((p) => !s().pets[p].evo) && rounds++ < 90) { const p = PET_IDS.filter((q) => s().ask[q] && g.petHere(q)).sort((a, b) => +s().pets[a].evo - +s().pets[b].evo || s().pets[a].bond - s().pets[b].bond)[0]; need(s().ask[p]!.needs); expect(g.deliver(p), `order ${JSON.stringify(s().ask[p])}`).toBeTruthy(); for (const q of PET_IDS) if (g.canEvolve(q)) g.evolve(q); } };
    all(PET_IDS.filter((p) => !PETS[p].earn)); s().tier = { hill: 1, cave: 2 }; s().xp.clay = 22; for (const k of ['meadow', 'forest'] as const) for (const [, c] of SPOTS[k].rare) g.befriend(c); all(PET_IDS);
    for (const k of SLOTS) { const id = `lotus_${k}`; if (g.owned(RECIPE[id])) continue; need(g.cost(RECIPE[id])); expect(g.craft(id, 2)).toBe(1); }
    g.wearSet('lotus'); expect(g.set).toBe('lotus'); expect(PET_IDS.every((p) => s().pets[p].evo)).toBe(true); expect(Object.values(s().inv).every((n) => n >= 0)).toBe(true);
    console.log(`seed ${seed}: all evolved after ${s().orders} orders, ${ticks} gathering turns, ${s().coins} coins`);
  }
});
