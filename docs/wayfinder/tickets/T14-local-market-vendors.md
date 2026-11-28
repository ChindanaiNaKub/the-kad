---
id: T14
title: "Local-market vendors and re-based demo"
type: task
status: closed
assignee: agent
blocked-by: []
---

## Question

หลังตัด Big C/Makro ออก ข้อมูลร้านสำหรับตลาดท้องถิ่นเชียงใหม่หน้าตาอย่างไร และตัวเลข demo ใหม่คืออะไร?

## Deliverable

- `data/local-market-offers.csv`: 2 ร้านจำลอง × วัตถุดิบ.
  - **กาดต้นพยอม** (ของสด): หมู ไก่ ไข่ ผัก เต้าหู้ เห็ด. `sold_as=loose`, ขายเป็น กก.
  - **กาดวโรรส** (ของแห้ง): ข้าว น้ำมัน น้ำปลา และของแห้งอื่นที่ตะกร้าต้องใช้. `sold_as=pack` ถ้าขายเป็นแพ็ก.
  - คอลัมน์เดิมของ `offers.csv` + `source_url`, `price_date`, `note`.
- ราคาของสด: **ราคาจำลอง** จากช่วงราคาตลาดทั่วไป. ระบุชัดว่าเป็นราคาจำลอง ไม่ใช่ใบเสนอราคาแผง.
- ราคาของแห้ง: **ราคาจำลอง** จากช่วงราคาตลาดทั่วไป. ระบุชัดว่าเป็นราคาจำลอง. **ห้ามกล่าวอ้างว่าเป็นราคาจริง**.
- `scripts/merge_data.py` + `data/offers.csv` อัปเดต; ย้ายข้อมูลเชนไป `data/legacy/` และไม่ merge.
- Solver: ของ `sold_as=loose` ซื้อตามกรัมจริง ไม่ปัดแพ็ก; ของ `sold_as=pack` ยังปัดแพ็ก.
- รัน demo ฿700 / 7 วัน / 2 คน / ไม่กินถั่วลิสง ใหม่ทั้ง 5 โหมด; บันทึกตัวเลขจริง.
- ป้าย "ร้านจำลอง — ราคาจำลอง" ในข้อมูลที่ UI อ่านได้ (เช่น field `mock=true`).

## Done when

- ทุกแถวมี `source_url` + `price_date` หรือ `null` พร้อม note.
- Demo ทั้ง 5 โหมดคืนตะกร้าจาก 3 ตลาดนี้ได้.
- ตัวเลข demo ใหม่ถูกเขียนใน T09 และพร้อมใช้ใน T12.
- `npm test` ผ่าน รวม test ของ `sold_as=loose`.

## Resolution

- **Team decision:** mock both the shops and the prices. No real vendor quote is used. See [ADR-0001](../../docs/adr/0001-mock-local-markets.md).
- `data/local-market-offers.csv`: 83 mock offers from `scripts/generate_mock_market.py`.
  - กาดต้นพยอม (จำลอง): 34 offers, fresh + rice.
  - กาดวโรรอส (จำลอง): 14 offers, dry goods + a few everyday fresh items.
  - ตลาดเมืองใหม่ (จำลอง): 35 offers from 10 vendors = 5 meat stalls + 5 vegetable stalls.
  - Every row: `mock=true`, `price_basis=mock_generated`, `price_date=2026-11-28`, empty `source_url`, note says "not a vendor quote".
- `data/offers.csv`: 108 rows = 83 mock offers + 25 PCO benchmark rows (`orderable=false`). All 42 nutrition items are covered.
- Solver: cross-shop basket; one 5% fee on the total; items carry `shop` + `vendor`; per-shop comparison remains only for self-pick (same list).
- Demo ฿700 / 7 days / 2 people / no peanut / pickup:
  - target-first: **฿494.03** (goods ฿470.50 + fee ฿23.53), 6 items, 1,824 kcal, 50 g protein, `ok`.
  - budget-first: same basket, `ok`.
  - protein/baht: **฿556.50**, 5 items, 1,946 kcal, 86 g protein, `ok`.
  - diverse: **฿696.15**, 10 items, 1,769 kcal, 41 g protein, `target_gap`.
  - self-pick (same 5-item list): **฿476.70**, 1,195 kcal, 45 g protein, `ok`.
- `npm test`: 16 passed. Typecheck passed.
- Caveat: prices are synthetic. Do not present them as market observations. PCO remains the only real price evidence.

## Assets

- `data/local-market-offers.csv`
- `data/offers.csv`
- `src/solver.ts`
- `src/data.ts`
