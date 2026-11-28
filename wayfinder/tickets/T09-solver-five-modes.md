---
id: T09
title: "Solver and five modes"
type: task
status: open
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
