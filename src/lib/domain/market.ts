import type { Offer } from './model.ts';

export const MARKET_MODES = [
  { id: 'cheapest', label: 'ถูกสุด', description: 'ยอดรวมต่ำสุด' },
  { id: 'fewest', label: 'แวะน้อยสุด', description: 'จำนวนแผงที่ต้องไปน้อยสุด' },
] as const;

export type MarketMode = (typeof MARKET_MODES)[number]['id'];

export type MarketLineInput = { itemId: string; unit: string; quantity: number };
export type MarketInput = { market: string; budget: number; mode: MarketMode; lines: MarketLineInput[] };

export type MarketItemUnit = { unit: string; unitGrams: number; cheapest: number; stalls: number };
export type MarketItem = { id: string; name: string; category: string; units: MarketItemUnit[] };

export type PickedLine = {
  offer: Offer;
  quantity: number;
  unit: string;
  requestedGrams: number;
  purchasedGrams: number;
  packages: number | null;
  surplusGrams: number;
  cost: number;
};

export type StallSheet = { stall: string; market: string; lines: PickedLine[]; goods: number };

export type MarketPlan = {
  mode: MarketMode;
  status: 'ready' | 'over-budget' | 'empty' | 'missing';
  market: string;
  currency: 'THB';
  budget: number;
  sheets: StallSheet[];
  goods: number;
  service: number;
  total: number;
  budgetGap: number;
  stallCount: number;
  itemCount: number;
  warnings: string[];
  missing: string[];
};

export function marketNames(offers: Offer[]): string[] {
  return [...new Set(offers.filter((row) => row.orderable && row.vendor).map((row) => row.vendor!))].sort();
}

export function priceRequest(offer: Offer, requestedGrams: number) {
  if (offer.soldAs === 'loose') {
    const cost = Math.round(requestedGrams / offer.packGrams * offer.packPrice);
    return { purchasedGrams: requestedGrams, packages: null, surplusGrams: 0, cost };
  }
  const packages = Math.max(1, Math.ceil(requestedGrams / offer.packGrams - 1e-9));
  const purchasedGrams = packages * offer.packGrams;
  return { purchasedGrams, packages, surplusGrams: purchasedGrams - requestedGrams, cost: packages * offer.packPrice };
}

