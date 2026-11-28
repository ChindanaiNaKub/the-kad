import type { Basket, Fulfillment, Totals } from '../domain/model.ts';

const PREFIX = 'the-kad:order:v1:';
const EVENT = 'the-kad:orders-changed';

type PrepLine = { id: string; name: string; grams: number; packs: number | null; packCount: number; surplus: number };
export type Order = {
  version: 1;
  id: string;
  shop: string;
  createdAt: string;
  status: 'submitted' | 'accepted';
  fulfillment: Fulfillment;
  totals: Totals;
  lines: PrepLine[];
};

const EMPTY: Order[] = [];
export const emptyOrders = () => EMPTY;
let fingerprint: string | undefined;
let cachedOrders: Order[] = EMPTY;

function safeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function validRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function validLine(value: unknown): value is PrepLine {
  return validRecord(value) && typeof value.id === 'string' && typeof value.name === 'string'
    && safeInt(value.grams) && (value.packs === null || safeInt(value.packs))
    && safeInt(value.packCount) && safeInt(value.surplus);
}

function parseOrder(raw: string, id: string): Order | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (!validRecord(value) || value.version !== 1 || value.id !== id || typeof value.shop !== 'string'
      || typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))
      || (value.status !== 'submitted' && value.status !== 'accepted')
      || !Array.isArray(value.lines) || !value.lines.length || !value.lines.every(validLine)) return undefined;
    const { fulfillment, totals } = value;
    if (!validRecord(fulfillment) || !(fulfillment.kind === 'pickup'
      || (fulfillment.kind === 'delivery' && ['near', 'middle', 'far'].includes(String(fulfillment.distance))))) return undefined;
    if (!validRecord(totals) || !safeInt(totals.goods) || !safeInt(totals.service)
      || !safeInt(totals.delivery) || !safeInt(totals.total)
      || totals.total !== totals.goods + totals.service + totals.delivery) return undefined;
    return value as Order;
  } catch {
    return undefined;
  }
}

export function getOrders(): Order[] {
  try {
    const storage = window.localStorage;
    const records: [string, string][] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const raw = storage.getItem(key);
      if (raw !== null) records.push([key.slice(PREFIX.length), raw]);
    }
    records.sort(([a], [b]) => a.localeCompare(b));
    const next = JSON.stringify(records);
    if (next !== fingerprint) {
      cachedOrders = records.flatMap(([id, raw]) => {
        const order = parseOrder(raw, id);
        return order ? [order] : [];
      }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      fingerprint = next;
    }
    return cachedOrders;
  } catch {
    return EMPTY;
  }
}

export function subscribeToOrders(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(PREFIX)) notify();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(EVENT, notify);
  };
}

export function newOrderId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function save(order: Order) {
  window.localStorage.setItem(PREFIX + order.id, JSON.stringify(order));
  window.dispatchEvent(new Event(EVENT));
}

export function submitOrder(basket: Basket, fulfillment: Fulfillment, id: string) {
  const current = window.localStorage.getItem(PREFIX + id);
  if (current && parseOrder(current, id)) return;
  save({
    version: 1, id, shop: basket.shop, createdAt: new Date().toISOString(),
    status: 'submitted', fulfillment, totals: basket.totals,
    lines: basket.lines.map((line) => ({
      id: line.offer.id, name: line.offer.name, grams: line.purchasedGrams, packs: line.packs,
      packCount: line.offer.packCount, surplus: line.surplusGrams,
    })),
  });
}

export function acceptOrder(id: string) {
  const raw = window.localStorage.getItem(PREFIX + id);
  const order = raw && parseOrder(raw, id);
  if (!order) throw new Error('Order unavailable');
  if (order.status === 'submitted') save({ ...order, status: 'accepted' });
}
