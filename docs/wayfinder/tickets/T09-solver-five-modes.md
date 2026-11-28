---
id: T09
title: "Solver and five modes"
type: task
status: closed
assignee: agent
blocked-by: [T08]
---

## Deliverable

- TypeScript solver: input (budget, days, people, exclusions, mode, self-pick list) → output (items, grams, packs, goods_base, service_fee, delivery_fee, customer_total, shop_payout, nutrition vs range, shop totals, reasons).
- 5 presets บน engine เดียว.
- ข้อจำกัด: daily caps, min distinct, diversity share, exclusions, pack rounding. Budget = `customer_total` รวมค่าบริการ 5% (ไม่มีเพดาน).
- Deterministic, <200 ms สำหรับ 30 วัตถุดิบ, ไม่ใช้ external solver.
- Unit tests: over-budget, exclusion, pack rounding, empty result, fee, ทั้ง 5 โหมด.

## Done when

- Test ผ่านทั้งหมด.
- ทั้ง 5 โหมดคืนตะกร้าให้ demo job ได้.
- อธิบายได้ว่าทำไมเลือกแต่ละรายการ (reason string).

## Resolution

- `src/solver.ts`: engine เดียว, beam search แบบ deterministic (beam 40). สร้างตะกร้าข้ามร้านจากข้อเสนอจำลอง; แต่ละรายการเก็บ `shop` + `vendor`; เลือกข้อเสนอที่ถูกที่สุดต่อวัตถุดิบ.
- โภชนาการคิดจากส่วนที่กินจริงภายในช่วง: purchased edible ถูก cap ด้วย daily caps ต่อหมวด (carb 300 / protein 300 / veg 500 / fat 40 ก./คน/วัน); ส่วนเกินจากหน่วยซื้อคิดเงินแต่ไม่บวกเข้าโภชนาการ. แสดง `surplusG` และ `surplusCost` ต่อรายการ.
- งบ = goods + 5% + ค่าส่ง; pickup ฿0, ส่ง ฿30/50/70 ตามระยะ. Demo ใช้ pickup จึงตรงกับ ฿700 รวมค่าบริการ. ค่าบริการคิดครั้งเดียวจากยอดรวม.
- โหมด: target-first (ต้นทุนต่ำสุดที่เข้าช่วง), budget-first (ใกล้เป้าในงบ), protein/baht (โปรตีนต่อบาท), diverse (≥8 ชนิด, ชนิดละ ≤40% น้ำหนัก), self-pick (ปัดหน่วยซื้อแล้วเทียบร้านรวมค่าส่ง). ทุกโหมดยกเว้น self-pick ต้อง ≥5 ชนิด และ ≥3 หมวด.
- `target_gap` ใช้กับทุกโหมดที่ไม่เข้าในช่วงพลังงาน/โปรตีน ไม่ใช่เฉพาะ target-first.
- ผล demo ฿700/7 วัน/2 คน/ไม่กินถั่วลิสง (pickup):
  - target-first และ budget-first: 3 ตลาด, **฿494.03**, 6 ชนิด, 1,824 kcal + 50 ก. โปรตีน/คน/วัน, `ok`.
  - protein/baht: **฿556.50**, 5 ชนิด, 1,946 kcal + 86 ก., `ok`.
  - diverse: **฿696.15**, 10 ชนิด, 1,769 kcal + 41 ก., `target_gap`.
  - self-pick (5 รายการ): **฿476.70**, 1,195 kcal + 45 ก., `ok`.
- Test: 16 ผ่าน (`npm test`); typecheck ผ่าน. เวลาต่อ solve 40–80 ms.
- ข้อจำกัดที่รู้: 1 ตะกร้าใช้ได้หลายร้าน; ราคาเป็น mock; shop comparison ใช้ได้เฉพาะ self-pick (รายการเดียวกัน); ยังไม่ผูกกับ UI.

## Assets

- `src/types.ts`
- `src/data.ts`
- `src/solver.ts`
- `src/solver.test.ts`
- `package.json`, `tsconfig.json`

