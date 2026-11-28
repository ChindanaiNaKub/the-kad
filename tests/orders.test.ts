import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { marketNames, solveMarket } from '../src/lib/domain/market.ts';
import type { MarketInput } from '../src/lib/domain/market.ts';
import type { Offer } from '../src/lib/domain/model.ts';
import { accountForToken, authenticate, authenticateSession, changeDisplayName, changePassword, createAccount, createSession, revokeSession } from '../src/lib/server/accounts.ts';
import { listCatalogs, listOffers, replaceOffers } from '../src/lib/server/offers.ts';
import { listOrders, listSellers, placePurchase, setOrderLineStatus } from '../src/lib/server/purchases.ts';

process.env.KAAD_DB_PATH = ':memory:';
const password = 'valid test password';
const snapshot = readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8');

function input(): MarketInput {
  const offers = JSON.parse(snapshot) as Offer[];
  return {
    market: marketNames(offers)[0], budget: 100_000, mode: 'cheapest',
    lines: [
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
    ],
  };
}

test('imports the stall matrix and validates seller stalls', async () => {
  assert.equal(replaceOffers(snapshot), 101);
  assert.equal(replaceOffers(snapshot), 101);
  const offers = listOffers();
  assert.equal(offers.length, 101);
  assert.equal(offers.filter((offer) => offer.mock && offer.orderable).length, 90);
  assert.equal(offers.filter((offer) => !offer.mock && !offer.orderable).length, 11);
  assert.equal(listCatalogs().length, 10);
  const seller = await createAccount('stall@example.test', password, 'Stall', 'seller', listCatalogs()[0]);
  assert.ok(seller);
  assert.equal(await createAccount('bad-stall@example.test', password, 'Bad', 'seller', 'ตลาด (ราคาอ้างอิง)'), null);
  assert.equal(listSellers().length, 1);
});

test('registers, verifies credentials and revokes sessions', async () => {
  const customer = await createAccount('USER@example.test', password, 'Shop', 'business_customer');
  assert.ok(customer);
  assert.equal(customer.email, 'user@example.test');
  assert.equal(await createAccount(customer.email, password, 'Duplicate', 'business_customer'), null);
  assert.equal(await authenticate(customer.email, 'incorrect password'), null);
  assert.deepEqual(await authenticate(customer.email, password), customer);
  const token = createSession(customer.id);
  assert.deepEqual(accountForToken(token), customer);
  revokeSession(token);
  assert.equal(accountForToken(token), null);
});

test('owners can rename their account and a password change revokes every session', async () => {
  const account = await createAccount('owner@example.test', password, 'Owner', 'business_customer');
  const other = await createAccount('other@example.test', password, 'Other', 'business_customer');
  assert.ok(account && other);
  const owner = createSession(account.id);
  const second = createSession(account.id);
  const otherToken = createSession(other.id);
  assert.equal(changeDisplayName(owner, '  ร้านใหม่  '), 'saved');
  assert.deepEqual(accountForToken(owner), { ...account, name: 'ร้านใหม่' });
  const next = 'new valid test password';
  assert.equal(await changePassword(owner, 'wrong password', next), 'incorrect');
  assert.equal(await changePassword(owner, password, next), 'saved');
  assert.equal(accountForToken(owner), null);
  assert.equal(accountForToken(second), null);
  assert.equal(accountForToken(otherToken)?.id, other.id);
  assert.equal(await authenticateSession(account.email, password), null);
  assert.ok(await authenticateSession(account.email, next));
});

test('submits one pick sheet per stall and isolates order access', async () => {
  replaceOffers(snapshot);
  const buyer = await createAccount('buyer@example.test', password, 'Rice curry', 'business_customer');
  assert.ok(buyer);
  const sellers = [];
  for (const [index, catalog] of listCatalogs().entries()) {
    const seller = await createAccount(`seller-${index}@example.test`, password, catalog, 'seller', catalog);
    assert.ok(seller);
    sellers.push(seller);
  }
  const request = input();
  const plan = solveMarket(listOffers(), request);
  assert.equal(plan.status, 'ready');
  const order = { id: randomUUID(), input: request, quote: plan.total };
  assert.ok(placePurchase(sellers[0], order));
  assert.ok(placePurchase(buyer, { ...order, quote: 1 }));
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(placePurchase(buyer, order), null);
  const orders = listOrders(buyer);
  assert.equal(orders.length, plan.sheets.length);
  assert.deepEqual(orders.map((row) => row.shop).sort(), plan.sheets.map((row) => row.stall).sort());
  assert.ok(orders.every((row) => row.market === request.market && row.status === 'submitted' && row.lines.length > 0
    && row.lines.every((line) => line.status === 'pending')));

  const first = orders.find((row) => row.lines.length >= 2);
  assert.ok(first);
  const owner = sellers.find((seller) => seller.name === first.shop);
  const stranger = sellers.find((seller) => seller.name !== first.shop);
  assert.ok(owner && stranger);
  const [outOfStock, ...picked] = first.lines;
  assert.equal(setOrderLineStatus(stranger, first.id, picked[0].id, 'picked'), false);
  assert.equal(setOrderLineStatus(buyer, first.id, picked[0].id, 'picked'), false);
  assert.equal(setOrderLineStatus(owner, first.id, 'missing-line', 'picked'), false);
  assert.equal(setOrderLineStatus(owner, first.id, picked[0].id, 'out'), true);
  assert.equal(setOrderLineStatus(owner, first.id, picked[0].id, 'out'), true);
  assert.equal(setOrderLineStatus(owner, first.id, outOfStock.id, 'out'), true);
  for (const line of picked) assert.equal(setOrderLineStatus(owner, first.id, line.id, 'picked'), true);

  const accepted = listOrders(owner).find((row) => row.id === first.id);
  assert.ok(accepted);
  assert.equal(accepted.status, 'accepted');
  const goods = picked.reduce((sum, line) => sum + line.cost, 0);
  const service = Math.floor((goods * 5 + 50) / 100);
  assert.deepEqual(accepted.totals, { goods, service, total: goods + service });
  assert.ok(goods < first.totals.goods);
  assert.equal(accepted.lines.find((line) => line.id === outOfStock.id)?.status, 'out');
  assert.ok(picked.every((line) => accepted.lines.find((row) => row.id === line.id)?.status === 'picked'));
  assert.equal(setOrderLineStatus(owner, first.id, outOfStock.id, 'picked'), false);
  assert.ok(listOrders(buyer).some((row) => row.id === first.id && row.status === 'accepted'));
});
