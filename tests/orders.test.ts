import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { householdOffers, planPurchase } from '../src/lib/domain/business.ts';
import { DEFAULT_INPUT } from '../src/lib/domain/model.ts';
import type { PlanInput } from '../src/lib/domain/model.ts';
import { solve } from '../src/lib/domain/solver.ts';
import { accountForToken, authenticate, authenticateSession, changeDisplayName, changePassword, createAccount, createSession, revokeSession } from '../src/lib/server/accounts.ts';
import { listCatalogs, listCustomerOffers, listOffers, replaceOffers } from '../src/lib/server/offers.ts';
import { acceptPurchase, listOrders, listSellers, placePurchase } from '../src/lib/server/purchases.ts';
import { addSellerIngredient, listCustomerDraftIngredients, listSellerIngredients, setSellerIngredientPrice, setSellerIngredientStatus } from '../src/lib/server/seller-ingredients.ts';

process.env.KAAD_DB_PATH = ':memory:';
const password = 'valid test password';
const snapshot = readFileSync(new URL('../src/lib/data/offers.generated.json', import.meta.url), 'utf8');

test('imports market offers once per stall and keeps reference prices separate', () => {
  assert.equal(replaceOffers(snapshot), 108);
  assert.equal(replaceOffers(snapshot), 108);
  const offers = listOffers();
  assert.equal(offers.length, 108);
  assert.equal(offers.filter((offer) => offer.mock && offer.orderable && !offer.source).length, 83);
  assert.equal(offers.filter((offer) => !offer.mock && !offer.orderable && offer.source.startsWith('https://')).length, 25);
  const chicken = offers.filter((offer) => offer.shop === 'ตลาดเมืองใหม่ (จำลอง)' && offer.id === 'chicken_breast');
  assert.equal(new Set(chicken.map((offer) => offer.vendor)).size, 2);
  const [first] = JSON.parse(snapshot);
  assert.throws(() => replaceOffers(JSON.stringify([first, first])), /UNIQUE constraint failed/);
  assert.deepEqual(listOffers(), offers);
});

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

test('only a live session can update its own display name', async () => {
  const account = await createAccount('display-name@example.test', password, 'Original', 'business_customer');
  assert.ok(account);
  const owner = createSession(account.id);
  assert.equal(changeDisplayName(undefined, 'Anonymous'), 'signed-out');
  assert.equal(changeDisplayName(owner, ' '), 'invalid');
  assert.equal(changeDisplayName(owner, 'ช'.repeat(81)), 'invalid');
  assert.equal(changeDisplayName(owner, 'prefix\u202Esuffix'), 'invalid');
  assert.equal(changeDisplayName(owner, '  ชื่อใหม่  '), 'saved');
  assert.deepEqual(accountForToken(owner), { ...account, name: 'ชื่อใหม่' });
  revokeSession(owner);
  assert.equal(changeDisplayName(owner, 'Revoked'), 'signed-out');
});

test('changing a password requires the current password and revokes every session for that account', async () => {
  const account = await createAccount('change-password@example.test', password, 'Owner', 'general_customer');
  const other = await createAccount('other-session@example.test', password, 'Other', 'general_customer');
  assert.ok(account && other);
  const owner = createSession(account.id);
  const second = createSession(account.id);
  const otherToken = createSession(other.id);
  const next = 'new valid test password';

  assert.equal(await changePassword(undefined, password, next), 'signed-out');
  assert.equal(await changePassword(owner, password, password), 'invalid');
  assert.equal(await changePassword(owner, password, 'short'), 'invalid');
  assert.equal(await changePassword(owner, 'wrong password', next), 'incorrect');
  assert.ok(accountForToken(owner));
  const concurrent = await Promise.all([
    changePassword(owner, password, next),
    changePassword(second, password, next),
  ]);
  assert.deepEqual(concurrent.sort(), ['saved', 'signed-out']);
  assert.equal(accountForToken(owner), null);
  assert.equal(accountForToken(second), null);
  assert.equal(accountForToken(otherToken)?.id, other.id);
  assert.equal(await authenticateSession(account.email, password), null);
  const session = await authenticateSession(account.email, next);
  assert.equal(accountForToken(session?.token)?.id, account.id);
});

