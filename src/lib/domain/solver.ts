import { CATEGORIES, CATEGORY_LABELS } from './model.ts';
import type { Basket, BasketLine, Category, Comparison, Offer, Plan, PlanInput, Targets } from './model.ts';
import { cheapestLine, deliveryFee, priceBasket, priceLine } from './pricing.ts';

const DAILY_CAPS = [300, 300, 500, 40, 10] as const;
const BEAM_WIDTH = 96;

type Pick = { line: BasketLine; previous?: Pick };
type SearchState = {
  pick?: Pick;
  weights: number[];
  count: number;
  groups: number;
  grams: number;
  largest: number;
  goods: number;
  energy: number;
  protein: number;
  score: number;
};

function eligible(offer: Offer, input: PlanInput): boolean {
  if (!offer.orderable || input.omittedIds.includes(offer.id)) return false;
  return !input.exclusions.some((exclusion) => {
    if (exclusion === 'beans') {
      return offer.id === 'mung_bean' || offer.allergens.some((tag) => ['beans', 'peanut', 'soy', 'tree_nut'].includes(tag));
    }
    if (exclusion === 'pork' || exclusion === 'beef') return offer.id.includes(exclusion) || offer.allergens.includes(exclusion);
    return offer.allergens.includes(exclusion);
  });
}

function gap(value: number, min: number, max: number): number {
  return Math.max((min - value) / min, (value - max) / max, 0);
}

function nutritionGap(energy: number, protein: number, targets: Targets): number {
  return gap(energy, targets.energyMin, targets.energyMax)
    + gap(protein, targets.proteinMin, targets.proteinMax);
}

function portions(offer: Offer, cap: number, personDays: number): BasketLine[] {
  const amounts = new Set<number>([
    Math.max(1, Math.floor(personDays * (offer.category === 'fat' ? 5 : 15))),
    ...[0.15, 0.35, 0.6, 0.8, 1].map((ratio) => Math.floor(cap * ratio)),
  ]);
  if (offer.soldAs === 'pack') {
    const ediblePack = offer.packGrams * offer.yieldRatio;
    for (let packs = 1; packs <= 4; packs++) {
      amounts.add(Math.floor(Math.min(cap, packs * ediblePack)));
    }
  }
  return [...amounts].filter((amount) => amount > 0 && amount <= cap)
    .sort((a, b) => a - b).map((amount) => priceLine(offer, amount));
}

function categoryWeights(lines: BasketLine[]): number[] {
  const totals = CATEGORIES.map(() => 0);
  for (const line of lines) totals[CATEGORIES.indexOf(line.offer.category)] += line.edibleGrams;
  return totals;
}

function evaluate(shop: string, lines: BasketLine[], input: PlanInput, targets: Targets): Basket {
  const weights = categoryWeights(lines);
  const personDays = input.days * input.people;
  const grams = weights.reduce((sum, value) => sum + value, 0);
  const violations = weights.flatMap((value, index) =>
    value > DAILY_CAPS[index] * personDays ? [`เกินเพดานหมวด${CATEGORY_LABELS[CATEGORIES[index]]}`] : [],
  );
  const minimum = input.mode === 'variety' ? 8 : 5;
  if (lines.length < minimum) violations.push(`ต้องมีวัตถุดิบอย่างน้อย ${minimum} ชนิด`);
  if (weights.filter(Boolean).length < 3) violations.push('ต้องมีวัตถุดิบอย่างน้อย 3 หมวด');
  if (input.mode === 'variety' && lines.some((line) => line.edibleGrams * 5 > grams * 2)) {
    violations.push('วัตถุดิบแต่ละชนิดต้องไม่เกิน 40% ของน้ำหนักรวม');
  }
  const energy = lines.reduce((sum, line) => sum + line.energy, 0);
  const protein = lines.reduce((sum, line) => sum + line.protein, 0);
  const totals = priceBasket(lines.reduce((sum, line) => sum + line.goods, 0), deliveryFee(input.fulfillment));
  return { shop, lines, energy, protein, totals, violations, inTarget: nutritionGap(energy, protein, targets) < 1e-9 };
}

