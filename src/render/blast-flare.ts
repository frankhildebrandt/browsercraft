/** Seconds the light flash of a blast lasts. */
export const FLARE_SECONDS = .6
export const FLARE_COLOR = 0xffe2b0
export const FLARE_REACH = 34
export const FLARE_POWER = 260

/** Brightness of a blast's flash `age` seconds after it, from 1 at once down to 0 when it is over. */
export function flareLevel(age: number): number {
  if (age < 0 || age >= FLARE_SECONDS) return 0
  return Math.exp(-age * 6) * (1 - age / FLARE_SECONDS)
}