test('password change attempts are limited across sessions of the same account', async () => {
  const account = await createAccount('change-limit@example.test', password, 'Owner', 'general_customer');
  assert.ok(account);
  const owner = createSession(account.id);
  const second = createSession(account.id);
  const next = 'new valid test password';
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal(await changePassword(owner, 'wrong password', next), 'incorrect');
  }
  assert.equal(await changePassword(second, password, next), 'limited');
  assert.equal(accountForToken(second)?.id, account.id);
});

test('mixes catalog suppliers for Business Customer and isolates buy and sell order access', async () => {
  replaceOffers(snapshot);
  const offers = listOffers();
  const buyer = await createAccount('buyer@example.test', password, 'Cafe', 'business_customer');
  const [catalog1, catalog2, catalog3] = listCatalogs();
  const seller1 = await createAccount('first@example.test', password, 'First', 'seller', catalog1);
  const seller2 = await createAccount('second@example.test', password, 'Second', 'seller', catalog2);
  const seller3 = await createAccount('third@example.test', password, 'Third', 'seller', catalog3);
  assert.equal(await createAccount('invalid@example.test', password, 'Invalid', 'seller', 'ตลาด (ราคาอ้างอิง)'), null);
  const general = await authenticate('user@example.test', password);
  assert.ok(buyer && seller1 && seller2 && seller3 && general);
  const input = { mode: 'diverse', budget: 1_000_000, servings: 2,
    gramsPerServing: { jasmine_rice: 100, chicken_breast: 100, garlic: 10 }, fulfillment: { kind: 'pickup' } } as const;
  const result = planPurchase(offers, listSellers(), input);
  assert.equal(result.groups?.length, 3);
  assert.equal(planPurchase(offers, listSellers(), { ...input, mode: 'fewer' }).groups?.length, 1);
  assert.ok((planPurchase(offers, listSellers(), { ...input, mode: 'value' }).cost ?? Infinity) <= result.cost!);
  const order = { id: randomUUID(), input, quote: result.cost, sellerIds: result.groups?.map((group) => group.seller.id) };
  assert.ok(placePurchase(seller1, order));
  assert.ok(placePurchase(buyer, { ...order, quote: 1 }));
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(listOrders(buyer).length, 3);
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
  const catalogOwner = [seller1, seller2, seller3].find((entry) => entry.id === seller.id);
  assert.ok(catalogOwner);
  const ingredientId = basket.lines[0].offer.id;
  const stockKey = 'catalog:' + ingredientId;
  assert.equal(setSellerIngredientStatus(catalogOwner, stockKey, 'out-of-stock'), true);
  assert.ok(!householdOffers(offers, listSellers()).some((offer) => offer.orderable && offer.shop === seller.catalog && offer.id === ingredientId));
  assert.ok(placePurchase(general, { id: randomUUID(), input: DEFAULT_INPUT, quote: basket.totals.total, sellerId: seller.id }));
  assert.equal(setSellerIngredientStatus(catalogOwner, stockKey, 'available'), true);
  assert.equal(listOrders(general).length, 1);
  assert.equal(listOrders(buyer).length, 3);
});

