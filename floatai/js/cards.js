// Everything readable in the 3D scene is drawn here, on canvas: the loose messages and sheets
// from the opening, and the example screens that sit on the three layers.
const F = (w, s) => `${w} ${s}px Montserrat, sans-serif`;
const INK = '#0b1f36', BLUE = '#1e73be', PALE = '#cfe4f7', SOFT = '#3f5a75';

function make(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.textBaseline = 'alphabetic';
  draw(g, w, h);
  return c;
}
function box(g, x, y, w, h, r, fill) {
  g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
}
function text(g, s, x, y, font, fill, align = 'left') {
  g.font = font; g.fillStyle = fill; g.textAlign = align; g.fillText(s, x, y);
}
function wrap(g, s, x, y, max, lh, font, fill) {
  g.font = font; g.fillStyle = fill; g.textAlign = 'left';
  let line = '';
  for (const word of s.split(' ')) {
    if (line && g.measureText(`${line} ${word}`).width > max) { g.fillText(line, x, y); y += lh; line = word; } else line = line ? `${line} ${word}` : word;
  }
  g.fillText(line, x, y);
  return y;
}

/* ---------- The mess ---------- */
const bubble = (msg, time, mine) => make(640, 210, (g, w, h) => {
  box(g, 6, 6, w - 12, h - 12, 44, mine ? '#d6f5d0' : '#ffffff');
  wrap(g, msg, 44, 84, w - 90, 52, F(600, 42), INK);
  text(g, time, w - 44, h - 36, F(500, 26), SOFT, 'right');
});
const sheet = (name, rows) => make(760, 520, (g, w, h) => {
  box(g, 4, 4, w - 8, h - 8, 18, '#ffffff');
  g.save(); g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.clip();
  g.fillStyle = '#e3edf6'; g.fillRect(0, 0, w, 78);
  text(g, name, 32, 52, F(650, 32), INK);
  g.strokeStyle = '#c9d6e2'; g.lineWidth = 2;
  for (let y = 78; y < h; y += 74) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (const x of [300, 460, 610]) { g.beginPath(); g.moveTo(x, 78); g.lineTo(x, h); g.stroke(); }
  rows.forEach((r, i) => r.forEach((v, j) => {
    const bad = v === '#REF!' || v === '???';
    if (bad) { g.fillStyle = '#ffd9d4'; g.fillRect([0, 301, 461, 611][j], 79 + i * 74, [299, 158, 148, 150][j], 72); }
    text(g, v, [28, 320, 480, 630][j], 127 + i * 74, F(i ? 500 : 700, 28), bad ? '#b3261e' : INK);
  }));
  g.restore();
});
const receipt = () => make(420, 640, (g, w, h) => {
  g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 4, 4); g.lineTo(w - 4, h - 26);
  for (let x = w - 4, i = 0; x > 4; x -= 22, i++) g.lineTo(x, i % 2 ? h - 26 : h - 6);
  g.lineTo(4, h - 26); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
  text(g, 'Cash memo', w / 2, 74, F(750, 40), INK, 'center');
  text(g, 'No. 0412', w / 2, 114, F(500, 26), SOFT, 'center');
  [['Shirt x 3', '7,500'], ['Trouser x 1', '3,200'], ['Discount', '700'], ['Paid', '5,000']].forEach(([a, b], i) => {
    text(g, a, 36, 206 + i * 62, F(500, 30), INK); text(g, b, w - 36, 206 + i * 62, F(600, 30), INK, 'right');
  });
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(36, 440); g.lineTo(w - 36, 440); g.stroke();
  text(g, 'Baqi', 36, 500, F(750, 36), INK); text(g, '5,000', w - 36, 500, F(750, 36), INK, 'right');
});
const note = (msg) => make(420, 400, (g, w, h) => {
  g.fillStyle = '#a9cdee'; g.fillRect(4, 4, w - 8, h - 8);
  wrap(g, msg, 40, 92, w - 80, 56, F(650, 44), INK);
});
const missed = () => make(640, 190, (g, w, h) => {
  box(g, 6, 6, w - 12, h - 12, 40, INK);
  g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(64, 74); g.lineTo(108, 118); g.moveTo(108, 74); g.lineTo(64, 118); g.stroke();
  text(g, '7 missed calls', 150, 92, F(700, 42), '#fff');
  text(g, 'Gulberg outlet', 150, 138, F(500, 30), PALE);
});

