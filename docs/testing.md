# Verification and handoff

## คำสั่งตรวจ

```bash
npm install
npm test
npm run lint
npm run typecheck
npm run build
git diff --check
```

`npm test` ใช้ Python 3 และ D1 จำลอง; คำสั่ง `cf` ต้องใช้ Node.js 22.23+, 24.22+ หรือ 26.12+

## Cloudflare

- `npm run cf:typegen` ต้องทำหลังแก้ `cloudflare.config.ts`
- `npm run db:migrate` ตรวจ migration และข้อมูลข้อเสนอใน D1 จำลอง
- `npm run preview` ตรวจ Next.js บน runtime ของ Workers ก่อน deploy
- `npm run deploy` ใช้บัญชี Cloudflare ที่ล็อกอิน `cf` และ D1 ID จริง

## ข้อมูล

- ตรวจ 1 ตลาด 10 แผง 15 วัตถุดิบ และทุกแถวสั่งได้มี `photo_url`, `price_date`, `unit_grams`
- ตรวจจำนวนแถว module 90 แถว และราคาอ้างอิง 11 แถว
- ตรวจไม่มีราคา Big C, Makro หรือ Lotus's
- regeneration จาก input เดิมต้องได้ output เดิม

## Engine

| กรณี | หลักฐานที่ต้องตรวจ |
|---|---|
| ถูกสุด | ผล deterministic และเลือกแผงที่ถูกที่สุดต่อรายการ |
| แวะน้อยสุด | จำนวนแผงน้อยกว่า และยอดไม่ต่ำกว่าท่าแรก |
| งบ | `over-budget` พร้อม `budgetGap` และยังคืนใบหยิบ |
| หน่วย | เลือกหน่วยแล้วเทียบเฉพาะแผงที่ขายหน่วยนั้น และเตือนหน่วยอื่น |
| ปัดหน่วย | ไข่ 25 ฟอง → 3 แผง, ข้าว 3 กก. → 1 ถุง 5 กก. และรายงานส่วนเกิน |
| ขาดของ | `missing` พร้อมรายการที่ขาด ไม่ crash และไม่แต่งผล |
| ค่าว่าง | ไม่มีรายการหรือปริมาณผิดคืน `empty` |

## UI และ order flow

- ตรวจหน้า `/business/` และ `/shop/` ที่ 320, 390, 768, 1024, 1440 px และซูม 200%
- ตรวจ keyboard, labels, focus, ปุ่มยืนยัน และ dialog ไม่ล้นแนวนอน
- ตรวจไม่มี `style` prop หรือ `setAttribute('style', ...)` ใน source ที่เพิ่ม
- กดใส่ตัวอย่างร้านข้าวแกง → สลับท่า → เห็นส่วนต่างยอดและจำนวนแผง
- ส่งใบหยิบ → แผงเห็นเฉพาะใบของตัวเอง → กดหยิบทีละรายการ → ทุกรายการจบแล้วผู้ซื้อเห็นสถานะเปลี่ยน
- กดของหมดหนึ่งรายการ → ยอดสุดท้ายคิดเฉพาะรายการที่หยิบได้ และผู้ซื้อเห็นจำนวนของหมด
- ตรวจ reload, session หมดอายุ, double submit และแก้ตะกร้าหลังส่ง
- ตรวจ browser console/hydration หลังสร้างแอปจริง

งานเอกสารตรวจ relative links, ความตรงกับ source และ `git diff --check` ก็เพียงพอ
