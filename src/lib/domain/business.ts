import { deliveryFee, priceBasket, priceLine } from './pricing.ts';
import type { BasketLine, Fulfillment, Offer, Totals } from './model.ts';

export const BUSINESS_MODES = [
  ['value', 'คุ้มค่า'], ['fewer', 'ซัพพลายเออร์น้อยราย'], ['diverse', 'ซัพพลายเออร์หลากหลาย'],
] as const;
export const CATALOGS = ['Big C Online', 'Makro'] as const;
export type SellerOption = { id: string; name: string; catalog: string };
export type BusinessInput = {
  budget: number;
  servings: number;
  mode: typeof BUSINESS_MODES[number][0];
  gramsPerServing: Record<string, number>;
  fulfillment: Fulfillment;
};
export type SupplyGroup = { seller: SellerOption; lines: BasketLine[]; totals: Totals };

export function householdOffers(offers: Offer[], sellers: SellerOption[]) {
  const catalogs = new Set(sellers.map((seller) => seller.catalog));
  return catalogs.size ? offers.filter((offer) => !offer.orderable || catalogs.has(offer.shop)) : offers;
}

type PurchasePlan = { groups: SupplyGroup[]; cost: number; error?: never } | { error: string; groups?: never; cost?: never };

export function planPurchase(offers: Offer[], sellers: SellerOption[], input: BusinessInput): PurchasePlan {
  // One representative per price catalog. Accounts sharing a catalog use the same demo prices.
  const representatives = CATALOGS.flatMap((catalog) => {
    const seller = sellers.find((entry) => entry.catalog === catalog);
    return seller ? [seller] : [];
  });
  const requests = Object.entries(input.gramsPerServing);
  if (!requests.length) return { error: 'เพิ่มวัตถุดิบและปริมาณต่อมื้อ' };
  const choices = requests.map(([id, grams]) => representatives.flatMap((seller) => {
    const offer = offers.find((row) => row.orderable && row.shop === seller.catalog && row.id === id);
    return offer ? [{ seller, line: priceLine(offer, grams * input.servings) }] : [];
  }));
  if (choices.some((row) => !row.length)) {
    const missing = requests.filter((_, index) => !choices[index].length)
      .map(([id]) => offers.find((row) => row.id === id)?.name ?? id);
    return { error: 'ไม่มีซัพพลายเออร์ที่มีวัตถุดิบ: ' + missing.join(', ') };
  }
  type Choice = (typeof choices)[number][number];
  let best: { groups: SupplyGroup[]; cost: number } | undefined;
  let minimumCost = Infinity;
  function consider(selection: Choice[]) {
    const groups = representatives.flatMap((seller) => {
      const lines = selection.filter((choice) => choice.seller.id === seller.id).map((choice) => choice.line);
      const goods = lines.reduce((sum, line) => sum + line.goods, 0);
      return lines.length ? [{ seller, lines, totals: priceBasket(goods, deliveryFee(input.fulfillment)) }] : [];
    });
    const cost = groups.reduce((sum, group) => sum + group.totals.total, 0);
    minimumCost = Math.min(minimumCost, cost);
    if (cost > input.budget) return;
    const priority = !best || input.mode === 'value' ? 0
      : (groups.length - best.groups.length) * (input.mode === 'fewer' ? 1 : -1);
    if (!best || priority < 0 || (priority === 0 && cost < best.cost)) best = { groups, cost };
  }

  for (const seller of representatives) {
    const selection = choices.map((row) => row.find((choice) => choice.seller.id === seller.id));
    if (selection.every((choice): choice is Choice => choice !== undefined)) consider(selection);
  }
  if (representatives.length === 2) {
    const cheapest = choices.map((row) => row.reduce((left, right) => left.line.goods <= right.line.goods ? left : right));
    // Force both suppliers to have an item and price the remaining lines at their cheapest available supplier.
    for (const [firstIndex, row] of choices.entries()) {
      const first = row.find((choice) => choice.seller.id === representatives[0].id);
      if (!first) continue;
      for (const [secondIndex, other] of choices.entries()) {
        if (firstIndex === secondIndex) continue;
        const second = other.find((choice) => choice.seller.id === representatives[1].id);
        if (!second) continue;
        const selection = [...cheapest];
        selection[firstIndex] = first;
        selection[secondIndex] = second;
        consider(selection);
      }
    }
  }

  return best ?? { error: Number.isFinite(minimumCost) ? 'งบไม่พอเมื่อรวมค่าแพ็ก ค่าบริการ และค่าส่งต่อร้าน' : 'ยังจัดวัตถุดิบตามรายการไม่ได้' };
}
