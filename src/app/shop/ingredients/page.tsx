import type { Metadata } from 'next';
import { SellerIngredientForm } from '../../../components/seller-ingredient-form';
import { SellerIngredientRow } from '../../../components/seller-ingredient-row';
import { Shell } from '../../../components/shell';
import { listSellerIngredients } from '../../../lib/server/seller-ingredients';
import { requireRole } from '../../../lib/server/session';

export const metadata: Metadata = { title: 'การจัดการวัตถุดิบ' };

export default async function SellerIngredientsPage() {
  const account = await requireRole('seller');
  const ingredients = listSellerIngredients(account);

  return (
    <Shell active="shop-ingredients" account={account}>
      <section className="panel space-y-4" aria-labelledby="seller-ingredients-title">
        <div>
          <h1 id="seller-ingredients-title" className="text-2xl font-bold text-pine sm:text-3xl">การจัดการวัตถุดิบ</h1>
          <p className="mt-1 text-sm text-muted">เพิ่มวัตถุดิบและจัดการสถานะจำหน่ายของร้าน</p>
        </div>
        <SellerIngredientForm />
        {ingredients.length > 0 ? <ul className="divide-y divide-line rounded-xl border border-line px-3">
          {ingredients.map((ingredient) => <SellerIngredientRow key={ingredient.key} ingredient={ingredient} />)}
        </ul> : <p className="text-sm text-muted">ยังไม่มีวัตถุดิบในรายการของร้าน</p>}
      </section>
    </Shell>
  );
}
