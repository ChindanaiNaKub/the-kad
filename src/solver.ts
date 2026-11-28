import type {
  BasketItem,
  Category,
  Fulfillment,
  NutritionSummary,
  Offer,
  SelfPickLine,
  ShopTotal,
  SolveInput,
  SolveResult,
  SolveStatus,
} from "./types";

export const SERVICE_FEE_RATE = 0.05;

export const CATEGORY_CAPS_G: Record<Category, number> = {
  carb: 300,
  protein: 300,
  veg: 500,
  fat: 40,
};

export const ENERGY_RANGE = { min: 1800, max: 2200 };
export const PROTEIN_RANGE = { min: 50, max: 100 };

export const MIN_DISTINCT = 5;
export const MIN_CATEGORIES = 3;
export const DIVERSE_MIN_DISTINCT = 8;
export const DIVERSE_MAX_SHARE = 0.4;

export const MODE_INFO: Record<
  SolveInput["mode"],
  { labelTh: string; labelEn: string }
> = {
  target_first: { labelTh: "ตั้งเป้าก่อน", labelEn: "Target first" },
  budget_first: { labelTh: "ตั้งงบก่อน", labelEn: "Budget first" },
  protein_per_baht: { labelTh: "โปรตีนต่อบาท", labelEn: "Protein per baht" },
  diverse: { labelTh: "หลากหลาย", labelEn: "Diverse" },
  self_pick: { labelTh: "เลือกเอง", labelEn: "Self pick" },
};

const THAI_ALLERGEN_ALIASES: Record<string, string> = {
  ถั่ว: "peanut",
  ถั่วลิสง: "peanut",
  ไข่: "egg",
  ปลา: "fish",
  นม: "milk",
  ถั่วเหลือง: "soy",
  กลูเตน: "gluten",
};

const normalize = (value: string) => value.trim().toLowerCase();

const fieldMatches = (field: string, term: string) => {
  if (field === term) return true;
  return /^[\x20-\x7e]+$/.test(term)
    ? field.split(/[^a-z0-9]+/).includes(term)
    : field.includes(term);
};

export function isExcluded(offer: Offer, exclusions: string[]): boolean {
  if (exclusions.length === 0) return false;
  const terms = exclusions
    .map((raw) => normalize(raw))
    .map((term) => THAI_ALLERGEN_ALIASES[term] ?? term)
    .filter(Boolean);
  const fields = [
    normalize(offer.itemId),
    normalize(offer.itemTh),
    normalize(offer.itemEn),
    ...offer.allergens.map(normalize),
  ];
  return terms.some((term) => fields.some((field) => fieldMatches(field, term)));
}

