# Source audit

## สถานะก่อนเริ่มสร้างแอป ณ 28 พ.ย. 2026

| ตำแหน่ง | ผลการตรวจ |
|---|---|
| `scripts/merge_data.py` | source ที่รันได้เพียงสคริปต์เดียว ใช้ Python stdlib อ่าน 3 CSV แล้วเขียน `offers.csv` |
| `data/nutrition.csv` | 42 แถว: INMU 37, USDA 5 |
| `data/retail-offers.csv` | 60 แถว: Big C 30, Makro 30 รวมแถวราคาว่าง |
| `data/pco-2026-08-28.csv` | 40 แถว benchmark ระดับจังหวัด |
| `data/offers.csv` | 80 แถว, 42 item IDs: Big C สั่งได้ 26, Makro สั่งได้ 29, benchmark 25 |
| `data/*-sources.md`, `research/` | ที่มา วิธีแปลงหน่วย และข้อจำกัดที่บันทึกไว้ ไม่ได้ตรวจเว็บใหม่ในการ audit นี้ |
| `wayfinder/` | map และ 13 tickets: T01–T08 closed, T09–T13 open |
| `assets/`, `data/raw/` | ภาพ/PDF หลักฐานและ SVG; ไม่ใช่ application source |
| root | README, glossary, gitignore; ไม่มี package.json, lockfile, Next config, app routes, tests หรือ CI |

ตรวจ regeneration ใน directory ชั่วคราวด้วย input CSV เดิมแล้ว ได้ `offers.csv` ตรงไฟล์ใน repository ทุก byte และทุกแถว output มีราคา/source URL/date การตรวจนี้ยืนยันความทำซ้ำได้ ไม่ยืนยันว่าราคาปัจจุบันหรือการ mapping ถูกต้องทุกกรณี

## ข้อค้นพบที่ต้องรักษาในงานต่อ

- Script ข้ามรายการที่ไม่รู้จัก/ไม่มี nutrition/ราคาไม่เป็นตัวเลข/น้ำหนักว่างแบบเงียบ และตัดปลาทูนึ่งของ Big C ออกจากวัตถุดิบดิบ ควรมีรายงานเหตุผลที่ข้ามเมื่อพัฒนา pipeline ต่อ
- `sold_as` อนุมานจากข้อความ `sold by weight` หรือ `1 kg basis` ใน note ไม่ใช่ field ต้นทางที่ยืนยันรูปแบบขายโดยตรง
- `num()` คืน `None` เมื่อ parse ไม่ได้; yield ที่ว่างหรือ 0 จะ fallback เป็น 100 และ min/max ของ PCO ที่ว่างอาจทำให้ format ล้ม ยังไม่มี validation ที่ครอบคลุม
- จำนวนกรัมถูก format เป็นจำนวนเต็ม แต่ `piece_g` ไข่เป็ดเป็น 62.5 กรัม ขณะที่ PCO ใช้ 50 กรัมต่อ egg ทุกชนิด ต้องทบทวนก่อนคิดปริมาณจริง
- น้ำมันสมมติ 1 mL = 1 g; edible yield หลายรายการเป็นค่าประมาณ ไข่เป็ดใช้ 100% ตาม convention ของ dataset ไม่ใช่ค่าที่วัดจริง
- output ไม่เก็บ nutrition source URL หรือ `yield estimated` ทั้งหมดจาก nutrition note ต้อง join กลับด้วย mapping เพื่อแสดง provenance เต็ม ห้ามถือ `source_url` ใน offers ว่าเป็น nutrition source
- Script เปิดไฟล์โดยไม่ระบุ encoding และยังไม่มี automated tests; ควรระบุ UTF-8 เมื่อแก้ pipeline โดยเฉพาะข้าม OS

## ข้อความเก่าหรือประเด็นที่ยังไม่จบ

| ประเด็น | แนวทางสำหรับงานต่อ |
|---|---|
| แผนเดิมระบุ static SPA | ผู้ใช้กำหนด Next.js + Tailwind; ใช้ Next.js แบบไม่มี backend ตาม `architecture.md` |
| README ระบุ USDA 3 รายการ | CSV และ nutrition-sources ระบุ 5; ใช้ข้อมูลจริงและแสดงที่มา |
| เอกสารเก่าระบุ Makro/Lotus | dataset ปัจจุบันคือ Big C Online และ Makro เท่านั้น |
| T08 เรียกตะกร้า ~฿690 ว่า reachable | ถ้าเป็นราคาฐาน รวม 5% = ฿724.50 ยังไม่รวมส่ง จึงไม่ผ่านงบ ฿700 |
| ไม่มีสูตรระยะห่างเป้าของ budget-first | ต้องกำหนด normalization/tie-break และบันทึกก่อนอ้างผล optimum |
| category `seasoning` ไม่มี daily cap ใน T03 | ต้องตัดสินขอบเขตก่อนให้ solver เติมเอง ไม่ใช้เกลือ/น้ำตาล/ซอสเป็นทางลัด |
| T08 เคยขอ `data/SOURCES.md` | ไฟล์จริงแยก `retail-sources.md` และ `nutrition-sources.md`; ลิงก์ไฟล์จริง |

สำหรับแอปที่เพิ่มหลังการ audit ดู [architecture](architecture.md) และ [testing](testing.md)
