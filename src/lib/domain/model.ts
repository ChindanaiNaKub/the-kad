export const MODES = [
  { id: 'budget', label: 'ตั้งงบก่อน', description: 'ใกล้เป้าที่สุดในงบ' },
  { id: 'target', label: 'ตั้งเป้าก่อน', description: 'หาเป้าที่จ่ายน้อยสุด' },
  { id: 'protein', label: 'โปรตีนต่อบาท', description: 'เพิ่มโปรตีนในงบ' },
  { id: 'variety', label: 'หลากหลาย', description: 'เพิ่มชนิดวัตถุดิบ' },
  { id: 'manual', label: 'เลือกเอง', description: 'จัดตะกร้าแล้วเทียบร้าน' },
] as const;

export const EXCLUSIONS = [
  { id: 'beans', label: 'ถั่วและผลิตภัณฑ์จากถั่ว' },
  { id: 'egg', label: 'ไข่' },
  { id: 'fish', label: 'ปลา' },
  { id: 'gluten', label: 'กลูเตน' },
  { id: 'pork', label: 'งดหมูและผลิตภัณฑ์จากหมู' },
  { id: 'beef', label: 'งดเนื้อวัวและผลิตภัณฑ์จากวัว' },
] as const;

export const CATEGORIES = ['carb', 'protein', 'veg', 'fat', 'seasoning'] as const;
export const CATEGORY_LABELS = {
  carb: 'ข้าวและแป้ง', protein: 'โปรตีน', veg: 'ผัก', fat: 'ไขมัน', seasoning: 'เครื่องปรุง',
};

export type Category = typeof CATEGORIES[number];
export type DraftIngredientOption = { id: number; name: string; category: Category | null; seller: string };
export const SELLER_FOOD_TAGS = [
  ['beans', 'ถั่วหรือผลิตภัณฑ์จากถั่ว'], ['egg', 'ไข่'], ['fish', 'ปลา'], ['gluten', 'กลูเตน'],
  ['pork', 'หมูหรือผลิตภัณฑ์จากหมู'], ['beef', 'เนื้อวัวหรือผลิตภัณฑ์จากวัว'],
] as const;
export type Mode = typeof MODES[number]['id'];
export type Exclusion = typeof EXCLUSIONS[number]['id'];

export type Offer = {
  shop: string;
  vendor?: string;
  mock?: boolean;
  sellerListed?: boolean;
  orderable: boolean;
  id: string;
  name: string;
  category: Category;
  soldAs: 'pack' | 'loose';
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
  note: string;
};

export type Fulfillment = { kind: 'pickup' } | { kind: 'delivery'; distance: 'near' | 'middle' | 'far' };

export type PlanInput = {
  budget: number;
  days: number;
  people: number;
  mode: Mode;
  exclusions: Exclusion[];
  omittedIds: string[];
  manual: Record<string, number>;
  fulfillment: Fulfillment;
};

export type BasketLine = {
  offer: Offer;
  edibleGrams: number;
  neededGrams: number;
  purchasedGrams: number;
  packs: number | null;
  surplusGrams: number;
  surplusCost: number;
  goods: number;
  energy: number;
  protein: number;
};

export type Totals = { goods: number; service: number; delivery: number; total: number };
export type Targets = { energyMin: number; energyMax: number; proteinMin: number; proteinMax: number };

export type Basket = {
  shop: string;
  lines: BasketLine[];
  totals: Totals;
  energy: number;
  protein: number;
  violations: string[];
  inTarget: boolean;
};

export type Comparison = { shop: string; basket?: Basket; missing: string[] };
export type Plan = {
  basket?: Basket;
  targets: Targets;
  comparisons: Comparison[];
  status: 'ready' | 'gap' | 'over-budget' | 'infeasible' | 'empty';
  message: string;
  extraForTarget?: number;
};

export const DEFAULT_INPUT: PlanInput = {
  budget: 70_000,
  days: 7,
  people: 2,
  mode: 'budget',
  exclusions: ['beans'],
  omittedIds: [],
  manual: {},
  fulfillment: { kind: 'pickup' },
};
