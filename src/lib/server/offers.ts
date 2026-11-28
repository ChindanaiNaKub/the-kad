import type { Offer } from '../domain/model.ts';
import { db } from './db.ts';

type StoredOffer = Omit<Offer, 'orderable' | 'mock' | 'allergens'> & {
  orderable: number;
  mock: number;
  allergens: string;
};

export function listOffers(): Offer[] {
  const rows = db().prepare(`
    SELECT shop, vendor, id, name, category, orderable, mock, soldAs, packGrams, packCount,
      packPrice, unitPrice, energy, protein, yieldRatio, allergens, source, date, note
    FROM offers ORDER BY rowid
  `).all() as StoredOffer[];
  return rows.map((row) => ({
    ...row, orderable: row.orderable === 1, mock: row.mock === 1, allergens: JSON.parse(row.allergens),
  }));
}

export function listCatalogs(): string[] {
  return db().prepare('SELECT DISTINCT shop FROM offers WHERE orderable = 1 ORDER BY shop')
    .all().map((row) => String(row.shop));
}

export function replaceOffers(snapshot: string): number {
  const rows = JSON.parse(snapshot);
  if (!Array.isArray(rows) || !rows.length) throw new Error('The offer snapshot is empty.');
  const database = db();
  database.exec('BEGIN IMMEDIATE');
  try {
    database.exec('DELETE FROM offers');
    const result = database.prepare(`
      INSERT INTO offers (
        shop, vendor, id, name, nameEn, category, orderable, mock, soldAs, packGrams, packCount,
        pieceGrams, packPrice, minPrice, maxPrice, asSoldUnitPrice, unitPrice, energy, protein,
        yieldRatio, allergens, source, date, priceBasis, note
      )
      SELECT value ->> 'shop', value ->> 'vendor', value ->> 'id', value ->> 'name', value ->> 'nameEn',
        value ->> 'category', value ->> 'orderable', value ->> 'mock', value ->> 'soldAs',
        value ->> 'packGrams', value ->> 'packCount', value ->> 'pieceGrams', value ->> 'packPrice',
        value ->> 'minPrice', value ->> 'maxPrice', value ->> 'asSoldUnitPrice', value ->> 'unitPrice',
        value ->> 'energy', value ->> 'protein', value ->> 'yieldRatio', value -> 'allergens',
        value ->> 'source', value ->> 'date', value ->> 'priceBasis', value ->> 'note'
      FROM json_each(?)
    `).run(snapshot);
    database.exec('COMMIT');
    return Number(result.changes);
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
