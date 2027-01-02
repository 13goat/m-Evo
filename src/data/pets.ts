import type { L } from './lang';
import type { ItemId } from './items';

export const PET_IDS = ['slime', 'mandro', 'purr', 'loto', 'potchomp', 'tapillow', 'pangem', 'axorain'] as const;
export type PetId = (typeof PET_IDS)[number];
export interface Pet {
  name: L; evoName: L; about: L; helps: L; hello: L; color: string;
  /** Orders delivered before it turns up. */ at: number;
  /** What evolving needs. The first pet only needs friendship; the rest also need shards. */ bond: number; shards: number;
  gift: ItemId; home: 'camp' | 'farm' | 'market';
}
export const PETS: Record<PetId, Pet> = {
  slime: { name: ['Ember Slime', 'Ember Slime'], evoName: ['Ember Slime EVO', 'Ember Slime EVO'], about: ['สไลม์ขี้หนาว ชอบที่นอนนุ่ม ๆ', 'A chilly slime who loves soft beds'], helps: ['ช่วยเย็บผ้า', 'Helps with sewing'], hello: ['สวัสดี!', 'Hello!'], color: '#ff9d4d', at: 0, bond: 3, shards: 0, gift: 'fiber', home: 'camp' },
  mandro: { name: ['Mandro', 'Mandro'], evoName: ['Mandro EVO', 'Mandro EVO'], about: ['แครอทฟันแหลม ใจดีกว่าหน้าตา', 'A toothy carrot, kinder than it looks'], helps: ['ช่วยงานไม้', 'Helps with woodwork'], hello: ['ขออยู่ที่ฟาร์มด้วยนะ!', 'Can I live on your farm?'], color: '#f08a35', at: 2, bond: 5, shards: 3, gift: 'petal', home: 'farm' },
  purr: { name: ['Purrpost', 'Purrpost'], evoName: ['Purrpost EVO', 'Purrpost EVO'], about: ['แมวส่งของที่รู้จักทุกคนในตลาด', 'A courier cat who knows everyone at the market'], helps: ['ช่วยงานเตาและทำอาหาร', 'Helps with the stove'], hello: ['มีพัสดุมาส่งเมี้ยว', 'Special delivery, meow'], color: '#2f8f95', at: 4, bond: 6, shards: 5, gift: 'feather', home: 'market' },
  loto: { name: ['Lotopus', 'Lotopus'], evoName: ['Lotopus EVO', 'Lotopus EVO'], about: ['หมึกบัวหลงมาจากลำธาร', 'A lotus octopus, far from its river'], helps: ['ช่วยได้ทุกงานคราฟต์', 'Helps with every craft'], hello: ['ที่นี่มีน้ำไหม?', 'Is there water here?'], color: '#f28aa5', at: 8, bond: 7, shards: 7, gift: 'pearl', home: 'camp' },
  potchomp: { name: ['Potchomp', 'Potchomp'], evoName: ['Potchomp EVO', 'Potchomp EVO'], about: ['หม้อดินขี้หิว ชอบงับของเล่น', 'A hungry clay pot that nibbles for fun'], helps: ['ช่วยงานปั้นดิน', 'Helps with pottery'], hello: ['งับ!', 'Chomp!'], color: '#b5604f', at: 10, bond: 7, shards: 7, gift: 'stone', home: 'camp' },
  tapillow: { name: ['Tapillow', 'Tapillow'], evoName: ['Tapillow EVO', 'Tapillow EVO'], about: ['หม้อดินขี้หิว ชอบงับของเล่น', 'A hungry clay pot that nibbles for fun'], helps: ['ช่วยงานปั้นดิน', 'Helps with pottery'], hello: ['งับ!', 'Chomp!'], color: '#b5604f', at: 10, bond: 7, shards: 7, gift: 'stone', home: 'camp' },
  pangem: { name: ['Pangem', 'Pangem'], evoName: ['Pangem EVO', 'Pangem EVO'], about: ['หม้อดินขี้หิว ชอบงับของเล่น', 'A hungry clay pot that nibbles for fun'], helps: ['ช่วยงานปั้นดิน', 'Helps with pottery'], hello: ['งับ!', 'Chomp!'], color: '#b5604f', at: 10, bond: 7, shards: 7, gift: 'stone', home: 'camp' },
  axorain: { name: ['Axorain', 'Axorain'], evoName: ['Axorain EVO', 'Axorain EVO'], about: ['หม้อดินขี้หิว ชอบงับของเล่น', 'A hungry clay pot that nibbles for fun'], helps: ['ช่วยงานปั้นดิน', 'Helps with pottery'], hello: ['งับ!', 'Chomp!'], color: '#b5604f', at: 10, bond: 7, shards: 7, gift: 'stone', home: 'camp' },
};
