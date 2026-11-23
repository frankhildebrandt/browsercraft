export const OFFSHORE_GRACE = 4
const DAMAGE_PER_SECOND = 7.5
const LAVA_DAMAGE_PER_SECOND = 36
const RECOVERY_PER_SECOND = 18
export const MAX_HEALTH = 100
export type Hazard = 'sea' | 'lava'

export function returnMessage(cause?: Hazard) {
  if (cause === 'lava') return 'Du bist in Lava geraten. Dein Inventar ist bei dir.'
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

  advance(dt: number, outside: boolean, wet: boolean, inLava = false): boolean {
    const { health, exposure } = this
    if (inLava) {
      this.exposure = 0
      this.health = Math.max(0, health - LAVA_DAMAGE_PER_SECOND * dt)
    } else if (!outside) {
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
