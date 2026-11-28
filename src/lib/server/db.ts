import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

let connection: DatabaseSync | undefined;

export function db() {
  if (connection) return connection;
  const path = process.env.KAAD_DB_PATH || resolve('.kaad', 'kaad.sqlite');
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(path);
  database.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('general_customer', 'business_customer', 'seller')), password TEXT NOT NULL, catalog TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS auth_limits (
      key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES users(id),
      seller_id TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('submitted', 'accepted')), snapshot TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS orders_customer ON orders(customer_id, created_at);
    CREATE INDEX IF NOT EXISTS orders_seller ON orders(seller_id, created_at);
    CREATE TABLE IF NOT EXISTS seller_ingredients (
      id INTEGER PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES users(id),
      name TEXT COLLATE NOCASE NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
      UNIQUE (seller_id, name)
    );
    CREATE TABLE IF NOT EXISTS seller_ingredient_categories (
      ingredient_id INTEGER PRIMARY KEY REFERENCES seller_ingredients(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN ('carb', 'protein', 'veg', 'fat', 'seasoning'))
    );
    CREATE TABLE IF NOT EXISTS seller_ingredient_states (
      seller_id TEXT NOT NULL REFERENCES users(id),
      ingredient_key TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('available', 'out-of-stock', 'deleted')),
      PRIMARY KEY (seller_id, ingredient_key)
    );
    CREATE TABLE IF NOT EXISTS seller_catalog_prices (
      seller_id TEXT NOT NULL REFERENCES users(id),
      catalog TEXT NOT NULL,
      ingredient_id TEXT NOT NULL,
      sold_as TEXT NOT NULL CHECK (sold_as IN ('pack', 'loose')),
      unit_grams INTEGER NOT NULL CHECK (unit_grams > 0),
      price INTEGER NOT NULL CHECK (price > 0),
      listed_at TEXT NOT NULL,
      PRIMARY KEY (seller_id, catalog, ingredient_id, sold_as, unit_grams)
    );
    CREATE TABLE IF NOT EXISTS seller_ingredient_offers (
      ingredient_id INTEGER PRIMARY KEY REFERENCES seller_ingredients(id) ON DELETE CASCADE,
      sold_as TEXT NOT NULL CHECK (sold_as IN ('pack', 'loose')),
      unit_grams INTEGER NOT NULL CHECK (unit_grams > 0),
      price INTEGER NOT NULL CHECK (price > 0),
      energy REAL NOT NULL CHECK (energy >= 0),
      protein REAL NOT NULL CHECK (protein BETWEEN 0 AND 100),
      yield_percent REAL NOT NULL CHECK (yield_percent > 0 AND yield_percent <= 100),
      tags TEXT NOT NULL,
      listed_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS offers (
      shop TEXT NOT NULL, vendor TEXT NOT NULL, id TEXT NOT NULL,
      name TEXT NOT NULL, nameEn TEXT NOT NULL, category TEXT NOT NULL,
      orderable INTEGER NOT NULL CHECK (orderable IN (0, 1)),
      mock INTEGER NOT NULL CHECK (mock IN (0, 1)),
      soldAs TEXT NOT NULL, packGrams INTEGER NOT NULL, packCount INTEGER NOT NULL, pieceGrams REAL,
      packPrice INTEGER NOT NULL, minPrice INTEGER NOT NULL, maxPrice INTEGER NOT NULL,
      asSoldUnitPrice INTEGER NOT NULL, unitPrice INTEGER NOT NULL,
      energy REAL NOT NULL, protein REAL NOT NULL, yieldRatio REAL NOT NULL, allergens TEXT NOT NULL,
      source TEXT NOT NULL, date TEXT NOT NULL, priceBasis TEXT NOT NULL, note TEXT NOT NULL,
      PRIMARY KEY (shop, vendor, id)
    );
  `);
  connection = database;
  return database;
}
