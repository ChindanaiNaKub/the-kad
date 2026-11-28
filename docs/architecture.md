# Architecture — Next.js + Tailwind

## สถานะและข้อกำหนด

แอปใช้ **Next.js App Router + TypeScript + Tailwind CSS** ใช้ Python ตรวจ CSV ตอนนำเข้าข้อมูล

Next.js รันเป็น Node.js server ใช้ Server Actions สำหรับบัญชี และ API สำหรับออเดอร์ โดยเก็บบัญชี ออเดอร์ และข้อเสนอร้านใน SQLite อ่านรายละเอียดใน [บัญชีและสิทธิ์](accounts.md)

## โครงสร้างแอป

| ตำแหน่ง | หน้าที่ |
|---|---|
| `src/app/layout.tsx`, `src/app/globals.css` | layout, font, global theme/Tailwind |
| `src/app/page.tsx` | หน้าครัวเรือน |
| `src/app/shop/page.tsx` | Seller inbox และใบเตรียมของ |
| `src/app/business/page.tsx` | จัดซื้อวัตถุดิบสำหรับ Business Customer |
| `src/lib/server/` | บัญชี session SQLite และออเดอร์ |
| `src/components/` | UI ที่ใช้ซ้ำ |
| `src/lib/domain/` | types, solver, pricing, validation แบบ pure functions |
| `src/lib/server/offers.ts` | อ่านข้อเสนอและแค็ตตาล็อกจาก SQLite และนำเข้าชุดข้อมูลจาก CSV ที่ผ่านการตรวจ |
| `src/lib/storage/` | hook อ่านสถานะออเดอร์จากเซิร์ฟเวอร์ |

- เก็บ business logic นอก React components เพื่อทดสอบได้และไม่ผูกสูตรกับ UI
- ใช้ client boundary เฉพาะส่วนที่อ่าน browser state, รับ input หรือรัน solver; ห้ามอ่าน `window`/localStorage ตอน server render
- นำเข้าข้อเสนอด้วย `npm run db:migrate` ฝั่ง server ส่งแค็ตตาล็อกที่ใช้คำนวณให้ browser และอ่านราคา SQLite อีกครั้งเมื่อยืนยันออเดอร์
- ใช้ npm และเก็บ `package-lock.json` เมื่อสร้างได้จากการติดตั้งจริง
- dependency ใหม่ต้องมีเหตุจาก requirement; ไม่เพิ่ม state library หรือ UI library โดยอัตโนมัติ

ลำดับงานตาม tickets: T08 ข้อมูล → T09 solver → T10 หน้าครัวเรือน → T11 inbox → T12 pitch → T13 rehearsal ไม่ปิด ticket จากการสร้างเอกสารเพียงอย่างเดียว
