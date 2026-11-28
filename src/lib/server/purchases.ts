import { listOffers } from './offers.ts';
import { BUSINESS_MODES, householdOffers, planPurchase } from '../domain/business.ts';
import type { BusinessInput, SellerOption, SupplyGroup } from '../domain/business.ts';
import { EXCLUSIONS, MODES } from '../domain/model.ts';
import type { Fulfillment, PlanInput } from '../domain/model.ts';
import type { Order } from '../domain/order.ts';
import { solve } from '../domain/solver.ts';
import type { Account } from './accounts.ts';
import { db } from './db.ts';

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const member = <T extends string>(value: unknown, options: readonly T[]): value is T =>
  options.some((option) => option === value);
const validIds = (value: unknown, knownIds: Set<string>): value is string[] =>
  Array.isArray(value) && value.length <= knownIds.size && value.every((id) => typeof id === 'string' && knownIds.has(id));
const quantities = (value: unknown, max: number, knownIds: Set<string>): value is Record<string, number> =>
  object(value) && Object.keys(value).length <= knownIds.size
  && Object.entries(value).every(([id, grams]) => knownIds.has(id) && integer(grams, 1, max));

function fulfillmentOf(value: unknown): Fulfillment | null {
  if (!object(value)) return null;
  if (value.kind === 'pickup') return { kind: 'pickup' };
  if (value.kind === 'delivery' && member(value.distance, ['near', 'middle', 'far'] as const)) {
    return { kind: 'delivery', distance: value.distance };
  }
  return null;
}

export function listSellers(): SellerOption[] {
  const sellers = db().prepare(`
    SELECT id, name, catalog FROM users
    WHERE role = 'seller' AND EXISTS (SELECT 1 FROM offers WHERE shop = users.catalog AND orderable = 1)
    ORDER BY users.rowid
  `).all() as SellerOption[];
  return sellers.map((seller) => ({ ...seller }));
}

export function listOrders(account: Account): Order[] {
  const query = account.role === 'seller'
    ? 'SELECT snapshot, status FROM orders WHERE seller_id = ? ORDER BY created_at DESC, id DESC LIMIT 100'
    : 'SELECT snapshot, status FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 100';
  return db().prepare(query).all(account.id).map((row) => ({
    ...JSON.parse(String(row.snapshot)), status: row.status,
  }));
}

export function acceptPurchase(account: Account, id: string): boolean {
  if (account.role !== 'seller') return false;
  return Boolean(db().prepare("UPDATE orders SET status = 'accepted' WHERE id = ? AND seller_id = ?").run(id, account.id).changes);
}

export function placePurchase(account: Account, payload: unknown): string | null {
  if (account.role === 'seller' || !object(payload) || !object(payload.input)
    || typeof payload.id !== 'string' || !/^[a-f\d-]{36}$/i.test(payload.id)) return 'ข้อมูลออเดอร์ไม่ถูกต้อง';
  const { input, id } = payload;
  const database = db();
  const requestPrefix = account.id + ':' + id;
  if (database.prepare('SELECT 1 FROM orders WHERE id = ?').get(requestPrefix + ':0')) return null;
  const fulfillment = fulfillmentOf(input.fulfillment);
  if (!fulfillment || !integer(input.budget, 1, 10_000_000)) return 'ตรวจงบและวิธีรับของ';
  const offers = listOffers();
  const knownIds = new Set(offers.filter((row) => row.orderable).map((row) => row.id));
  let groups: SupplyGroup[];
  if (account.role === 'general_customer') {
    if (!member(input.mode, MODES.map((mode) => mode.id))
      || !integer(input.days, 1, 30) || !integer(input.people, 1, 20)
      || !Array.isArray(input.exclusions) || input.exclusions.length > EXCLUSIONS.length
      || !input.exclusions.every((item) => member(item, EXCLUSIONS.map((option) => option.id)))
      || !validIds(input.omittedIds, knownIds) || !quantities(input.manual, 300_000, knownIds)) return 'ข้อมูลตะกร้าไม่ถูกต้อง';
    const plan: PlanInput = {
      mode: input.mode, budget: input.budget, days: input.days, people: input.people, fulfillment,
      exclusions: input.exclusions, omittedIds: input.omittedIds, manual: input.manual,
    };
    const sellers = listSellers();
    const seller = sellers.find((entry) => entry.id === payload.sellerId);
    if (!seller) return 'กรุณาเลือกผู้ขายที่ลงทะเบียนสำหรับตะกร้านี้';
    const result = solve(householdOffers(offers, sellers), plan);
    const basket = result.comparisons.find((item) => item.shop === seller.catalog)?.basket;
    if (!basket || basket.violations.length || basket.totals.total > input.budget
      || (plan.mode === 'target' && !basket.inTarget)) return 'ตะกร้านี้ส่งไม่ได้ กรุณาคำนวณใหม่';
    groups = [{ seller, lines: basket.lines, totals: basket.totals }];
  } else {
    if (!integer(input.servings, 1, 500) || !member(input.mode, BUSINESS_MODES.map(([mode]) => mode))
      || !quantities(input.gramsPerServing, 5000, knownIds)) return 'ตรวจจำนวนมื้อและกรัมต่อมื้อ';
    const plan: BusinessInput = {
      mode: input.mode, budget: input.budget, servings: input.servings, fulfillment, gramsPerServing: input.gramsPerServing,
    };
    const result = planPurchase(offers, listSellers(), plan);
    if (!result.groups) return result.error ?? 'จัดตะกร้าไม่ได้';
    groups = result.groups;
  }

  const quote = groups.reduce((sum, group) => sum + group.totals.total, 0);
  if (quote !== payload.quote) return 'ราคาตะกร้าเปลี่ยน กรุณาคำนวณใหม่';
  if (account.role === 'business_customer' && JSON.stringify(groups.map((group) => group.seller.id)) !== JSON.stringify(payload.sellerIds)) return 'รายชื่อผู้ขายเปลี่ยน กรุณาคำนวณใหม่';

  database.exec('BEGIN IMMEDIATE');
  try {
    const insert = database.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING');
    const createdAt = new Date().toISOString();
    for (const [index, group] of groups.entries()) {
      const order: Order = {
        id: requestPrefix + ':' + index, shop: group.seller.name, createdAt, status: 'submitted', fulfillment, totals: group.totals,
        lines: group.lines.map((line) => ({
          id: line.offer.id, name: line.offer.name, grams: line.purchasedGrams, packs: line.packs,
          packCount: line.offer.packCount, surplus: line.surplusGrams,
        })),
      };
      insert.run(order.id, account.id, group.seller.id, createdAt, order.status, JSON.stringify(order));
    }
    database.exec('COMMIT');
    return null;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