test('sellers can draft ingredient names independently of the shared offer catalog', async () => {
  replaceOffers(snapshot);
  const [catalog] = listCatalogs();
  const seller = await createAccount('draft-owner@example.test', password, 'Draft owner', 'seller', catalog);
  const other = await createAccount('draft-other@example.test', password, 'Other shop', 'seller', catalog);
  const buyer = await createAccount('draft-buyer@example.test', password, 'Buyer', 'general_customer');
  assert.ok(seller && other && buyer);
  assert.equal(addSellerIngredient(buyer, 'มะเขือเทศเชอร์รี', 'veg'), 'forbidden');
  assert.equal(addSellerIngredient(seller, ' ', 'veg'), 'invalid');
  assert.equal(addSellerIngredient(seller, 'มะเขือเทศเชอร์รี', ''), 'invalid-category');
  assert.equal(addSellerIngredient(seller, 'มะเขือเทศเชอร์รี', 'unknown'), 'invalid-category');
  assert.equal(addSellerIngredient(seller, '  มะเขือเทศเชอร์รี  ', 'veg'), 'saved');
  assert.equal(addSellerIngredient(seller, 'มะเขือเทศเชอร์รี', 'fat'), 'duplicate');
  assert.ok(listSellerIngredients(other).every(({ source }) => source === 'catalog'));
  assert.equal(addSellerIngredient(other, 'มะเขือเทศเชอร์รี', 'veg'), 'saved');
  assert.deepEqual(listSellerIngredients(buyer), []);
  replaceOffers(snapshot);
  const items = listSellerIngredients(seller);
  const draft = items.find(({ source }) => source === 'draft');
  const catalogItem = items.find(({ source }) => source === 'catalog');
  assert.ok(draft && catalogItem);
  assert.equal(Object.getPrototypeOf(draft), Object.prototype);
  assert.equal(Object.getPrototypeOf(catalogItem), Object.prototype);
  assert.equal(draft.name, 'มะเขือเทศเชอร์รี');
  assert.equal(draft.category, 'veg');
  assert.equal(draft.status, 'available');
  assert.deepEqual(listCustomerDraftIngredients().map(({ category }) => category), ['veg', 'veg']);
  assert.equal(setSellerIngredientStatus(other, draft.key, 'deleted'), false);
  assert.equal(setSellerIngredientStatus(seller, draft.key, 'out-of-stock'), true);
  assert.ok(!listCustomerDraftIngredients().some(({ seller: name }) => name === seller.name));
  assert.equal(listSellerIngredients(seller).find(({ key }) => key === draft.key)?.status, 'out-of-stock');
  assert.equal(setSellerIngredientStatus(seller, draft.key, 'deleted'), true);
  assert.equal(setSellerIngredientStatus(seller, draft.key, 'available'), false);
  assert.ok(!listSellerIngredients(seller).some(({ key }) => key === draft.key));
  assert.equal(addSellerIngredient(seller, draft.name, 'fat'), 'saved');
  assert.equal(listSellerIngredients(seller).find(({ key }) => key === draft.key)?.status, 'available');
  assert.ok(listCustomerDraftIngredients().some(({ seller: name, category }) => name === seller.name && category === 'veg'));
  assert.equal(setSellerIngredientStatus(seller, catalogItem.key, 'deleted'), true);
  assert.equal(listSellerIngredients(other).find(({ key }) => key === catalogItem.key)?.status, 'available');
  replaceOffers(snapshot);
  assert.ok(!listSellerIngredients(seller).some(({ key }) => key === catalogItem.key));
  assert.ok(!listOffers().some(({ name }) => name === 'มะเขือเทศเชอร์รี'));
});

test('publishes seller-priced ingredients and only the owner can edit the price', async () => {
  const catalog = listCatalogs().find((name) => name.includes('ต้นพยอม'));
  assert.ok(catalog);
  const seller = await createAccount('listed-owner@example.test', password, 'Listing owner', 'seller', catalog);
  const other = await createAccount('listed-other@example.test', password, 'Other owner', 'seller', catalog);
  const buyer = await createAccount('listed-buyer@example.test', password, 'Buyer', 'general_customer');
  const business = await createAccount('listed-business@example.test', password, 'Business', 'business_customer');
  assert.ok(seller && other && buyer && business);
  const name = 'ปลาแพ็กทดสอบ';
  const listing = { soldAs: 'pack', grams: 200, price: 4500, energy: 140, protein: 20, yieldPercent: 80, tags: ['fish'] };
  assert.equal(addSellerIngredient(seller, name, 'protein'), 'saved');
  assert.ok(listCustomerDraftIngredients().some((item) => item.name === name));
  assert.equal(addSellerIngredient(seller, name, 'protein', { ...listing, grams: 0 }), 'invalid-listing');
  assert.equal(addSellerIngredient(seller, name, 'protein', listing), 'saved');
  assert.ok(!listCustomerDraftIngredients().some((item) => item.name === name));
  const item = listSellerIngredients(seller).find((entry) => entry.name === name);
  const sellers = listSellers();
  const offers = listCustomerOffers(sellers);
  const offer = offers.find((entry) => entry.name === name);
  assert.ok(item && offer);
  assert.equal(item.price, 4500);
  assert.equal(offer.shop, 'seller:' + seller.id);
  assert.equal(offer.unitPrice, 2813);
  assert.equal(setSellerIngredientPrice(other, item.key, 5000), false);
  assert.equal(setSellerIngredientPrice(seller, item.key, 0), false);

  const input: PlanInput = { ...DEFAULT_INPUT, mode: 'manual', exclusions: [],
    manual: { jasmine_rice: 100, chicken_breast: 100, cabbage: 100, carrot: 100, [offer.id]: 100 } };
  const plan = solve(householdOffers(offers, sellers), input);
  assert.ok(plan.basket && !plan.basket.violations.length);
  assert.ok(!solve(householdOffers(offers, sellers), { ...input, exclusions: ['fish'] }).basket);
  const order = { id: randomUUID(), input, quote: plan.basket.totals.total, sellerId: seller.id };
  assert.ok(placePurchase(buyer, { ...order, sellerId: other.id }));
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(listOrders(seller)[0].lines.find((line) => line.id === offer.id)?.grams, 200);

  assert.equal(setSellerIngredientPrice(seller, item.key, 5000), true);
  const updatedOffers = listCustomerOffers(listSellers());
  assert.deepEqual(updatedOffers.find((entry) => entry.id === offer.id), { ...offer, packPrice: 5000, unitPrice: 3125 });
  assert.ok(placePurchase(buyer, { ...order, id: randomUUID() }));
  const businessInput = { mode: 'value', budget: 8000, servings: 1, fulfillment: { kind: 'pickup' }, gramsPerServing: { [offer.id]: 100 } } as const;
  const businessPlan = planPurchase(updatedOffers, listSellers(), businessInput);
  assert.equal(businessPlan.cost, 5250);
  assert.equal(placePurchase(business, { id: randomUUID(), input: businessInput, quote: businessPlan.cost, sellerIds: [seller.id] }), null);
  assert.equal(setSellerIngredientStatus(seller, item.key, 'out-of-stock'), true);
  assert.ok(!listCustomerOffers(listSellers()).some((entry) => entry.id === offer.id));
  assert.ok(placePurchase(business, { id: randomUUID(), input: businessInput, quote: businessPlan.cost, sellerIds: [seller.id] }));
});

