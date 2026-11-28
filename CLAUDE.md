# Claude Code — The Kad

อ่านและปฏิบัติตามกฎกลางของ repository:

@AGENTS.md

เริ่มจาก `docs/README.md` แล้วอ่านเอกสารหัวข้อที่กำลังแก้และ ticket ที่เกี่ยวข้อง ไม่ต้องโหลดเอกสารทุกหัวข้อเมื่อทำงานเล็ก

ข้อกำหนดที่ต้องรักษาเสมอ:

- **Next.js + TypeScript + Tailwind CSS** เป็น stack หลักของแอป ยังไม่มีแอปใน snapshot ที่ตรวจวันที่ 28 พ.ย. 2026
- **ห้าม inline CSS** รวม `style` prop, HTML style attribute และการเขียน `element.style` ใช้ Tailwind classes หรือ stylesheet ตาม `docs/frontend.md`
- ใช้ skills ที่เกี่ยวข้องได้ตามความจำเป็น และตรวจผลให้ตรงกฎโปรเจค
- ไม่มี AI runtime/backend ในเดโม; ห้ามอ้างว่า prototype ต่อกับร้านหรือขนส่งจริง
- ราคา/โภชนาการ/ค่าบริการ/ค่าส่งต้องคำนวณตาม `docs/basket-solver.md` และ `docs/pricing.md` ห้ามแต่งผลสำเร็จเพื่อให้เดโมผ่าน

ให้ `AGENTS.md` เป็นกฎกลาง และเก็บรายละเอียดเฉพาะทางใน `docs/` เพื่อลดข้อกำหนดที่คลาดเคลื่อนกัน
