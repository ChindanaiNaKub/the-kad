# Data pipeline and contracts

## Input และ output ที่มีอยู่

| ไฟล์ | บทบาท |
|---|---|
| `data/local-market-offers.csv` | ข้อเสนอจำลอง 83 แถวจากตลาดจำลอง 3 แห่ง |
| `data/pco-2026-08-28.csv` | benchmark 40 แถวจากรายงานจังหวัด |
| `data/nutrition.csv` | nutrition 42 รายการ ต่อ 100 กรัมส่วนที่กินได้ |
| `scripts/merge_data.py` | map ชื่อไทยเป็น item ID, join nutrition, normalize, sort |
| `data/offers.csv` | ข้อมูลที่สร้างให้แอป 108 แถว รวมราคาอ้างอิง 25 แถว ห้ามแก้ด้วยมือ |
| `scripts/prepare_app_data.py` | ตรวจ CSV และแปลงเป็น JSON ชั่วคราวสำหรับนำเข้าและทดสอบ |
| `npm run db:migrate` | แทนชุดข้อมูลในตาราง `offers` ของ SQLite ใน transaction เดียว |

รันจาก root ด้วย `python3 scripts/merge_data.py` ไม่มี third-party Python dependencies ตรวจ diff ก่อนรับผล หากแก้ mapping จำนวนแถวอาจเปลี่ยนได้แต่ต้องอธิบายเหตุผล

หลังแก้ข้อมูลต้นทางและสร้าง CSV แล้ว รัน `npm run db:migrate` จาก root เพื่อให้แอปเห็นข้อมูลล่าสุด คำสั่งใช้ `KAAD_DB_PATH` เดียวกับแอป ถ้านำเข้าล้มเหลว SQLite เก็บแค็ตตาล็อกเดิม การคำนวณและยืนยันออเดอร์อ่านจาก SQLite

## Output schema

| กลุ่ม | Fields และความหมาย |
|---|---|
| Identity | `shop`, `vendor`, `item_id`, `item_th`, `item_en`, `category` |
| Eligibility | `orderable` เป็น string `true`/`false` ต้อง parse ชัด ห้ามใช้ truthiness ของ string |
| Packaging | `sold_as` = pack/loose; `pack_g` น้ำหนักที่ขาย, `pack_count` จำนวนชิ้นในแพ็ก, `piece_g` น้ำหนักต่อชิ้นถ้ามี |
| Price | `pack_price_thb`, `price_min_thb`, `price_max_thb`, `price_per_100g_as_sold`, `price_per_100g_edible` เป็นบาท ไม่รวม service/delivery |
| Nutrition | `energy_kcal_per_100g`, `protein_g_per_100g`, `edible_yield_pct`, `allergens` |
| Evidence | `source_url` แหล่งราคา, `price_date` ISO date, `note` ข้อจำกัด |

ตรวจข้อเสนอซ้ำด้วยตลาด แผง และรหัสวัตถุดิบ ข้อเสนอที่ใช้ `mock=true` และ `price_basis=mock_generated` เว้น `source_url` ได้เมื่อมีหมายเหตุ ราคาอ้างอิงต้องมี URL แบบ HTTPS

`category` ที่พบ: carb, protein, veg, fat, seasoning; `allergens` ต้อง parse ตามข้อมูลจริง ไม่ใช้เป็นคำรับรองความปลอดภัย ราคาตลาดต่ำสุด/สูงสุดไม่ใช่ quote ที่ซื้อได้ ค่า midpoint มีไว้เทียบเท่านั้น

## กฎการเปลี่ยนข้อมูล

- ตรวจราคา/น้ำหนักเป็น finite number, น้ำหนัก > 0, ราคาไม่ติดลบ, yield > 0 และ ≤ 100, min ≤ max; ห้ามเปลี่ยนค่าหายเป็น 0
- แยกรายการ skip กับรายการที่ parse ล้ม อย่าให้ข้อมูลหายจากเดโมโดยไม่ทราบสาเหตุ
- เก็บ source/date, วิธีแปลงหน่วย และ assumptions ในไฟล์ sources; ห้ามนำราคาเก่ามาใส่วันที่ใหม่
- ไม่แก้ดิบ/สุกหรือเกรด/ชิ้นส่วนให้เป็นวัตถุดิบเดียวกันโดยไม่มีเหตุรองรับ
- nutrition provenance อยู่ที่ `nutrition.csv` และ `nutrition-sources.md` ไม่ได้ส่งต่อครบใน output ต้องรักษาความสามารถในการตามย้อน
- `orderable=true` เป็นสิทธิ์ใช้ข้อมูลจำลองในเดโม ส่วนราคาอ้างอิงใช้ `orderable=false`
- ข้อจำกัด yield, น้ำมัน และไข่เป็ดดู `source-audit.md` ก่อนแก้สูตร

หลักฐานเดิม: [retail-sources](../data/legacy/retail-sources.md), [nutrition-sources](../data/nutrition-sources.md), [research](research/chiang-mai-price-sources.md) ข้อความเรื่องเงื่อนไขใช้ข้อมูลใน research เป็นบันทึกเดิม อย่าอ้างว่าอนุญาตเชิงพาณิชย์แล้ว
