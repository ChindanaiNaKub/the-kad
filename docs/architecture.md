# Architecture — Next.js + Tailwind

## สถานะและข้อกำหนด

ยังไม่มีแอปใน repository นี้ ข้อความด้านล่างเป็นโครงสร้างสำหรับงานใหม่ ไม่ใช่ไฟล์ที่มีอยู่แล้ว ใช้ **Next.js App Router + TypeScript + Tailwind CSS** เป็นหลัก Python ใช้เตรียมข้อมูลเท่านั้น ไม่ต้องเพิ่ม Python server

รักษาขอบเขตเดโมที่ไม่มี backend: ไม่เพิ่ม API routes, Server Actions สำหรับออเดอร์, database, auth หรือ AI calls การใช้ Next.js ไม่ได้แปลว่าต้องมี backend และไม่ใช้ Vite แทน Next.js

## โครงสร้างเสนอสำหรับ scaffold

| ตำแหน่งที่เสนอ | หน้าที่ |
|---|---|
| `src/app/layout.tsx`, `src/app/globals.css` | layout, font, global theme/Tailwind |
| `src/app/page.tsx` | หน้าครัวเรือน |
| `src/app/shop/page.tsx` | inbox และใบเตรียมของ |
| `src/components/` | UI ที่ใช้ซ้ำ |
| `src/lib/domain/` | types, solver, pricing, validation แบบ pure functions |
| `src/lib/data/` | แปลงและตรวจ CSV เป็น typed application data |
| `src/lib/storage/` | localStorage adapter, schema version, subscriptions |

- เก็บ business logic นอก React components เพื่อทดสอบได้และไม่ผูกสูตรกับ UI
- ใช้ client boundary เฉพาะส่วนที่อ่าน browser state, รับ input หรือรัน solver; ห้ามอ่าน `window`/localStorage ตอน server render
- เตรียม CSV ณ build/prepare step ไม่อ่าน filesystem จาก browser และไม่ fetch API ภายนอกเมื่อเดโม
- static export ใช้ได้ถ้าเลือก hosting แบบ static; ยังไม่มี deployment configuration จึงห้ามอ้างว่าตั้ง `output: 'export'` แล้ว
- เลือกเวอร์ชันที่เข้ากันจริงตอน scaffold พร้อม lockfile เดียว และบันทึก run/build/test scripts ที่รันได้ ห้ามเดาเวอร์ชันจากเอกสารนี้
- dependency ใหม่ต้องมีเหตุจาก requirement; ไม่เพิ่ม state library หรือ UI library โดยอัตโนมัติ

ลำดับงานตาม tickets: T08 ข้อมูล → T09 solver → T10 หน้าครัวเรือน → T11 inbox → T12 pitch → T13 rehearsal ไม่ปิด ticket จากการสร้างเอกสารเพียงอย่างเดียว
