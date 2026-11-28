# Data pipeline and contracts

## Input และ output

| ไฟล์ | บทบาท |
|---|---|
| `data/local-market-offers.csv` | ข้อเสนอจำลอง 90 แถว: 1 ตลาด 10 แผง 15 วัตถุดิบ |
| `scripts/generate_mock_market.py` | สร้างราคาแผงและชี้ `photo_url` ไปที่ภาพตลาดประกอบ |
| `data/pco-2026-08-28.csv` | ราคาอ้างอิงตลาดกลาง ใช้เทียบ ไม่ใช่ข้อเสนอที่สั่งได้ |
| `data/nutrition.csv` | ข้อมูลโภคราย 100 กรัม ใช้เป็นข้อมูลประกอบ |
| `scripts/merge_data.py` | รวมข้อมูล เพิ่มชื่อและโภค และ sort |
| `data/offers.csv` | ข้อมูลที่แอปใช้ 101 แถว: 90 แถวสั่งได้ + 11 แถวอ้างอิง |
| `scripts/prepare_app_data.py` | ตรวจ CSV และแปลงเป็น JSON สำหรับนำเข้าและทดสอบ |
| `npm run db:migrate` | แทนข้อมูลในตาราง `offers` ของ SQLite ใน transaction เดียว |

สร้างใหม่จาก root:

```bash
python3 scripts/generate_mock_market.py
python3 scripts/merge_data.py
npm run db:migrate
```

ห้ามแก้ `data/offers.csv` ด้วยมือ ตรวจ diff และจำนวนแถวก่อนรับผล

## ความหมายของ shop และ vendor

- `shop` คือ **ชื่อแผง**
- `vendor` คือ **ชื่อตลาด**
- หนึ่งแถวคือราคาของวัตถุดิบหนึ่งรายการที่แผงหนึ่งในตลาดหนึ่ง
- ราคาเป็นข้อมูลจำลองทุกแถว `mock=true`, `price_basis=mock_generated` · `photo_url` ใช้ภาพตลาดประกอบ ไม่ใช่ป้ายจริง

## Fields

| กลุ่ม | Fields และความหมาย |
|---|---|
| Identity | `shop` แผง, `vendor` ตลาด, `item_id`, `item_th`, `item_en`, `category` |
| Eligibility | `orderable` เป็น `true`/`false` |
| Unit | `unit` หน่วยที่ผู้ซื้อขอ, `unit_grams` กรัมต่อหนึ่งหน่วย, `sold_unit` หน่วยที่แผงขายจริง |
| Packaging | `sold_as` = pack/loose; `pack_g` กรัมต่อหน่วยที่ขาย; `pack_count` จำนวนชิ้นในแพ็ก |
| Price | `pack_price_thb` ราคาต่อหน่วยที่ขาย; `price_min_thb`, `price_max_thb` และราคาต่อ 100 ก. เป็นข้อมูลคำนวณ |
| Evidence | `photo_url` ภาพตลาดประกอบ, `price_date` วันที่, `price_time` เวลา, `note` ข้อจำกัด |
| Nutrition | `energy_kcal_per_100g`, `protein_g_per_100g`, `edible_yield_pct`, `allergens` เป็นข้อมูลประกอบ |

ตัวอย่าง: ไข่ `unit=ฟอง`, `unit_grams=50`, `sold_unit=แผง 10 ฟอง`, `sold_as=pack`, `pack_g=500`, `pack_price_thb=48`

## กฎการเปลี่ยนข้อมูล

- ตรวจตัวเลขเป็น finite number, น้ำหนัก > 0, ราคา > 0, min ≤ max
- ข้อเสนอที่สั่งได้ต้องมี `photo_url` และวันที่
- ราคาอ้างอิงต้องมี URL แบบ HTTPS และ `orderable=false`
- ห้ามใช้ราคา Big C, Makro หรือ Lotus's ในชุดข้อมูลแผง
- ห้ามกล่าวว่าราคาจำลองเป็นราคาจริงหรือใบเสนอราคา
- `allergens` เป็นข้อมูลประกอบ ไม่ใช่คำรับรองความปลอดภัย
- provenance ของโภคอยู่ที่ `nutrition.csv` และ `nutrition-sources.md`
- ข้อจำกัด yield และน้ำมันดู `source-audit.md` ก่อนแก้สูตร
