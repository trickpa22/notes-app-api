CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(title) >= 2),
  content TEXT NOT NULL,
  is_locked INTEGER NOT NULL DEFAULT 0 CHECK (is_locked IN (0, 1)),
  lock_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
