// Data for the private /orders page. GET lists checkouts, PATCH changes one order's status.
// Every request needs the password from the ORDERS_PASSWORD setting.
const crypto = require('node:crypto');
const db = require('../lib/db');

const STATUSES = ['new', 'contacted', 'confirmed', 'done', 'cancelled'];
const hash = (v) => crypto.createHash('sha256').update(v).digest();

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const password = process.env.ORDERS_PASSWORD || '';
  if (!db.configured() || password.length < 10) {
    return res.status(503).json({ error: 'Not set up yet. Add the database and an ORDERS_PASSWORD of at least 10 characters in Vercel, then redeploy.' });
  }
  const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!crypto.timingSafeEqual(hash(encodeURIComponent(password)), hash(given))) {
    await new Promise((r) => setTimeout(r, 1000)); // slows down guessing
    return res.status(401).json({ error: 'Wrong password.' });
  }

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 2000');
      return res.status(200).json({ orders: rows });
    }
    if (req.method === 'PATCH') {
      const { id, status } = req.body || {};
      if (typeof id !== 'string' || !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid change' });
      const { rowCount } = await db.query('UPDATE orders SET status = $2, updated_at = now() WHERE id = $1', [id, status]);
      return rowCount ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Order not found' });
    }
    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Orders page failed:', err);
    return res.status(502).json({ error: 'Could not reach the database. Try again.' });
  }
};
