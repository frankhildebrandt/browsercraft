import { rampEnvelope as envelope, type GradePoint } from 'slop3.js/navigation/grades'
import { METRO_RAMP_RUN } from './grades'

export function rampEnvelope(points: readonly GradePoint[], limits: number[], bound: 'floor' | 'ceiling', run = METRO_RAMP_RUN) {
  return envelope(points, limits, bound, run)
}
