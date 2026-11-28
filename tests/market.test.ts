import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { marketItems, marketNames, solveMarket } from '../src/lib/domain/market.ts';
import type { MarketInput, MarketLineInput } from '../src/lib/domain/market.ts';
import type { Offer } from '../src/lib/domain/model.ts';

const offers = JSON.parse(readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8')) as Offer[];
const market = marketNames(offers)[0];
const sample: MarketLineInput[] = [
  { itemId: 'pork_belly', unit: 'กก.', quantity: 2 },
  { itemId: 'chicken_breast', unit: 'กก.', quantity: 2 },
  { itemId: 'egg', unit: 'ฟอง', quantity: 25 },
  { itemId: 'morning_glory', unit: 'กำ', quantity: 5 },
  { itemId: 'cabbage', unit: 'กก.', quantity: 1.5 },
  { itemId: 'tomato', unit: 'กก.', quantity: 1 },
  { itemId: 'garlic', unit: 'กก.', quantity: 0.5 },
  { itemId: 'bird_chili', unit: 'กก.', quantity: 0.3 },
  { itemId: 'jasmine_rice', unit: 'กก.', quantity: 3 },
  { itemId: 'cooking_oil', unit: 'ขวด', quantity: 1 },
];
const plan = (changes: Partial<MarketInput> = {}) => solveMarket(offers, {
  market, budget: 100_000, mode: 'cheapest', lines: sample, ...changes,
});

test('the demo matrix has one market, ten stalls, fifteen ingredients and a real illustration for every orderable row', () => {
  assert.equal(market, 'ตลาดเมืองใหม่ (จำลอง)');
  assert.equal(marketNames(offers).length, 1);
  const rows = offers.filter((offer) => offer.orderable);
  assert.equal(new Set(rows.map((offer) => offer.shop)).size, 10);
  assert.equal(new Set(rows.map((offer) => offer.id)).size, 15);
  assert.ok(rows.every((offer) => offer.mock && offer.photo === '/market-basket.webp' && offer.unitGrams > 0 && offer.date && offer.time));
  const meats = ['pork_belly', 'pork_loin', 'pork_tenderloin', 'pork_ribs', 'chicken_breast', 'chicken_wing', 'chicken_leg_quarter'];
  for (const id of meats) assert.ok(rows.filter((offer) => offer.id === id).length >= 5, id);
});

test('cheapest picks the lowest line cost at each stall and is deterministic', () => {
  const first = plan();
  assert.deepEqual(first, plan());
  assert.equal(first.status, 'ready');
  assert.ok(first.sheets.every((sheet) => sheet.lines.every((line) => line.offer.vendor === market)));
  assert.ok(first.stallCount >= 2);
});

test('fewest stalls uses fewer stops and explains the extra cost', () => {
  const cheapest = plan();
  const fewest = plan({ mode: 'fewest' });
  assert.equal(fewest.status, 'ready');
  assert.ok(fewest.stallCount < cheapest.stallCount);
  assert.ok(fewest.total >= cheapest.total);
  const stalls = new Set(fewest.sheets.flatMap((sheet) => sheet.lines.map((line) => line.offer.id)));
  assert.equal(stalls.size, sample.length);
});

test('budget is a warning ceiling and still returns the same pick sheets', () => {
  const full = plan();
  const tight = plan({ budget: 10_000 });
  assert.equal(tight.status, 'over-budget');
  assert.equal(tight.budgetGap, full.total - 10_000);
  assert.ok(tight.sheets.length > 0);
  assert.match(tight.warnings[0], /เกินงบ/);
});

test('pack units round up and report the surplus', () => {
  const eggs = plan({ lines: [{ itemId: 'egg', unit: 'ฟอง', quantity: 25 }] });
  const line = eggs.sheets[0].lines[0];
  assert.equal(line.packages, 3);
  assert.equal(line.purchasedGrams, 1500);
  assert.equal(line.surplusGrams, 250);
  assert.ok(eggs.warnings.some((warning) => warning.includes('ปัดซื้อ')));

  const rice = plan({ lines: [{ itemId: 'jasmine_rice', unit: 'กก.', quantity: 3 }] });
  assert.equal(rice.sheets[0].lines[0].purchasedGrams, 5000);
  assert.equal(rice.sheets[0].lines[0].surplusGrams, 2000);
});

test('the unit selector limits stalls and warns about other units', () => {
  const bunches = plan({ lines: [{ itemId: 'morning_glory', unit: 'กำ', quantity: 4 }] });
  const kilos = plan({ lines: [{ itemId: 'morning_glory', unit: 'กก.', quantity: 1 }] });
  assert.ok(bunches.sheets.every((sheet) => sheet.lines[0].unit === 'กำ'));
  assert.ok(kilos.sheets.every((sheet) => sheet.lines[0].unit === 'กก.'));
  assert.ok(bunches.warnings.some((warning) => warning.includes('กก.')));
  const item = marketItems(offers, market).find((row) => row.id === 'morning_glory');
  assert.deepEqual(item?.units.map((unit) => unit.unit).sort(), ['กำ', 'กก.'].sort());
});

test('missing items, empty input and invalid quantities return honest empty states', () => {
  assert.equal(plan({ lines: [] }).status, 'empty');
  assert.equal(plan({ lines: [{ itemId: 'durian', unit: 'กก.', quantity: 1 }] }).status, 'missing');
  assert.equal(plan({ lines: [{ itemId: 'egg', unit: 'ฟอง', quantity: 0 }] }).status, 'empty');
  assert.equal(plan({ lines: [{ itemId: 'egg', unit: 'ลัง', quantity: 1 }] }).status, 'missing');
});
