export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
/** How far `p` is on its way between two points, from 0 to 1. */
export const part = (p, from, to) => clamp((p - from) / (to - from));
export const mix = (a, b, t) => a + (b - a) * t;
export const out = (t) => 1 - (1 - t) ** 4;
export const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
export const soft = (t) => t * t * (3 - 2 * t);
