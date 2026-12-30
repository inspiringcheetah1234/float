// POST /api/order: saves a checkout to the Google Sheet, tab "Sheet1" (google-apps-script/Code.gs).
// Called when the customer taps Continue ("started"), then again when they tap Order/Book ("sent").
// Both calls carry the same id, so the sheet keeps one row per checkout.

const MODES = { delivery: 'Delivery', pickup: 'Pickup', dinein: 'Table booking' };
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// 0321 7654321, +92 321 7654321 and 0092... all become 923217654321, the format Meta's customer lists match on.
const intlPhone = (v) => v.replace(/[^\d]/g, '').replace(/^00/, '').replace(/^0(?=3\d{9}$)/, '92');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { SHEET_WEBHOOK_URL, SHEET_SECRET } = process.env;
  if (!SHEET_WEBHOOK_URL || !SHEET_SECRET) return res.status(503).json({ error: 'Sheet not configured' });

  const b = req.body || {};
  const order = {
    id: clean(b.id, 40),
    stage: b.stage === 'sent' ? 'sent' : 'started',
    name: clean(b.name, 80),
    phone: intlPhone(clean(b.phone, 20)),
    type: MODES[b.mode] || '',
    items: clean(b.items, 1500),
    total: Math.max(0, Math.round(Number(b.total) || 0)),
    details: clean(b.details, 400),
    notes: clean(b.notes, 300),
  };
  if (!/^[\w-]{8,40}$/.test(order.id) || order.name.length < 2 || !/^\+?\d{10,15}$/.test(order.phone) || !order.type) {
    return res.status(400).json({ error: 'Invalid order' });
  }

  try {
    const sheetRes = await fetch(SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      // "orderSecret", not "secret": a sheet still running the waitlist-only script then rejects
      // this instead of adding it to the waitlist.
      body: JSON.stringify({ orderSecret: SHEET_SECRET, order }),
    });
    const result = await sheetRes.json();
    if (result.status !== 'ok') throw new Error(`Sheet responded: ${JSON.stringify(result)}`);
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('Failed to save order:', err);
    return res.status(502).json({ error: 'Could not save' });
  }
};
