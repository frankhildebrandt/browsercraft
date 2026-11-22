export const OFFSHORE_GRACE = 4
const DAMAGE_PER_SECOND = 7.5
const RECOVERY_PER_SECOND = 18
export const MAX_HEALTH = 100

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
    if (saved) {
      this.health = saved.health
      this.exposure = saved.exposure
    }
  }

  reset() {
    this.health = MAX_HEALTH
    this.exposure = 0
  }

  advance(dt: number, outside: boolean, wet: boolean): boolean {
    const { health, exposure } = this
    if (!outside) {
      this.exposure = 0
      this.health = Math.min(MAX_HEALTH, health + RECOVERY_PER_SECOND * dt)
    } else if (wet) {
      this.exposure = Math.min(OFFSHORE_GRACE, exposure + dt)
      const damageTime = Math.max(0, dt - (OFFSHORE_GRACE - exposure))
      this.health = Math.max(0, health - DAMAGE_PER_SECOND * damageTime)
    }
    return this.health !== health || this.exposure !== exposure
  }

  snapshot(): OffshoreState {
    return { health: this.health, exposure: this.exposure }
  }
}
