import { mix } from '../game/voyage-camera'

const STROKE_SECONDS = 1.13
const REACH = [-.65, .68] as const
const BLADE = { raised: .11, buried: -.62 } as const
/** How firmly the blade holds its depth before it turns over; higher values approach a hard catch. */
const FEATHER = 2.2

export const rowPhase = (time: number) => (time / STROKE_SECONDS) % 1

/**
 * Trace one closed loop per cycle: the buried blade pulls toward the stern in the first half and the raised blade
 * recovers forward in the second. Catch and release round the ends of the sweep, so the oar never stops or snaps.
 */
export function oarStroke(side: number, cycle: number, strength: number) {
  const angle = cycle * Math.PI * 2
  const travel = (1 - Math.cos(angle)) / 2
  const depth = (Math.tanh(FEATHER * Math.sin(angle)) / Math.tanh(FEATHER) + 1) / 2
  return {
    sweep: side * mix(.1, mix(REACH[0], REACH[1], travel), strength),
    lift: side * mix(-.08, mix(BLADE.raised, BLADE.buried, depth), strength),
  }
}
