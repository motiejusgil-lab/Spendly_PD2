CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 80),
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE CHECK(length(name) BETWEEN 2 AND 60),
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  UNIQUE(name, type)
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK(length(title) BETWEEN 2 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK(length(description) <= 2000),
  amount_cents INTEGER NOT NULL CHECK(typeof(amount_cents) = 'integer' AND amount_cents BETWEEN 1 AND 999999999),
  type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
  date TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS transactions_owner_date ON transactions(owner_id, date);
CREATE INDEX IF NOT EXISTS transactions_category ON transactions(category_id);

CREATE TRIGGER IF NOT EXISTS validate_transaction_category_insert
BEFORE INSERT ON transactions
WHEN NOT EXISTS (
  SELECT 1 FROM categories WHERE id = NEW.category_id AND type = NEW.type
)
BEGIN
  SELECT RAISE(ABORT, 'Invalid category or transaction type');
END;

CREATE TRIGGER IF NOT EXISTS validate_transaction_category_update
BEFORE UPDATE OF category_id, type ON transactions
WHEN NOT EXISTS (
  SELECT 1 FROM categories WHERE id = NEW.category_id AND type = NEW.type
)
BEGIN
  SELECT RAISE(ABORT, 'Invalid category or transaction type');
END;

CREATE TRIGGER IF NOT EXISTS protect_category_type
BEFORE UPDATE OF type ON categories
WHEN OLD.type <> NEW.type AND EXISTS (
  SELECT 1 FROM transactions WHERE category_id = OLD.id
)
BEGIN
  SELECT RAISE(ABORT, 'Category type is in use');
END;
