import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'app.db');

let _db = null;
let _SQL = null;

function persist() {
  if (!_db) return;
  const data = _db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

export async function initDb() {
  if (_db) return;
  _SQL = await initSqlJs({
    locateFile: (file) => {
      // sql-wasm.wasm is vendored inside node_modules/sql.js/dist
      return path.join(process.cwd(), 'node_modules/sql.js/dist', file);
    }
  });

  const fileExists = fs.existsSync(dbPath);
  const filebuffer = fileExists ? fs.readFileSync(dbPath) : null;
  _db = filebuffer ? new _SQL.Database(new Uint8Array(filebuffer)) : new _SQL.Database();

  _db.exec('PRAGMA foreign_keys = ON;');

  _db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      address TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ADMIN','USER','OWNER')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      address TEXT NOT NULL,
      owner_user_id INTEGER UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS ratings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      store_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, store_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_users_name ON users(name);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_stores_name ON stores(name);
    CREATE INDEX IF NOT EXISTS idx_stores_email ON stores(email);
    CREATE INDEX IF NOT EXISTS idx_ratings_store ON ratings(store_id);
  `);

  persist();
}

function ensureReady() {
  if (!_db) throw new Error('DB not initialized. Call initDb() first.');
}

function getOne(sql, params = []) {
  ensureReady();
  const stmt = _db.prepare(sql);
  stmt.bind(params);
  let row = undefined;
  if (stmt.step()) row = stmt.getAsObject();
  stmt.free();
  return row;
}

function getAll(sql, params = []) {
  ensureReady();
  const stmt = _db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

function runStmt(sql, params = []) {
  ensureReady();
  const stmt = _db.prepare(sql);
  stmt.run(params);
  stmt.free();
  const changes = _db.getRowsModified();
  const last = getOne('SELECT last_insert_rowid() as id');
  persist();
  return { changes, lastInsertRowid: last?.id };
}

export const db = {
  prepare(sql) {
    return {
      get: (...params) => getOne(sql, params),
      all: (...params) => getAll(sql, params),
      run: (...params) => runStmt(sql, params)
    };
  },
  exec(sql) {
    ensureReady();
    _db.exec(sql);
    persist();
  }
};

export async function withTx(fn) {
  ensureReady();
  try {
    _db.exec('BEGIN');
    const result = await fn();
    _db.exec('COMMIT');
    persist();
    return result;
  } catch (e) {
    _db.exec('ROLLBACK');
    persist();
    throw e;
  }
}
