# Orders and browser state

ยังไม่มี implementation ข้อกำหนดอิง T05/T11 ใช้สอง route ในแอปเดียวและ browser origin เดียว ไม่มี backend

## Flow

1. ครัวเรือนได้ตะกร้าของร้านเดียว เลือกรับเอง/ส่ง ตรวจรายการและยอดรวม
2. แสดงหน้าจอยืนยันก่อนส่ง ไม่ส่งออเดอร์อัตโนมัติเมื่อเปลี่ยนโหมด
3. เมื่อยืนยัน สร้าง order snapshot พร้อม ID, shop, items, grams, packs, prep notes, monetary breakdown, วิธีรับของ และเวลา
4. หน้าร้านเห็นใน inbox เปิดใบเตรียมของแล้วกดรับ
5. หน้าครัวเรือนเห็นสถานะร้านรับออเดอร์แล้ว

สถานะขั้นต่ำเสนอ: submitted → accepted ตะกร้าที่ยังแก้ไม่ใช่ออเดอร์ อย่าให้การแก้ตะกร้าหรือคำนวณใหม่เปลี่ยน order snapshot ที่ส่งแล้ว ป้องกัน double submit/รับซ้ำด้วย ID และการอัปเดตแบบ idempotent

## localStorage adapter

- ใช้ storage key namespace ของโปรเจคและ schema version ตรวจ JSON/schema ตอนอ่าน พร้อม fallback เมื่อข้อมูลเสีย/quota เต็ม/storage ถูกปิด
- อ่าน/เขียนหลัง client mount เท่านั้น กัน hydration mismatch
- `storage` event แจ้งแท็บอื่นที่ใช้ origin เดียวกัน ไม่แจ้งแท็บที่เขียน ต้องอัปเดต local state ของแท็บต้นทางเองด้วย
- subscribe/unsubscribe ให้ครบ อย่าลงทะเบียน event listeners ซ้ำเมื่อ render
- ข้อมูลอยู่ใน browser/profile เดียว ไม่ sync ข้ามเครื่อง localStorage ไม่มีธุรกรรมหลายแท็บ; อธิบายขอบเขตเดโม และอ่านสถานะล่าสุดก่อนบันทึก
- เก็บเฉพาะงบ วัน คน exclusions ตะกร้า และออเดอร์เดโม ไม่เพิ่มชื่อ เบอร์โทร address หรือข้อมูลจ่ายเงินเพื่อให้ flow ดูสมจริง
- ถ้ามีปุ่ม reset demo ให้ลบเฉพาะ keys ของโปรเจค ห้าม `localStorage.clear()`

## ใบเตรียมของ

แสดงวัตถุดิบ ปริมาณซื้อ กรัม/กิโล จำนวนแพ็ก หมายเหตุเตรียม รับเอง/ส่ง ยอดร้านได้รับ (ราคาฐาน) และยอดครัวเรือนจ่าย แยกค่าบริการ/ค่าส่ง ร้านเดโมไม่ใช่ Big C/Makro ที่เชื่อมระบบจริง ต้องสื่อสารว่าเป็นการจำลอง handoff
