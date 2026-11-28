import type { Account } from './accounts.ts';
import { CATEGORIES, SELLER_FOOD_TAGS } from '../domain/model.ts';
import type { Category, DraftIngredientOption } from '../domain/model.ts';
import { db } from './db.ts';

type Listing = {
  soldAs: string; grams: number; price: number; energy: number; protein: number; yieldPercent: number; tags: string[];
};

export type SellerIngredient = {
  key: string;
  name: string;
  source: 'catalog' | 'draft';
  category: Category | null;
  status: 'available' | 'out-of-stock';
  price: number | null;
  soldAs: 'pack' | 'loose' | null;
  unitGrams: number | null;
};

export function listSellerIngredients(account: Account): SellerIngredient[] {
  if (account.role !== 'seller') return [];
  const rows = db().prepare(`
    WITH catalog_ingredients AS (
      SELECT offers.*, ROW_NUMBER() OVER (PARTITION BY offers.id ORDER BY packPrice, vendor) AS position
      FROM offers JOIN users ON offers.shop = users.catalog
      WHERE users.id = :seller AND offers.orderable = 1
    ), ingredients AS (
      SELECT 'catalog:' || offers.id AS key, offers.name, 'catalog' AS source, offers.category,
        COALESCE(prices.price, offers.packPrice) AS price, offers.soldAs, offers.packGrams AS unitGrams
      FROM catalog_ingredients AS offers
      LEFT JOIN seller_catalog_prices AS prices ON prices.seller_id = :seller AND prices.catalog = offers.shop
        AND prices.ingredient_id = offers.id AND prices.sold_as = offers.soldAs AND prices.unit_grams = offers.packGrams
      WHERE offers.position = 1
      UNION ALL
      SELECT 'draft:' || id, name, 'draft', category, listing.price, listing.sold_as, listing.unit_grams
      FROM seller_ingredients
      LEFT JOIN seller_ingredient_categories AS categories ON categories.ingredient_id = id
      LEFT JOIN seller_ingredient_offers AS listing ON listing.ingredient_id = id
      WHERE seller_id = :seller
    )
    SELECT ingredients.key, name, source, category, price, soldAs, unitGrams, COALESCE(status, 'available') AS status
    FROM ingredients LEFT JOIN seller_ingredient_states
      ON seller_id = :seller AND ingredient_key = ingredients.key
    WHERE status IS NULL OR status <> 'deleted'
    ORDER BY source DESC, name, ingredients.key
  `).all({ seller: account.id }) as SellerIngredient[];
  // SQLite rows have a null prototype. Client Components need plain objects.
  return rows.map((row) => ({ ...row }));
}

export function listCustomerDraftIngredients(): DraftIngredientOption[] {
  const rows = db().prepare(`
    SELECT draft.id, draft.name, categories.category, users.name AS seller
    FROM seller_ingredients AS draft
    JOIN users ON users.id = draft.seller_id AND users.role = 'seller'
    LEFT JOIN seller_ingredient_categories AS categories ON categories.ingredient_id = draft.id
    LEFT JOIN seller_ingredient_states AS states ON states.seller_id = draft.seller_id AND states.ingredient_key = 'draft:' || draft.id
    LEFT JOIN seller_ingredient_offers AS listing ON listing.ingredient_id = draft.id
    WHERE listing.ingredient_id IS NULL AND COALESCE(states.status, 'available') = 'available'
    ORDER BY draft.name, draft.id
  `).all() as DraftIngredientOption[];
  return rows.map(({ id, name, category, seller }) => ({ id, name, category, seller }));
}

