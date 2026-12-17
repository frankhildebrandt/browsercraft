import { DepletingMeter } from 'slop3.js/simulation/meter'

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

/** Keep the food thresholds and exertion rules of a survival character. */
export class Satiation extends DepletingMeter {
  constructor(saved?: number) {
    super(MAX_SATIATION, CALM_SECONDS, STARVATION_INTERVAL, saved)
  }

  restore(saved = MAX_SATIATION) { this.value = saved }
  get sated() { return this.value >= SATED }
  get canSprint() { return this.value >= EXHAUSTED }

  advance(dt: number, exerting: boolean) { return this.drain(dt, exerting ? 2 : 1) }
  starvation(dt: number) { return this.emptyTicks(dt) }
  eat(nutrition: number) { this.fill(nutrition) }
}
