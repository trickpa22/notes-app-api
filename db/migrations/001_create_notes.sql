-- 001_create_notes.sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,                 -- UUID v4 généré côté backend
  title TEXT NOT NULL CHECK (length(title) >= 2),
  content TEXT NOT NULL,
  is_locked INTEGER NOT NULL DEFAULT 0 CHECK (is_locked IN (0, 1)),
  lock_hash TEXT NULL,                 -- bcrypt hash du PIN (jamais en clair)
  created_at TEXT NOT NULL,            -- ISO string
  updated_at TEXT NOT NULL             -- ISO string
);

-- Bonus utile : index pour trier/filtrer rapidement
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at);
CREATE INDEX IF NOT EXISTS idx_notes_is_locked ON notes(is_locked);
