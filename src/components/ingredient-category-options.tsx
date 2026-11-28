import { CATEGORIES, CATEGORY_LABELS } from '../lib/domain/model';

export function IngredientCategoryOptions() {
  return CATEGORIES.map((category) => <option key={category} value={category}>{CATEGORY_LABELS[category]}</option>);
}
