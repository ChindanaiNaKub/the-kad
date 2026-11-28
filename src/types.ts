export type Category = "carb" | "protein" | "fat" | "veg";

export type Mode =
  | "target_first"
  | "budget_first"
  | "protein_per_baht"
  | "diverse"
  | "self_pick";

export interface Offer {
  shop: string;
  vendor: string;
  orderable: boolean;
  itemId: string;
  itemTh: string;
  itemEn: string;
  category: string;
  soldAs: string;
  packG: number;
  packCount: number;
  packPriceThb: number;
  pricePer100gAsSold: number;
  pricePer100gEdible: number;
  energyKcalPer100g: number;
  proteinGPer100g: number;
  edibleYieldPct: number;
  allergens: string[];
  pieceG: number | null;
  mock: boolean;
  priceBasis: string;
  sourceUrl: string;
  priceDate: string;
  note: string;
}

export type Fulfillment =
  | { type: "pickup" }
  | { type: "delivery"; km: number };

export interface SelfPickLine {
  /** Grams of edible portion wanted. */
  itemId: string;
  grams: number;
}

export interface SolveInput {
  /** All-in budget in THB: goods + 5% service fee + delivery. */
  budgetThb: number;
  days: number;
  people: number;
  /** Excluded allergens, item ids, or name fragments. */
  exclusions: string[];
  mode: Mode;
  fulfillment?: Fulfillment;
  selfPick?: SelfPickLine[];
}

export interface BasketItem {
  shop: string;
  vendor: string;
  itemId: string;
  itemTh: string;
  itemEn: string;
  category: string;
  packs: number;
  packG: number;
  packCount: number;
  /** Price of one pack. */
  unitPrice: number;
  purchasedAsSoldG: number;
  purchasedEdibleG: number;
  consumedEdibleG: number;
  surplusG: number;
  surplusCost: number;
  cost: number;
  energyKcal: number;
  proteinG: number;
  pricePer100gEdible: number;
  marketRef: { pricePer100gEdible: number; date: string } | null;
  reason: string;
}

export interface NutritionSummary {
  energyKcal: number;
  proteinG: number;
  energyPerPersonDay: number;
  proteinPerPersonDay: number;
  energyRange: { min: number; max: number };
  proteinRange: { min: number; max: number };
  energyInRange: boolean;
  proteinInRange: boolean;
  /** Positive = below the minimum, negative = above the maximum, 0 = inside. */
  energyGap: number;
  proteinGap: number;
}

export type SolveStatus = "ok" | "over_budget" | "target_gap" | "no_result";

export interface ShopTotal {
  shop: string;
  goodsBase: number;
  serviceFee: number;
  deliveryFee: number;
  customerTotal: number;
  shopPayout: number;
}

export interface SolveResult {
  mode: Mode;
  status: SolveStatus;
  shop: string | null;
  currency: "THB";
  budget: number;
  goodsBase: number;
  serviceFee: number;
  deliveryFee: number;
  customerTotal: number;
  shopPayout: number;
  budgetGap: number;
  items: BasketItem[];
  nutrition: NutritionSummary;
  shopComparison: ShopTotal[];
  reasons: string[];
  warnings: string[];
}
