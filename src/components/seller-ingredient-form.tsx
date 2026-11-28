'use client';

import { useActionState } from 'react';
import { saveSellerIngredient } from '../lib/server/seller-actions';
import { IngredientCategoryOptions } from './ingredient-category-options';
import { SELLER_FOOD_TAGS } from '../lib/domain/model';

export function SellerIngredientForm() {
  const [feedback, action, pending] = useActionState(saveSellerIngredient, null);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          ชื่อวัตถุดิบ
          <input name="name" placeholder="เช่น มะเขือเทศเชอร์รี" maxLength={80} required className="field mt-1" />
        </label>
        <label className="block text-sm font-semibold">
          ประเภทวัตถุดิบ
          <select name="category" defaultValue="" required className="field mt-1">
            <option value="" disabled>เลือกประเภท</option>
            <IngredientCategoryOptions />
          </select>
        </label>
      </div>
      <fieldset className="grid min-w-0 gap-3 sm:grid-cols-3">
        <legend className="mb-2 font-semibold text-pine">ราคาและหน่วยซื้อ</legend>
        <label className="block text-sm font-semibold">
          วิธีขาย
          <select name="soldAs" defaultValue="" required className="field mt-1">
            <option value="" disabled>เลือกวิธีขาย</option>
            <option value="loose">ขายตามน้ำหนัก</option>
            <option value="pack">ขายเป็นแพ็ก</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          น้ำหนักต่อหน่วยซื้อ (กรัม)
          <input name="grams" type="number" inputMode="numeric" min="1" max="100000" step="1" placeholder="เช่น 500" required className="field mt-1" />
        </label>
        <label className="block text-sm font-semibold">
          ราคาต่อหน่วยซื้อ (บาท)
          <input name="price" type="number" inputMode="decimal" min="0.01" max="1000000" step="0.01" placeholder="เช่น 45.00" required className="field mt-1" />
        </label>
      </fieldset>
      <fieldset className="grid min-w-0 gap-3 sm:grid-cols-3">
        <legend className="mb-2 font-semibold text-pine">ข้อมูลคำนวณตะกร้า</legend>
        <label className="block text-sm font-semibold">
          ส่วนที่กินได้ (%)
          <input name="yieldPercent" type="number" inputMode="decimal" min="1" max="100" step="0.01" required className="field mt-1" />
        </label>
        <label className="block text-sm font-semibold">
          พลังงานต่อส่วนที่กินได้ 100 กรัม (kcal)
          <input name="energy" type="number" inputMode="decimal" min="0" max="900" step="0.01" required className="field mt-1" />
        </label>
        <label className="block text-sm font-semibold">
          โปรตีนต่อส่วนที่กินได้ 100 กรัม (กรัม)
          <input name="protein" type="number" inputMode="decimal" min="0" max="100" step="0.01" required className="field mt-1" />
        </label>
      </fieldset>
      <fieldset className="min-w-0 space-y-2">
        <legend className="font-semibold text-pine">ส่วนผสมที่ใช้กรองตะกร้า</legend>
        <div className="flex flex-wrap gap-2">
          {SELLER_FOOD_TAGS.map(([value, label]) => (
            <label key={value} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border border-line px-3 text-sm">
              <input type="checkbox" name="foodTag" value={value} className="shrink-0 accent-forest" />{label}
            </label>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="foodInfoConfirmed" required className="shrink-0 accent-forest" />
          ยืนยันว่าตรวจข้อมูลโภชนาการและเลือกส่วนผสมตามข้อมูลที่มีแล้ว
        </label>
      </fieldset>
      <button type="submit" disabled={pending} className="button-primary w-full sm:w-auto">{pending ? 'กำลังเพิ่ม…' : 'เพิ่มวัตถุดิบ'}</button>
      {feedback && <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'text-sm text-forest' : 'text-sm text-tomato'}>
        {feedback.message}
      </p>}
    </form>
  );
}
