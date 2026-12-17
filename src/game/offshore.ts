import { ExposureHealth, validHealth, type HealthState } from 'slop3.js/simulation/health'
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

export type OffshoreState = HealthState

export function validOffshore(state: unknown): state is OffshoreState {
  return validHealth(state, MAX_HEALTH, OFFSHORE_GRACE)
}

export class OffshoreHealth extends ExposureHealth {
  constructor(saved?: OffshoreState) { super(MAX_HEALTH, OFFSHORE_GRACE, saved) }

  /** Open water consumes grace. Leaving the water offshore pauses exposure until a safe landing. */
  advance(dt: number, outside: boolean, wet: boolean, inLava = false, recovery = 1): boolean {
    if (inLava) return this.tick(dt, -LAVA_DAMAGE_PER_SECOND)
    if (!outside) return this.tick(dt, RECOVERY_PER_SECOND * recovery)
    return wet && this.tick(dt, -DAMAGE_PER_SECOND, true)
  }

  starve(points: number) { return this.drain(points, STARVATION_FLOOR) }
}
