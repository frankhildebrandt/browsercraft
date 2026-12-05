import { STARVATION_FLOOR } from './food/satiation'

export const OFFSHORE_GRACE = 4
const DAMAGE_PER_SECOND = 7.5
const LAVA_DAMAGE_PER_SECOND = 36
const RECOVERY_PER_SECOND = 18
export const MAX_HEALTH = 100
export type Hazard = 'sea' | 'lava' | 'blast' | 'foe'

export function returnMessage(cause?: Hazard) {
  if (cause === 'lava') return 'Du bist in Lava geraten. Dein Inventar ist bei dir.'
  if (cause === 'blast') return 'Eine Explosion hat dich erwischt. Dein Inventar ist bei dir.'
  if (cause === 'foe') return 'Du wurdest im Kampf besiegt. Dein Inventar ist bei dir.'
  if (cause === 'sea') return 'Du bist im offenen Meer ertrunken. Dein Inventar ist bei dir.'
  return 'Du bist wieder am Startpunkt.'
}

export interface OffshoreState { health: number; exposure: number }

export function validOffshore(state: unknown): state is OffshoreState {
  if (!state || typeof state !== 'object') return false
  const { health, exposure } = state as OffshoreState
  return Number.isFinite(health) && health >= 0 && health <= MAX_HEALTH &&
    Number.isFinite(exposure) && exposure >= 0 && exposure <= OFFSHORE_GRACE
}

export class OffshoreHealth {
  health = MAX_HEALTH
  exposure = 0

  constructor(saved?: OffshoreState) {
    if (saved) this.restore(saved)
  }

  restore({ health, exposure }: OffshoreState) {
    this.health = health
    this.exposure = exposure
  }

  reset() {
    this.health = MAX_HEALTH
    this.exposure = 0
  }

  /**
   * Apply lava and open-sea damage, or regenerate on the island at `recovery` times the normal rate.
   * Returns whether health or sea exposure changed.
   */
  advance(dt: number, outside: boolean, wet: boolean, inLava = false, recovery = 1): boolean {
    const { health, exposure } = this
    if (inLava) {
      this.exposure = 0
      this.health = Math.max(0, health - LAVA_DAMAGE_PER_SECOND * dt)
    } else if (!outside) {
      this.exposure = 0
      this.health = Math.min(MAX_HEALTH, health + RECOVERY_PER_SECOND * recovery * dt)
    } else if (wet) {
      this.exposure = Math.min(OFFSHORE_GRACE, exposure + dt)
      const damageTime = Math.max(0, dt - (OFFSHORE_GRACE - exposure))
      this.health = Math.max(0, health - DAMAGE_PER_SECOND * damageTime)
    }
    return this.health !== health || this.exposure !== exposure
  }

  /** Lose `points` of health to a blast or another sudden hit; returns whether the character is still alive. */
  hurt(points: number): boolean {
    this.health = Math.max(0, this.health - points)
    return this.health > 0
  }

  /** Regain `points` of health, e.g. from a healing ability. */
  heal(points: number) {
    this.health = Math.min(MAX_HEALTH, this.health + Math.max(0, points))
  }

  /** Lose `points` of health to starvation without dropping below the starvation floor; returns whether it changed. */
  starve(points: number): boolean {
    const { health } = this
    if (health > STARVATION_FLOOR) this.health = Math.max(STARVATION_FLOOR, health - points)
    return this.health !== health
  }

  snapshot(): OffshoreState {
    return { health: this.health, exposure: this.exposure }
  }
}
