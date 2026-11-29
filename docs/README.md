# เอกสารโปรเจค Kaad

Kaad วางแผนให้ร้านอาหารส่งตะกร้า แล้ว Kaad จัดซื้อและรวมของจากตลาด เอกสารชุดนี้แยกวิสัยทัศน์ธุรกิจออกจากแอปเดโมใน `src/` ส่วน [Source audit](source-audit.md) บันทึกสถานะก่อนเริ่มสร้างแอป ณ 28 พ.ย. 2026

| หัวข้อ | อ่านเมื่อ |
|---|---|
| [Core business brief](KAAD_BRIEF_CORE_1.md) | ทำความเข้าใจบริการจัดซื้อและสมมติฐานนำร่อง |
| [Product and scope](product.md) | แยกวิสัยทัศน์ธุรกิจจากขอบเขตแอปเดโม |
| [Architecture](architecture.md) | เริ่มหรือเปลี่ยนโครงสร้าง Next.js |
| [Frontend](frontend.md) | ชื่อ Kaad, หัวเว็บ, สี, Tailwind และกฎห้าม inline CSS |
| [Data pipeline](data-pipeline.md) | เปลี่ยน CSV, schema, mapping หรือ provenance |
| [Market pick solver](basket-solver.md) | คำนวณการเลือกแผงและใบหยิบ |
| [Pricing](pricing.md) | ค่าบริการเดโม สมมติฐานนำร่อง และการปัดหน่วย |
| [บัญชีและสิทธิ์](accounts.md) | สมัครสมาชิก เข้าสู่ระบบ และ 2 บทบาท |
| [Orders and state](orders-and-state.md) | ใบหยิบและสถานะฝั่งเซิร์ฟเวอร์ |
| [Testing](testing.md) | ตรวจข้อมูล engine UI และการส่งมอบ |

กฎ agent อยู่ที่ [AGENTS.md](../AGENTS.md) และ [CLAUDE.md](../CLAUDE.md) คำศัพท์อยู่ที่ [GLOSSARY.md](../GLOSSARY.md) สถานะงานติดตามที่ [wayfinder/map.md](wayfinder/map.md)
