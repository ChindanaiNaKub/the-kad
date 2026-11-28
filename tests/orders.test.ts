import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { offers } from '../src/lib/data/offers.ts';
import { planPurchase } from '../src/lib/domain/business.ts';
import { DEFAULT_INPUT } from '../src/lib/domain/model.ts';
import { solve } from '../src/lib/domain/solver.ts';
import { accountForToken, authenticate, createAccount, createSession, revokeSession } from '../src/lib/server/accounts.ts';
import { acceptPurchase, listOrders, listSellers, placePurchase } from '../src/lib/server/purchases.ts';

process.env.KAAD_DB_PATH = ':memory:';
const password = 'valid test password';

test('registers a General Customer, verifies credentials, and revokes the session', async () => {
  const customer = await createAccount('USER@example.test', password, 'General', 'general_customer');
  assert.ok(customer);
  assert.equal(customer.email, 'user@example.test');
  assert.equal(await createAccount(customer.email, password, 'Duplicate', 'general_customer'), null);
  assert.equal(await authenticate(customer.email, 'incorrect password'), null);
  assert.deepEqual(await authenticate(customer.email, password), customer);
  const token = createSession(customer.id);
  assert.deepEqual(accountForToken(token), customer);
  revokeSession(token);
  assert.equal(accountForToken(token), null);
});

test('mixes catalog suppliers for Business Customer and isolates buy and sell order access', async () => {
  const buyer = await createAccount('buyer@example.test', password, 'Cafe', 'business_customer');
  const seller1 = await createAccount('first@example.test', password, 'First', 'seller', 'Big C Online');
  const seller2 = await createAccount('second@example.test', password, 'Second', 'seller', 'Makro');
  const general = await authenticate('user@example.test', password);
  assert.ok(buyer && seller1 && seller2 && general);
  const input = { mode: 'diverse', budget: 1_000_000, servings: 2,
    gramsPerServing: { jasmine_rice: 100, chicken_breast: 100 }, fulfillment: { kind: 'pickup' } } as const;
  const result = planPurchase(offers, listSellers(), input);
  assert.equal(result.groups?.length, 2);
  assert.equal(planPurchase(offers, listSellers(), { ...input, mode: 'fewer' }).groups?.length, 1);
  assert.ok((planPurchase(offers, listSellers(), { ...input, mode: 'value' }).cost ?? Infinity) <= result.cost!);
  const order = { id: randomUUID(), input, quote: result.cost, sellerIds: result.groups?.map((group) => group.seller.id) };
  assert.ok(placePurchase(seller1, order));
  assert.ok(placePurchase(buyer, { ...order, quote: 1 }));
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(listOrders(buyer).length, 2);
  assert.equal(listOrders(general).length, 0);
  const [first] = listOrders(seller1);
  const [second] = listOrders(seller2);
  assert.ok(first && second);
  assert.equal(acceptPurchase(buyer, first.id), false);
  assert.equal(acceptPurchase(seller1, second.id), false);
  assert.equal(acceptPurchase(seller1, first.id), true);
  assert.ok(listOrders(buyer).some((entry) => entry.id === first.id && entry.status === 'accepted'));

  const basket = solve(offers, DEFAULT_INPUT).basket;
  assert.ok(basket);
  const seller = listSellers().find((entry) => entry.catalog === basket.shop);
  assert.ok(seller);
  assert.equal(placePurchase(general, { id: randomUUID(), input: DEFAULT_INPUT, quote: basket.totals.total, sellerId: seller.id }), null);
  assert.equal(listOrders(general).length, 1);
  assert.equal(listOrders(buyer).length, 2);
});
