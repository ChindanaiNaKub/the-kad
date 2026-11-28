# เอกสารโปรเจค Kaad

เอกสารชุดนี้อธิบายแอปเดโมใน `src/` และงานที่เหลือใน Wayfinder ส่วน [Source audit](source-audit.md) บันทึกสถานะก่อนเริ่มสร้างแอป ณ 28 พ.ย. 2026

| หัวข้อ | อ่านเมื่อ |
|---|---|
| [Source audit](source-audit.md) | ตรวจสิ่งที่มีจริง ช่องว่าง และข้อขัดแย้ง |
| [Product and scope](product.md) | ทำความเข้าใจผู้ใช้ โหมด และขอบเขตเดโม |
| [Architecture](architecture.md) | เริ่มหรือเปลี่ยนโครงสร้าง Next.js |
| [Frontend](frontend.md) | ชื่อ Kaad, หัวเว็บ, สี, Tailwind และกฎห้าม inline CSS |
| [Data pipeline](data-pipeline.md) | เปลี่ยน CSV, schema, mapping หรือ provenance |
| [Basket solver](basket-solver.md) | คำนวณปริมาณ โภชนาการ และโหมด |
| [Pricing](pricing.md) | ค่าบริการ ค่าส่ง การปัดเศษ และเปรียบเทียบร้าน |
| [บัญชีและสิทธิ์](accounts.md) | สมัครสมาชิก เข้าสู่ระบบ และ 3 บทบาท |
| [Orders and state](orders-and-state.md) | ออเดอร์ ใบเตรียมของ และสถานะฝั่งเซิร์ฟเวอร์ |
| [Testing](testing.md) | ตรวจข้อมูล solver UI และการส่งมอบ |

กฎ agent อยู่ที่ [AGENTS.md](../AGENTS.md) และ [CLAUDE.md](../CLAUDE.md) คำศัพท์อยู่ที่ [GLOSSARY.md](../GLOSSARY.md) สถานะงานติดตามที่ [wayfinder/map.md](../wayfinder/map.md)
