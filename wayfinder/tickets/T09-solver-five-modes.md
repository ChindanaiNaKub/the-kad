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

- `src/solver.ts`: engine เดียว, beam search แบบ deterministic. ทดสอบ 2 ร้านแล้วเลือกผลตามโหมด; คืน `shopComparison` ทุกร้าน.
- โภชนาการคิดจากส่วนที่กินจริงภายในช่วง: purchased edible ถูก cap ด้วย daily caps ต่อหมวด (carb 300 / protein 300 / veg 500 / fat 40 ก./คน/วัน); ส่วนเกินจากแพ็กคิดเงินแต่ไม่บวกเข้าโภชนาการ. แสดง `surplusG` และ `surplusCost` ต่อรายการ.
- งบ = goods + 5% + ค่าส่ง; pickup ฿0, ส่ง ฿30/50/70 ตามระยะ. Demo ใช้ pickup จึงตรงกับ ฿700 รวมค่าบริการ.
- โหมด: target-first (ต้นทุนต่ำสุดที่เข้าช่วง), budget-first (ใกล้เป้าในงบ), protein/baht (โปรตีนต่อบาท), diverse (≥8 ชนิด, ชนิดละ ≤40% น้ำหนัก), self-pick (ปัดแพ็กแล้วเทียบร้านรวมค่าส่ง). ทุกโหมดยกเว้น self-pick ต้อง ≥5 ชนิด และ ≥3 หมวด.
- ผล demo ฿700/7 วัน/2 คน/ไม่กินถั่ว (pickup): target-first และ budget-first = Big C ฿554.40, 5 ชนิด, 1,852 kcal + 66 ก. โปรตีน/คน/วัน (เข้าช่วงทั้งคู่). Diverse = Makro ฿506.10, 14 ชนิด. Protein/baht = Makro ฿451.50, 79 ก. โปรตีน/คน/วัน.
- Test: 12 ผ่าน (`npm test`); typecheck ผ่าน. เวลาต่อ solve 48–84 ms.
- ข้อจำกัดที่รู้: 1 ตะกร้า = 1 ร้าน (ไม่มี cross-shop); ราคาเป็นราคาออนไลน์ระดับประเทศ; ยังไม่ผูกกับ UI.
- **ข้อมูลเข้าเปลี่ยน 2026-11-28.** ตัวเลข demo ข้างบนคำนวณบน Big C/Makro ซึ่งถูกตัดออก. Engine ยังใช้ได้ แต่ต้องเพิ่มกฎซื้อตามกรัมจริงสำหรับของสด และรันตัวเลขใหม่บน T14.

## Assets

- `src/types.ts`
- `src/data.ts`
- `src/solver.ts`
- `src/solver.test.ts`
- `package.json`, `tsconfig.json`

