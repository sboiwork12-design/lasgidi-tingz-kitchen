'use strict';

const initSqlJs = require('sql.js');
const path = require('path');
const fs   = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '../data/lasgidi.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

let _db = null;

function getDb() {
  if (!_db) throw new Error('DB not initialized — await db.init() at startup.');
  return _db;
}

function persist() {
  if (!_db) return;
  fs.writeFileSync(DB_PATH, Buffer.from(_db.export()));
}

async function init() {
  if (_db) return _db;

  const SQL = await initSqlJs();

  _db = fs.existsSync(DB_PATH)
    ? new SQL.Database(fs.readFileSync(DB_PATH))
    : new SQL.Database();

  _db.run('PRAGMA foreign_keys = ON;');

  // ─── SCHEMA ──────────────────────────────────────────────────────────────
  // IDs are generated in application code (uuid) — no DEFAULT needed here.
  _db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      email         TEXT UNIQUE NOT NULL,
      password_hash TEXT,
      first_name    TEXT NOT NULL DEFAULT '',
      last_name     TEXT NOT NULL DEFAULT '',
      avatar_url    TEXT,
      is_verified   INTEGER NOT NULL DEFAULT 0,
      role          TEXT NOT NULL DEFAULT 'customer',
      disabled      INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS auth_providers (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider    TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(provider, provider_id)
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id         TEXT PRIMARY KEY,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      revoked    INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id         TEXT PRIMARY KEY,
      email      TEXT NOT NULL,
      code       TEXT NOT NULL,
      purpose    TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used       INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS menus (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      category TEXT NOT NULL,
      image_url TEXT,
      is_available INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending',
      total_amount REAL NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_id TEXT NOT NULL REFERENCES menus(id) ON DELETE RESTRICT,
      quantity INTEGER NOT NULL,
      price_at_sale REAL NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      reservation_time TEXT NOT NULL,
      guest_count INTEGER NOT NULL,
      special_requests TEXT,
      status TEXT NOT NULL DEFAULT 'upcoming',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      address_line1 TEXT NOT NULL,
      address_line2 TEXT,
      city TEXT NOT NULL,
      state_province TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'Canada',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_otp_email    ON otp_codes(email, purpose, used);
    CREATE INDEX IF NOT EXISTS idx_refresh_user ON refresh_tokens(user_id);
  `);

  // Migration: add disabled column to users if missing
  try {
    _db.run('ALTER TABLE users ADD COLUMN disabled INTEGER NOT NULL DEFAULT 0;');
  } catch (_) {}

  // Seed default menu items if empty
  const stmt = _db.prepare("SELECT COUNT(*) as count FROM menus");
  const row = stmt.step() ? stmt.getAsObject() : { count: 0 };
  stmt.free();

  if (row.count === 0) {
    const { v4: uuidv4 } = require('uuid');
    const defaultMenus = [
      { name: 'Akara & Maple Dipping', price: 22.00, category: 'starters', description: 'Traditional black-eyed pea fritters served with maple dipping sauce.' },
      { name: 'Moin Moin Terrine', price: 26.00, category: 'starters', description: 'Gently steamed savory bean cake infused with spices.' },
      { name: 'Gidi Honey Suya Wings', price: 24.00, category: 'starters', description: 'Spicy peanut-rubbed chicken wings glazed with wild honey.' },
      { name: 'Smoky Jollof & Boreal Oil', price: 28.00, category: 'mains', description: 'Classic Nigerian smoky jollof rice drizzled with wild boreal herb oil.' },
      { name: 'Oxtail Efo Riro Braise', price: 42.00, category: 'mains', description: 'Slow-braised oxtail cooked in a rich, spicy spinach stew.' },
      { name: 'Egusi & Wild Chanterelles', price: 32.00, category: 'mains', description: 'Ground melon seed stew cooked with wild chanterelle mushrooms.' }
    ];

    for (const item of defaultMenus) {
      const id = uuidv4().replace(/-/g, '');
      _db.run(
        `INSERT INTO menus (id, name, description, price, category, is_available) VALUES (?, ?, ?, ?, ?, 1)`,
        [id, item.name, item.description, item.price, item.category]
      );
    }
  }

  persist();
  console.log('[DB] Ready:', DB_PATH);
  return _db;
}

// ─── SYNC HELPERS (mirrors better-sqlite3 interface) ─────────────────────────

let inTransaction = false;

/** SELECT → first row or undefined */
function get(sql, params = []) {
  const stmt = getDb().prepare(sql);
  stmt.bind(params);
  const row = stmt.step() ? stmt.getAsObject() : undefined;
  stmt.free();
  return row;
}

/** SELECT → all rows */
function all(sql, params = []) {
  const stmt  = getDb().prepare(sql);
  stmt.bind(params);
  const rows  = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

/** INSERT / UPDATE / DELETE — persists to disk automatically */
function run(sql, params = []) {
  const db = getDb();
  db.run(sql, params);
  if (!inTransaction) {
    persist();
  }
  return { changes: db.getRowsModified() };
}

/** Raw SQL exec (CREATE TABLE, PRAGMA etc.) */
function exec(sql) {
  const db = getDb();
  const sqlUpper = sql.toUpperCase().trim();
  if (sqlUpper.startsWith('BEGIN')) {
    inTransaction = true;
  }
  db.run(sql);
  if (sqlUpper.startsWith('COMMIT') || sqlUpper.startsWith('ROLLBACK')) {
    inTransaction = false;
    persist();
  } else if (!inTransaction) {
    persist();
  }
}

module.exports = { init, get, all, run, exec, persist, getDb };
