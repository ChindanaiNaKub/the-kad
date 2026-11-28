# Architecture — Next.js + Tailwind

## สถานะและข้อกำหนด

แอปใช้ **Next.js App Router + TypeScript + Tailwind CSS** และ Node.js server ใช้ SQLite เก็บบัญชี ออเดอร์ และข้อเสนอแผง ใช้ Python ตรวจและรวม CSV ตอนนำเข้าข้อมูล

## โครงสร้างแอป

| ตำแหน่ง | หน้าที่ |
|---|---|
| `src/app/layout.tsx`, `src/app/globals.css` | layout, font, global theme/Tailwind |
| `src/app/page.tsx` | เปลี่ยนทางไป `/business/` |
| `src/app/business/page.tsx` | หน้าจัดตะกร้าและใบหยิบสำหรับร้านอาหาร |
| `src/app/shop/page.tsx` | inbox ใบหยิบของแผง |
| `src/app/api/orders/route.ts` | ส่ง ดู และรับใบหยิบ |
| `src/components/market-basket.tsx` | ฟอร์มติ๊กของและแสดงใบหยิบ |
| `src/components/shop-inbox.tsx` | ใบหยิบฝั่งแผง |
| `src/lib/domain/market.ts` | engine เลือกแผงแบบ pure functions |
| `src/lib/domain/model.ts`, `order.ts` | types ของข้อเสนอและออเดอร์ |
| `src/lib/server/` | บัญชี session SQLite และออเดอร์ |
| `src/lib/server/offers.ts` | อ่านและนำเข้าข้อเสนอจาก JSON ที่ตรวจแล้ว |
| `src/lib/storage/` | hook อ่านสถานะออเดอร์จากเซิร์ฟเวอร์ |

- เก็บ business logic นอก React components เพื่อทดสอบได้และไม่ผูกสูตรกับ UI
- ใช้ client boundary เฉพาะส่วนที่รับ input หรือคำนวณใบหยิบ; ห้ามอ่าน `window`/localStorage ตอน server render
- นำเข้าข้อเสนอด้วย `npm run db:migrate` แล้วอ่านราคาจาก SQLite อีกครั้งเมื่อยืนยันออเดอร์
- ใช้ npm และเก็บ `package-lock.json`
- dependency ใหม่ต้องมีเหตุจาก requirement; ไม่เพิ่ม state library หรือ UI library โดยอัตโนมัติ
