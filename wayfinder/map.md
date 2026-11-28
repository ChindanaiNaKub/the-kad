# Wayfinder map — เดอะกาด

## Destination

ส่งชุดประกวดที่พร้อมภายใน **29 พ.ย. 2026 เวลา 13:15**: เดโมจริง 1 งาน (฿700 รวมค่าบริการ 5% / 7 วัน / 2 คน / ไม่กินถั่ว), ครบ 5 โหมด, หน้าจอลูกค้า + หน้าจอร้าน, สไลด์ 8 หน้า + Safety Slide + Submission doc. Track Smart Business, Twist A, ชื่อ เดอะกาด.

แผนที่นี้รวม execution เพราะเหลือ ~21 ชั่วโมง. `task` ticket คือชิ้นงานที่ต้องส่ง ไม่ใช่แค่คำถาม.

## Notes

- กติกา: Pitch 7:00 รวม Q&A; Safety Slide 1 หน้า; ระบุ Twist ใน Submission doc; ส่ง 29 พ.ย. 13:15.
- ทีม: dev 3 คน (รวมคนพิตช์). ไม่มีคนไปตลาด. ไม่มีร้านจริง. เพื่อนร่วมทีมสวมบทเจ้าของร้าน.
- Twist A evidence: ข่าวตลาดรายสัปดาห์ พณ.จ.เชียงใหม่ ฉบับ 28 ส.ค. 2569 (transcribe แล้ว) + ราคาร้านค้าปลีกปัจจุบัน 28 พ.ย. 2569. ทุกราคาต้องมี source + date.
- ตลาด PCO เป็น **benchmark ต่อรายการ** ไม่ใช่ร้านที่สั่งได้ เพราะรายงานไม่มีของแห้ง (ข้าว/น้ำมัน/น้ำปลา). ร้านที่สั่งได้ = Big C + Makro/Lotus.
- ไม่มี AI ในแอป. สร้างด้วย Claude Code. เก็บ build log เป็นหลักฐาน.
- ห้ามพูด "ปลอดภัยสำหรับผู้แพ้". เป้าโภชนาการ = พลังงาน + โปรตีน เป็นช่วง. ไม่ให้คำแนะนำทางการแพทย์.
- Track: **Smart Business**. ร้านขายของสดเป็นผู้ใช้ธุรกิจ; ครัวเรือนเป็นแหล่งดีมานด์. เดโมเริ่มที่ร้านและจบที่ใบเตรียมของ.
- รายได้: **ลูกค้าจ่าย 5% ของค่าสินค้า** (เช่น ฿200 → ฿210), ไม่มีเพดาน. ร้านได้รับราคาฐาน; แพลตฟอร์มเก็บค่าบริการ. แสดงราคารวมทุกจุด.
- Stack: static SPA + 2 routes (ลูกค้า/ร้าน), shared state ด้วย localStorage, solver deterministic, ไม่มี backend.
- Tracker: local markdown. Ticket files อยู่ใน `wayfinder/tickets/`. `blocked-by` ใน frontmatter. Frontier = ticket ที่ `status: open` และ blockers ปิดหมด.

## Decisions so far

- [T01 — Destination, track, twist, name](tickets/T01-destination-track-twist-name.md): เดโม + สไลด์ + Safety Slide; Smart Business; Twist A; ชื่อ เดอะกาด.
- [T02 — Demo job, nutrition model, five modes](tickets/T02-demo-job-nutrition-modes.md): ฿700/7 วัน/2 คน/ไม่กินถั่ว; พลังงาน + โปรตีนเป็นช่วง; 5 โหมดบน engine เดียว.
- [T03 — Basket rules](tickets/T03-basket-rules.md): ราคาต่อ 100 ก. ที่กินได้; ปัดเป็นแพ็กและบอกส่วนเกิน; เพดานหมวดต่อวัน; diversity; exclusions.
- [T04 — Shops, fees, order handoff](tickets/T04-shops-fees-handoff.md): ตลาดอ้างอิง + 2 ร้านออนไลน์; ค่าส่งตามช่วง; order inbox ในแอป; ไม่ใช้ LINE.
- [T05 — AI and safety posture](tickets/T05-ai-safety-posture.md): ไม่มี AI runtime; Claude Code สร้าง; Safety Slide 4 คำถาม; allergy disclaimer.
- [T06 — Impact metric and pitch plan](tickets/T06-impact-pitch-plan.md): ประหยัดเทียบร้านเดียว + user test 3 คน; พิตช์ 7:00; ซ้อม 2 รอบ.
- [T07 — PCO price transcription](tickets/T07-pco-transcription.md): 40 รายการจากภาพ 28 ส.ค. 2569, แปลงเป็น CSV พร้อม source/date.
- [T08 — Price and nutrition dataset](tickets/T08-price-and-nutrition-dataset.md): 42 วัตถุดิบ, 55 ข้อเสนอที่สั่งได้ + 25 ราคาตลาด benchmark; ตะกร้า 6 รายการฐาน ~฿690 → รวม 5% เกิน ฿700 ต้องตัด ~฿25.
- [T09 — Solver and five modes](tickets/T09-solver-five-modes.md): engine เดียวแบบ beam search  deterministic, 48–84 ms; demo ฿700 ได้ตะกร้าเข้าช่วง ฿554.40 (Big C, 5 ชนิด); ครบ 5 โหมด + 12 tests.
- [T10 — Customer UI](tickets/T10-customer-ui.md): SPA vanilla TS; ฟอร์มงบ/วัน/คน/อาหารที่ไม่รับ + 5 โหมด; การ์ดวัตถุดิบพร้อมส่วนเกิน, แถบโภชนาการ, ตารางเทียบร้าน, หน้าจอยืนยันก่อนส่ง → `localStorage["the-kad:order"]`; ทดสอบบน 390px.

## Not yet specified

- 5 ซีนาริโอที่จะใช้คำนวณตัวเลข "ประหยัดกี่เปอร์เซ็นต์" — dataset พร้อมแล้ว, ยังไม่ได้เลือกร้าน/งบ.
- ชุด 6-8 รายการที่จะโชว์ pack surplus โดยไม่ดูตะกร้าโล่ง.
- 3 user test วัดอะไร: เวลาถึงตะกร้า, ความเข้าใจช่วงโภชนาการ, หรือ willingness to pay.

## Out of scope

- Twist B, LINE Mini App, chatbot — ใช้แพลตฟอร์มของเราเอง.
- Twist C (ค่าบริการ ≤฿100/เดือน) — ไม่เคลม; โมเดลคือ 5% ไม่มีเพดาน.
- ร้านจริง, การชำระเงิน, integration ขนส่งจริง ในเดโม.
- เป้าโภชนาการเฉพาะโรค, micronutrients, การรับประกันปลอดสารก่อภูมิแพ้.
- ฟีเจอร์พ่อค้าแม่ค้า/ราคาส่ง/เวลารับของ, เมนู, integration Makro/Lotus, ลดของเหลือ, ตะกร้ารวมข้ามร้าน — roadmap slide เท่านั้น. (การเทียบราคา Makro/Lotus อยู่ใน scope)
- Refresh ราคาอัตโนมัติรายสัปดาห์ — หลังงาน.
- Mobile app store build.
