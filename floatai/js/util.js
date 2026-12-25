// Small maths helpers shared by every module.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** 0 before a, 1 after b, linear between. */
export const ramp = (v, a, b) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const backOut = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
/** Fades in over [a,b], holds, fades out over [c,d]. */
export const window4 = (v, a, b, c, d) => smooth(ramp(v, a, b)) * (1 - smooth(ramp(v, c, d)));

/** Repeatable random numbers, so the scene looks the same on every visit. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mixRgb = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
export const rgb = (c) => `rgb(${c[0]} ${c[1]} ${c[2]})`;
