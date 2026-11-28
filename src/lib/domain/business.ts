import { cheapestLine, deliveryFee, priceBasket } from './pricing.ts';
import type { BasketLine, Fulfillment, Offer, Totals } from './model.ts';

export const BUSINESS_MODES = [
  ['value', 'คุ้มค่า'], ['fewer', 'ซัพพลายเออร์น้อยราย'], ['diverse', 'ซัพพลายเออร์หลากหลาย'],
] as const;
export type SellerOption = { id: string; name: string; catalog: string; offerGroup?: string; unavailableIds?: string[] };
export type BusinessInput = {
  budget: number;
  servings: number;
  mode: typeof BUSINESS_MODES[number][0];
  gramsPerServing: Record<string, number>;
  fulfillment: Fulfillment;
};
export type SupplyGroup = { seller: SellerOption; lines: BasketLine[]; totals: Totals };

export function sellerHasIngredients(seller: SellerOption, ids: string[]) {
  return ids.every((id) => !seller.unavailableIds?.includes(id));
}

export function sellerOfferGroup(seller: SellerOption): string {
  return seller.offerGroup ?? seller.catalog;
}

export function householdOffers(offers: Offer[], sellers: SellerOption[]) {
  if (!sellers.length) return offers;
  return offers.filter((offer) => {
    if (!offer.orderable) return true;
    const seller = sellers.find((entry) => sellerOfferGroup(entry) === offer.shop);
    return seller && sellerHasIngredients(seller, [offer.id]);
  });
}

type PurchasePlan = { groups: SupplyGroup[]; cost: number; error?: never } | { error: string; groups?: never; cost?: never };

export function planPurchase(offers: Offer[], sellers: SellerOption[], input: BusinessInput): PurchasePlan {
  // One representative per price catalog. Accounts sharing a catalog use the same demo prices.
  const catalogs = [...new Set(offers.filter((offer) => offer.orderable).map((offer) => offer.shop))].sort();
  const representatives = catalogs.map((catalog) => sellers.find((seller) => sellerOfferGroup(seller) === catalog))
    .filter((seller) => seller !== undefined);
  const requests = Object.entries(input.gramsPerServing);
  if (!requests.length) return { error: 'เพิ่มวัตถุดิบและปริมาณต่อมื้อ' };
  const choices = requests.map(([id, grams]) => representatives.flatMap((seller) => {
    if (!sellerHasIngredients(seller, [id])) return [];
    const line = cheapestLine(offers.filter((row) => row.orderable && row.shop === sellerOfferGroup(seller) && row.id === id), grams * input.servings);
    return line ? [{ seller, line }] : [];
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

  function considerCatalogs(suppliers: SellerOption[]) {
    const ids = new Set(suppliers.map((seller) => seller.id));
    const available = choices.map((row) => row.filter((choice) => ids.has(choice.seller.id)));
    if (available.some((row) => !row.length)) return;
    const selection = available.map((row) => row.reduce((left, right) => left.line.goods <= right.line.goods ? left : right));
    const used = new Set(selection.map((choice) => choice.seller.id));
    if (used.size === suppliers.length) return consider(selection);

    // Reserve a different ingredient for each supplier and keep the remaining lines at their cheapest supplier.
    const reserved = new Set<number>();
    function assign(index: number) {
      const supplier = suppliers[index];
      if (!supplier) return consider(selection);
      for (const [lineIndex, row] of available.entries()) {
        if (reserved.has(lineIndex)) continue;
        const choice = row.find((candidate) => candidate.seller.id === supplier.id);
        if (!choice) continue;
        const current = selection[lineIndex];
        reserved.add(lineIndex);
        selection[lineIndex] = choice;
        assign(index + 1);
        selection[lineIndex] = current;
        reserved.delete(lineIndex);
      }
    }
    assign(0);
  }

  function searchCatalogs(start: number, suppliers: SellerOption[]) {
    if (suppliers.length) considerCatalogs(suppliers);
    for (let index = start; index < representatives.length && suppliers.length < requests.length; index++) {
      searchCatalogs(index + 1, [...suppliers, representatives[index]]);
    }
  }
  searchCatalogs(0, []);

  return best ?? { error: Number.isFinite(minimumCost) ? 'งบไม่พอเมื่อรวมค่าแพ็ก ค่าบริการ และค่าส่งต่อร้าน' : 'ยังจัดวัตถุดิบตามรายการไม่ได้' };
}
