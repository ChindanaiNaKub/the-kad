import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DEFAULT_INPUT } from '../src/lib/domain/model.ts';
import type { Offer } from '../src/lib/domain/model.ts';
import { solve } from '../src/lib/domain/solver.ts';
import { acceptOrder, getOrders, subscribeToOrders, submitOrder } from '../src/lib/storage/orders.ts';

test('stores a versioned order snapshot, ignores broken entries, and preserves accepted status on retry', (context) => {
  const records = new Map<string, string>();
  const localStorage = {
    get length() { return records.size; },
    key(index: number) { return [...records.keys()][index] ?? null; },
    getItem(key: string) { return records.get(key) ?? null; },
    setItem(key: string, raw: string) { records.set(key, raw); },
  };
  const browser = Object.assign(new EventTarget(), { localStorage });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  context.after(() => { Reflect.deleteProperty(globalThis, 'window'); });
  records.set('another-app', 'keep');
  records.set('the-kad:order:v1:broken', '{');

  const data = JSON.parse(readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8')) as Offer[];
  const { basket } = solve(data, DEFAULT_INPUT);
  assert.ok(basket);
  let notifications = 0;
  const unsubscribe = subscribeToOrders(() => { notifications++; });
  assert.deepEqual(getOrders(), []);

  submitOrder(basket, { kind: 'pickup' }, 'demo');
  const [submitted] = getOrders();
  assert.equal(submitted.status, 'submitted');
  assert.deepEqual(submitted.totals, basket.totals);
  assert.equal(submitted.lines[0].grams, basket.lines[0].purchasedGrams);
  assert.equal(notifications, 1);

  acceptOrder('demo');
  submitOrder(basket, { kind: 'delivery', distance: 'far' }, 'demo');
  acceptOrder('demo');
  const [accepted] = getOrders();
  assert.equal(accepted.status, 'accepted');
  assert.equal(accepted.fulfillment.kind, 'pickup');
  assert.equal(notifications, 2);
  assert.equal(records.get('another-app'), 'keep');

  browser.dispatchEvent(Object.assign(new Event('storage'), { key: 'the-kad:order:v1:demo' }));
  assert.equal(notifications, 3);
  unsubscribe();
  browser.dispatchEvent(Object.assign(new Event('storage'), { key: 'the-kad:order:v1:demo' }));
  assert.equal(notifications, 3);
});
