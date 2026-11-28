import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEFAULT_INPUT } from '../src/lib/domain/model.ts';
import type { Offer, PlanInput } from '../src/lib/domain/model.ts';
import { lineTotals, priceBasket, priceLine } from '../src/lib/domain/pricing.ts';
import { solve } from '../src/lib/domain/solver.ts';

const offers = JSON.parse(readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8')) as Offer[];
const tonPayom = 'กาดต้นพยอม (จำลอง)';
const muangMai = 'ตลาดเมืองใหม่ (จำลอง)';
const findOffer = (id: string, shop = tonPayom) => {
  const match = offers.find((row) => row.id === id && row.shop === shop);
  assert.ok(match, `Missing fixture ${id} at ${shop}`);
  return match;
};
const plan = (changes: Partial<PlanInput> = {}) => solve(offers, { ...DEFAULT_INPUT, ...changes });

test('service is rounded half-up in satang and charged on goods only', () => {
  assert.deepEqual(priceBasket(20_000, 3_000), { goods: 20_000, service: 1_000, delivery: 3_000, total: 24_000 });
  assert.equal(priceBasket(10, 0).service, 1);
  const result = plan();
  assert.ok(result.basket);
  const { lines, totals } = result.basket;
  assert.equal(lineTotals(lines, totals).reduce((sum, value) => sum + value, 0), totals.goods + totals.service);
});

test('egg pricing uses edible yield and charges by pack count instead of egg count', () => {
  const line = priceLine(findOffer('egg'), 660);
  assert.equal(line.neededGrams, 750);
  assert.equal(line.purchasedGrams, 1000);
  assert.equal(line.packs, 2);
  assert.equal(line.offer.packCount, 10);
  assert.equal(line.surplusGrams, 250);
  assert.equal(line.goods, 10_000);
  assert.equal(line.protein, 6.6 * line.offer.protein);
});

test('loose offer prorates the actual weight and has no pack surplus', () => {
  const line = priceLine(findOffer('carrot'), 90);
  assert.equal(line.purchasedGrams, 100);
  assert.equal(line.packs, null);
  assert.equal(line.surplusGrams, 0);
  assert.equal(line.goods, 350);
});

test('budget mode is deterministic and excludes bean derivatives and market rows', () => {
  const result = plan();
  assert.deepEqual(result, plan());
  assert.equal(result.status, 'gap');
  assert.ok(result.basket);
  assert.ok(result.basket.totals.total <= DEFAULT_INPUT.budget);
  assert.ok(result.basket.lines.every((line) => line.offer.orderable && line.offer.shop === result.basket?.shop
    && line.offer.id !== 'mung_bean' && !line.offer.allergens.some((tag) => ['soy', 'peanut', 'tree_nut'].includes(tag))));
  assert.ok(result.basket.lines.length >= 5);
  assert.ok(new Set(result.basket.lines.map((line) => line.offer.category)).size >= 3);
});

test('budget includes delivery, and a very small budget is reported honestly', () => {
  const result = plan({ fulfillment: { kind: 'delivery', distance: 'far' } });
  assert.ok(result.basket);
  assert.equal(result.basket.totals.delivery, 7000);
  assert.ok(result.basket.totals.total <= DEFAULT_INPUT.budget);
  assert.equal(plan({ budget: 100 }).status, 'over-budget');
});

test('target mode reports the extra budget and can find an in-target basket when the budget is raised', () => {
  const low = plan({ mode: 'target' });
  assert.equal(low.status, 'over-budget');
  assert.ok(low.extraForTarget && low.extraForTarget > 0);
  const high = plan({ mode: 'target', budget: 100_000 });
  assert.equal(high.status, 'ready');
  assert.ok(high.basket?.inTarget);
  assert.ok(high.basket.totals.total <= 100_000);
});

test('protein mode finds at least as much protein as budget mode for the demo', () => {
  const protein = plan({ mode: 'protein' }).basket;
  const closest = plan().basket;
  assert.ok(protein && closest);
  assert.ok(protein.protein >= closest.protein);
  assert.ok(protein.totals.total <= DEFAULT_INPUT.budget);
});

test('variety mode respects minimum variety and maximum share', () => {
  const basket = plan({ mode: 'variety' }).basket;
  assert.ok(basket);
  const grams = basket.lines.reduce((sum, line) => sum + line.edibleGrams, 0);
  assert.ok(basket.lines.length >= 8);
  assert.ok(basket.lines.every((line) => line.edibleGrams * 5 <= grams * 2));
  assert.ok(basket.totals.total <= DEFAULT_INPUT.budget);
});

test('manual mode compares the same edible quantities and marks shops missing ingredients', () => {
  const manual = { chicken_breast: 300, mackerel: 300, carrot: 250, cabbage: 200 };
  const result = plan({ mode: 'manual', manual });
  assert.equal(result.comparisons.find((row) => row.shop === muangMai)?.basket, undefined);
  assert.deepEqual(result.comparisons.find((row) => row.shop === muangMai)?.missing, [findOffer('mackerel').name]);
  assert.equal(result.basket?.shop, tonPayom);
  assert.deepEqual(Object.fromEntries(result.basket!.lines.map((line) => [line.offer.id, line.edibleGrams])), manual);
  const oversized = plan({ mode: 'manual', manual: { ...manual, jasmine_rice: 200_000 } });
  assert.equal(oversized.status, 'infeasible');
  assert.ok(oversized.basket?.violations.length);
});

test('missing manual input, invalid form values, and empty catalogue return empty states', () => {
  assert.equal(plan({ mode: 'manual' }).status, 'empty');
  assert.equal(plan({ days: 0 }).status, 'empty');
  assert.equal(solve([], DEFAULT_INPUT).status, 'empty');
});
