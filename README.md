# Roxiler Store Ratings (Full-Stack Demo)

Implements the roles and core flows from the assignment (Admin / User / Store Owner) using **Express + SQLite (sql.js)** + **React**.

## 1) Run Backend

```bash
cd server
cp .env.example .env   # optional (or use existing .env)
npm install
npm run seed
npm run dev
```
Backend runs on `http://localhost:4000`.

## 2) Run Frontend

```bash
cd client
cp .env.example .env   # optional
npm install
npm run dev
```
Open the printed Vite URL (usually `http://localhost:5173`).

## Demo accounts (from seed)
- Admin: `admin@demo.com` / `Admin@123`
- Store Owner: `owner@demo.com` / `Owner@123`

Normal user: sign up from the UI.
