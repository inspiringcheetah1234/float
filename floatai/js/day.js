// "One day on Float": scroll position is the time of day. It sets the clock, the sky and which events have arrived.
import { clamp, lerp, ramp, smooth, hex, mixRgb, rgb } from './util.js';

// Scroll progress -> hour. Time rushes between events and slows down as each one lands.
const TIME = [[0, 1.2], [0.05, 2.23], [0.13, 2.5], [0.19, 9.03], [0.28, 9.3], [0.33, 11.67], [0.42, 11.9], [0.46, 13.08], [0.55, 13.4], [0.6, 16.5], [0.69, 16.8], [0.74, 19.33], [0.83, 19.6], [0.89, 22], [1, 22.6]];
// Hour -> sky top, sky at the horizon, far buildings, near buildings
const SKY = [
  [0, '#081627', '#143c63', '#113255', '#050e1a'], [4.5, '#0b1f36', '#24557f', '#17405f', '#071320'], [6.3, '#2a5d8f', '#f0b48a', '#7d7f95', '#12263b'],
  [8, '#1e6bb0', '#a9cdee', '#7ba4c8', '#173b5f'], [12.5, '#1a69b1', '#8fc1ee', '#6b9cc8', '#134070'], [15, '#1d66ab', '#a9cdee', '#7ba4c8', '#15395f'], [16.7, '#2563a0', '#efcf9f', '#8c9cb0', '#15395f'],
  [18.2, '#27507f', '#f2a272', '#8b7486', '#14263d'], [19.6, '#142f52', '#8d5f7a', '#3d4467', '#0a1829'], [21, '#0b1f36', '#1f4a74', '#163c60', '#06111f'], [24, '#081627', '#143c63', '#113255', '#050e1a'],
].map(([h, ...c]) => [h, c.map(hex)]);
const at = (table, v) => { let i = 0; while (i < table.length - 2 && v > table[i + 1][0]) i++; return [table[i], table[i + 1], clamp((v - table[i][0]) / (table[i + 1][0] - table[i][0]))]; };

export function createDay({ section, sky, clock, feed, sun, moon }) {
  const items = [...feed.children], hours = items.map((li) => { const [h, m] = li.querySelector('time').textContent.split(':'); return +h + m / 60; });
  let shown = -2, last = '', w = 0, h = 0, tall = false, room = 0;
  const measure = () => { w = sky.clientWidth; h = sky.clientHeight; tall = w < h; shown = -2;
    room = feed.getBoundingClientRect().bottom - (tall ? clock.getBoundingClientRect().bottom + 14 : sky.getBoundingClientRect().top + 84); };
  measure();

  function arrange(k) {
    if (k === shown) return; shown = k;
    // newest at the bottom, earlier ones pushed up and back, like notifications on a lock screen
    let y = 0, full = false;                          // as many as fit, three at most (two on a phone, to leave the skyline showing)
    for (let i = items.length - 1; i >= 0; i--) {
      const li = items[i], age = k - i;
      if (age < 0) { li.style.transform = ''; li.style.opacity = ''; continue; }
      li.style.transform = `translateY(${-y}px) scale(${Math.max(0.8, 1 - age * 0.05)})`; const need = li.offsetHeight * Math.max(0.8, 1 - age * 0.05); if (age && (age > (tall ? 1 : 2) || y + need > room)) full = true;
      li.style.opacity = full ? 0 : 1; li.style.zIndex = 10 - age;
      y += need + 12;
    }
  }

  function tick(progress) {
    const [a, b, t] = at(TIME, progress), hour = lerp(a[1], b[1], t);
    const [s0, s1, st] = at(SKY, hour), c = s0[1].map((v, i) => rgb(mixRgb(v, s1[1][i], st)));
    ['--top', '--low', '--far', '--near'].forEach((n, i) => sky.style.setProperty(n, c[i]));
    const night = 1 - ramp(hour, 4.6, 6.4) + ramp(hour, 19, 20.6);
    sky.style.setProperty('--night', night.toFixed(3)); sky.style.setProperty('--lamps', (1 - ramp(hour, 5.6, 7) + ramp(hour, 17.8, 19.2)).toFixed(3));
    sky.style.setProperty('--noon', smooth(ramp(hour, 9.4, 11.4) * (1 - ramp(hour, 17, 18.4))).toFixed(3));
    const d = (hour - 5.8) / 12.8, n = ((hour + 24 - 19) % 24) / 10.6;                       // where sun and moon are along their arcs
    const orb = (el, k) => { const on = k > -0.04 && k < 1.06; el.style.opacity = on ? 1 : 0; if (on) el.style.transform = `translate(${lerp(tall ? 0.04 : 0.55, tall ? 0.8 : 0.94, k) * w}px, ${h * (0.66 - Math.sin(clamp(k) * Math.PI) * (tall ? 0.25 : 0.56))}px)`; };
    orb(sun, d); orb(moon, n);
    const mins = Math.floor(hour * 60 + 0.5), txt = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
    if (txt !== last) clock.textContent = last = txt;
    let k = -1; hours.forEach((e, i) => { if (hour >= e - 0.02) k = i; }); arrange(k);
  }
  return { tick, measure, section };
}