export function marketItems(offers: Offer[], market: string): MarketItem[] {
  const items = new Map<string, MarketItem & { units: MarketItemUnit[] }>();
  for (const offer of offers) {
    if (!offer.orderable || offer.vendor !== market) continue;
    const item = items.get(offer.id) ?? { id: offer.id, name: offer.name, category: offer.category, units: [] };
    const cost = Math.round(offer.packPrice * offer.unitGrams / offer.packGrams);
    const unit = item.units.find((entry) => entry.unit === offer.unit);
    if (unit) {
      unit.cheapest = Math.min(unit.cheapest, cost);
      unit.stalls += 1;
    } else {
      item.units.push({ unit: offer.unit, unitGrams: offer.unitGrams, cheapest: cost, stalls: 1 });
    }
    items.set(offer.id, item);
  }
  return [...items.values()]
    .map((item) => ({
      ...item,
      units: item.units.sort((a, b) => b.stalls - a.stalls || a.unit.localeCompare(b.unit, 'th')),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'th'));
}

function cheapest(offers: Offer[], requestedGrams: number): Offer | undefined {
  let best: { offer: Offer; cost: number; surplus: number } | undefined;
  for (const offer of offers) {
    const priced = priceRequest(offer, requestedGrams);
    if (!best || priced.cost < best.cost || (priced.cost === best.cost && (priced.surplusGrams < best.surplus
      || (priced.surplusGrams === best.surplus && offer.shop.localeCompare(best.offer.shop, 'th') < 0)))) {
      best = { offer, cost: priced.cost, surplus: priced.surplusGrams };
    }
  }
  return best?.offer;
}

function chosen(offers: Offer[], requestedGrams: number): PickedLine[] {
  const offer = cheapest(offers, requestedGrams);
  return offer ? [line(offer, requestedGrams)] : [];
}

function line(offer: Offer, requestedGrams: number): PickedLine {
  const priced = priceRequest(offer, requestedGrams);
  return {
    offer,
    quantity: requestedGrams / offer.unitGrams,
    unit: offer.unit,
    requestedGrams,
    purchasedGrams: priced.purchasedGrams,
    packages: priced.packages,
    surplusGrams: priced.surplusGrams,
    cost: priced.cost,
  };
}

function group(lines: PickedLine[], market: string): StallSheet[] {
  const stalls = new Map<string, PickedLine[]>();
  for (const picked of lines) {
    const rows = stalls.get(picked.offer.shop) ?? [];
    rows.push(picked);
    stalls.set(picked.offer.shop, rows);
  }
  return [...stalls.entries()]
    .sort(([left], [right]) => left.localeCompare(right, 'th'))
    .map(([stall, rows]) => ({ stall, market, lines: rows, goods: rows.reduce((sum, row) => sum + row.cost, 0) }));
}

function total(sheets: StallSheet[]) {
  const goods = sheets.reduce((sum, sheet) => sum + sheet.goods, 0);
  const service = Math.floor((goods * 5 + 50) / 100);
  return { goods, service, total: goods + service };
}

function fewestStalls(candidates: Offer[][], requested: number[]): PickedLine[] | undefined {
  const stalls = [...new Set(candidates.flat().map((offer) => offer.shop))].sort((a, b) => a.localeCompare(b, 'th'));
  // shortcut: exhaustive up to 18 stalls; the demo has 10, switch to a set-cover heuristic if it grows.
  if (!stalls.length || stalls.length > 18) return undefined;
  let best: { lines: PickedLine[]; goods: number; stalls: string[] } | undefined;
  for (let mask = 1; mask < 1 << stalls.length; mask++) {
    if (best && best.stalls.length < bitCount(mask)) continue;
    const lines: PickedLine[] = [];
    let ok = true;
    for (const [index, options] of candidates.entries()) {
      const offer = cheapest(options.filter((row) => mask & (1 << stalls.indexOf(row.shop))), requested[index]);
      if (!offer) { ok = false; break; }
      lines.push(line(offer, requested[index]));
    }
    if (!ok) continue;
    const goods = lines.reduce((sum, row) => sum + row.cost, 0);
    const used = [...new Set(lines.map((row) => row.offer.shop))];
    if (!best || used.length < best.stalls.length || (used.length === best.stalls.length && goods < best.goods)) {
      best = { lines, goods, stalls: used };
    }
  }
  return best?.lines;
}

function bitCount(value: number) {
  let count = 0;
  for (; value; value >>= 1) count += value & 1;
  return count;
}

export function solveMarket(offers: Offer[], input: MarketInput): MarketPlan {
  const empty = {
    mode: input.mode, market: input.market, currency: 'THB' as const, budget: input.budget,
    sheets: [], goods: 0, service: 0, total: 0, budgetGap: 0, stallCount: 0, itemCount: 0,
    warnings: [], missing: [],
  };
  if (!input.market || !Number.isFinite(input.budget) || input.budget < 1 || input.budget > 10_000_000
    || !MARKET_MODES.some((mode) => mode.id === input.mode)
    || !input.lines.length || input.lines.length > 30) {
    return { ...empty, status: 'empty', warnings: ['เลือกวัตถุดิบอย่างน้อย 1 รายการ และตรวจงบอีกครั้ง'] };
  }
  const candidates: Offer[][] = [];
  const requested: number[] = [];
  const missing: string[] = [];
  for (const row of input.lines) {
    if (!Number.isFinite(row.quantity) || row.quantity <= 0 || row.quantity > 100_000) {
      return { ...empty, status: 'empty', warnings: ['ตรวจปริมาณให้มากกว่า 0 แล้วลองอีกครั้ง'] };
    }
    const options = offers.filter((offer) => offer.orderable && offer.vendor === input.market
      && offer.id === row.itemId && offer.unit === row.unit);
    const grams = row.quantity * (options[0]?.unitGrams ?? 0);
    if (!options.length || !grams) {
      missing.push(row.itemId);
      candidates.push([]);
      requested.push(0);
      continue;
    }
    candidates.push(options);
    requested.push(grams);
  }
  if (missing.length) {
    return { ...empty, status: 'missing', missing, warnings: ['บางรายการไม่มีแผงที่ขายหน่วยที่เลือก'] };
  }

  let lines: PickedLine[] = [];
  if (input.mode === 'cheapest') {
    lines = candidates.flatMap((options, index) => chosen(options, requested[index]));
  } else {
    lines = fewestStalls(candidates, requested) ?? candidates.flatMap((options, index) => chosen(options, requested[index]));
  }
  const sheets = group(lines, input.market);
  const totals = total(sheets);
  const warnings: string[] = [];
  for (const [index, row] of input.lines.entries()) {
    const used = candidates[index];
    const other = [...new Set(offers.filter((offer) => offer.orderable && offer.vendor === input.market
      && offer.id === row.itemId && offer.unit !== row.unit).map((offer) => offer.unit))];
    if (other.length) warnings.push(`${used[0]?.name ?? row.itemId}: มีแผงขายหน่วย ${other.join(', ')} แต่ไม่ได้นำมาเทียบ`);
  }
  for (const picked of lines) {
    if (picked.surplusGrams > 0) {
      warnings.push(`ปัดซื้อ ${picked.offer.name} เป็น ${picked.purchasedGrams / picked.offer.unitGrams} ${picked.unit} ได้ของเกิน ${picked.surplusGrams / picked.offer.unitGrams} ${picked.unit}`);
    }
  }
  const budgetGap = Math.max(0, totals.total - input.budget);
  if (budgetGap > 0) warnings.unshift(`เกินงบ ${(budgetGap / 100).toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท`);
  return {
    ...empty, status: budgetGap > 0 ? 'over-budget' : 'ready',
    sheets, ...totals, budgetGap, stallCount: sheets.length, itemCount: input.lines.length, warnings,
  };
}
