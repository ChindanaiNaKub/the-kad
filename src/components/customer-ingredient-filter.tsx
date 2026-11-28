import type { DraftIngredientOption } from '../lib/domain/model';
import { CATEGORY_LABELS } from '../lib/domain/model';
import { IngredientCategoryOptions } from './ingredient-category-options';

export function CustomerIngredientFilter({ value, onChange, includeUncategorized }: {
  value: string; onChange: (value: string) => void; includeUncategorized: boolean;
}) {
  return (
    <label className="mt-2 block text-sm font-semibold">
      ประเภทวัตถุดิบ
      <select className="field mt-1" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="all">ทุกประเภท</option>
        <IngredientCategoryOptions />
        {(includeUncategorized || value === 'uncategorized') && <option value="uncategorized">ยังไม่ระบุประเภท</option>}
      </select>
    </label>
  );
}

export function UnpricedIngredientOptions({ drafts }: { drafts: DraftIngredientOption[] }) {
  return drafts.map(({ id, name, category, seller }) => (
    <div key={id} className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-canvas p-2 text-sm text-muted">
      <input type="checkbox" disabled aria-label={`${name} ยังไม่เปิดให้สั่ง`} className="size-4 shrink-0" />
      <div className="min-w-0 wrap-anywhere">
        <p>{name} · {category ? CATEGORY_LABELS[category] : 'ยังไม่ระบุประเภท'}</p>
        <p className="text-xs">{seller} · ยังไม่เปิดให้สั่ง</p>
      </div>
    </div>
  ));
}
