# Project instructions — Kaad

## อ่านก่อนทำงาน

- โปรเจค **Kaad**: ร้านอาหารติ๊กวัตถุดิบที่ตลาด ใส่ปริมาณเอง เลือกแผง และได้ใบหยิบแยกแผง
- อ่าน `docs/README.md`, เอกสารหัวข้อที่เกี่ยวข้อง, `GLOSSARY.md` และ ticket ใน `docs/wayfinder/tickets/` ก่อนแก้ไข
- แอปเดโมอยู่ใน `src/` คำสั่งและหลักฐานการตรวจอยู่ใน `docs/testing.md`

## กฎหลัก

1. **แอปใช้ Next.js + TypeScript + Tailwind CSS เป็นหลัก** ใช้ App Router สำหรับงานใหม่ รายละเอียดใน `docs/architecture.md` ห้ามตั้ง Vite/SPA framework อื่นแทนโดยพลการ
2. **ห้ามเขียน inline CSS**: ห้าม JSX `style={...}`, HTML `style="..."`, การใส่ CSS variables ผ่าน style prop, `element.style` และ `setAttribute('style', ...)` ใช้ Tailwind `className` เป็นหลัก; CSS ที่จำเป็นต้องอยู่ในไฟล์ stylesheet ดู `docs/frontend.md`
3. **ใช้ skills ได้ตามความจำเป็น** เลือกที่เกี่ยวข้องกับงาน อ่านคำแนะนำก่อนใช้ และตรวจผลลัพธ์ให้ตรงกฎโปรเจค ไม่บังคับใช้ skill ทุกงาน
4. คำนวณราคาและใบหยิบด้วย deterministic TypeScript engine ไม่มี AI runtime และไม่มี external solver ในเดโม
5. งบเป็น **เพดานเตือน** ไม่ใช่ตัวสั่งให้สลับของ: ราคาสินค้าฐาน + ค่าบริการ **5% ไม่มีเพดาน** ไม่มีค่าส่ง แผงได้รับราคาฐานเต็ม ห้ามปัดหน่วยแล้วทำให้ยอดเกินโดยไม่แจ้ง
6. ใช้เฉพาะ `orderable=true` ราคาและรูปป้ายทุกแถวเป็น **ข้อมูลจำลอง** พร้อมวันที่ ห้ามใช้ราคา Big C/Makro/Lotus's และห้ามเติมรายการที่ไม่มีแผงขาย
7. ห้ามแต่งราคา แหล่งอ้างอิง ผลทดสอบ ตัวเลขประหยัด หรือเวลาที่ไม่ได้วัดจริง
8. ต้องบอกการปัดหน่วยและส่วนเกินก่อนส่ง และให้เลือกหน่วยเมื่อแผงขายต่างหน่วย ไม่รับประกันสต็อกหรือคุณภาพของแผง
9. บัญชีและออเดอร์ใช้ Next.js server กับ SQLite ตรวจ **2 บทบาท** (ร้านอาหาร/แผง) และเจ้าของออเดอร์ฝั่งเซิร์ฟเวอร์ เดโมยังไม่มี payment หรือ integration ร้าน/ขนส่งจริง ดู `docs/accounts.md`
10. ใช้คำศัพท์ใน `GLOSSARY.md` และ UI ภาษาไทยเป็นหลัก
11. **100% responsive ทุกหน้าและทุกสถานะ** ใช้ mobile-first รองรับตั้งแต่ 320 px ไปจนถึงจอกว้าง และซูม 200% ทั้งหน้า เริ่มตรวจที่ 320, 390, 768, 1024 และ 1440 px ฟอร์ม การ์ด รายการ และ dialog ต้องอ่านและใช้งานได้ โดยหน้าเว็บไม่เลื่อนแนวนอน ดู `docs/frontend.md`

## Workflow และตรวจงาน

- ตรวจ working tree ก่อนเริ่ม รักษางานที่ผู้อื่นแก้ไว้ และอย่าเพิ่ม scope นอกคำขอ
- ถ้าทำ ticket ให้ตรวจ blockers และ assignee ก่อนเริ่ม ปิดเมื่อผ่านเกณฑ์จริง แล้วบันทึกการตัดสินใจใน `docs/wayfinder/map.md`
- ใช้ `rg` ค้นหาเมื่อมี; ถ้าไม่มีใช้เครื่องมือที่มีแทน
- ห้ามแก้ generated `data/offers.csv` ด้วยมือ แก้ต้นทาง/สคริปต์แล้วรัน `python3 scripts/merge_data.py` ตรวจ diff และจำนวนแถว
- ใช้ npm เป็น package manager เดียว ตรวจด้วย `npm run lint`, `npm run typecheck`, `npm test` และ `npm run build` ตามขอบเขตงาน ระบุรายการที่รันไม่ได้
- ดู `docs/testing.md` สำหรับการตรวจ engine, ข้อมูล และ browser; งานเอกสารตรวจลิงก์และความสอดคล้องก็พอ
- ห้าม commit secrets, `.env`, dependencies หรือ build output; ไม่เพิ่ม backend/บริการภายนอกเพื่อแก้ปัญหาเดโมโดยไม่มีเหตุจากงาน
- ถ้าเปลี่ยนพฤติกรรม ให้อัปเดตเอกสารหัวข้อเดียวกัน ไม่คัดลอกข้อกำหนดยาวซ้ำในหลายไฟล์

## ลำดับการอ่านและความขัดแย้ง

คำขอล่าสุดของผู้ใช้เป็นหลัก ตามด้วยกฎในไฟล์นี้ เอกสาร `docs/` อธิบายรายละเอียด ส่วน tickets เก็บโจทย์และประวัติการตัดสินใจ หากพบความขัดแย้งที่ยังไม่ได้ตัดสิน ให้ระบุไว้ ห้ามเดาค่าธุรกิจเงียบ ๆ ข้อกำหนดปัจจุบันใช้ Next.js + Tailwind พร้อม server สำหรับบัญชีและออเดอร์

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
