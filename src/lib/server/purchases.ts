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

export async function listSellers(): Promise<SellerOption[]> {
  const { results } = await (await db()).prepare(`
    SELECT id, name, catalog FROM users
    WHERE role = 'seller' AND catalog IN (SELECT DISTINCT shop FROM offers WHERE orderable = 1)
    ORDER BY rowid
  `).all<{ id: string; name: string; catalog: string }>();
  return results;
}

export async function listOrders(account: Account): Promise<Order[]> {
  const query = account.role === 'seller'
    ? 'SELECT snapshot, status FROM orders WHERE seller_id = ? ORDER BY created_at DESC, id DESC LIMIT 100'
    : 'SELECT snapshot, status FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 100';
  const { results } = await (await db()).prepare(query).bind(account.id).all<{ snapshot: string; status: Order['status'] }>();
  return results.map((row) => {
    const order = JSON.parse(row.snapshot) as Order;
    return {
      ...order, status: row.status,
      lines: order.lines.map((line) => ({
        ...line, status: line.status ?? (row.status === 'accepted' ? 'picked' : 'pending'),
      })),
    };
  });
}

export async function setOrderLineStatus(account: Account, id: string, lineId: string, status: OrderLineStatus): Promise<boolean> {
  if (account.role !== 'seller') return false;
  if (status !== 'pending' && status !== 'picked' && status !== 'out') return false;
  const database = await db();
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await database.prepare('SELECT snapshot, status FROM orders WHERE id = ? AND seller_id = ?')
      .bind(id, account.id).first<{ snapshot: string; status: Order['status'] }>();
    if (!row || row.status === 'accepted') return false;
    const order = JSON.parse(row.snapshot) as Order;
    for (const entry of order.lines) entry.status ??= 'pending';
    const line = order.lines.find((entry) => entry.id === lineId);
    if (!line) return false;
    if (line.status === status) return true;
    line.status = status;
    if (order.lines.every((entry) => entry.status !== 'pending')) {
      const goods = order.lines.filter((entry) => entry.status === 'picked').reduce((sum, entry) => sum + entry.cost, 0);
      const service = Math.floor((goods * 5 + 50) / 100);
      order.status = 'accepted';
      order.totals = { goods, service, total: goods + service };
    }
    const result = await database.prepare(`
      UPDATE orders SET status = ?, snapshot = ?
      WHERE id = ? AND seller_id = ? AND snapshot = ? AND status = 'submitted'
    `).bind(order.status, JSON.stringify(order), id, account.id, row.snapshot).run();
    if (result.meta.changes) return true;
  }
  return false;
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

export async function placePurchase(account: Account, payload: unknown): Promise<string | null> {
  if (account.role !== 'business_customer' || !object(payload)
    || typeof payload.id !== 'string' || !/^[a-f\d-]{36}$/i.test(payload.id)) return 'ข้อมูลออเดอร์ไม่ถูกต้อง';
  const input = readInput(payload.input);
  if (typeof input === 'string') return input;
  const plan = solveMarket(await listOffers(), input);
  if (plan.status === 'empty' || plan.status === 'missing' || !plan.sheets.length) return 'ตะกร้านี้ยังส่งไม่ได้ กรุณาตรวจรายการ';
  if (plan.total !== payload.quote) return 'ราคาตะกร้าเปลี่ยน กรุณาคำนวณใหม่';
  const sellers = await listSellers();
  const picked = plan.sheets.map((sheet) => {
    const seller = sellers.find((entry) => entry.catalog === sheet.stall);
    return seller ? { sheet, seller } : null;
  });
  if (picked.some((row) => !row)) return 'ยังไม่มีบัญชีแผงสำหรับรายการนี้';

  const database = await db();
  const requestPrefix = account.id + ':' + payload.id;
  if (await database.prepare('SELECT 1 AS found FROM orders WHERE id = ?').bind(requestPrefix + ':0').first()) return null;
  const insert = database.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING');
  const createdAt = new Date().toISOString();
  let allocated = 0;
  const statements = picked.map((row, index) => {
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
    return insert.bind(order.id, account.id, seller!.id, createdAt, order.status, JSON.stringify(order));
  });
  await database.batch(statements);
  return null;
}