export function addSellerIngredient(account: Account, value: string, category: string, listing?: Listing) {
  if (account.role !== 'seller') return 'forbidden';
  const name = value.trim().normalize('NFC');
  if (!name || name.length > 80 || /[\p{Cc}\p{Bidi_Control}]/u.test(name)) return 'invalid';
  if (!CATEGORIES.some((entry) => entry === category)) return 'invalid-category';
  if (listing && (
    !['pack', 'loose'].includes(listing.soldAs)
    || !Number.isInteger(listing.grams) || listing.grams < 1 || listing.grams > 100_000
    || !validListingPrice(listing.price)
    || !Number.isFinite(listing.energy) || listing.energy < 0 || listing.energy > 900
    || !Number.isFinite(listing.protein) || listing.protein < 0 || listing.protein > 100
    || !Number.isFinite(listing.yieldPercent) || listing.yieldPercent < 1 || listing.yieldPercent > 100
    || !listing.tags.every((tag) => SELLER_FOOD_TAGS.some(([key]) => key === tag))
  )) return 'invalid-listing';
  const database = db();
  database.exec('BEGIN IMMEDIATE');
  try {
    const inserted = database.prepare(`
    INSERT INTO seller_ingredients (seller_id, name) VALUES (?, ?)
    ON CONFLICT (seller_id, name) DO NOTHING
    `).run(account.id, name);
    const restored = inserted.changes || database.prepare(`
    DELETE FROM seller_ingredient_states
    WHERE seller_id = ? AND status = 'deleted' AND ingredient_key = (
      SELECT 'draft:' || id FROM seller_ingredients WHERE seller_id = ? AND name = ?
    )
    `).run(account.id, account.id, name).changes;
    const newListing = listing && database.prepare(`
      INSERT INTO seller_ingredient_offers (ingredient_id, sold_as, unit_grams, price, energy, protein, yield_percent, tags, listed_at)
      SELECT id, ?, ?, ?, ?, ?, ?, ?, ? FROM seller_ingredients
      WHERE seller_id = ? AND name = ?
      ON CONFLICT (ingredient_id) DO UPDATE SET price = excluded.price, listed_at = excluded.listed_at
      WHERE ?
    `).run(
      listing.soldAs, listing.grams, listing.price, listing.energy, listing.protein, listing.yieldPercent,
      JSON.stringify(listing.tags), new Date().toISOString().slice(0, 10), account.id, name, Number(Boolean(restored)),
    ).changes;
    if (restored || newListing) {
      database.prepare(`
        INSERT INTO seller_ingredient_categories (ingredient_id, category)
        SELECT id, ? FROM seller_ingredients WHERE seller_id = ? AND name = ?
        ON CONFLICT (ingredient_id) DO NOTHING
      `).run(category, account.id, name);
      if (newListing) database.prepare(`
        DELETE FROM seller_ingredient_states WHERE seller_id = ? AND ingredient_key = (
          SELECT 'draft:' || id FROM seller_ingredients WHERE seller_id = ? AND name = ?
        )
      `).run(account.id, account.id, name);
    }
    database.exec('COMMIT');
    return restored || newListing ? 'saved' : 'duplicate';
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

function validListingPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 1 && price <= 100_000_000;
}

export function setSellerIngredientPrice(account: Account, key: string, price: number) {
  if (account.role !== 'seller' || key.length > 100 || !validListingPrice(price)) return false;
  const database = db();
  const listedAt = new Date().toISOString().slice(0, 10);
  if (key.startsWith('catalog:')) {
    const result = database.prepare(`
      INSERT INTO seller_catalog_prices (seller_id, catalog, ingredient_id, sold_as, unit_grams, price, listed_at)
      SELECT :seller, offers.shop, offers.id, offers.soldAs, offers.packGrams, :price, :listedAt
      FROM offers JOIN users ON users.catalog = offers.shop
      LEFT JOIN seller_ingredient_states AS states ON states.seller_id = users.id AND states.ingredient_key = :key
      WHERE users.id = :seller AND offers.orderable = 1 AND offers.id = :ingredientId
        AND COALESCE(states.status, 'available') <> 'deleted'
      ORDER BY offers.packPrice, offers.vendor
      LIMIT 1
      ON CONFLICT (seller_id, catalog, ingredient_id, sold_as, unit_grams) DO UPDATE
        SET price = excluded.price, listed_at = excluded.listed_at
    `).run({ key, seller: account.id, ingredientId: key.slice('catalog:'.length), price, listedAt });
    return Boolean(result.changes);
  }
  const result = database.prepare(`
    UPDATE seller_ingredient_offers SET price = :price, listed_at = :listedAt
    WHERE ingredient_id = (
      SELECT draft.id FROM seller_ingredients AS draft
      LEFT JOIN seller_ingredient_states AS states
        ON states.seller_id = draft.seller_id AND states.ingredient_key = :key
      WHERE draft.seller_id = :seller AND 'draft:' || draft.id = :key
        AND COALESCE(states.status, 'available') <> 'deleted'
    )
  `).run({ key, seller: account.id, price, listedAt });
  return Boolean(result.changes);
}

export function setSellerIngredientStatus(account: Account, key: string, status: string) {
  if (account.role !== 'seller') return false;
  if (key.length > 100 || !['available', 'out-of-stock', 'deleted'].includes(status)) return false;
  const result = db().prepare(`
    INSERT INTO seller_ingredient_states (seller_id, ingredient_key, status)
    SELECT :seller, :key, :status
    WHERE EXISTS (
      SELECT 1 FROM seller_ingredients WHERE seller_id = :seller AND 'draft:' || id = :key
    ) OR EXISTS (
      SELECT 1 FROM offers JOIN users ON offers.shop = users.catalog
      WHERE users.id = :seller AND offers.orderable = 1 AND 'catalog:' || offers.id = :key
    )
    ON CONFLICT (seller_id, ingredient_key) DO UPDATE SET status = excluded.status
    WHERE seller_ingredient_states.status <> 'deleted'
  `).run({ seller: account.id, key, status });
  return Boolean(result.changes);
}
