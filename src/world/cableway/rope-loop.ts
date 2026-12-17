import { terminalRopePoint as turn, turnLength } from 'slop3.js/geometry/cable'

export const CABLEWAY_TURN_RADIUS = 2.2
export const CABLEWAY_RETURN_OFFSET = -2 * CABLEWAY_TURN_RADIUS
export const CABLEWAY_STRANDS = [0, CABLEWAY_RETURN_OFFSET] as const
export const CABLEWAY_MAST_OFFSET = CABLEWAY_RETURN_OFFSET - 3.55
export const CABLEWAY_TURN_LEAD = 2.45
export const CABLEWAY_TERMINAL_LENGTH = turnLength(CABLEWAY_TURN_RADIUS, CABLEWAY_TURN_LEAD)

/** Follow the rope from the uphill lane behind the platform and back onto the downhill lane. */
export function terminalRopePoint(distance: number) {
  return turn(distance, CABLEWAY_TURN_RADIUS, CABLEWAY_TURN_LEAD)
}