test('catalog prices are editable per seller and are checked when submitting an order', async () => {
  const catalog = listCatalogs().find((name) => name.includes('ต้นพยอม'));
  assert.ok(catalog);
  const seller = await createAccount('catalog-price@example.test', password, 'Price owner', 'seller', catalog);
  const other = await createAccount('catalog-price-other@example.test', password, 'Other price owner', 'seller', catalog);
  const buyer = await createAccount('catalog-price-buyer@example.test', password, 'Buyer', 'business_customer');
  assert.ok(seller && other && buyer);
  const item = listSellerIngredients(seller).find(({ key }) => key === 'catalog:carrot');
  const base = listOffers().find((offer) => offer.orderable && offer.shop === catalog && offer.id === 'carrot');
  assert.ok(item && base);
  assert.equal(item.price, base.packPrice);
  assert.equal(item.unitGrams, base.packGrams);
  assert.equal(setSellerIngredientPrice(buyer, item.key, 1), false);
  assert.equal(setSellerIngredientPrice(seller, 'catalog:missing', 1), false);
  assert.equal(setSellerIngredientPrice(seller, item.key, 1), true);
  assert.equal(listSellerIngredients(other).find(({ key }) => key === item.key)?.price, base.packPrice);
  replaceOffers(snapshot);
  const sellers = listSellers();
  const offers = listCustomerOffers(sellers);
  const own = offers.find((offer) => offer.shop === 'seller:' + seller.id && offer.id === base.id);
  assert.deepEqual(own, { ...base, shop: 'seller:' + seller.id, sellerListed: true, packPrice: 1, unitPrice: Math.round(100 / (base.packGrams * base.yieldRatio)), date: own?.date });
  assert.equal(listOffers().find((offer) => offer.shop === catalog && offer.id === base.id)?.packPrice, base.packPrice);
  const input = { mode: 'value', budget: 8000, servings: 1, fulfillment: { kind: 'pickup' }, gramsPerServing: { carrot: 100 } } as const;
  const plan = planPurchase(offers, sellers, input);
  assert.equal(plan.groups?.[0]?.seller.id, seller.id);
  const order = { id: randomUUID(), input, quote: plan.cost, sellerIds: [seller.id] };
  assert.equal(placePurchase(buyer, order), null);
  assert.equal(setSellerIngredientPrice(seller, item.key, 100), true);
  assert.ok(placePurchase(buyer, { ...order, id: randomUUID() }));
  assert.equal(listOrders(seller)[0].totals.total, plan.cost);
});
