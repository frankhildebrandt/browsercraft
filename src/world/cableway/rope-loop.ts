export const CABLEWAY_TURN_RADIUS = 2.2
export const CABLEWAY_RETURN_OFFSET = -2 * CABLEWAY_TURN_RADIUS
export const CABLEWAY_STRANDS = [0, CABLEWAY_RETURN_OFFSET] as const
export const CABLEWAY_MAST_OFFSET = CABLEWAY_RETURN_OFFSET - 3.55
export const CABLEWAY_TURN_LEAD = 2.45
export const CABLEWAY_TERMINAL_LENGTH = 2 * CABLEWAY_TURN_LEAD + Math.PI * CABLEWAY_TURN_RADIUS

/** Follow the rope from the uphill lane behind the platform and back onto the downhill lane. */
export function terminalRopePoint(distance: number) {
  const radius = CABLEWAY_TURN_RADIUS, lead = CABLEWAY_TURN_LEAD
  const angle = Math.max(0, Math.min(Math.PI, (distance - lead) / radius))
  const tangent = Math.min(distance, lead, CABLEWAY_TERMINAL_LENGTH - distance)
  return {
    across: (Math.cos(angle) - 1) * radius,
    along: tangent + Math.sin(angle) * radius,
    angle,
  }
}
