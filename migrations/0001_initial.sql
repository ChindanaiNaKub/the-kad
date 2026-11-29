CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('business_customer', 'seller')),
  password TEXT NOT NULL,
  catalog TEXT
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires_at);

CREATE TABLE auth_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES users(id),
  seller_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('submitted', 'accepted')),
  snapshot TEXT NOT NULL
);
CREATE INDEX orders_customer ON orders(customer_id, created_at);
CREATE INDEX orders_seller ON orders(seller_id, created_at);

CREATE TABLE offers (
  shop TEXT NOT NULL,
  vendor TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  nameEn TEXT NOT NULL,
  category TEXT NOT NULL,
  orderable INTEGER NOT NULL CHECK (orderable IN (0, 1)),
  mock INTEGER NOT NULL CHECK (mock IN (0, 1)),
  soldAs TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  soldUnit TEXT NOT NULL DEFAULT '',
  unitGrams INTEGER NOT NULL DEFAULT 1000,
  photo TEXT NOT NULL DEFAULT '',
  packGrams INTEGER NOT NULL,
  packCount INTEGER NOT NULL,
  pieceGrams REAL,
  packPrice INTEGER NOT NULL,
  minPrice INTEGER NOT NULL,
  maxPrice INTEGER NOT NULL,
  asSoldUnitPrice INTEGER NOT NULL,
  unitPrice INTEGER NOT NULL,
  energy REAL NOT NULL,
  protein REAL NOT NULL,
  yieldRatio REAL NOT NULL,
  allergens TEXT NOT NULL,
  source TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL DEFAULT '',
  priceBasis TEXT NOT NULL,
  note TEXT NOT NULL,
  PRIMARY KEY (shop, vendor, id)
);
