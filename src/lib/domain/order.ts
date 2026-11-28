import type { Fulfillment, Totals } from './model';

export type Order = {
  id: string;
  shop: string;
  createdAt: string;
  status: 'submitted' | 'accepted';
  fulfillment: Fulfillment;
  totals: Totals;
  lines: { id: string; name: string; grams: number; packs: number | null; packCount: number; surplus: number }[];
};
