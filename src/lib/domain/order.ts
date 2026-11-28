export type OrderLineStatus = 'pending' | 'picked' | 'out';

export type OrderLine = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitGrams: number;
  soldUnit: string;
  requestedGrams: number;
  purchasedGrams: number;
  packages: number | null;
  surplusGrams: number;
  cost: number;
  photo: string;
  status: OrderLineStatus;
};

export type Order = {
  id: string;
  shop: string;
  market: string;
  createdAt: string;
  status: 'submitted' | 'accepted';
  totals: { goods: number; service: number; total: number };
  lines: OrderLine[];
};
