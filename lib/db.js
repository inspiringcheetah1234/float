// Orders database (Postgres, e.g. Neon added from Vercel > Storage, which sets DATABASE_URL).
const { Pool } = require('pg');

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
let pool;
let ready;

async function query(sql, params) {
  if (!pool) {
    pool = new Pool({ connectionString: url(), max: 3, connectionTimeoutMillis: 8000 });
    pool.on('error', (err) => console.error('Database connection lost:', err.message));
  }
  if (!ready) {
    ready = pool.query(`CREATE TABLE IF NOT EXISTS orders (
      id text PRIMARY KEY, stage text NOT NULL, status text NOT NULL DEFAULT 'new',
      name text NOT NULL, phone text NOT NULL, type text NOT NULL, items text NOT NULL, total integer NOT NULL,
      details text NOT NULL, notes text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`)
      .catch((err) => { ready = null; throw err; });
  }
  await ready;
  return pool.query(sql, params);
}

// One row per checkout. A late "started" never overwrites a finished order.
const saveOrder = (o) => query(
  `INSERT INTO orders (id, stage, name, phone, type, items, total, details, notes)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
   ON CONFLICT (id) DO UPDATE SET stage=EXCLUDED.stage, name=EXCLUDED.name, phone=EXCLUDED.phone, type=EXCLUDED.type,
     items=EXCLUDED.items, total=EXCLUDED.total, details=EXCLUDED.details, notes=EXCLUDED.notes, updated_at=now()
   WHERE EXCLUDED.stage = 'sent' OR orders.stage = 'started'`,
  [o.id, o.stage, o.name, o.phone, o.type, o.items, o.total, o.details, o.notes]);

module.exports = { configured: () => Boolean(url()), query, saveOrder };
