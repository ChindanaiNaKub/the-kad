export type Category = 'carb' | 'protein' | 'veg' | 'fat' | 'seasoning';

export type Offer = {
  shop: string;
  vendor?: string;
  mock?: boolean;
  orderable: boolean;
  id: string;
  name: string;
  category: Category;
  soldAs: 'pack' | 'loose';
  /** Label of the unit the buyer asks for, e.g. กก. or ฟอง. */
  unit: string;
  /** Grams in one buyer unit. */
  unitGrams: number;
  /** How the stall actually sells it, e.g. แผง 10 ฟอง. */
  soldUnit: string;
  photo: string;
  packGrams: number;
  packCount: number;
  packPrice: number;
  unitPrice: number;
  energy: number;
  protein: number;
  yieldRatio: number;
  allergens: string[];
  source: string;
  date: string;
  time: string;
  note: string;
};

export type SellerOption = { id: string; name: string; catalog: string };

export type Totals = { goods: number; service: number; total: number };
