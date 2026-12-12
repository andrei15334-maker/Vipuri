-- Schema bazei de date pentru Invitatia Digitala Andreea & Andrei (SQLite / Cloudflare D1 / Postgres)

CREATE TABLE IF NOT EXISTS visitors (
  visitor_id TEXT PRIMARY KEY,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  visit_count INTEGER NOT NULL DEFAULT 1,
  user_agent TEXT
);

CREATE TABLE IF NOT EXISTS visit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT NOT NULL,
  visited_at TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/'
);

CREATE INDEX IF NOT EXISTS idx_visit_logs_visited_at ON visit_logs(visited_at);
CREATE INDEX IF NOT EXISTS idx_visit_logs_visitor_id ON visit_logs(visitor_id);

CREATE TABLE IF NOT EXISTS rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  status TEXT NOT NULL CHECK(status IN ('accepted', 'declined')),
  full_name TEXT NOT NULL,
  has_companion INTEGER NOT NULL DEFAULT 0,
  companion_name TEXT,
  has_children INTEGER NOT NULL DEFAULT 0,
  children_count INTEGER NOT NULL DEFAULT 0,
  children_ages_json TEXT NOT NULL DEFAULT '[]',
  wants_child_menu INTEGER NOT NULL DEFAULT 0,
  wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
  companion_wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
  child_wants_vegan_menu INTEGER NOT NULL DEFAULT 0,
  has_allergies INTEGER NOT NULL DEFAULT 0,
  allergies_text TEXT,
  additional_notes TEXT,
  client_ip TEXT,
  visitor_id TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rsvps_status ON rsvps(status);
CREATE INDEX IF NOT EXISTS idx_rsvps_created_at ON rsvps(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rsvps_client_ip ON rsvps(client_ip);
CREATE INDEX IF NOT EXISTS idx_rsvps_visitor_id ON rsvps(visitor_id);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