function orderedOffers(offers: Offer[]): Offer[] {
  const groups = CATEGORIES.map((category) => offers.filter((offer) => offer.category === category));
  const ordered: Offer[] = [];
  for (let i = 0; groups.some((group) => i < group.length); i++) {
    for (const group of groups) {
      if (group[i]) ordered.push(group[i]);
    }
  }
  return ordered;
}

type Rank = { energy: number; protein: number; count: number; cost: number };

function compareRanks(mode: PlanInput['mode'], targets: Targets, left: Rank, right: Rank): number {
  const deficit = nutritionGap(left.energy, left.protein, targets) - nutritionGap(right.energy, right.protein, targets);
  const price = left.cost - right.cost;
  if (mode === 'protein') return right.protein - left.protein || deficit || price;
  if (mode === 'variety') return right.count - left.count || deficit || price;
  if (mode === 'target') return price || deficit;
  return deficit || price;
}

function rankBasket(basket: Basket): Rank {
  return { energy: basket.energy, protein: basket.protein, count: basket.lines.length, cost: basket.totals.total };
}

function searchShop(
  shop: string, offers: Offer[], input: PlanInput, targets: Targets, limit: number,
): Basket | undefined {
  const personDays = input.days * input.people;
  const caps = DAILY_CAPS.map((cap) => cap * personDays);
  const minimum = input.mode === 'variety' ? 8 : 5;
  const delivery = deliveryFee(input.fulfillment);
  const weights = CATEGORIES.map(() => 0);
  const empty: SearchState = { weights, count: 0, groups: 0, grams: 0, largest: 0, goods: 0, energy: 0, protein: 0, score: 0 };
  let states = [empty];
  const byIngredient = new Map<string, Offer[]>();
  for (const offer of offers) {
    if (offer.category === 'seasoning') continue;
    const alternatives = byIngredient.get(offer.id);
    if (alternatives) alternatives.push(offer);
    else byIngredient.set(offer.id, [offer]);
  }
  const orders = orderedOffers([...byIngredient.values()].map(([offer]) => offer));
  if (orders.length < minimum || delivery > limit) return undefined;

  function score(state: SearchState, progress: number) {
    const deficit = nutritionGap(state.energy, state.protein, targets);
    const coverage = Math.min(state.count, minimum) * 0.09 + Math.min(state.groups, 3) * 0.12;
    const spend = state.goods / Math.max(1, Number.isFinite(limit) ? limit : Math.max(input.budget, 70000));
    if (input.mode === 'protein') return deficit * 0.17 - state.protein / targets.proteinMin - coverage * 1.2 + spend * 0.22;
    if (input.mode === 'variety') {
      const share = state.largest / Math.max(state.grams, 1);
      return deficit * 0.21 - state.count * 0.28 - coverage + Math.max(share - 0.4, 0) * 0.9 + spend * 0.42;
    }
    const costWeight = input.mode === 'target' ? 0.14 : 0.12 * (1 - progress);
    return deficit - coverage + spend * costWeight;
  }

  const rank = (candidate: SearchState): Rank => ({
    energy: candidate.energy, protein: candidate.protein, count: candidate.count,
    cost: priceBasket(candidate.goods, delivery).total,
  });
  let best: SearchState | undefined;
  for (const [index, offer] of orders.entries()) {
    const category = CATEGORIES.indexOf(offer.category);
    const choices = byIngredient.get(offer.id)!.flatMap((alternative) => portions(alternative, caps[category], personDays));
    const progress = (index + 1) / orders.length;
    const candidates = [...states];
    for (const state of states) {
      for (const line of choices) {
        const grams = line.edibleGrams;
        if (state.weights[category] + grams > caps[category]) continue;
        const goods = state.goods + line.goods;
        if (priceBasket(goods, delivery).total > limit) continue;
        const newWeights = [...state.weights];
        newWeights[category] += grams;
        const next: SearchState = {
          weights: newWeights, pick: { line, previous: state.pick }, goods,
          count: state.count + 1, groups: state.groups + Number(state.weights[category] === 0),
          grams: state.grams + grams, largest: Math.max(state.largest, grams),
          energy: state.energy + line.energy, protein: state.protein + line.protein, score: 0,
        };
        if (input.mode === 'target' && (next.energy > targets.energyMax || next.protein > targets.proteinMax)) continue;
        next.score = score(next, progress);
        candidates.push(next);
      }
    }
    for (const state of states) state.score = score(state, progress);
    candidates.sort((a, b) => a.score - b.score || a.goods - b.goods);

    // Keep some cheaper paths at each ingredient count as well as the strongest objective paths.
    const seen = new Set<SearchState>();
    const cheapCounts = new Map<number, number>();
    for (const candidate of [...candidates].sort((a, b) => a.goods - b.goods || a.score - b.score)) {
      const count = Math.min(candidate.count, minimum);
      const key = count * 10 + candidate.groups;
      const retained = cheapCounts.get(key) ?? 0;
      if (retained < 2 && seen.size < BEAM_WIDTH / 2) {
        cheapCounts.set(key, retained + 1);
        seen.add(candidate);
      }
    }
    for (const candidate of candidates) {
      if (seen.size >= BEAM_WIDTH) break;
      seen.add(candidate);
    }
    states = [...seen];

    for (const state of candidates) {
      if (state.count < minimum || state.groups < 3) continue;
      if (input.mode === 'variety' && state.largest * 5 > state.grams * 2) continue;
      if (input.mode === 'target' && nutritionGap(state.energy, state.protein, targets) >= 1e-9) continue;
      if (!best || compareRanks(input.mode, targets, rank(state), rank(best)) < 0) best = state;
    }
  }
  if (!best) return undefined;
  const lines: BasketLine[] = [];
  for (let entry = best.pick; entry; entry = entry.previous) lines.push(entry.line);
  return evaluate(shop, lines.reverse(), input, targets);
}

