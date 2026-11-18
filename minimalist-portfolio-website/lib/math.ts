export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/** Cubic ease-in-out for t in [0, 1]. */
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
