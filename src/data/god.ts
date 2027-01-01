import type { L } from './lang';
import type { FurnId } from './furniture';
/** The god of art, the first special pet: it comes for skill, not for orders. */
export type Art = 'paint' | 'carve' | 'clay';
/** The three arts it cares for. Each has a place on the altar. */
export const ARTS: readonly Art[] = ['paint', 'carve', 'clay'];
/** LV each of them needs before the altar can be built. */
export const ART_LV = 4;
export const ALTAR: FurnId = 'altar';
export const GOD = {
  name: ['เทพแห่งศิลปะ', 'God of Art'] as L,
  about: ['มาหาคนที่ฝีมือถึงทั้งวาดรูป แกะสลัก และงานปั้น', 'Comes to those who paint, carve and shape clay with skill'] as L,
  helps: ['เติมลวดลายพิเศษให้งานฝีมือที่คุณเลือก วันละ 1 ชิ้น', 'Adds a special pattern to one piece of handicraft a day'] as L,
  hello: ['ผลงานของเธองามมาก ขอฉันอยู่ที่นี่ด้วยนะ', 'What lovely work. May I stay here?'] as L,
};
export type GodFace = 'open' | 'blink' | 'happy' | 'bless';
export const GOD_FACES: readonly GodFace[] = ['open', 'blink', 'happy', 'bless'];
