# Wayfinder map — Kaad (เดอะกาด)

## Destination

ส่งชุดประกวดที่พร้อมภายใน **29 พ.ย. 2026 เวลา 13:15**: เดโมจริง 1 งาน สำหรับ **ร้านอาหาร** ที่ซื้อของในตลาดสด, ติ๊กวัตถุดิบและใส่ปริมาณเอง, สลับท่า **ถูกสุด / แวะน้อยสุด**, ได้ **ใบหยิบแยกแผง**, หน้าจอแผงรับใบหยิบ, สไลด์ 8 หน้า + Safety Slide + Submission doc. Track Smart Business, Twist A.

## Notes

- กติกา: Pitch 7:00 รวม Q&A; Safety Slide 1 หน้า; ระบุ Twist ใน Submission doc; ส่ง 29 พ.ย. 13:15.
- ทีม: dev 3 คน (รวมคนพิตช์). ไม่มีคนไปตลาด. ไม่มีร้านจริง. เพื่อนร่วมทีมสวมบทเจ้าของแผง.
- รูปแบบข้อมูล: **ตลาดจำลอง 1 ตลาด 10 แผง วัตถุดิบหลัก 15 ชนิด** ซ้ำหลายแผงเพื่อเทียบราคา. ทุกแถวมีชื่อตลาด ชื่อแผง ภาพตลาดประกอบ วันที่ หน่วย และราคา.
- ราคาและรูปป้ายทั้งหมดเป็น **ราคาจำลอง** จาก `scripts/generate_mock_market.py`; PCO 11 แถวเป็นราคาอ้างอิง `orderable=false`. **ไม่ใช้ Big C / Makro / Lotus.**
- ใบหยิบหนึ่งใบต่อแผง; ระบบสร้างออเดอร์แยกต่อแผง; ค่าบริการ 5% คิดครั้งเดียวจากยอดรวม; ไม่มีค่าส่ง.
- ไม่มี AI ในแอป. ตัวเลือกแผงเป็นการคำนวณปกติ. เก็บ build log ของเครื่องมือที่ใช้สร้างแอป.
- Track: **Smart Business**. ร้านอาหารเป็นผู้ใช้. ครัวเรือนอยู่ใน Future.
- ปรับการเผยแพร่: ใช้ Vinext, Cloudflare Workers และ D1 แทน Node server กับ SQLite ในเครื่อง; ย้ายบัญชีแต่ยังไม่ย้ายออเดอร์เดิม
- Safety Slide เปลี่ยนคำว่า "AI" เป็น "ระบบของเรา" และอธิบายข้อมูลจำลอง.
- Stack: Next.js App Router + Tailwind + Node server + SQLite. Engine deterministic.
- Tracker: local markdown. Ticket files อยู่ใน `docs/wayfinder/tickets/`.

## Decisions so far

- [Core 1 — Market stall shift](../KAAD_BRIEF_CORE_1.md): เปลี่ยนจากครัวเรือน/โภชนาการ/5 โหมด เป็นร้านอาหาร/ติ๊กของ/สองท่า/ใบหยิบแยกแผง; ตลาดเดียว 10 แผง; ข้อมูลจำลอง; ไม่มี AI. แทน T02, T03, T09, T10 และ T14.
- [T01 — Destination, track, twist, name](tickets/T01-destination-track-twist-name.md): Smart Business; Twist A; ชื่อ Kaad.
- [T04 — Shops, fees, order handoff](tickets/T04-shops-fees-handoff.md): ใช้ต่อบางส่วน — ค่าบริการ 5%, order inbox, ไม่ใช้ LINE; ตัดค่าส่งและหลายตลาด.
- [T05 — AI and safety posture](tickets/T05-ai-safety-posture.md): ไม่มี AI runtime; Safety Slide 4 คำถาม.
- [T06 — Impact metric and pitch plan](tickets/T06-impact-pitch-plan.md): วัดเวลาร้านและจำนวนแผง; **ไม่เคลม % ประหยัดจากข้อมูล mock**; พิตช์ 7:00.
- [T07 — PCO price transcription](tickets/T07-pco-transcription.md): ราคาอ้างอิง 28 ส.ค. 2569 พร้อม source/date.

## Not yet specified

- ชื่อร้านตัวอย่างเดียวสำหรับเดโม (เช่น ร้านข้าวแกง)
- ตัวอย่างร้านข้าวแกง 10 อย่างจาก 15 ชนิด และปริมาณที่ใช้เล่าเรื่อง
- วิธีวัดเวลาเดินจริงเทียบกับใช้ Kaad
- วิธีแสดงป้าย "ราคาจำลอง" ในทุกจุดโดยไม่รบกวนการอ่าน

## Out of scope

- ครัวเรือน ตะกร้าตามงบ โภชนาการ ตัวกรองอาหาร — Future
- หลายตลาด ตะกร้าข้ามตลาด — Future
- ร้านจริง, payment, rider, LINE, การอัปเดตราคาเองของแผง — Future
- AI runtime, chatbot, ร้านค้าปลีกเชน
- การเคลมตัวเลขประหยัดหรือเวลาที่ไม่ได้วัดจริง
- Mobile app store build
