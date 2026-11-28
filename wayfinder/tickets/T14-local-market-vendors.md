---
id: T14
title: "Local-market vendors and re-based demo"
type: task
status: open
assignee:
blocked-by: []
---

## Question

หลังตัด Big C/Makro ออก ข้อมูลร้านสำหรับตลาดท้องถิ่นเชียงใหม่หน้าตาอย่างไร และตัวเลข demo ใหม่คืออะไร?

## Deliverable

- `data/local-market-offers.csv`: 2 mock vendor × วัตถุดิบ.
  - **กาดต้นพยอม** (ของสด): หมู ไก่ ไข่ ผัก เต้าหู้ เห็ด. `sold_as=loose`, ขายเป็น กก.
  - **กาดวโรรส** (ของแห้ง): ข้าว น้ำมัน น้ำปลา และของแห้งอื่นที่ตะกร้าต้องใช้. `sold_as=pack` ถ้าขายเป็นแพ็ก.
  - คอลัมน์เดิมของ `offers.csv` + `source_url`, `price_date`, `note`.
- ราคาของสด: ใช้ PCO 28 ส.ค. 2569 (mid) ที่มีอยู่ หรือแหล่งใหม่ที่มีวันที่. ระบุชัดว่าเป็นราคาอ้างอิงตลาด ไม่ใช่ใบเสนอราคาแผง.
- ราคาของแห้ง: **หาแหล่งจริงที่มีวันที่** (กาดวโรรส/ร้านท้องถิ่น/ตลาดออนไลน์ในเชียงใหม่). หาไม่ได้ = `null` + note. **ห้ามแต่งราคา**.
- `scripts/merge_data.py` + `data/offers.csv` อัปเดต; เก็บ `retail-offers.csv` ไว้เป็น legacy แต่ไม่ merge.
- Solver: ของ `sold_as=loose` ซื้อตามกรัมจริง ไม่ปัดแพ็ก; ของ `sold_as=pack` ยังปัดแพ็ก.
- รัน demo ฿700 / 7 วัน / 2 คน / ไม่กินถั่ว ใหม่ทั้ง 5 โหมด; บันทึกตัวเลขจริง.
- ป้าย "ร้านจำลอง (mock) — ใช้ชื่อตลาดจริง" ในข้อมูลที่ UI อ่านได้ (เช่น field `mock=true`).

## Done when

- ทุกแถวมี `source_url` + `price_date` หรือ `null` พร้อม note.
- Demo ทั้ง 5 โหมดคืนตะกร้าจาก 2 ตลาดนี้ได้.
- ตัวเลข demo ใหม่ถูกเขียนใน T09 และพร้อมใช้ใน T12.
- `npm test` ผ่าน รวม test ของ `sold_as=loose`.

## Assets

- `data/local-market-offers.csv`
- `data/offers.csv`
- `src/solver.ts`
- `src/data.ts`
