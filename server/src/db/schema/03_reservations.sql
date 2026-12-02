CREATE TABLE IF NOT EXISTS reservations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  equipment_id  INTEGER NOT NULL REFERENCES equipments (id) ON DELETE RESTRICT,
  start_date    TEXT    NOT NULL,
  end_date      TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'PENDING'
                CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'IN_PROGRESS', 'RETURNED')),
  total_price   REAL    NOT NULL,
  user_comment  TEXT    NOT NULL DEFAULT '',
  admin_comment TEXT    NOT NULL DEFAULT '',
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_reservations_user ON reservations (user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_equipment ON reservations (equipment_id, start_date, end_date);

-- Suivi d'usage : remise, retour, incident ou maintenance d'un matériel
CREATE TABLE IF NOT EXISTS usage_logs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  equipment_id   INTEGER NOT NULL REFERENCES equipments (id) ON DELETE CASCADE,
  reservation_id INTEGER REFERENCES reservations (id) ON DELETE CASCADE,
  author_id      INTEGER REFERENCES users (id) ON DELETE SET NULL,
  type           TEXT    NOT NULL CHECK (type IN ('CHECKOUT', 'RETURN', 'INCIDENT', 'MAINTENANCE')),
  item_condition TEXT    CHECK (item_condition IN ('GOOD', 'WORN', 'DAMAGED')),
  note           TEXT    NOT NULL DEFAULT '',
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_usage_logs_equipment ON usage_logs (equipment_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_reservation ON usage_logs (reservation_id);
