# Frontend and styling

## กฎห้าม inline CSS

ใช้ **Tailwind CSS ผ่าน `className` เป็นหลัก** ห้าม JSX `style={...}`, HTML `style="..."`, CSS variables ผ่าน style prop, `element.style`, `cssText` หรือ `setAttribute('style', ...)` รวมถึงการแทรก `<style>`/`styled-jsx` ภายใน component เพื่อหลบกฎ

ถ้าต้องมี custom CSS จริง ให้ใช้ `globals.css` หรือ CSS Module ที่มีชื่อชัด เช่น font declarations, print layout และ theme tokens ห้ามเอา stylesheet มาแทน utilities ทั้งแอปโดยไม่มีเหตุจำเป็น

```tsx
const toneClasses = {
  ready: 'bg-emerald-50 text-emerald-900',
  shortfall: 'bg-amber-50 text-amber-950',
} as const;

export function BasketStatus({ ready }: { ready: boolean }) {
  return (
    <p className={`rounded-lg px-3 py-2 ${toneClasses[ready ? 'ready' : 'shortfall']}`}>
      {ready ? 'อยู่ในช่วงเป้าหมาย' : 'ยังไม่ถึงช่วงเป้าหมาย'}
    </p>
  );
}
```

- เขียนชื่อ Tailwind classes เต็มให้ระบบตรวจพบ ห้ามประกอบ `bg-${color}-500` แบบ runtime
- ค่าที่เปลี่ยนต่อเนื่อง เช่น nutrition bar ใช้ `<progress value={...} max={...}>` หรือ `<meter>` พร้อมค่าตัวเลขที่อ่านได้ แทน dynamic inline width
- ตรวจ third-party component ก่อนใช้ ถ้าพึ่ง style prop เพื่อ layout ให้เลือกวิธีที่ตรงกฎแทน อย่าเพิ่มข้อยกเว้นเอง

## หน้าจอครัวเรือน

ฟอร์มงบ/วัน/คน/อาหารที่ไม่รับ → 5 mode chips → ผลลัพธ์ → เทียบร้าน → ยืนยันส่ง แสดงแพ็ก ส่วนเกิน ช่วงพลังงาน/โปรตีน เหตุผลที่เลือก source/date และยอดรวมค่าบริการ/ค่าส่ง

ต้องมีสถานะงบไม่พอ ไม่มีผล ข้อมูลไม่ครบ และกำลังคำนวณ ห้ามแสดงว่าผ่านเป้าเพียงเพราะมีตะกร้าคืนมา แยก benchmark ตลาดวันที่ 28 ส.ค. 2569 ออกจากข้อเสนอที่สั่งได้อย่างชัดเจน

## หน้าจอร้านและ accessibility

- Inbox, รายละเอียด, ใบเตรียมของ, รับออเดอร์ และยอดร้านได้รับเป็น flow หลัก
- รองรับจอ 390px โดยไม่เกิด horizontal overflow ใช้ semantic form/table/button, labels, focus states และ keyboard navigation
- สื่อสารสถานะด้วยข้อความร่วมกับสี แสดงข้อจำกัดสารก่อภูมิแพ้ใกล้การตัดสินใจ
- ใช้ `Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' })` สำหรับแสดงราคา เก็บตัวเลขสำหรับคำนวณแยกจาก formatted text
- วันที่แสดงอ่านได้ชัด ใช้เวลา Asia/Bangkok สำหรับเวลาเหตุการณ์ของเดโม และไม่สลับ พ.ศ./ค.ศ. จนคลาดเคลื่อน
