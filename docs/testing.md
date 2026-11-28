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

`npm test` ใช้ Node.js 22.18 ขึ้นไป และเตรียม JSON จาก `offers.csv` ด้วย Python 3 ก่อนรันทดสอบ ส่วน lint, typecheck และ build ต้องติดตั้ง dependencies สำเร็จก่อน

## สถานะการตรวจแอปเดโม

- `npm test` ผ่าน 11 กรณี ครอบคลุมทั้ง 5 โหมด การคิดเงิน การกรอง และการบันทึกสถานะออเดอร์ด้วย storage จำลอง
- ยังตรวจ Next.js build, lint, viewport จริง และสองแท็บจริงไม่ได้ เพราะ environment นี้ resolve npm registry ไม่สำเร็จและไม่มี Next.js/Tailwind ใน cache จึงยังสร้าง `package-lock.json` จากการติดตั้งไม่ได้
- TypeScript ตรวจเบื้องต้นผ่านด้วย TypeScript 5.9.3 และ React types ใน cache โดยใช้ Next.js declarations ชั่วคราว การตรวจนี้ใช้แทน typecheck จาก dependencies จริงไม่ได้

## เมื่อเปลี่ยนข้อมูลหรือสคริปต์

- ตรวจ headers, numeric ranges, units, item mappings, source/date, จำนวนแถวแยก shop/orderable และรายการที่ถูกข้าม
- regeneration จาก input เดิมต้องได้ output เดิม ห้ามให้ benchmark กลายเป็น orderable
- ถ้าแตะ pipeline เพิ่ม meaningful tests สำหรับราคาหาย น้ำหนักผิด yield ผิด หน่วย egg/fruit และการแยกปลาดิบ/สุก ไม่ทดสอบเพียงว่าฟังก์ชันถูกเรียก

## เมื่อ implement solver และ pricing

| กรณี | หลักฐานที่ต้องตรวจ |
|---|---|
| ทั้ง 5 โหมด | ผล deterministic; ผ่าน constraints หรือแจ้งเหตุที่ทำไม่ได้ |
| งบขอบเขต | fee 5%, ค่าส่ง และการปัดสตางค์ไม่ทำให้ผลที่ติดป้ายผ่านเกินงบ |
| แพ็ก/loose | ปัดแพ็กขึ้นถูก; loose ไม่ถูกบังคับซื้อแพ็ก; ไม่คูณ pack_count ซ้ำ |
| Surplus/yield | ปริมาณซื้อกับกินแยกกัน ใช้ edible portion ถูกและไม่เพิ่ม nutrition จาก fee |
| Exclusions | วัตถุดิบและอนุพันธ์ที่กำหนดไม่หลุดกลับมา |
| Empty/incomplete | ไม่มีข้อเสนอ ร้านของไม่ครบ หรือ input ผิดไม่ crash/ไม่แต่งผล |
| Caps/diversity | daily caps, อย่างน้อย 5 ชนิด/3 หมวด, diversity ≥8 และ share ≤40% |
| เดโม ฿700 | 7 วัน 2 คนไม่กินถั่ว แสดง nutrition gap ตามจริง; เปลี่ยนงบแล้วผลเปลี่ยนตามสูตร |
| Performance | วัด engine กับ 30 วัตถุดิบเทียบเป้า <200ms และระบุเครื่อง/วิธีวัด |

ไม่จำเป็นต้องมีตะกร้าที่ผ่านโภชนาการทุกโหมดเมื่อโจทย์ infeasible แม้ ticket จะขอคืนตะกร้า ต้องรักษาความจริงของข้อจำกัดก่อน

## เมื่อมี UI และ order flow

- ตรวจทั้งสอง route ที่ 320, 390, 768, 1024, 1440 px และซูม 200% ให้ฟอร์ม ผลลัพธ์ รายการ และ dialog ใช้งานได้โดยหน้าไม่ล้นแนวนอน ตรวจ keyboard, labels, focus, source/date และราคา benchmark
- ตรวจไม่มี style prop/style attribute หรือการเขียน inline style ผ่าน DOM ใน source ที่เพิ่ม รวม dependencies ที่ส่ง style ออกมา
- ส่งออเดอร์ → แท็บร้านเห็น → รับ → แท็บครัวเรือนอัปเดต ตรวจทั้งแท็บต้นทางและแท็บอื่น
- reload, storage เสีย/ปิด, double submit และเปลี่ยนตะกร้าหลังส่ง ไม่ทำให้ออเดอร์เก่าผิด
- build ให้ผ่านโหมด deploy ที่เลือก และตรวจ browser console/hydration หลังสร้างแอปจริง

งานเอกสารตรวจ relative links, ความตรงกับ source และ `git diff --check` ก็เพียงพอ ไม่ต้องเพิ่ม test runner เพื่อทดสอบ Markdown สรุปสิ่งที่แก้ สิ่งที่ตรวจ และข้อจำกัดที่ยังเหลือก่อนส่งมอบ
