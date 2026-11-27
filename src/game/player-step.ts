import type { LeafPickups } from './leaf-pickups'
import type { Hazard } from './offshore'
import type { Session } from './session'

export type PlayerPickup = NonNullable<ReturnType<LeafPickups['advance']>>

interface PlayerStepOptions {
  collectLeaves?: boolean
  onPickup?: (pickup: PlayerPickup) => void
  /** Sprinting, swimming or mining, which makes the character hungry twice as fast. */
  exerting?: boolean
}

/** Resolve a player's pickups, hunger and hazards at their current authoritative pose. */
export function stepPlayer(session: Session, dt: number, { collectLeaves = true, onPickup, exerting }: PlayerStepOptions = {}) {
  const pickup = collectLeaves ? session.leafPickups.advance(dt) : undefined
  if (pickup) onPickup?.(pickup)

  const healthChanged = session.stepHazards(dt, exerting)
  const hazard: Hazard | undefined = !session.creative && !session.offshore.health
    ? session.inLava ? 'lava' : 'sea'
    : undefined
  return { healthChanged, hazard }
}
