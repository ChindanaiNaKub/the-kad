# เอกสารโปรเจค Kaad

Kaad ช่วยร้านอาหารติ๊กวัตถุดิบที่ตลาด เลือกแผง และได้ใบหยิบแยกแผง เอกสารชุดนี้อธิบายแอปเดโมใน `src/` ส่วน [Source audit](source-audit.md) บันทึกสถานะก่อนเริ่มสร้างแอป ณ 28 พ.ย. 2026

| หัวข้อ | อ่านเมื่อ |
|---|---|
| [Business Flow](business-flow.md) | ดูขั้นตอนบริการตั้งแต่ร้านอาหารส่งรายการจนถึงรับที่ตลาดหรือจัดส่ง |
| [Product and scope](product.md) | ทำความเข้าใจผู้ใช้ สองท่า และขอบเขตเดโม |
| [Architecture](architecture.md) | เริ่มหรือเปลี่ยนโครงสร้าง Next.js |
| [Frontend](frontend.md) | ชื่อ Kaad, หัวเว็บ, สี, Tailwind และกฎห้าม inline CSS |
| [Data pipeline](data-pipeline.md) | เปลี่ยน CSV, schema, mapping หรือ provenance |
| [Market pick solver](basket-solver.md) | คำนวณการเลือกแผงและใบหยิบ |
| [Pricing](pricing.md) | ค่าบริการ การปัดหน่วย และการเทียบท่า |
| [บัญชีและสิทธิ์](accounts.md) | สมัครสมาชิก เข้าสู่ระบบ และ 2 บทบาท |
| [Orders and state](orders-and-state.md) | ใบหยิบและสถานะฝั่งเซิร์ฟเวอร์ |
| [Testing](testing.md) | ตรวจข้อมูล engine UI และการส่งมอบ |

กฎ agent อยู่ที่ [AGENTS.md](../AGENTS.md) และ [CLAUDE.md](../CLAUDE.md) คำศัพท์อยู่ที่ [GLOSSARY.md](../GLOSSARY.md) สถานะงานติดตามที่ [wayfinder/map.md](wayfinder/map.md)
