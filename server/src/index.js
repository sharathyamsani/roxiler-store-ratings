import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import bcrypt from 'bcryptjs';

import { db, initDb } from './db.js';
import { signToken, requireAuth, requireRole } from './auth.js';
import {
  signupSchema,
  loginSchema,
  updatePasswordSchema,
  createUserSchema,
  createStoreSchema,
  ratingSchema
} from './validation.js';

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET in .env');
  process.exit(1);
}

await initDb();

const app = express();
app.use(cors({ origin: true, credentials: false }));
app.use(express.json());
app.use(morgan('dev'));

function badRequestFromZod(res, err) {
  return res.status(400).json({
    message: 'Validation error',
    issues: err.issues?.map((i) => ({ path: i.path.join('.'), message: i.message })) || []
  });
}

function getUserById(id) {
  return db.prepare('SELECT id, name, email, address, role FROM users WHERE id = ?').get(id);
}

// --- AUTH ---
app.post('/api/auth/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const { name, email, address, password } = parsed.data;

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const password_hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, address, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, address, password_hash, 'USER');

  const user = getUserById(info.lastInsertRowid);
  const token = signToken({ id: user.id, role: user.role });
  return res.json({ token, user });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const { email, password } = parsed.data;

  const row = db.prepare('SELECT id, password_hash, role FROM users WHERE email = ?').get(email);
  if (!row) return res.status(401).json({ message: 'Invalid credentials' });
  if (!bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  const user = getUserById(row.id);
  const token = signToken({ id: user.id, role: user.role });
  return res.json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = getUserById(req.user.id);
  return res.json({ user });
});

app.post('/api/auth/password', requireAuth, (req, res) => {
  const parsed = updatePasswordSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const { oldPassword, newPassword } = parsed.data;

  const row = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!row) return res.status(404).json({ message: 'User not found' });
  if (!bcrypt.compareSync(oldPassword, row.password_hash)) {
    return res.status(400).json({ message: 'Old password incorrect' });
  }
  const password_hash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, req.user.id);
  return res.json({ message: 'Password updated' });
});

// --- ADMIN ---
app.get('/api/admin/stats', requireAuth, requireRole('ADMIN'), (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalStores = db.prepare('SELECT COUNT(*) as c FROM stores').get().c;
  const totalRatings = db.prepare('SELECT COUNT(*) as c FROM ratings').get().c;
  return res.json({ totalUsers, totalStores, totalRatings });
});

app.post('/api/admin/users', requireAuth, requireRole('ADMIN'), (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const { name, email, address, password, role } = parsed.data;

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ message: 'Email already registered' });

  const password_hash = bcrypt.hashSync(password, 10);
  const info = db
    .prepare('INSERT INTO users (name, email, address, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, address, password_hash, role);

  const user = getUserById(info.lastInsertRowid);
  return res.status(201).json({ user });
});

app.get('/api/admin/users', requireAuth, requireRole('ADMIN'), (req, res) => {
  const { q = '', role = '' } = req.query;
  const like = `%${String(q).trim()}%`;

  const rows = db
    .prepare(
      `SELECT id, name, email, address, role
       FROM users
       WHERE (name LIKE ? OR email LIKE ? OR address LIKE ?)
         AND (? = '' OR role = ?)
       ORDER BY name ASC`
    )
    .all(like, like, like, String(role), String(role));

  return res.json({ users: rows });
});

app.get('/api/admin/users/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
  const id = Number(req.params.id);
  const user = getUserById(id);
  if (!user) return res.status(404).json({ message: 'Not found' });

  if (user.role === 'OWNER') {
    const store = db
      .prepare(
        `SELECT s.id, s.name, s.email, s.address,
                IFNULL(ROUND(AVG(r.rating), 2), 0) as avgRating
         FROM stores s
         LEFT JOIN ratings r ON r.store_id = s.id
         WHERE s.owner_user_id = ?
         GROUP BY s.id`
      )
      .get(id);
    return res.json({ user, ownerStore: store || null });
  }
  return res.json({ user });
});

