import { MARKET_MODES, solveMarket } from '../domain/market.ts';
import type { MarketInput } from '../domain/market.ts';
import type { Order, OrderLineStatus } from '../domain/order.ts';
import type { SellerOption } from '../domain/model.ts';
import type { Account } from './accounts.ts';
import { db } from './db.ts';
import { listOffers } from './offers.ts';

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;

export function listSellers(): SellerOption[] {
  return db().prepare(`
    SELECT id, name, catalog FROM users
    WHERE role = 'seller' AND catalog IN (SELECT DISTINCT shop FROM offers WHERE orderable = 1)
    ORDER BY rowid
  `).all().map((row) => ({ id: String(row.id), name: String(row.name), catalog: String(row.catalog) }));
}

export function listOrders(account: Account): Order[] {
  const query = account.role === 'seller'
    ? 'SELECT snapshot, status FROM orders WHERE seller_id = ? ORDER BY created_at DESC, id DESC LIMIT 100'
    : 'SELECT snapshot, status FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 100';
  return db().prepare(query).all(account.id).map((row) => {
    const order = JSON.parse(String(row.snapshot)) as Order;
    const status = row.status as Order['status'];
    return {
      ...order, status,
      lines: order.lines.map((line) => ({
        ...line, status: line.status ?? (status === 'accepted' ? 'picked' : 'pending'),
      })),
    };
  });
}

export function setOrderLineStatus(account: Account, id: string, lineId: string, status: OrderLineStatus): boolean {
  if (account.role !== 'seller') return false;
  if (status !== 'pending' && status !== 'picked' && status !== 'out') return false;
  const database = db();
  database.exec('BEGIN IMMEDIATE');
  try {
    const row = database.prepare('SELECT snapshot, status FROM orders WHERE id = ? AND seller_id = ?').get(id, account.id);
    if (!row || row.status === 'accepted') { database.exec('COMMIT'); return false; }
    const order = JSON.parse(String(row.snapshot)) as Order;
    for (const entry of order.lines) entry.status ??= 'pending';
    const line = order.lines.find((entry) => entry.id === lineId);
    if (!line) { database.exec('COMMIT'); return false; }
    if (line.status === status) { database.exec('COMMIT'); return true; }
    line.status = status;
    if (order.lines.every((entry) => entry.status !== 'pending')) {
      const goods = order.lines.filter((entry) => entry.status === 'picked').reduce((sum, entry) => sum + entry.cost, 0);
      const service = Math.floor((goods * 5 + 50) / 100);
      order.status = 'accepted';
      order.totals = { goods, service, total: goods + service };
    }
    const changed = Boolean(database.prepare('UPDATE orders SET status = ?, snapshot = ? WHERE id = ? AND seller_id = ?')
      .run(order.status, JSON.stringify(order), id, account.id).changes);
    database.exec('COMMIT');
    return changed;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function readInput(value: unknown): MarketInput | string {
  if (!object(value) || typeof value.market !== 'string' || !value.market
    || !integer(value.budget, 1, 10_000_000)
    || !MARKET_MODES.some((mode) => mode.id === value.mode)
    || !Array.isArray(value.lines) || !value.lines.length || value.lines.length > 30) return 'ข้อมูลตะกร้าไม่ถูกต้อง';
  const lines = [];
  for (const row of value.lines) {
    if (!object(row) || typeof row.itemId !== 'string' || !row.itemId || row.itemId.length > 100
      || typeof row.unit !== 'string' || !row.unit || row.unit.length > 20
      || typeof row.quantity !== 'number' || !Number.isFinite(row.quantity) || row.quantity <= 0 || row.quantity > 100_000) {
      return 'ตรวจปริมาณและหน่วยของวัตถุดิบอีกครั้ง';
    }
    lines.push({ itemId: row.itemId, unit: row.unit, quantity: row.quantity });
  }
  return { market: value.market, budget: value.budget, mode: value.mode as MarketInput['mode'], lines };
}

export function placePurchase(account: Account, payload: unknown): string | null {
  if (account.role !== 'business_customer' || !object(payload)
    || typeof payload.id !== 'string' || !/^[a-f\d-]{36}$/i.test(payload.id)) return 'ข้อมูลออเดอร์ไม่ถูกต้อง';
  const input = readInput(payload.input);
  if (typeof input === 'string') return input;
  const plan = solveMarket(listOffers(), input);
  if (plan.status === 'empty' || plan.status === 'missing' || !plan.sheets.length) return 'ตะกร้านี้ยังส่งไม่ได้ กรุณาตรวจรายการ';
  if (plan.total !== payload.quote) return 'ราคาตะกร้าเปลี่ยน กรุณาคำนวณใหม่';
  const sellers = listSellers();
  const picked = plan.sheets.map((sheet) => {
    const seller = sellers.find((entry) => entry.catalog === sheet.stall);
    return seller ? { sheet, seller } : null;
  });
  if (picked.some((row) => !row)) return 'ยังไม่มีบัญชีแผงสำหรับรายการนี้';

  const database = db();
  const requestPrefix = account.id + ':' + payload.id;
  if (database.prepare('SELECT 1 FROM orders WHERE id = ?').get(requestPrefix + ':0')) return null;
  database.exec('BEGIN IMMEDIATE');
  try {
    const insert = database.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING');
    const createdAt = new Date().toISOString();
    let allocated = 0;
    for (const [index, row] of picked.entries()) {
      const { sheet, seller } = row!;
      const service = index === picked.length - 1
        ? plan.service - allocated
        : Math.round(sheet.goods * plan.service / Math.max(plan.goods, 1));
      allocated += service;
      const order: Order = {
        id: requestPrefix + ':' + index, shop: sheet.stall, market: sheet.market, createdAt, status: 'submitted',
        totals: { goods: sheet.goods, service, total: sheet.goods + service },
        lines: sheet.lines.map((line) => ({
          id: line.offer.id, name: line.offer.name, quantity: line.quantity, unit: line.unit,
          unitGrams: line.offer.unitGrams, soldUnit: line.offer.soldUnit, requestedGrams: line.requestedGrams,
          purchasedGrams: line.purchasedGrams, packages: line.packages,
          surplusGrams: line.surplusGrams, cost: line.cost, photo: line.offer.photo, status: 'pending',
        })),
      };
      insert.run(order.id, account.id, seller.id, createdAt, order.status, JSON.stringify(order));
    }
    database.exec('COMMIT');
    return null;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
