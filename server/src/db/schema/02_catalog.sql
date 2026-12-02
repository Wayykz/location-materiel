CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT    NOT NULL DEFAULT '',
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS equipments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  description   TEXT    NOT NULL DEFAULT '',
  serial_number TEXT    NOT NULL UNIQUE,
  daily_price   REAL    NOT NULL CHECK (daily_price >= 0),
  status        TEXT    NOT NULL DEFAULT 'AVAILABLE'
                CHECK (status IN ('AVAILABLE', 'MAINTENANCE', 'RETIRED')),
  image_url     TEXT,
  category_id   INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_equipments_category ON equipments (category_id);
