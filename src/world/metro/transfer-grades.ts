import { areaGap, CROSSING_SEPARATION, distanceTo, METRO_RAMP_RUN } from './grades'
import type { MetroCrossing, MetroLine } from './network'

/** Cap an approaching ramp at the lowest reserved track elevation along its nearest contact with the crossing. */
export function protectedGradeLimit(line: MetroLine, platform: MetroCrossing, crossing: MetroCrossing, margin = 0) {
  const gap = areaGap(platform, crossing, margin)
  let floor = line.height - (line.crossings ? line.id * CROSSING_SEPARATION : 0)
  for (const rise of line.transferRises ?? []) {
    const far = Math.max(
      distanceTo(rise.area, Math.max(platform[0] - gap, crossing[0] - margin), Math.max(platform[1] - gap, crossing[1] - margin)),
      distanceTo(rise.area, Math.min(platform[2] + gap, crossing[2] + margin), Math.min(platform[3] + gap, crossing[3] + margin)))
    floor = Math.max(floor, rise.height - far / METRO_RAMP_RUN)
  }
  return floor + gap / METRO_RAMP_RUN
}
