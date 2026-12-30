(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUS = { new: 'New', contacted: 'Contacted', confirmed: 'Confirmed', done: 'Done', cancelled: 'Cancelled' };
  const KEY = 'tmf-orders-pw';
  let pw = '';
  try { pw = localStorage.getItem(KEY) || ''; } catch (e) { /* storage unavailable */ }
  let orders = [];
  let tab = 'started';

  async function api(method, body) {
    const res = await fetch('/api/orders', {
      method, headers: { Authorization: 'Bearer ' + encodeURIComponent(pw), 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const err = new Error(data.error || 'Something went wrong. Try again.'); err.code = res.status; throw err; }
    return data;
  }

  function show(loggedIn) { $('#login').hidden = loggedIn; $('#app').hidden = !loggedIn; $('#logout').hidden = !loggedIn; }
  function logout(msg) {
    pw = ''; orders = []; $('#list').innerHTML = '';
    try { localStorage.removeItem(KEY); } catch (e) { /* storage unavailable */ }
    show(false); $('#login-msg').textContent = msg || '';
  }

  async function load() {
    try {
      orders = (await api('GET')).orders;
      try { localStorage.setItem(KEY, pw); } catch (e) { /* storage unavailable */ }
      $('#msg').textContent = '';
      show(true); render();
    } catch (err) {
      if (!$('#app').hidden && err.code !== 401) $('#msg').textContent = err.message; else logout(err.message);
    }
  }

  const visible = () => {
    const q = $('#q').value.trim().toLowerCase();
    // 0321 7654321 should find 923217654321
    const digits = q.replace(/\D/g, '').replace(/^0/, '');
    return orders.filter((o) => (tab === 'all' || o.stage === tab)
      && (!q || (o.name + ' ' + o.items).toLowerCase().includes(q) || (digits.length > 2 && o.phone.includes(digits))));
  };
  const when = (t) => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

  function render() {
    document.querySelectorAll('.tab').forEach((b) => {
      const n = b.dataset.tab === 'all' ? orders.length : orders.filter((o) => o.stage === b.dataset.tab).length;
      b.setAttribute('aria-pressed', b.dataset.tab === tab);
      b.textContent = b.textContent.replace(/ \(\d+\)$/, '') + ` (${n})`;
    });
    const list = visible();
    $('#list').innerHTML = list.map((o) => {
      const hello = `Hi ${o.name}, this is The Mountain Flame. ` + (o.stage === 'started'
        ? `You started ${o.type === 'Table booking' ? 'a table booking' : 'an order'} on our website. Would you like us to complete it for you?`
        : `Thank you for your ${o.type === 'Table booking' ? 'table booking' : 'order'}.`);
      return `<article class="order">
        <div class="top"><strong>${esc(o.name)}</strong><span class="soft">${esc(when(o.created_at))}</span></div>
        <div class="top"><span>+${esc(o.phone)} · ${esc(o.type)}</span><span class="pill ${o.stage === 'sent' ? 'sent' : 'started'}">${o.stage === 'sent' ? 'Opened WhatsApp' : 'Not finished'}</span></div>
        ${o.items ? `<p>${esc(o.items)}</p><p><strong>Rs ${Number(o.total).toLocaleString('en-PK')}</strong></p>` : ''}
        ${o.details ? `<p class="soft">${esc(o.details)}</p>` : ''}${o.notes ? `<p class="soft">Notes: ${esc(o.notes)}</p>` : ''}
        <div class="acts"><a class="wa" href="https://wa.me/${esc(o.phone)}?text=${encodeURIComponent(hello)}" target="_blank" rel="noopener">Message</a>
        <select data-id="${esc(o.id)}" aria-label="Status for ${esc(o.name)}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === o.status ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      </article>`;
    }).join('') || `<p class="empty">${orders.length ? 'Nothing matches here.' : 'No checkouts yet. They appear here when a customer taps Continue.'}</p>`;
  }

  $('#login').addEventListener('submit', (e) => { e.preventDefault(); pw = $('#pw').value; $('#pw').value = ''; load(); });
  $('#logout').addEventListener('click', () => logout());
  $('#refresh').addEventListener('click', load);
  $('#q').addEventListener('input', render);
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) { tab = b.dataset.tab; render(); } });
  $('#list').addEventListener('change', async (e) => {
    const o = orders.find((x) => x.id === e.target.dataset.id);
    if (!o) return;
    const before = o.status; o.status = e.target.value;
    try { await api('PATCH', { id: o.id, status: o.status }); $('#msg').textContent = ''; }
    catch (err) { o.status = before; $('#msg').textContent = 'Status not saved. ' + err.message; render(); }
  });
  // One line per number, with the column names Meta's customer list upload recognises.
  $('#csv').addEventListener('click', () => {
    const people = [...new Map(visible().map((o) => [o.phone, o])).values()];
    const cell = (v) => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    const csv = 'phone,fn\n' + people.map((o) => cell(o.phone) + ',' + cell(o.name.split(/\s+/)[0])).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `mountain-flame-${tab}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  if (pw) load();
})();
