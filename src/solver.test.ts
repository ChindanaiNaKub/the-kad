import { describe, expect, it } from "vitest";
import { offers } from "./data";
import {
  DIVERSE_MAX_SHARE,
  SERVICE_FEE_RATE,
  solve,
} from "./solver";
import type { Mode, SolveInput } from "./types";

const demo: SolveInput = {
  budgetThb: 700,
  days: 7,
  people: 2,
  exclusions: ["peanut"],
  mode: "budget_first",
  fulfillment: { type: "pickup" },
};

const modes: Mode[] = [
  "target_first",
  "budget_first",
  "protein_per_baht",
  "diverse",
  "self_pick",
];

const selfPick = [
  { itemId: "jasmine_rice", grams: 4000 },
  { itemId: "chicken_breast", grams: 1000 },
  { itemId: "egg", grams: 800 },
  { itemId: "cabbage", grams: 500 },
  { itemId: "carrot", grams: 500 },
];

describe("solver", () => {
  it("returns a basket for all five modes on the demo job", () => {
    for (const mode of modes) {
      const started = performance.now();
      const result = solve(
        {
          ...demo,
          mode,
          selfPick: mode === "self_pick" ? selfPick : undefined,
        },
        offers,
      );
      const elapsed = performance.now() - started;
      expect(result.items.length, mode).toBeGreaterThan(0);
      expect(result.status, mode).not.toBe("no_result");
      expect(result.customerTotal, mode).toBeLessThanOrEqual(700);
      expect(elapsed, mode).toBeLessThan(200);
      console.log(
        mode,
        result.status,
        result.shop,
        result.items.length,
        result.customerTotal,
        Math.round(result.nutrition.energyPerPersonDay),
        Math.round(result.nutrition.proteinPerPersonDay),
        `${elapsed.toFixed(0)}ms`,
      );
    }
  });

  it("is deterministic", () => {
    const first = solve(demo, offers);
    const second = solve(demo, offers);
    expect(second).toEqual(first);
  });

  it("charges 5% service fee and no fee on pickup", () => {
    const result = solve(demo, offers);
    expect(result.serviceFee).toBeCloseTo(result.goodsBase * SERVICE_FEE_RATE, 1);
    expect(result.deliveryFee).toBe(0);
    expect(result.customerTotal).toBeCloseTo(
      result.goodsBase + result.serviceFee + result.deliveryFee,
      1,
    );
    expect(result.shopPayout).toBeCloseTo(result.goodsBase, 2);
  });

  it("adds the delivery estimate on top of goods and service", () => {
    const result = solve(
      { ...demo, fulfillment: { type: "delivery", km: 5 } },
      offers,
    );
    expect(result.deliveryFee).toBe(50);
    expect(result.customerTotal).toBeCloseTo(
      result.goodsBase * (1 + SERVICE_FEE_RATE) + 50,
      1,
    );
  });

  it("removes excluded allergens from every shop", () => {
    for (const mode of modes) {
      const result = solve(
        {
          ...demo,
          mode,
          selfPick: mode === "self_pick" ? selfPick.filter((l) => l.itemId !== "peanut") : undefined,
        },
        offers,
      );
      expect(
        result.items.some((item) => item.itemId === "peanut"),
        mode,
      ).toBe(false);
    }
    const direct = solve(
      { ...demo, mode: "budget_first", exclusions: ["egg"] },
      offers,
    );
    expect(direct.items.some((item) => item.itemId === "egg")).toBe(false);
  });

  it("rounds self-pick grams up to whole packs and shows surplus", () => {
    const result = solve(
      {
        ...demo,
        mode: "self_pick",
        budgetThb: 1000,
        selfPick: [{ itemId: "jasmine_rice", grams: 700 }],
      },
      offers,
    );
    const rice = result.items.find((item) => item.itemId === "jasmine_rice");
    expect(rice).toBeDefined();
    expect(rice!.packs).toBe(1);
    expect(rice!.purchasedEdibleG).toBeGreaterThanOrEqual(5000);
    expect(rice!.surplusG).toBeGreaterThan(4000);
  });

  it("returns no_result when nothing is orderable after exclusions", () => {
    const allIds = [
      ...new Set(offers.filter((o) => o.orderable).map((o) => o.itemId)),
    ];
    const result = solve(
      { ...demo, mode: "budget_first", exclusions: allIds },
      offers,
    );
    expect(result.status).toBe("no_result");
    expect(result.items).toEqual([]);
  });

  it("reports over_budget instead of returning nothing", () => {
    const result = solve(
      { ...demo, mode: "budget_first", budgetThb: 5 },
      offers,
    );
    expect(result.status).toBe("over_budget");
    expect(result.customerTotal).toBeGreaterThan(5);
    expect(result.budgetGap).toBeLessThan(0);
  });

  it("marks a target-first basket that cannot reach the range", () => {
    const result = solve(
      { ...demo, mode: "target_first", budgetThb: 200 },
      offers,
    );
    expect(["target_gap", "over_budget"]).toContain(result.status);
  });

  it("keeps the diversity rule and eight distinct items", () => {
    const result = solve({ ...demo, mode: "diverse" }, offers);
    expect(result.items.length).toBeGreaterThanOrEqual(8);
    for (const item of result.items) {
      expect(item.purchasedEdibleG / Math.max(1, result.items.reduce((s, i) => s + i.purchasedEdibleG, 0))).toBeLessThanOrEqual(
        DIVERSE_MAX_SHARE + 1e-6,
      );
    }
  });

  it("compares both orderable shops on the same self-pick list", () => {
    const result = solve(
      {
        ...demo,
        mode: "self_pick",
        budgetThb: 1000,
        selfPick: [
          { itemId: "egg", grams: 500 },
          { itemId: "garlic", grams: 250 },
        ],
      },
      offers,
    );
    expect(result.shopComparison).toHaveLength(2);
    for (const total of result.shopComparison) {
      expect(total.customerTotal).toBeCloseTo(
        total.goodsBase * (1 + SERVICE_FEE_RATE) + total.deliveryFee,
        1,
      );
    }
  });

  it("reaches the nutrition range for the demo job in target-first", () => {
    const result = solve({ ...demo, mode: "target_first" }, offers);
    expect(result.status).toBe("ok");
    expect(result.nutrition.energyInRange).toBe(true);
    expect(result.nutrition.proteinInRange).toBe(true);
    expect(result.customerTotal).toBeLessThanOrEqual(700);
  });

  it("builds a cross-shop basket from the mock markets", () => {
    const result = solve({ ...demo, mode: "target_first" }, offers);
    expect(new Set(result.items.map((item) => item.shop)).size).toBeGreaterThanOrEqual(2);
    expect(result.shop).toContain(" + ");
  });

  it("has five meat vendors and five vegetable vendors at Muang Mai", () => {
    const marketOffers = offers.filter(
      (offer) => offer.orderable && offer.shop === "ตลาดเมืองใหม่ (จำลอง)",
    );
    const vendors = [...new Set(marketOffers.map((offer) => offer.vendor))];
    expect(vendors).toHaveLength(10);
    expect(vendors.filter((vendor) => vendor.startsWith("แผงเนื้อ"))).toHaveLength(5);
    expect(vendors.filter((vendor) => vendor.startsWith("แผงผัก"))).toHaveLength(5);
    expect(marketOffers.every((offer) => offer.vendor !== "")).toBe(true);
  });

  it("flags every orderable offer as mock", () => {
    const orderable = offers.filter((offer) => offer.orderable);
    expect(orderable.length).toBeGreaterThan(0);
    expect(orderable.every((offer) => offer.mock)).toBe(true);
    expect(
      orderable.every((offer) => offer.priceBasis === "mock_generated"),
    ).toBe(true);
  });

  it("keeps a loose item in its small purchase step, not a bulk pack", () => {
    const result = solve({ ...demo, mode: "budget_first" }, offers);
    for (const item of result.items.filter(
      (line) => line.itemId === "pork_loin" || line.itemId === "morning_glory",
    )) {
      expect(item.packG).toBeLessThanOrEqual(500);
      expect(item.surplusG).toBeLessThan(item.packs * item.packG);
    }
  });
});