/** [canvas, width in scene units] */
export const messCards = () => [
  [bubble('Boss, stock khatam ho gaya', '11:42 pm'), 2.1],
  [sheet('stock_final_v7.xlsx', [['Item', 'Gulberg', 'DHA', 'Factory'], ['Kurta M', '14', '???', '120'], ['Kurta L', '#REF!', '6', '88'], ['Shirt S', '9', '11', '#REF!'], ['Shirt M', '???', '4', '64'], ['Total', '#REF!', '21', '272']]), 2.3],
  [bubble('Order kahan hai?? 3 din ho gaye', '9:15 am'), 2.1],
  [receipt(), 1.15],
  [bubble('Paid ya pending?', '4:20 pm', true), 1.9],
  [note('Sana ko call back karna hai!!'), 1.1],
  [missed(), 1.9],
  [bubble('Which sheet is the latest one?', '6:08 pm'), 2.1],
  [sheet('Attendance Nov (2)', [['Name', 'Mon', 'Tue', 'Wed'], ['Ali', 'P', 'P', '???'], ['Hamza', 'P', 'A', 'P'], ['Sana', '???', 'P', 'P'], ['Bilal', 'A', 'P', '???'], ['Total', '2', '3', '#REF!']]), 2.1],
  [bubble('Salam, price please?', '1:57 am'), 1.9],
  [bubble('Bhai bill dobara bhej do', '2:31 pm'), 2.0],
  [note('Supplier: 48,000 baqi'), 1.05],
  [bubble('Did anyone reply to her?', '8:49 pm', true), 2.0],
  [receipt(), 1.05],
  [bubble('Size M hai?', '12:12 am'), 1.7],
  [sheet('udhaar list NEW', [['Party', 'Total', 'Paid', 'Baqi'], ['Shop 4', '90,000', '42,000', '48,000'], ['Shop 9', '35,000', '???', '???'], ['Shop 11', '61,000', '61,000', '0'], ['Shop 2', '27,500', '10,000', '#REF!'], ['Total', '???', '???', '???']]), 2.2],
];

/* ---------- Example screens on the layers. 220 px per scene unit. ---------- */
const U = 220;
const face = (w, d, draw) => make(Math.round(w * U), Math.round(d * U), draw);

export const siteFace = (w, d) => face(w, d, (g, W, H) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e3edf6'; g.fillRect(0, 0, W, 62);
  [0, 1, 2].forEach((i) => { g.beginPath(); g.arc(34 + i * 28, 31, 9, 0, 7); g.fillStyle = '#9db6cc'; g.fill(); });
  box(g, 130, 14, W - 160, 34, 17, '#fff'); text(g, 'yourbusiness.pk', 152, 39, F(600, 22), SOFT);
  const y = wrap(g, 'The winter collection is here', 34, 138, W * 0.52, 50, F(750, 44), INK);
  text(g, 'Free delivery across Lahore', 34, y + 42, F(500, 23), SOFT);
});
export const label = (w, d, s, { bg = BLUE, fg = '#fff', size = 30, weight = 700 } = {}) => face(w, d, (g, W, H) => {
  g.fillStyle = bg; g.fillRect(0, 0, W, H); text(g, s, W / 2, H / 2 + size * 0.36, F(weight, size), fg, 'center');
});
export const product = (w, d, name, price, tint) => face(w, d, (g, W, H) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); box(g, 12, 12, W - 24, H - 88, 10, tint);
  // a kurta, drawn on a 100 x 100 grid
  const k = (H - 88 - 20) / 100, X = (v) => W / 2 + v * k, Y = (v) => 22 + v * k;
  g.beginPath(); [[-12, 0], [-26, 6], [-46, 52], [-33, 58], [-23, 36], [-27, 96], [27, 96], [23, 36], [33, 58], [46, 52], [26, 6], [12, 0], [0, 12]].forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
  g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fill();
  g.fillStyle = tint; g.fillRect(X(-1), Y(14), 2 * k, 30 * k);
  text(g, name, 16, H - 46, F(650, 22), INK); text(g, price, 16, H - 18, F(500, 20), SOFT);
});
export const adFace = (w, d) => face(w, d, (g, W, H) => {
  g.fillStyle = INK; g.fillRect(0, 0, W, H); box(g, 12, 12, W - 24, H - 24, 16, '#fff');
  text(g, 'Sponsored', 28, 48, F(600, 20), SOFT); box(g, 24, 64, W - 48, H - 178, 10, BLUE);
  wrap(g, 'New in for winter', 36, 106, W - 66, 32, F(750, 25), '#fff');
  box(g, 24, H - 92, W - 48, 54, 10, INK); text(g, 'Shop now', W / 2, H - 57, F(700, 23), '#fff', 'center');
});
export const chatFace = (w, d, msg, meta, mine) => face(w, d, (g, W, H) => {
  g.fillStyle = mine ? INK : '#fff'; g.fillRect(0, 0, W, H);
  wrap(g, msg, 28, 54, W - 52, 38, F(620, 31), mine ? '#fff' : INK);
  text(g, meta, W - 24, H - 18, F(560, 21), mine ? '#cfe4f7' : SOFT, 'right');
});
export const kpiFace = (w, d, name, value, dark) => face(w, d, (g, W, H) => {
  g.fillStyle = dark ? INK : '#fff'; g.fillRect(0, 0, W, H);
  text(g, name, 22, 46, F(600, 24), dark ? '#cfe4f7' : SOFT); text(g, value, 22, H - 34, F(750, 38), dark ? '#fff' : INK);
});
export const stockFace = (w, d) => face(w, d, (g, W, H) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const c = W / 4;
  [['Factory', '320'], ['Gulberg', '42'], ['DHA', '5'], ['Johar Town', '61']].forEach(([a, b], i) => {
    if (i) { g.fillStyle = '#dbe6f0'; g.fillRect(i * c, 24, 2, H - 48); }
    text(g, a, i * c + 24, 50, F(550, 23), SOFT); text(g, b, i * c + 24, H - 30, F(750, 42), b === '5' ? BLUE : INK);
    if (b === '5') text(g, 'low', i * c + 58, H - 30, F(650, 22), BLUE);
  });
});