function compareSameBasket(
  requested: Record<string, number>, shops: string[], offers: Offer[], input: PlanInput, targets: Targets,
): Comparison[] {
  return shops.map((shop) => {
    const lines: BasketLine[] = [];
    const missing: string[] = [];
    for (const [id, grams] of Object.entries(requested)) {
      const line = cheapestLine(offers.filter((row) => row.shop === shop && row.id === id && eligible(row, input)), grams);
      if (line) lines.push(line);
      else missing.push(offers.find((row) => row.id === id)?.name ?? id);
    }
    return { shop, missing, basket: missing.length || !lines.length ? undefined : evaluate(shop, lines, input, targets) };
  }).sort((a, b) => (a.basket?.totals.total ?? Infinity) - (b.basket?.totals.total ?? Infinity) || a.shop.localeCompare(b.shop));
}

export function solve(offers: Offer[], input: PlanInput): Plan {
  const personDays = input.days * input.people;
  const targets = { energyMin: 1800 * personDays, energyMax: 2200 * personDays, proteinMin: 50 * personDays, proteinMax: 100 * personDays };
  const empty = { targets, comparisons: [], status: 'empty' as const };
  if (!Number.isSafeInteger(input.budget) || input.budget <= 0 || input.budget > 10_000_000
    || !Number.isInteger(input.days) || input.days < 1 || input.days > 30
    || !Number.isInteger(input.people) || input.people < 1 || input.people > 20) {
    return { ...empty, message: 'ตรวจงบ จำนวนวัน (1–30) และจำนวนคน (1–20) แล้วลองอีกครั้ง' };
  }
  const shops = [...new Set(offers.filter((offer) => offer.orderable).map((offer) => offer.shop))].sort();
  const allowed = offers.filter((offer) => eligible(offer, input));
  if (!allowed.length) return { ...empty, message: 'ไม่มีข้อเสนอที่ตรงกับอาหารที่ครัวเรือนรับ' };

  const find = (mode: PlanInput['mode'], limit: number): Basket | undefined => shops.flatMap((shop) => {
    const basket = searchShop(shop, allowed.filter((offer) => offer.shop === shop), { ...input, mode }, targets, limit);
    return basket ? [basket] : [];
  }).sort((a, b) => compareRanks(mode, targets, rankBasket(a), rankBasket(b)) || a.shop.localeCompare(b.shop))[0];
  let basket: Basket | undefined;
  let comparisons: Comparison[] = [];
  if (input.mode === 'manual') {
    const entries = Object.entries(input.manual);
    if (!entries.length || entries.some(([, grams]) => !Number.isInteger(grams) || grams <= 0 || grams > 300_000)) {
      return { ...empty, message: 'เลือกวัตถุดิบและระบุกรัมส่วนที่กินได้เป็นจำนวนเต็ม (1–300,000)' };
    }
    comparisons = compareSameBasket(input.manual, shops, offers, input, targets);
    basket = comparisons.find((row) => row.basket && !row.basket.violations.length)?.basket
      ?? comparisons.find((row) => row.basket)?.basket;
  } else {
    basket = find(input.mode, input.budget);
    if (!basket && input.mode === 'target') {
      const alternate = find('target', Infinity);
      if (!alternate) {
        return { targets, comparisons, status: 'infeasible', message: 'ยังไม่พบตะกร้าที่อยู่ในช่วงเป้าหมายทั้งสอง ลองใช้โหมดตั้งงบก่อนเพื่อดูผลที่ใกล้เป้า' };
      }
      if (alternate.totals.total > input.budget) {
        return { targets, comparisons, status: 'over-budget', extraForTarget: alternate.totals.total - input.budget, message: 'งบไม่พอสำหรับตะกร้าที่เข้าเป้า ลองเพิ่มงบหรือใช้โหมดตั้งงบก่อน' };
      }
      basket = alternate;
    }
    if (!basket) {
      const enoughOffers = shops.some((shop) => {
        const rows = allowed.filter((offer) => offer.shop === shop && offer.category !== 'seasoning');
        return new Set(rows.map((row) => row.id)).size >= (input.mode === 'variety' ? 8 : 5)
          && new Set(rows.map((row) => row.category)).size >= 3;
      });
      const alternate = enoughOffers ? find(input.mode, Infinity) : undefined;
      if (!alternate) return { ...empty, message: 'ยังไม่พบตะกร้าที่ผ่านกติกาด้วยข้อเสนอและอาหารที่เลือก' };
      if (alternate.totals.total > input.budget) {
        return { targets, comparisons, status: 'over-budget', message: 'งบไม่พอสำหรับตะกร้าที่ผ่านกติกาเมื่อรวมค่าบริการและค่าส่ง' };
      }
      basket = alternate;
    }
    comparisons = compareSameBasket(
      Object.fromEntries(basket.lines.map((line) => [line.offer.id, line.edibleGrams])),
      shops, offers, input, targets,
    );
  }

  if (!basket) return { ...empty, comparisons, message: 'ไม่มีร้านใดมีวัตถุดิบครบตามรายการที่เลือก' };

  if (basket.violations.length) return { basket, targets, comparisons, status: 'infeasible', message: 'ตะกร้ายังไม่ผ่านกติกา กรุณาปรับรายการก่อนส่งออเดอร์' };
  if (basket.totals.total > input.budget) return { basket, targets, comparisons, status: 'over-budget', message: 'งบไม่พอเมื่อรวมค่าแพ็ก ค่าบริการ และค่าส่ง' };
  if (!basket.inTarget) {
    const alternative = input.mode === 'budget' ? find('target', Infinity) : undefined;
    const extra = alternative ? alternative.totals.total - input.budget : 0;
    return {
      basket, targets, comparisons, status: 'gap',
      message: 'ตะกร้าอยู่ในงบ แต่พลังงานหรือโปรตีนอยู่นอกช่วงเป้าหมาย',
      extraForTarget: extra > 0 ? extra : undefined,
    };
  }
  return { basket, targets, comparisons, status: 'ready', message: 'ตะกร้าอยู่ในงบและผ่านช่วงเป้าหมาย' };
}

export function lineReason(line: BasketLine, mode: PlanInput['mode']): string {
  const category: Category = line.offer.category;
  if (mode === 'manual') return 'ปริมาณที่ครัวเรือนเลือก';
  if (mode === 'variety') return `เพิ่มความหลากหลายในหมวด${CATEGORY_LABELS[category]}`;
  if (mode === 'protein' && line.protein >= 10) return 'เพิ่มโปรตีนภายใต้งบ';
  if (category === 'carb' || category === 'fat') return 'เพิ่มพลังงานตามเพดานหมวด';
  return `เติมหมวด${CATEGORY_LABELS[category]}ภายใต้ข้อจำกัดตะกร้า`;
}
