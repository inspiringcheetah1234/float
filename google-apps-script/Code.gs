/**
 * The Mountain Flame: receives waitlist sign-ups and website checkouts and
 * saves them to this spreadsheet (waitlist in the "Waitlist" tab, checkouts in "Sheet1"). Setup steps are in the README.
 */

// Must match SHEET_SECRET on the website. Pick any long random string.
const SECRET = 'change-me';
const SHEET_NAME = 'Waitlist';
const HEADERS = ['Signed up (PKT)', 'Name', 'Contact', 'Area', 'Most excited about'];
const EXCITED_LABELS = { dumba: 'Dumba', mutton_karahi: 'Mutton Karahi', both: 'Both' };

const ORDER_SHEET = 'Sheet1';
const ORDER_HEADERS = ['Started (PKT)', 'Status', 'Name', 'Phone', 'Type', 'Items', 'Total (Rs)', 'Address / time / guests', 'Notes', 'Last update (PKT)', 'ID'];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ status: 'error', message: 'Invalid JSON' });
  }
  if (data.order && data.orderSecret === SECRET) return saveOrder(data.order);
  if (data.secret !== SECRET) return json({ status: 'error', message: 'Unauthorized' });

  // Serialise writes so two sign-ups at once can't both pass the duplicate check.
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet(SHEET_NAME, HEADERS);
    const contact = String(data.contact);
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const contacts = sheet.getRange(2, 3, lastRow - 1, 1).getDisplayValues().flat();
      if (contacts.includes(contact)) return json({ status: 'duplicate' });
    }

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd HH:mm');
    // Prefix text so Sheets keeps leading zeros and never runs a value as a formula.
    sheet.appendRow([
      timestamp,
      safe(data.name),
      "'" + contact,
      safe(data.area),
      EXCITED_LABELS[data.excitedFor] || safe(data.excitedFor),
    ]);
    return json({ status: 'ok' });
  } finally {
    lock.releaseLock();
  }
}

// One row per checkout: added when the customer taps Continue, updated when they open WhatsApp.
function saveOrder(o) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet(ORDER_SHEET, ORDER_HEADERS);
    const now = Utilities.formatDate(new Date(), 'Asia/Karachi', 'yyyy-MM-dd HH:mm');
    const lastRow = sheet.getLastRow();
    const ids = lastRow > 1 ? sheet.getRange(2, ORDER_HEADERS.length, lastRow - 1, 1).getDisplayValues().flat() : [];
    const at = ids.indexOf(String(o.id));
    const sent = o.stage === 'sent';
    // A late "started" must not overwrite a finished order.
    if (at !== -1 && !sent && sheet.getRange(at + 2, 2).getDisplayValue() !== 'Not finished') return json({ status: 'ok' });

    const started = at === -1 ? now : sheet.getRange(at + 2, 1).getDisplayValue();
    const row = [started, sent ? 'Opened WhatsApp' : 'Not finished', safe(o.name), "'" + o.phone, o.type,
      safe(o.items), Number(o.total) || 0, safe(o.details), safe(o.notes), now, "'" + o.id];
    if (at === -1) sheet.appendRow(row);
    else sheet.getRange(at + 2, 1, 1, row.length).setValues([row]);
    return json({ status: 'ok' });
  } finally {
    lock.releaseLock();
  }
}

function getSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function safe(value) {
  const s = String(value == null ? '' : value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
