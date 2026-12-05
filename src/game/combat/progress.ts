/**
 * The class, level and experience of a character as it is saved. This module is part of the game core: it must not
 * import the ability or class tables, so it validates class ids against its own list.
 */
export interface CombatProgress { readonly class?: string; readonly level: number; readonly xp: number }

export const MAX_LEVEL = 15
/** Class ids a save may hold; kept in step with the class table by a test. */
export const SAVED_CLASSES: readonly string[] = ['guardian', 'tracker', 'weaver', 'keeper']

export const newProgress = (): CombatProgress => ({ level: 1, xp: 0 })

/** Experience a character of `level` needs for the next level. */
export function xpToNext(level: number) {
  return 100 + 60 * (level - 1) + 20 * (level - 1) ** 2
}

export function validCombatProgress(value: unknown): value is CombatProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const { class: chosen, level, xp } = value as { class?: unknown; level?: unknown; xp?: unknown }
  return (chosen === undefined || typeof chosen === 'string' && SAVED_CLASSES.includes(chosen)) &&
    typeof level === 'number' && Number.isInteger(level) && level >= 1 && level <= MAX_LEVEL &&
    typeof xp === 'number' && Number.isInteger(xp) && xp >= 0 && xp < xpToNext(level)
}

/** Add `gain` experience, rising through as many levels as it pays for; at the highest level experience stays at 0. */
export function gainXp({ class: chosen, level, xp }: CombatProgress, gain: number): CombatProgress {
  let total = xp + Math.max(0, Math.round(gain))
  while (level < MAX_LEVEL && total >= xpToNext(level)) total -= xpToNext(level++)
  return { ...(chosen !== undefined && { class: chosen }), level, xp: level >= MAX_LEVEL ? 0 : total }
}
