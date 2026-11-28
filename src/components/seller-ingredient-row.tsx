'use client';

import { useActionState } from 'react';
import { updateSellerIngredient, updateSellerIngredientPrice } from '../lib/server/seller-actions';
import type { SellerIngredient } from '../lib/server/seller-ingredients';
import { CATEGORY_LABELS } from '../lib/domain/model';
import { money, number } from './format';

export function SellerIngredientRow({ ingredient }: { ingredient: SellerIngredient }) {
  const [feedback, action, pending] = useActionState(updateSellerIngredient, null);
  const [priceFeedback, priceAction, pricePending] = useActionState(updateSellerIngredientPrice, null);
  const available = ingredient.status === 'available';
  return (
    <li className="py-3">
      <form action={action} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <input type="hidden" name="key" value={ingredient.key} />
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold text-pine">{ingredient.name}</p>
          <p className="text-xs text-muted">
            {ingredient.category ? CATEGORY_LABELS[ingredient.category] : 'ยังไม่ระบุประเภท'}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button type="submit" role="switch" aria-checked={available} aria-label={`สถานะจำหน่าย ${ingredient.name}`}
            name="status" value={available ? 'out-of-stock' : 'available'} disabled={pending}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-medium text-pine hover:bg-canvas disabled:opacity-50">
            <span aria-hidden="true" className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 ${available ? 'justify-end bg-forest' : 'justify-start bg-muted'}`}>
              <span className="size-4 rounded-full bg-white" />
            </span>
            {available ? 'มีจำหน่าย' : 'หมดสต็อก'}
          </button>
          <button type="submit" name="status" value="deleted" disabled={pending} aria-label={`ลบ ${ingredient.name}`}
            onClick={(event) => {
              if (!window.confirm(`ลบ “${ingredient.name}” จากรายการของร้านหรือไม่?`)) event.preventDefault();
            }}
            className="min-h-11 rounded-xl px-3 text-sm font-semibold text-tomato hover:bg-tomato-soft disabled:opacity-50">ลบ</button>
        </div>
      </form>
      {ingredient.price !== null && (
        <details className="mt-2 border-t border-line pt-1">
          <summary className="disclosure flex flex-wrap items-center gap-2">
            แก้ราคาต่อหน่วยซื้อ · {money(ingredient.price)}
            {ingredient.unitGrams !== null && <span className="text-muted">/ {ingredient.soldAs === 'pack' ? 'แพ็ก ' : ''}{number(ingredient.unitGrams)} กรัม</span>}
          </summary>
          <form action={priceAction} className="grid gap-2 pb-2 sm:grid-cols-[minmax(0,16rem)_auto] sm:items-end sm:justify-start">
            <input type="hidden" name="key" value={ingredient.key} />
            <label className="block min-w-0 text-sm font-semibold">
              ราคาต่อหน่วยซื้อ (บาท)
              <input key={ingredient.price} name="price" type="number" inputMode="decimal" min="0.01" max="1000000"
                step="0.01" defaultValue={(ingredient.price / 100).toFixed(2)} required className="field mt-1" />
            </label>
            <button type="submit" disabled={pricePending} className="button-secondary">{pricePending ? 'กำลังบันทึก…' : 'บันทึกราคา'}</button>
            {priceFeedback && <p role={priceFeedback.ok ? 'status' : 'alert'} className={`text-sm sm:col-span-2 ${priceFeedback.ok ? 'text-forest' : 'text-tomato'}`}>
              {priceFeedback.message}
            </p>}
          </form>
        </details>
      )}
      {feedback && <p role={feedback.ok ? 'status' : 'alert'} className={feedback.ok ? 'text-sm text-forest' : 'text-sm text-tomato'}>
        {feedback.message}
      </p>}
    </li>
  );
}
