import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db, initDb } from './db.js';

function ensureUser({ name, email, address, password, role }) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return existing.id;
  const hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, address, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, address, hash, role);
  return info.lastInsertRowid;
}

function ensureStore({ name, email, address, ownerUserId }) {
  const existing = db.prepare('SELECT id FROM stores WHERE email = ?').get(email);
  if (existing) return existing.id;
  const info = db
    .prepare('INSERT INTO stores (name, email, address, owner_user_id) VALUES (?, ?, ?, ?)')
    .run(name, email, address, ownerUserId || null);
  return info.lastInsertRowid;
}

await initDb();

const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@demo.com';
const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
const ownerEmail = process.env.SEED_OWNER_EMAIL || 'owner@demo.com';
const ownerPass = process.env.SEED_OWNER_PASSWORD || 'Owner@123';

const adminId = ensureUser({
  name: 'System Administrator Account Demo',
  email: adminEmail,
  address: 'Admin Address, City, Country',
  password: adminPass,
  role: 'ADMIN'
});

const ownerId = ensureUser({
  name: 'Store Owner Primary Account Demo',
  email: ownerEmail,
  address: 'Owner Address, City, Country',
  password: ownerPass,
  role: 'OWNER'
});

ensureStore({
  name: 'Roxiler Mart - Demo Store',
  email: 'store1@demo.com',
  address: 'Store Address 1, Main Road, City',
  ownerUserId: ownerId
});

ensureStore({
  name: 'Second Store - Demo',
  email: 'store2@demo.com',
  address: 'Store Address 2, Another Road, City'
});

console.log('Seed completed.');
console.log('ADMIN login:', adminEmail, adminPass);
console.log('OWNER login:', ownerEmail, ownerPass);
