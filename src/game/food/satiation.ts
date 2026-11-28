export const MAX_SATIATION = 100
/** From this level on a character refuses further food. */
export const SATED = 98
/** Below this level health regeneration slows down, reaching zero at an empty stomach. */
export const HUNGRY = 30
/** Below this level a character is too weak to sprint. */
export const EXHAUSTED = 10
/** Starvation never takes health below this level, so hunger alone cannot kill. */
export const STARVATION_FLOOR = 20
const CALM_SECONDS = 40 * 60
const STARVATION_INTERVAL = 4

export const validSatiation = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_SATIATION

/** Share of the normal health regeneration a character at `satiation` receives. */
export function recoveryShare(satiation: number) {
  return Math.min(1, Math.max(0, satiation / HUNGRY))
}

/** Whether a drop from `before` to `after` just crossed into hunger, which deserves a single hint. */
export function hungerWarning(before: number, after: number) {
  return before >= HUNGRY && after < HUNGRY
}

/** How full a survival character's stomach is: it drains over time, faster under exertion, and food refills it. */
export class Satiation {
  value = MAX_SATIATION
  private starving = 0

  constructor(saved?: number) {
    this.restore(saved)
  }

  /** Restore a saved level; saves from before hunger existed have none and start full. */
  restore(saved = MAX_SATIATION) {
    this.value = saved
  }

  get sated() { return this.value >= SATED }
  get canSprint() { return this.value >= EXHAUSTED }

  /**
   * Drain the stomach so a full one lasts forty minutes of calm play; sprinting, swimming and mining (`exerting`)
   * drain twice as fast. Returns whether the shown whole percent changed.
   */
  advance(dt: number, exerting: boolean): boolean {
    const shown = Math.ceil(this.value)
    this.value = Math.max(0, this.value - dt * MAX_SATIATION / CALM_SECONDS * (exerting ? 2 : 1))
    return Math.ceil(this.value) !== shown
  }

  /** Whole health points lost to starvation within `dt`: one every four seconds while the stomach is empty. */
  starvation(dt: number): number {
    if (this.value > 0) {
      this.starving = 0
      return 0
    }
    this.starving += dt
    const points = Math.floor(this.starving / STARVATION_INTERVAL)
    this.starving -= points * STARVATION_INTERVAL
    return points
  }

  eat(nutrition: number) {
    this.value = Math.min(MAX_SATIATION, this.value + nutrition)
  }
}
