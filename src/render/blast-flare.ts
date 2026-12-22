/** Seconds the light flash of a blast lasts. */
export const FLARE_SECONDS = .6

/** Light something throws on its surroundings for a moment, reaching `reach` blocks. */
export interface Flash { readonly color: number; readonly power: number; readonly reach: number }

export const blastFlash: Flash = { color: 0xffe2b0, power: 260, reach: 34 }

/** Brightness of a blast's flash `age` seconds after it, from 1 at once down to 0 when it is over. */
export function flareLevel(age: number): number {
  if (age < 0 || age >= FLARE_SECONDS) return 0
  return Math.exp(-age * 6) * (1 - age / FLARE_SECONDS)
}
