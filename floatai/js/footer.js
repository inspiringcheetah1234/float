// The sign-off: the logo built from the same tiles as the opening. They float up into place, and scatter away from the pointer.
import { clamp, easeOut, seeded } from './util.js';

export function createFooter({ box, canvas, paths, small }) {
  const g = canvas.getContext('2d'), rnd = seeded(7);
  let tiles = [], cell = 4, W = 0, H = 0, dpr = 1, start = 0; const mouse = { x: -1e4, y: -1e4 };
  function build() {
    dpr = Math.min(devicePixelRatio || 1, small ? 3 : 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    const bw = box.clientWidth, k = bw / 537, ox = (W - bw) / 2, oy = H * (0.3 / 1.6), n = small ? 118 : 190;
    cell = bw / n; const c = document.createElement('canvas'), q = 3; c.width = n * q; c.height = Math.ceil((145 * k) / cell) * q;
    const p = c.getContext('2d', { willReadFrequently: true }); p.scale(c.width / 537, c.width / 537); paths.forEach((d) => p.fill(new Path2D(d)));
    const data = p.getImageData(0, 0, c.width, c.height).data; tiles = [];
    for (let y = 0; y < c.height; y += q) for (let x = 0; x < c.width; x += q) {
      let a = 0; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) a += data[((y + j) * c.width + x + i) * 4 + 3] || 0;
      a /= q * q * 255; if (a < 0.12) continue;
      const X = ox + (x / q) * cell, Y = oy + (y / q) * cell;
      tiles.push({ X, Y, s: Math.min(1, 0.35 + a * 0.75), x: 0, y: 0, vx: 0, vy: 0, d: rnd() * 0.5 + (x / c.width) * 0.5, fx: (rnd() - 0.5) * W * 0.35, fy: H * (0.7 + rnd()), a: (rnd() - 0.5) * 5 });
    }
  }
  const move = (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
  box.parentElement.addEventListener('pointermove', move); box.parentElement.addEventListener('pointerleave', () => { mouse.x = -1e4; });
  function tick(t) {
    if (!start) start = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; const R = small ? 60 : 130;
    for (const o of tiles) {
      const k = easeOut(clamp((t - start) / 1.7 - o.d)), dx = o.X + o.x - mouse.x, dy = o.Y + o.y - mouse.y, d2 = dx * dx + dy * dy;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1, f = ((R - d) / R) * 2.6; o.vx += (dx / d) * f; o.vy += (dy / d) * f; }
      o.vx = (o.vx - o.x * 0.035) * 0.86; o.vy = (o.vy - o.y * 0.035) * 0.86; o.x += o.vx; o.y += o.vy;
      if (k <= 0) continue;
      const s = cell * 0.9 * o.s, off = Math.hypot(o.x, o.y), rot = (1 - k) * o.a + Math.min(1, off / 60) * o.a * 0.4;
      const bob = Math.sin(t * 1.1 + o.X * 0.006) * cell * 0.45;
      g.setTransform(dpr, 0, 0, dpr, (o.X + cell / 2 + o.x + (1 - k) * o.fx) * dpr, (o.Y + cell / 2 + o.y + bob + (1 - k) * o.fy) * dpr); if (rot) g.rotate(rot); g.fillRect(-s / 2, -s / 2, s, s);
    }
  }
  build();
  return { tick, build, reset() { start = 0; } };
}
