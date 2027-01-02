import type { L } from './lang';
import type { ItemId } from './items';

export const PET_IDS = ['slime', 'mandro', 'purr', 'loto', 'potchomp', 'tapillow', 'pangem', 'axorain'] as const;
export type PetId = (typeof PET_IDS)[number];
export interface Pet {
  name: L; evoName: L; about: L; helps: L; hello: L; color: string;
  /** Orders delivered before it turns up. Infinity: it comes for something the player did, told by `earn`. */ at: number; earn?: L;
  /** What evolving needs. The first pet only needs friendship; the rest also need shards. */ bond: number; shards: number;
  gift: ItemId; home: 'camp' | 'farm' | 'market';
}
export const PETS: Record<PetId, Pet> = {
  slime: { name: ['Ember Slime', 'Ember Slime'], evoName: ['Ember Slime EVO', 'Ember Slime EVO'], about: ['สไลม์ขี้หนาว ชอบที่นอนนุ่ม ๆ', 'A chilly slime who loves soft beds'], helps: ['ช่วยเย็บผ้า', 'Helps with sewing'], hello: ['สวัสดี!', 'Hello!'], color: '#ff9d4d', at: 0, bond: 3, shards: 0, gift: 'fiber', home: 'camp' },
  mandro: { name: ['Mandro', 'Mandro'], evoName: ['Mandro EVO', 'Mandro EVO'], about: ['แครอทฟันแหลม ใจดีกว่าหน้าตา', 'A toothy carrot, kinder than it looks'], helps: ['ช่วยงานไม้', 'Helps with woodwork'], hello: ['ขออยู่ที่ฟาร์มด้วยนะ!', 'Can I live on your farm?'], color: '#f08a35', at: 2, bond: 5, shards: 3, gift: 'petal', home: 'farm' },
  purr: { name: ['Purrpost', 'Purrpost'], evoName: ['Purrpost EVO', 'Purrpost EVO'], about: ['แมวส่งของที่รู้จักทุกคนในตลาด', 'A courier cat who knows everyone at the market'], helps: ['ช่วยงานเตาและทำอาหาร', 'Helps with the stove'], hello: ['มีพัสดุมาส่งเมี้ยว', 'Special delivery, meow'], color: '#2f8f95', at: 4, bond: 6, shards: 5, gift: 'feather', home: 'market' },
  loto: { name: ['Lotopus', 'Lotopus'], evoName: ['Lotopus EVO', 'Lotopus EVO'], about: ['หมึกบัวหลงมาจากลำธาร', 'A lotus octopus, far from its river'], helps: ['ช่วยได้ทุกงานคราฟต์', 'Helps with every craft'], hello: ['ที่นี่มีน้ำไหม?', 'Is there water here?'], color: '#f28aa5', at: 8, bond: 7, shards: 7, gift: 'pearl', home: 'camp' },
  potchomp: { name: ['Potchomp', 'Potchomp'], evoName: ['Potchomp EVO', 'Potchomp EVO'], about: ['หม้อดินฟันแหลมขี้เก็บ แต่ใจดี', 'A toothy clay jar that hoards, with a good heart'], helps: ['ช่วยงานปั้น', 'Helps with pottery'], hello: ['งั่ม! ขอเก็บของด้วยคนนะ', 'Chomp! Let me carry things too'], color: '#b5604f', at: Infinity, earn: ['จะมาเมื่องานปั้นถึง LV 3', 'Arrives when your pottery reaches LV 3'], bond: 6, shards: 6, gift: 'stone', home: 'camp' },
  tapillow: { name: ['Tapillow', 'Tapillow'], evoName: ['Tapillow EVO', 'Tapillow EVO'], about: ['สมเสร็จขี้เซา ชอบกินฝันร้าย', 'A sleepy tapir who eats bad dreams'], helps: ['ช่วยวาดรูป', 'Helps with painting'], hello: ['หาว... ขอนอนด้วยคนนะ', 'Yawn... may I nap here?'], color: '#a98bc4', at: Infinity, earn: ['จะมาเมื่อได้ 3 ดาวที่เนินแสงจันทร์ครั้งแรก', 'Arrives after your first three stars on the moonlit hill'], bond: 7, shards: 7, gift: 'cotton', home: 'camp' },
  pangem: { name: ['Pangem', 'Pangem'], evoName: ['Pangem EVO', 'Pangem EVO'], about: ['ลิ่นเกล็ดคริสตัล ชอบขุดหาของ', 'A pangolin with crystal scales who loves to dig'], helps: ['ช่วยแกะสลัก', 'Helps with carving'], hello: ['ขุดตามมาเจอแล้ว!', 'I dug my way to you!'], color: '#c9a32e', at: Infinity, earn: ['จะมาเมื่อได้ 3 ดาวระดับยากที่ถ้ำคริสตัล', 'Arrives after three stars on Hard in the crystal cave'], bond: 8, shards: 8, gift: 'shell', home: 'camp' },
  axorain: { name: ['Axorain', 'Axorain'], evoName: ['Axorain EVO', 'Axorain EVO'], about: ['แอกโซลอเติลที่มีเมฆฝนเป็นของตัวเอง', 'An axolotl with a rain cloud of its own'], helps: ['ช่วยทำอาหาร', 'Helps with cooking'], hello: ['ฝนตกแล้ว มาเล่นกัน!', 'It is raining, come and play!'], color: '#6f95e8', at: Infinity, earn: ['จะมาเมื่อเจอ Monster ที่ออกตามอากาศครบ 4 ชนิด', 'Arrives after you meet four kinds of weather monsters'], bond: 8, shards: 8, gift: 'pearl', home: 'camp' },
};
