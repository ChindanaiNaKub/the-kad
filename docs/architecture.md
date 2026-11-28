# Architecture — Next.js + Tailwind

## สถานะและข้อกำหนด

แอปใช้ **Next.js App Router + TypeScript + Tailwind CSS** ใช้ Python เตรียมข้อมูลก่อน dev และ build

รักษาขอบเขตเดโมที่ไม่มี backend: ไม่เพิ่ม API routes, Server Actions สำหรับออเดอร์, database, auth หรือ AI calls การใช้ Next.js ไม่ได้แปลว่าต้องมี backend และไม่ใช้ Vite แทน Next.js

## โครงสร้างแอป

| ตำแหน่ง | หน้าที่ |
|---|---|
| `src/app/layout.tsx`, `src/app/globals.css` | layout, font, global theme/Tailwind |
| `src/app/page.tsx` | หน้าครัวเรือน |
| `src/app/shop/page.tsx` | inbox และใบเตรียมของ |
| `src/components/` | UI ที่ใช้ซ้ำ |
| `src/lib/domain/` | types, solver, pricing, validation แบบ pure functions |
| `src/lib/data/` | โหลด JSON ที่ `scripts/prepare_app_data.py` แปลงและตรวจจาก CSV |
| `src/lib/storage/` | localStorage adapter, schema version, subscriptions |

- เก็บ business logic นอก React components เพื่อทดสอบได้และไม่ผูกสูตรกับ UI
- ใช้ client boundary เฉพาะส่วนที่อ่าน browser state, รับ input หรือรัน solver; ห้ามอ่าน `window`/localStorage ตอน server render
- เตรียม CSV ณ build/prepare step ไม่อ่าน filesystem จาก browser และไม่ fetch API ภายนอกเมื่อเดโม
- `next.config.ts` ตั้ง `output: 'export'` และ `trailingSlash: true` เพื่อให้ route ร้านออกเป็น `out/shop/index.html`
- ใช้ npm และเก็บ `package-lock.json` เมื่อสร้างได้จากการติดตั้งจริง
- dependency ใหม่ต้องมีเหตุจาก requirement; ไม่เพิ่ม state library หรือ UI library โดยอัตโนมัติ

ลำดับงานตาม tickets: T08 ข้อมูล → T09 solver → T10 หน้าครัวเรือน → T11 inbox → T12 pitch → T13 rehearsal ไม่ปิด ticket จากการสร้างเอกสารเพียงอย่างเดียว

อ้างอิงการตั้งค่า [Next.js static export](https://nextjs.org/docs/app/guides/static-exports) และ [Tailwind CSS สำหรับ Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs)