app.post('/api/admin/stores', requireAuth, requireRole('ADMIN'), (req, res) => {
  const parsed = createStoreSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const { name, email, address, ownerUserId } = parsed.data;

  const exists = db.prepare('SELECT id FROM stores WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ message: 'Store email already used' });

  if (ownerUserId) {
    const owner = db.prepare("SELECT id, role FROM users WHERE id = ?").get(ownerUserId);
    if (!owner) return res.status(400).json({ message: 'Owner user not found' });
    if (owner.role !== 'OWNER') return res.status(400).json({ message: 'User is not a STORE OWNER' });
  }

  const info = db
    .prepare('INSERT INTO stores (name, email, address, owner_user_id) VALUES (?, ?, ?, ?)')
    .run(name, email, address, ownerUserId || null);

  const store = db.prepare('SELECT id, name, email, address, owner_user_id FROM stores WHERE id = ?').get(info.lastInsertRowid);
  return res.status(201).json({ store });
});

app.get('/api/admin/stores', requireAuth, requireRole('ADMIN'), (req, res) => {
  const { q = '' } = req.query;
  const like = `%${String(q).trim()}%`;

  const rows = db
    .prepare(
      `SELECT s.id, s.name, s.email, s.address,
              IFNULL(ROUND(AVG(r.rating), 2), 0) as rating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE (s.name LIKE ? OR s.email LIKE ? OR s.address LIKE ?)
       GROUP BY s.id
       ORDER BY s.name ASC`
    )
    .all(like, like, like);

  return res.json({ stores: rows });
});

// --- USER: stores list + rate ---
app.get('/api/stores', requireAuth, requireRole('USER', 'ADMIN', 'OWNER'), (req, res) => {
  const { q = '' } = req.query;
  const like = `%${String(q).trim()}%`;

  const stores = db
    .prepare(
      `SELECT s.id, s.name, s.address,
              IFNULL(ROUND(AVG(r.rating), 2), 0) as overallRating,
              (SELECT rating FROM ratings WHERE user_id = ? AND store_id = s.id) as myRating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE (s.name LIKE ? OR s.address LIKE ?)
       GROUP BY s.id
       ORDER BY s.name ASC`
    )
    .all(req.user.id, like, like);

  return res.json({ stores });
});

app.put('/api/stores/:storeId/rating', requireAuth, requireRole('USER'), (req, res) => {
  const parsed = ratingSchema.safeParse(req.body);
  if (!parsed.success) return badRequestFromZod(res, parsed.error);
  const storeId = Number(req.params.storeId);

  const store = db.prepare('SELECT id FROM stores WHERE id = ?').get(storeId);
  if (!store) return res.status(404).json({ message: 'Store not found' });

  const existing = db
    .prepare('SELECT id FROM ratings WHERE user_id = ? AND store_id = ?')
    .get(req.user.id, storeId);

  if (existing) {
    db.prepare(
      "UPDATE ratings SET rating = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(parsed.data.rating, existing.id);
  } else {
    db.prepare('INSERT INTO ratings (user_id, store_id, rating) VALUES (?, ?, ?)').run(
      req.user.id,
      storeId,
      parsed.data.rating
    );
  }

  const updated = db
    .prepare(
      `SELECT s.id, s.name, s.address,
              IFNULL(ROUND(AVG(r.rating), 2), 0) as overallRating,
              (SELECT rating FROM ratings WHERE user_id = ? AND store_id = s.id) as myRating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.id = ?
       GROUP BY s.id`
    )
    .get(req.user.id, storeId);

  return res.json({ store: updated });
});

// --- OWNER dashboard ---
app.get('/api/owner/store', requireAuth, requireRole('OWNER'), (req, res) => {
  const store = db
    .prepare(
      `SELECT s.id, s.name, s.address,
              IFNULL(ROUND(AVG(r.rating), 2), 0) as avgRating
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_user_id = ?
       GROUP BY s.id`
    )
    .get(req.user.id);

  if (!store) return res.status(404).json({ message: 'No store linked to this owner' });
  return res.json({ store });
});

app.get('/api/owner/store/ratings', requireAuth, requireRole('OWNER'), (req, res) => {
  const store = db.prepare('SELECT id FROM stores WHERE owner_user_id = ?').get(req.user.id);
  if (!store) return res.status(404).json({ message: 'No store linked to this owner' });

  const rows = db
    .prepare(
      `SELECT u.id as userId, u.name, u.email, u.address, r.rating, r.updated_at as updatedAt
       FROM ratings r
       JOIN users u ON u.id = r.user_id
       WHERE r.store_id = ?
       ORDER BY r.updated_at DESC`
    )
    .all(store.id);

  return res.json({ ratings: rows });
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});
