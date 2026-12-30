# M EVO

เกมฟาร์ม คราฟต์ และแต่งตัวแบบผ่อนคลาย เล่นบนเว็บ รุ่น 0.6.2 (30 ธันวาคม 2026)

> หมายเหตุการปรับปรุง 30 ธันวาคม 2026 (0.6.2): ภาพ Fairy ชุดอ่อนโยน หน้ากลม และแผนที่ถ้ำที่ซ่อมรอยต่อแล้ว
>
> หมายเหตุการปรับปรุง 30 ธันวาคม 2026 (0.6.1): Fairy ตัวเล็กลง มีออร่าเปลวไฟ และลอยเหนือจุดศักดิ์สิทธิ์ของแต่ละฉาก
>
> หมายเหตุการปรับปรุง 30 ธันวาคม 2026 (0.6): ฉากสำรวจทั้ง 5 เป็นแผนที่เดินได้ มีภูติประจำฉากให้แตะเล่นมินิเกม

> หมายเหตุการปรับปรุง 30 ธันวาคม 2026 (0.5): เปลี่ยนภาพชั่วคราวที่เหลือเป็นภาพจาก ChatGPT อีก 17 แผ่น และเริ่มใช้กรอบกับปุ่มจาก `ui_kit`

> หมายเหตุการปรับปรุง 29 ธันวาคม 2026 (0.4): ใช้ภาพจาก ChatGPT ที่ตรวจผ่านแล้ว สร้างไฟล์ภาพใหม่ด้วย `python3 tools/build_naru.py` และ `python3 tools/build_art.py`

> หมายเหตุการปรับปรุง 29 ธันวาคม 2026: ปรับเลขรุ่นและวิธีควบคุมให้ตรงกับเกม 0.3

## วิธีเปิดเล่น

ดับเบิลคลิก `Play M EVO.command` แล้วเกมจะเปิดในเบราว์เซอร์ ปิดหน้าต่าง Terminal เมื่อเล่นเสร็จ เซฟยังอยู่

ถ้า macOS เตือนครั้งแรก ให้คลิกขวาที่ไฟล์แล้วเลือก Open

## ควบคุม

- เมาส์หรือนิ้ว: แตะพื้นเพื่อเดิน แตะสิ่งของ Pet หรือคนเพื่อใช้งาน
- ลาก Pet เพื่อย้ายที่ ลากเฟอร์นิเจอร์แล้วปล่อยเพื่อวาง
- แตะรูปบนหัว Pet หรือการ์ดมุมซ้ายบน เพื่อให้เกมพาไปทำขั้นต่อไป
- คีย์บอร์ด: WASD หรือลูกศรเดิน, Space ใช้ของใกล้ตัว, R หมุนเฟอร์นิเจอร์, Esc ปิดหน้าต่าง

## สำหรับคนพัฒนา

```bash
npm install
npm run dev     # develop
npm test        # rules, mini-games and a full-length play-through
npm run build   # type check, then dist/ (runs from any folder)
```

| Folder | What is in it |
|---|---|
| `src/data` | All content and balance: items, recipes, pets, costumes, furniture, places, zones |
| `src/systems` | Rules without any graphics: game, save, mini-games, room, ads adapter |
| `src/draw` | Pictures made by code: character, icons, animals, furniture |
| `src/world` | The Phaser scene and its actors |
| `src/ui` | Everything on top of the canvas |
| `docs/DECISIONS.md` | การตัดสินใจทั้งหมดพร้อมเหตุผล |

`src/systems/platform.ts` is the only place that knows about ads. Replace `mock` there to connect a portal.
