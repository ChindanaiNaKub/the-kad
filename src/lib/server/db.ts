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
      role TEXT NOT NULL CHECK (role IN ('business_customer', 'seller')), password TEXT NOT NULL, catalog TEXT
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
    CREATE TABLE IF NOT EXISTS offers (
      shop TEXT NOT NULL, vendor TEXT NOT NULL, id TEXT NOT NULL,
      name TEXT NOT NULL, nameEn TEXT NOT NULL, category TEXT NOT NULL,
      orderable INTEGER NOT NULL CHECK (orderable IN (0, 1)),
      mock INTEGER NOT NULL CHECK (mock IN (0, 1)),
      soldAs TEXT NOT NULL, unit TEXT NOT NULL DEFAULT '', soldUnit TEXT NOT NULL DEFAULT '',
      unitGrams INTEGER NOT NULL DEFAULT 1000, photo TEXT NOT NULL DEFAULT '',
      packGrams INTEGER NOT NULL, packCount INTEGER NOT NULL, pieceGrams REAL,
      packPrice INTEGER NOT NULL, minPrice INTEGER NOT NULL, maxPrice INTEGER NOT NULL,
      asSoldUnitPrice INTEGER NOT NULL, unitPrice INTEGER NOT NULL,
      energy REAL NOT NULL, protein REAL NOT NULL, yieldRatio REAL NOT NULL, allergens TEXT NOT NULL,
      source TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL DEFAULT '', priceBasis TEXT NOT NULL, note TEXT NOT NULL,
      PRIMARY KEY (shop, vendor, id)
    );
  `);
  const columns = new Set(database.prepare('PRAGMA table_info(offers)').all().map((row) => String(row.name)));
  for (const [name, sql] of [
    ['unit', "ALTER TABLE offers ADD COLUMN unit TEXT NOT NULL DEFAULT ''"],
    ['soldUnit', "ALTER TABLE offers ADD COLUMN soldUnit TEXT NOT NULL DEFAULT ''"],
    ['unitGrams', 'ALTER TABLE offers ADD COLUMN unitGrams INTEGER NOT NULL DEFAULT 1000'],
    ['photo', "ALTER TABLE offers ADD COLUMN photo TEXT NOT NULL DEFAULT ''"],
    ['time', "ALTER TABLE offers ADD COLUMN time TEXT NOT NULL DEFAULT ''"],
  ] as const) {
    if (!columns.has(name)) database.exec(sql);
  }
  connection = database;
  return database;
}
