import type { BasketLine, Fulfillment, Offer, Totals } from './model.ts';

export function deliveryFee(fulfillment: Fulfillment): number {
  if (fulfillment.kind === 'pickup') return 0;
  return { near: 3_000, middle: 5_000, far: 7_000 }[fulfillment.distance];
}

export function priceBasket(goods: number, delivery: number): Totals {
  const service = Math.floor((goods * 5 + 50) / 100);
  return { goods, service, delivery, total: goods + service + delivery };
}

export function priceLine(offer: Offer, edibleGrams: number): BasketLine {
  const neededGrams = Math.ceil(edibleGrams / offer.yieldRatio - 1e-9);
  const packs = offer.soldAs === 'pack' ? Math.ceil(neededGrams / offer.packGrams) : null;
  const purchasedGrams = packs === null ? neededGrams : packs * offer.packGrams;
  const goods = packs === null
    ? Math.round(purchasedGrams * offer.packPrice / offer.packGrams)
    : packs * offer.packPrice;
  const surplusGrams = purchasedGrams - neededGrams;
  return {
    offer, edibleGrams, neededGrams, purchasedGrams, packs, surplusGrams, goods,
    surplusCost: Math.round(surplusGrams * offer.packPrice / offer.packGrams),
    energy: edibleGrams * offer.energy / 100,
    protein: edibleGrams * offer.protein / 100,
  };
}

export function cheapestLine(offers: Offer[], edibleGrams: number): BasketLine | undefined {
  let best: BasketLine | undefined;
  for (const offer of offers) {
    const line = priceLine(offer, edibleGrams);
    if (!best || line.goods < best.goods) best = line;
  }
  return best;
}

// Allocate the fee from the basket total so displayed line totals reconcile to the satang.
export function lineTotals(lines: BasketLine[], totals: Totals): number[] {
  if (!totals.goods) return lines.map(() => 0);
  let cumulativeGoods = 0;
  let allocated = 0;
  return lines.map(({ goods }) => {
    cumulativeGoods += goods;
    const cumulativeFee = Math.round(cumulativeGoods * totals.service / totals.goods);
    const result = goods + cumulativeFee - allocated;
    allocated = cumulativeFee;
    return result;
  });
}
