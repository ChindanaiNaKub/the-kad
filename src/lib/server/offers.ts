import type { Offer } from '../domain/model.ts';
import { db } from './db.ts';

type StoredOffer = Omit<Offer, 'orderable' | 'mock' | 'allergens'> & {
  orderable: number;
  mock: number;
  allergens: string;
};

type ImportOffer = Offer & {
  nameEn: string;
  minPrice: number;
  maxPrice: number;
  asSoldUnitPrice: number;
  priceBasis: string;
  pieceGrams?: number;
};

const columns = `shop, vendor, id, name, nameEn, category, orderable, mock, soldAs, unit, soldUnit, unitGrams, photo,
  packGrams, packCount, pieceGrams, packPrice, minPrice, maxPrice, asSoldUnitPrice, unitPrice,
  energy, protein, yieldRatio, allergens, source, date, time, priceBasis, note`;

export async function listOffers(): Promise<Offer[]> {
  const { results } = await (await db()).prepare(`
    SELECT shop, vendor, id, name, category, orderable, mock, soldAs, unit, soldUnit, unitGrams, photo,
      packGrams, packCount, packPrice, unitPrice, energy, protein, yieldRatio, allergens, source, date, time, note
    FROM offers ORDER BY rowid
  `).all<StoredOffer>();
  return results.map((row) => ({
    ...row, orderable: row.orderable === 1, mock: row.mock === 1, allergens: JSON.parse(row.allergens),
  }));
}

export async function listCatalogs(): Promise<string[]> {
  const { results } = await (await db()).prepare(
    'SELECT DISTINCT shop FROM offers WHERE orderable = 1 ORDER BY shop',
  ).all<{ shop: string }>();
  return results.map((row) => row.shop);
}

export async function replaceOffers(snapshot: string): Promise<number> {
  const rows = JSON.parse(snapshot) as ImportOffer[];
  if (!Array.isArray(rows) || !rows.length) throw new Error('The offer snapshot is empty.');
  const database = await db();
  const insert = database.prepare(`INSERT INTO offers (${columns}) VALUES (${Array.from({ length: 30 }, () => '?').join(', ')})`);
  const statements = [
    database.prepare('DELETE FROM offers'),
    ...rows.map((row) => insert.bind(
      row.shop, row.vendor, row.id, row.name, row.nameEn, row.category, Number(row.orderable), Number(row.mock),
      row.soldAs, row.unit, row.soldUnit, row.unitGrams, row.photo, row.packGrams, row.packCount, row.pieceGrams ?? null,
      row.packPrice, row.minPrice, row.maxPrice, row.asSoldUnitPrice, row.unitPrice, row.energy, row.protein,
      row.yieldRatio, JSON.stringify(row.allergens), row.source, row.date, row.time, row.priceBasis, row.note,
    )),
  ];
  const results = await database.batch(statements);
  return results.slice(1).reduce((count, result) => count + result.meta.changes, 0);
}
