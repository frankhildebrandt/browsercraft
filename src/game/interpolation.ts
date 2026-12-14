export const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}
