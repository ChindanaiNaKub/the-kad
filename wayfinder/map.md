# Wayfinder map — เดอะกาด

## Destination

ส่งชุดประกวดที่พร้อมภายใน **29 พ.ย. 2026 เวลา 13:15**: เดโมจริง 1 งาน (฿700 รวมค่าบริการ 5% / 7 วัน / 2 คน / ไม่กินถั่วลิสง), ครบ 5 โหมด, หน้าจอลูกค้า + หน้าจอร้าน, สไลด์ 8 หน้า + Safety Slide + Submission doc. Track Smart Business, Twist A, ชื่อ เดอะกาด.

แผนที่นี้รวม execution เพราะเหลือ ~21 ชั่วโมง. `task` ticket คือชิ้นงานที่ต้องส่ง ไม่ใช่แค่คำถาม.

## Notes

- กติกา: Pitch 7:00 รวม Q&A; Safety Slide 1 หน้า; ระบุ Twist ใน Submission doc; ส่ง 29 พ.ย. 13:15.
- ทีม: dev 3 คน (รวมคนพิตช์). ไม่มีคนไปตลาด. ไม่มีร้านจริง. เพื่อนร่วมทีมสวมบทเจ้าของร้าน.
- Twist A evidence: ข่าวตลาดรายสัปดาห์ พณ.จ.เชียงใหม่ ฉบับ 28 ส.ค. 2569 (transcribe แล้ว) เป็น benchmark. ราคาร้านในเดโมเป็น **ราคาจำลอง** ไม่ใช่ราคาที่เก็บจากแผง; PCO ทุกรายการมี source + date.
- ร้านที่เทียบ = **ตลาดท้องถิ่นเชียงใหม่ 3 แห่ง แบบร้านจำลอง (ใช้ชื่อตลาดจริง)**: กาดต้นพยอม (ของสด) + กาดวโรรส (ของแห้ง) + ตลาดเมืองใหม่ (5 แผงเนื้อ + 5 แผงผัก). **ไม่ใช้ Big C / Makro / Lotus.** PCO ยังเป็น benchmark ต่อรายการ. ราคาร้านสร้างจากสคริปต์ `scripts/generate_mock_market.py`.
- ตะกร้าข้ามร้านอยู่ในขอบเขต: ของสดจากต้นพยอม + ของแห้งจากวโรรส. หนึ่งตะกร้าแยกเป็นออเดอร์ต่อร้าน; ค่าบริการ 5% คิดจากยอดรวม.
- ไม่มี AI ในแอป. สร้างด้วย Claude Code. เก็บ build log เป็นหลักฐาน.
- ห้ามพูด "ปลอดภัยสำหรับผู้แพ้". เป้าโภชนาการ = พลังงาน + โปรตีน เป็นช่วง. ไม่ให้คำแนะนำทางการแพทย์.
- Track: **Smart Business**. ร้านขายวัตถุดิบเป็นผู้ใช้ธุรกิจ; ครัวเรือนเป็นแหล่งดีมานด์. เดโมเริ่มที่ร้านและจบที่ใบเตรียมของ.
- รายได้: **ลูกค้าจ่าย 5% ของค่าสินค้า** (เช่น ฿200 → ฿210), ไม่มีเพดาน. ร้านได้รับราคาฐาน; แพลตฟอร์มเก็บค่าบริการ. แสดงราคารวมทุกจุด.
- Stack: static SPA + 2 routes (ลูกค้า/ร้าน), shared state ด้วย localStorage, solver deterministic, ไม่มี backend.
- Tracker: local markdown. Ticket files อยู่ใน `wayfinder/tickets/`. `blocked-by` ใน frontmatter. Frontier = ticket ที่ `status: open` และ blockers ปิดหมด.

## Decisions so far