function deliveryFee(fulfillment: Fulfillment): number {
  if (fulfillment.type === "pickup") return 0;
  if (fulfillment.km <= 3) return 30;
  if (fulfillment.km <= 7) return 50;
  return 70;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const outside = (value: number, min: number, max: number) => {
  if (value < min) return (min - value) / min;
  if (value > max) return (value - max) / max;
  return 0;
};

interface Candidate {
  offer: Offer;
  packEdibleG: number;
  maxPacks: number;
  capTotalG: number;
}

interface Evaluation {
  packs: number[];
  goodsBase: number;
  serviceFee: number;
  deliveryFee: number;
  customerTotal: number;
  purchasedEdible: number[];
  consumedEdible: number[];
  energyKcal: number;
  proteinG: number;
  weightG: number;
  distinct: number;
  categories: number;
  maxShare: number;
  score: number;
}

interface ShopSolve {
  candidates: Candidate[];
  best: Evaluation | null;
  bestUnderBudget: Evaluation | null;
}

function buildCandidates(
  offers: Offer[],
  shop: string | null,
  input: SolveInput,
): Candidate[] {
  const peopleDays = input.people * input.days;
  const available = offers
    .filter((offer) => offer.orderable)
    .filter((offer) => shop === null || offer.shop === shop)
    .filter((offer) => offer.category in CATEGORY_CAPS_G)
    .filter((offer) => !isExcluded(offer, input.exclusions));

  const byItem = new Map<string, Offer>();
  for (const offer of available) {
    const previous = byItem.get(offer.itemId);
    if (!previous || offer.pricePer100gEdible < previous.pricePer100gEdible) {
      byItem.set(offer.itemId, offer);
    }
  }

  return [...byItem.values()]
    .sort((a, b) => a.itemId.localeCompare(b.itemId))
    .map((offer) => {
      const capTotalG =
        CATEGORY_CAPS_G[offer.category as Category] * peopleDays;
      const packEdibleG = (offer.packG * offer.edibleYieldPct) / 100;
      const maxPacks = Math.max(
        1,
        Math.ceil(capTotalG / Math.max(packEdibleG, 1)),
      );
      return { offer, packEdibleG, maxPacks, capTotalG };
    });
}

function evaluate(
  candidates: Candidate[],
  packs: number[],
  input: SolveInput,
  mode: SolveInput["mode"],
): Evaluation {
  const fee = deliveryFee(input.fulfillment ?? { type: "pickup" });
  const purchasedEdible = new Array<number>(candidates.length).fill(0);
  const consumedEdible = new Array<number>(candidates.length).fill(0);
  const categoryPurchased: Record<string, number> = {};
  let goodsBase = 0;
  let distinct = 0;

  for (let i = 0; i < candidates.length; i++) {
    const count = packs[i] ?? 0;
    if (count <= 0) continue;
    const c = candidates[i]!;
    distinct++;
    goodsBase += count * c.offer.packPriceThb;
    const edible = count * c.packEdibleG;
    purchasedEdible[i] = edible;
    categoryPurchased[c.offer.category] =
      (categoryPurchased[c.offer.category] ?? 0) + edible;
  }

  let energyKcal = 0;
  let proteinG = 0;
  let weightG = 0;
  for (let i = 0; i < candidates.length; i++) {
    const purchased = purchasedEdible[i] ?? 0;
    if (purchased <= 0) continue;
    const c = candidates[i]!;
    const cap = c.capTotalG;
    const categoryTotal = categoryPurchased[c.offer.category] ?? 0;
    const consumed =
      categoryTotal > 0 ? purchased * (Math.min(categoryTotal, cap) / categoryTotal) : 0;
    consumedEdible[i] = consumed;
    energyKcal += (consumed / 100) * c.offer.energyKcalPer100g;
    proteinG += (consumed / 100) * c.offer.proteinGPer100g;
    weightG += purchased;
  }

  const categories = Object.keys(categoryPurchased).length;
  let maxShare = 0;
  for (const purchased of purchasedEdible) {
    if (weightG > 0) maxShare = Math.max(maxShare, purchased / weightG);
  }

  const serviceFee = goodsBase * SERVICE_FEE_RATE;
  const customerTotal = goodsBase + serviceFee + fee;

  const peopleDays = input.people * input.days;
  const energyTarget = {
    min: ENERGY_RANGE.min * peopleDays,
    max: ENERGY_RANGE.max * peopleDays,
  };
  const proteinTarget = {
    min: PROTEIN_RANGE.min * peopleDays,
    max: PROTEIN_RANGE.max * peopleDays,
  };
  const energyViolation = outside(energyKcal, energyTarget.min, energyTarget.max);
  const proteinViolation = outside(proteinG, proteinTarget.min, proteinTarget.max);

  const minDistinct = mode === "diverse" ? DIVERSE_MIN_DISTINCT : MIN_DISTINCT;
  let penalty = 0;
  if (distinct < minDistinct) penalty += (minDistinct - distinct) * 100;
  if (categories < MIN_CATEGORIES) {
    penalty += (MIN_CATEGORIES - categories) * 100;
  }
  if (mode === "diverse" && maxShare > DIVERSE_MAX_SHARE) {
    penalty += (maxShare - DIVERSE_MAX_SHARE) * 1000;
  }

  let score: number;
  if (mode === "target_first" || mode === "budget_first") {
    score = -(energyViolation + proteinViolation) * 1000 - customerTotal * 0.01 - penalty;
  } else if (mode === "protein_per_baht") {
    score =
      customerTotal > 0 ? (proteinG / customerTotal) * 1000 - customerTotal * 0.01 - penalty - energyViolation * 1000 : -Infinity;
  } else {
    score = distinct * 100 - customerTotal * 0.01 - penalty - energyViolation * 1000;
  }

  return {
    packs,
    goodsBase,
    serviceFee,
    deliveryFee: fee,
    customerTotal,
    purchasedEdible,
    consumedEdible,
    energyKcal,
    proteinG,
    weightG,
    distinct,
    categories,
    maxShare,
    score,
  };
}

function isValid(e: Evaluation, mode: SolveInput["mode"]): boolean {
  const minDistinct = mode === "diverse" ? DIVERSE_MIN_DISTINCT : MIN_DISTINCT;
  if (e.distinct < minDistinct) return false;
  if (e.categories < MIN_CATEGORIES) return false;
  if (mode === "diverse" && e.maxShare > DIVERSE_MAX_SHARE + 1e-9) return false;
  return true;
}

interface SearchOptions {
  maxDepth?: number;
  beamWidth?: number;
  unlimitedBudget?: boolean;
}

function search(
  candidates: Candidate[],
  input: SolveInput,
  opts: SearchOptions = {},
): { best: Evaluation; bestUnderBudget: Evaluation | null } {
  const mode = input.mode;
  const maxDepth = opts.maxDepth ?? 14;
  const width = opts.beamWidth ?? 40;
  const budgetLimit = opts.unlimitedBudget ? Infinity : input.budgetThb;

  const empty: Evaluation = evaluate(
    candidates,
    new Array<number>(candidates.length).fill(0),
    input,
    mode,
  );
  let beam: Evaluation[] = [empty];
  const seen = new Set<string>([empty.packs.join(",")]);
  let bestValid: Evaluation | null = null;
  let bestUnderBudget: Evaluation | null = null;

  for (let depth = 0; depth < maxDepth; depth++) {
    const nextByKey = new Map<string, Evaluation>();
    for (const state of beam) {
      for (let i = 0; i < candidates.length; i++) {
        const count = state.packs[i] ?? 0;
        const candidate = candidates[i]!;
        if (count >= candidate.maxPacks) continue;
        const childPacks = state.packs.slice();
        childPacks[i] = count + 1;
        const key = childPacks.join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        const child = evaluate(candidates, childPacks, input, mode);
        if (child.customerTotal > budgetLimit + 0.005) continue;
        const previous = nextByKey.get(key);
        if (!previous || child.score > previous.score) nextByKey.set(key, child);
      }
    }

    const children = [...nextByKey.values()];
    if (children.length === 0) break;

    for (const child of children) {
      if (!isValid(child, mode)) continue;
      if (!bestValid || child.score > bestValid.score) bestValid = child;
      if (child.customerTotal <= budgetLimit + 0.005) {
        if (!bestUnderBudget || child.score > bestUnderBudget.score) {
          bestUnderBudget = child;
        }
      }
    }

    children.sort((a, b) => b.score - a.score || a.packs.join(",").localeCompare(b.packs.join(",")));
    beam = children.slice(0, width);
  }

  // Fall back to the best state seen, even if it misses a structural rule.
  let best = bestValid ?? empty;
  for (const state of beam) {
    if (!best || state.score > best.score) best = state;
  }
  return { best, bestUnderBudget };
}

function solveShop(
  allOffers: Offer[],
  shop: string | null,
  input: SolveInput,
): ShopSolve {
  const candidates = buildCandidates(allOffers, shop, input);
  if (candidates.length === 0) {
    return { candidates, best: null, bestUnderBudget: null };
  }
  const limited = search(candidates, input, {});
  if (limited.bestUnderBudget) {
    return {
      candidates,
      best: limited.bestUnderBudget,
      bestUnderBudget: limited.bestUnderBudget,
    };
  }
  const unlimited = search(candidates, input, { unlimitedBudget: true });
  return {
    candidates,
    best: unlimited.best,
    bestUnderBudget: null,
  };
}

function nutrientSummary(
  energy: number,
  protein: number,
  input: SolveInput,
): NutritionSummary {
  const peopleDays = Math.max(input.people * input.days, 1);
  const energyPerPersonDay = energy / peopleDays;
  const proteinPerPersonDay = protein / peopleDays;
  return {
    energyKcal: energy,
    proteinG: protein,
    energyPerPersonDay,
    proteinPerPersonDay,
    energyRange: ENERGY_RANGE,
    proteinRange: PROTEIN_RANGE,
    energyInRange:
      energyPerPersonDay >= ENERGY_RANGE.min && energyPerPersonDay <= ENERGY_RANGE.max,
    proteinInRange:
      proteinPerPersonDay >= PROTEIN_RANGE.min && proteinPerPersonDay <= PROTEIN_RANGE.max,
    energyGap:
      energyPerPersonDay < ENERGY_RANGE.min
        ? ENERGY_RANGE.min - energyPerPersonDay
        : energyPerPersonDay > ENERGY_RANGE.max
          ? ENERGY_RANGE.max - energyPerPersonDay
          : 0,
    proteinGap:
      proteinPerPersonDay < PROTEIN_RANGE.min
        ? PROTEIN_RANGE.min - proteinPerPersonDay
        : proteinPerPersonDay > PROTEIN_RANGE.max
          ? PROTEIN_RANGE.max - proteinPerPersonDay
          : 0,
  };
}

function marketReferenceMap(offers: Offer[]): Map<string, { pricePer100gEdible: number; date: string }> {
  const map = new Map<string, { pricePer100gEdible: number; date: string }>();
  for (const offer of offers) {
    if (offer.orderable) continue;
    const existing = map.get(offer.itemId);
    if (!existing || offer.pricePer100gEdible < existing.pricePer100gEdible) {
      map.set(offer.itemId, {
        pricePer100gEdible: offer.pricePer100gEdible,
        date: offer.priceDate,
      });
    }
  }
  return map;
}

function itemReason(
  candidate: Candidate,
  purchased: number,
  consumed: number,
  share: number,
  mode: SolveInput["mode"],
): string {
  const o = candidate.offer;
  const price = `฿${o.pricePer100gEdible.toFixed(2)}/100 ก.`;
  const density = `${o.energyKcalPer100g} kcal, ${o.proteinGPer100g} ก. โปรตีน/100 ก.`;
  if (mode === "protein_per_baht") {
    const perBaht =
      o.pricePer100gEdible > 0
        ? (o.proteinGPer100g / o.pricePer100gEdible).toFixed(2)
        : "0";
    return `${o.itemTh}: ${perBaht} ก. โปรตีน/บาท (${density}, ${price})`;
  }
  if (mode === "diverse") {
    return `${o.itemTh}: ${(share * 100).toFixed(0)}% ของน้ำหนัก, ${density}, ${price}`;
  }
  if (mode === "self_pick") {
    return `${o.itemTh}: ต้องการ ${Math.round(consumed)} ก. ที่กินได้ → ${Math.round(purchased)} ก. จากหน่วยซื้อ, ${price}`;
  }
  return `${o.itemTh}: ${density}, ${price} — ต้นทุนต่ำต่อหน่วย`;
}

function buildResult(
  offers: Offer[],
  candidates: Candidate[],
  evaluation: Evaluation,
  input: SolveInput,
  status: SolveStatus,
  shopComparison: ShopTotal[],
): SolveResult {
  const market = marketReferenceMap(offers);
  const items: BasketItem[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const count = evaluation.packs[i] ?? 0;
    if (count <= 0) continue;
    const c = candidates[i]!;
    const purchased = evaluation.purchasedEdible[i] ?? 0;
    const consumed = evaluation.consumedEdible[i] ?? 0;
    const surplusG = Math.max(0, purchased - consumed);
    const cost = count * c.offer.packPriceThb;
    const surplusCost = purchased > 0 ? cost * (surplusG / purchased) : 0;
    const share = evaluation.weightG > 0 ? purchased / evaluation.weightG : 0;
    items.push({
      shop: c.offer.shop,
      vendor: c.offer.vendor,
      itemId: c.offer.itemId,
      itemTh: c.offer.itemTh,
      itemEn: c.offer.itemEn,
      category: c.offer.category,
      packs: count,
      packG: c.offer.packG,
      packCount: c.offer.packCount,
      unitPrice: c.offer.packPriceThb,
      purchasedAsSoldG:
        c.offer.edibleYieldPct > 0
          ? (purchased * 100) / c.offer.edibleYieldPct
          : purchased,
      purchasedEdibleG: purchased,
      consumedEdibleG: consumed,
      surplusG,
      surplusCost: round2(surplusCost),
      cost: round2(cost),
      energyKcal: (consumed / 100) * c.offer.energyKcalPer100g,
      proteinG: (consumed / 100) * c.offer.proteinGPer100g,
      pricePer100gEdible: c.offer.pricePer100gEdible,
      marketRef: market.get(c.offer.itemId) ?? null,
      reason: itemReason(c, purchased, consumed, share, input.mode),
    });
  }

  const nutrition = nutrientSummary(evaluation.energyKcal, evaluation.proteinG, input);
  const customerTotal = round2(evaluation.customerTotal);
  const itemShops = [...new Set(items.map((item) => item.shop))].sort();
  const shop = itemShops.length > 0 ? itemShops.join(" + ") : null;
  const warnings: string[] = [];
  if (input.exclusions.length > 0) {
    warnings.push("ระบบไม่รับประกันปลอดสารก่อภูมิแพ้หรือการปนเปื้อนข้าม");
  }
  if ((input.fulfillment ?? { type: "pickup" }).type === "delivery") {
    warnings.push("ค่าส่งเป็นประมาณการจาก Grab Express");
  }
  const surplusValue = items.reduce((sum, item) => sum + item.surplusCost, 0);
  if (surplusValue > 0.01) {
    warnings.push(
      `มีส่วนเกินจากหน่วยซื้อ มูลค่า ฿${surplusValue.toFixed(2)} (คิดเงินแล้วแต่ยังกินไม่หมดในช่วงนี้)`,
    );
  }
  if (status === "over_budget") {
    warnings.push(
      `งบไม่พอ: ตะกร้าที่ดีที่สุดรวม ฿${customerTotal.toFixed(2)} เกินงบ ฿${input.budgetThb.toFixed(2)}`,
    );
  }
  if (status === "target_gap") {
    warnings.push("ตะกร้ายังไม่เข้าช่วงพลังงาน/โปรตีนที่ตั้งไว้");
  }
  warnings.push(
    "ราคาร้านเป็นข้อมูลจำลองสำหรับเดโม; ราคาตลาดกลาง พณ.จ. 28 ส.ค. 2569 ใช้เป็น benchmark ต่อรายการ",
  );
  if (itemShops.length > 1) {
    warnings.push("ตะกร้านี้รวมของจากหลายตลาด; ต้องรับของแยกตามตลาด");
  }

  const reasons: string[] = [];
  if (status === "ok") {
    reasons.push(
      input.mode === "target_first"
        ? "ตะกร้าต้นทุนต่ำสุดที่ปิดช่วงพลังงานและโปรตีน"
        : input.mode === "budget_first"
          ? "ตะกร้าใกล้เป้าที่สุดภายในงบ"
          : input.mode === "protein_per_baht"
            ? "ตะกร้าโปรตีนต่อบาทสูงสุดภายในงบ"
            : input.mode === "diverse"
              ? "ตะกร้าชนิดมากที่สุด โดยชนิดเดียวไม่เกิน 40% ของน้ำหนัก"
              : "เทียบร้านจากรายการที่เลือก รวมค่าส่ง",
    );
  }

  return {
    mode: input.mode,
    status,
    shop,
    currency: "THB",
    budget: input.budgetThb,
    goodsBase: round2(evaluation.goodsBase),
    serviceFee: round2(evaluation.serviceFee),
    deliveryFee: evaluation.deliveryFee,
    customerTotal,
    shopPayout: round2(evaluation.goodsBase),
    budgetGap: round2(input.budgetThb - customerTotal),
    items,
    nutrition,
    shopComparison,
    reasons,
    warnings,
  };
}

function solveSelfPick(allOffers: Offer[], input: SolveInput): SolveResult {
  const lines: SelfPickLine[] = (input.selfPick ?? []).filter((line) => line.grams > 0);
  const shops = [...new Set(allOffers.filter((o) => o.orderable).map((o) => o.shop))].sort();
  const market = marketReferenceMap(allOffers);
  const fee = deliveryFee(input.fulfillment ?? { type: "pickup" });

  const pickOffer = (itemId: string): Offer | undefined =>
    allOffers
      .filter((o) => o.orderable && o.itemId === itemId)
      .filter((o) => !isExcluded(o, input.exclusions))
      .sort(
        (a, b) =>
          a.pricePer100gEdible - b.pricePer100gEdible ||
          a.shop.localeCompare(b.shop),
      )[0];

  const items: BasketItem[] = [];
  let goods = 0;
  let energy = 0;
  let protein = 0;

  for (const line of lines) {
    const offer = pickOffer(line.itemId);
    if (!offer) continue;
    const packEdible = (offer.packG * offer.edibleYieldPct) / 100;
    const packs = Math.max(1, Math.ceil(line.grams / Math.max(packEdible, 0.0001)));
    const purchased = packs * packEdible;
    const consumed = Math.min(line.grams, purchased);
    const cost = packs * offer.packPriceThb;
    goods += cost;
    energy += (consumed / 100) * offer.energyKcalPer100g;
    protein += (consumed / 100) * offer.proteinGPer100g;
    items.push({
      shop: offer.shop,
      vendor: offer.vendor,
      itemId: offer.itemId,
      itemTh: offer.itemTh,
      itemEn: offer.itemEn,
      category: offer.category,
      packs,
      packG: offer.packG,
      packCount: offer.packCount,
      unitPrice: offer.packPriceThb,
      purchasedAsSoldG:
        offer.edibleYieldPct > 0
          ? (purchased * 100) / offer.edibleYieldPct
          : purchased,
      purchasedEdibleG: purchased,
      consumedEdibleG: consumed,
      surplusG: purchased - consumed,
      surplusCost: round2(cost * ((purchased - consumed) / purchased)),
      cost: round2(cost),
      energyKcal: (consumed / 100) * offer.energyKcalPer100g,
      proteinG: (consumed / 100) * offer.proteinGPer100g,
      pricePer100gEdible: offer.pricePer100gEdible,
      marketRef: market.get(offer.itemId) ?? null,
      reason: itemReason(
        {
          offer,
          packEdibleG: packEdible,
          maxPacks: packs,
          capTotalG: Infinity,
        },
        purchased,
        consumed,
        purchased > 0 ? consumed / purchased : 0,
        "self_pick",
      ),
    });
  }

  if (items.length === 0) {
    return {
      mode: "self_pick",
      status: "no_result",
      shop: null,
      currency: "THB",
      budget: input.budgetThb,
      goodsBase: 0,
      serviceFee: 0,
      deliveryFee: 0,
      customerTotal: 0,
      shopPayout: 0,
      budgetGap: input.budgetThb,
      items: [],
      nutrition: nutrientSummary(0, 0, input),
      shopComparison: [],
      reasons: ["ไม่มีรายการที่เลือกในตลาดที่สั่งได้"],
      warnings: [],
    };
  }

  const comparison: ShopTotal[] = [];
  for (const shop of shops) {
    const offersForShop = allOffers.filter((o) => o.orderable && o.shop === shop);
    let complete = true;
    let shopGoods = 0;
    for (const line of lines) {
      const offer = offersForShop
        .filter(
          (o) => o.itemId === line.itemId && !isExcluded(o, input.exclusions),
        )
        .sort((a, b) => a.pricePer100gEdible - b.pricePer100gEdible)[0];
      if (!offer) {
        complete = false;
        break;
      }
      const packEdible = (offer.packG * offer.edibleYieldPct) / 100;
      const packs = Math.max(1, Math.ceil(line.grams / Math.max(packEdible, 0.0001)));
      shopGoods += packs * offer.packPriceThb;
    }
    if (!complete) continue;
    const shopService = shopGoods * SERVICE_FEE_RATE;
    comparison.push({
      shop,
      goodsBase: round2(shopGoods),
      serviceFee: round2(shopService),
      deliveryFee: fee,
      customerTotal: round2(shopGoods + shopService + fee),
      shopPayout: round2(shopGoods),
    });
  }

  const service = goods * SERVICE_FEE_RATE;
  const total = goods + service + fee;
  const itemShops = [...new Set(items.map((item) => item.shop))].sort();
  return {
    mode: "self_pick",
    status: total > input.budgetThb + 0.005 ? "over_budget" : "ok",
    shop: itemShops.join(" + "),
    currency: "THB",
    budget: input.budgetThb,
    goodsBase: round2(goods),
    serviceFee: round2(service),
    deliveryFee: fee,
    customerTotal: round2(total),
    shopPayout: round2(goods),
    budgetGap: round2(input.budgetThb - total),
    items,
    nutrition: nutrientSummary(energy, protein, input),
    shopComparison: comparison,
    reasons: ["เลือกเอง: เลือกของถูกที่สุดต่อรายการจากตลาดที่สั่งได้"],
    warnings: [
      "ระบบไม่รับประกันปลอดสารก่อภูมิแพ้จากการปนเปื้อนข้าม",
      ...(fee > 0 ? ["ค่าส่งเป็นประมาณการจาก Grab Express"] : []),
      "ราคาร้านเป็นข้อมูลจำลองสำหรับเดโม; ราคาตลาดกลาง พณ.จ. 28 ส.ค. 2569 ใช้เป็น benchmark ต่อรายการ",
      ...(itemShops.length > 1
        ? ["ตะกร้านี้รวมของจากหลายตลาด; ต้องรับของแยกตามตลาด"]
        : []),
    ],
  };
}

export function solve(input: SolveInput, allOffers: Offer[]): SolveResult {
  if (input.mode === "self_pick") {
    return solveSelfPick(allOffers, input);
  }

  const cross = solveShop(allOffers, null, input);

  if (cross.best === null) {
    return {
      mode: input.mode,
      status: "no_result",
      shop: null,
      currency: "THB",
      budget: input.budgetThb,
      goodsBase: 0,
      serviceFee: 0,
      deliveryFee: 0,
      customerTotal: 0,
      shopPayout: 0,
      budgetGap: input.budgetThb,
      items: [],
      nutrition: nutrientSummary(0, 0, input),
      shopComparison: [],
      reasons: ["ไม่มีวัตถุดิบเหลือหลังตัดอาหารที่ไม่รับ"],
      warnings: ["ระบบไม่รับประกันปลอดสารก่อภูมิแพ้หรือการปนเปื้อนข้าม"],
    };
  }

  const winner = cross;
  const underBudget = winner.bestUnderBudget !== null;
  const winnerNutrition = nutrientSummary(
    winner.best!.energyKcal,
    winner.best!.proteinG,
    input,
  );
  const status: SolveStatus = !underBudget
    ? "over_budget"
    : !(
          winnerNutrition.energyInRange && winnerNutrition.proteinInRange
        )
      ? "target_gap"
      : "ok";

  return buildResult(
    allOffers,
    winner.candidates,
    winner.best!,
    input,
    status,
    [],
  );
}
