import type { Offer } from '../domain/model.ts';
import type { SellerOption } from '../domain/business.ts';
import { db } from './db.ts';

type StoredOffer = Omit<Offer, 'orderable' | 'mock' | 'allergens' | 'sellerListed'> & {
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

export function listCustomerOffers(sellers: SellerOption[]): Offer[] {
  const shared = listOffers();
  const sellerGroups = new Map(sellers.filter((seller) => seller.offerGroup).map((seller) => [seller.id, seller.offerGroup!]));
  const priceKey = (sellerId: string, catalog: string, ingredient: string, soldAs: string, grams: number) =>
    JSON.stringify([sellerId, catalog, ingredient, soldAs, grams]);
  const prices = new Map(db().prepare('SELECT seller_id, catalog, ingredient_id, sold_as, unit_grams, price, listed_at FROM seller_catalog_prices')
    .all().map((row) => [
      priceKey(String(row.seller_id), String(row.catalog), String(row.ingredient_id), String(row.sold_as), Number(row.unit_grams)),
      { price: Number(row.price), date: String(row.listed_at) },
    ]));
  const sellerCatalogs = sellers.flatMap(({ id, catalog, offerGroup }) => offerGroup
    ? shared.filter((offer) => offer.orderable && offer.shop === catalog).map((offer) => {
      const price = prices.get(priceKey(id, catalog, offer.id, offer.soldAs, offer.packGrams));
      if (!price) return { ...offer, shop: offerGroup };
      return {
        ...offer, shop: offerGroup, sellerListed: true, packPrice: price.price, date: price.date,
        unitPrice: Math.round(price.price * 100 / (offer.packGrams * offer.yieldRatio)),
      };
    })
    : []);
  const listings = db().prepare(`
    SELECT draft.id, draft.name, draft.seller_id AS sellerId, categories.category, listing.sold_as AS soldAs,
      listing.unit_grams AS packGrams, listing.price AS packPrice, listing.energy, listing.protein,
      listing.yield_percent / 100.0 AS yieldRatio, listing.tags, listing.listed_at AS date
    FROM seller_ingredient_offers AS listing JOIN seller_ingredients AS draft ON draft.id = listing.ingredient_id
    JOIN seller_ingredient_categories AS categories ON categories.ingredient_id = draft.id
    LEFT JOIN seller_ingredient_states AS states ON states.seller_id = draft.seller_id AND states.ingredient_key = 'draft:' || draft.id
    WHERE COALESCE(states.status, 'available') = 'available'
    ORDER BY draft.id
  `).all() as (Pick<Offer, 'name' | 'category' | 'soldAs' | 'packGrams' | 'packPrice' | 'energy' | 'protein' | 'yieldRatio' | 'date'>
    & { id: number; sellerId: string; tags: string })[];
  return [...shared, ...sellerCatalogs, ...listings.flatMap(({ id, sellerId, tags, ...listing }) => {
    const shop = sellerGroups.get(sellerId);
    if (!shop) return [];
    const offer: Offer = {
      ...listing, shop, id: 'seller-ingredient:' + id, orderable: true, sellerListed: true, packCount: 1,
      unitPrice: Math.round(listing.packPrice * 100 / (listing.packGrams * listing.yieldRatio)),
      allergens: JSON.parse(tags), source: '', note: 'ข้อมูลจากผู้ขาย',
    };
    return [offer];
  })];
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