- [T01 — Destination, track, twist, name](tickets/T01-destination-track-twist-name.md): เดโม + สไลด์ + Safety Slide; Smart Business; Twist A; ชื่อ เดอะกาด.
- [T02 — Demo job, nutrition model, five modes](tickets/T02-demo-job-nutrition-modes.md): ฿700/7 วัน/2 คน/ไม่กินถั่วลิสง; พลังงาน + โปรตีนเป็นช่วง; 5 โหมดบน engine เดียว.
- [T03 — Basket rules](tickets/T03-basket-rules.md): ราคาต่อ 100 ก. ที่กินได้; ปัดเป็นแพ็กและบอกส่วนเกิน; เพดานหมวดต่อวัน; diversity; exclusions.
- [T04 — Shops, fees, order handoff](tickets/T04-shops-fees-handoff.md): ตลาดท้องถิ่น 3 แห่งแบบร้านจำลอง; 10 แผงในเมืองใหม่; ราคาจำลอง; ตะกร้าข้ามร้าน; ค่าส่งตามช่วง; order inbox; ไม่ใช้ LINE.
- [T05 — AI and safety posture](tickets/T05-ai-safety-posture.md): ไม่มี AI runtime; Claude Code สร้าง; Safety Slide 4 คำถาม; allergy disclaimer.
- [T06 — Impact metric and pitch plan](tickets/T06-impact-pitch-plan.md): วัดเวลาร้านและความครบของตะกร้า; **ไม่เคลม % ประหยัดจากข้อมูล mock**; user test 3 คน; พิตช์ 7:00; ซ้อม 2 รอบ.
- [T07 — PCO price transcription](tickets/T07-pco-transcription.md): 40 รายการจากภาพ 28 ส.ค. 2569, แปลงเป็น CSV พร้อม source/date.
- [T08 — Price and nutrition dataset](tickets/T08-price-and-nutrition-dataset.md): 42 วัตถุดิบ + nutrition valid. ข้อมูลเชนถูกย้ายไป `data/legacy/`; **Superseded** โดย T14.
- [T09 — Solver and five modes](tickets/T09-solver-five-modes.md): engine เดียวแบบ beam search, 40–80 ms; 5 โหมด + 15 tests; cross-shop; ตัวเลข demo ใหม่บนข้อมูล mock.
- [T14 — Local-market vendors and re-based demo](tickets/T14-local-market-vendors.md): 83 ข้อเสนอจำลอง 3 ตลาด (รวม 10 แผงในเมืองใหม่); 42 วัตถุดิบ; demo ฿700 ผ่าน; T09/T12 ใช้ตัวเลขชุดนี้.

## Not yet specified

- วิธีแสดงป้าย "ร้านจำลอง / ราคาจำลอง" ใน UI ทุกจุดที่แสดงชื่อร้านหรือราคา.
- วิธีแสดง benchmark PCO 28 ส.ค. 2569 คู่กับราคาจำลอง โดยไม่ทำให้ดูเป็นราคาปัจจุบัน.
- ชุด 6-8 รายการที่จะโชว์ส่วนเกินจากหน่วยซื้อ โดยไม่ดูตะกร้าโล่ง.
- วิธีแยกใบเตรียมของเป็น 2 ใบ (ต้นพยอม/วโรรส) ในหน้าจอร้าน.
- 3 user test วัดอะไร: เวลาถึงตะกร้า, ความเข้าใจช่วงโภชนาการ, หรือ willingness to pay.

## Out of scope

- Twist B, LINE Mini App, chatbot — ใช้แพลตฟอร์มของเราเอง.
- Twist C (ค่าบริการ ≤฿100/เดือน) — ไม่เคลม; โมเดลคือ 5% ไม่มีเพดาน.
- ร้านจริง, การชำระเงิน, integration ขนส่งจริง ในเดโม.
- เป้าโภชนาการเฉพาะโรค, micronutrients, การรับประกันปลอดสารก่อภูมิแพ้.
- ฟีเจอร์พ่อค้าแม่ค้า/ราคาส่ง/เวลารับของ, เมนู, integration ร้านค้าปลีกเชน (Big C/Makro/Lotus), ลดของเหลือ — roadmap slide เท่านั้น.
- การเคลมตัวเลขประหยัดเป็นเปอร์เซ็นต์จากข้อมูล mock — ห้ามใช้ในพิตช์.
- Refresh ราคาอัตโนมัติรายสัปดาห์ — หลังงาน.
- Mobile app store build.
