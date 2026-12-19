import { LAST_RESORT, bearings, type Siting } from '../../siting'
import { RIM, RISE, SHOULDER } from './plan'

const BEARINGS = 16
/** Where the path from the gate should have met the open ground. */
const PATH_END = 32
/** Deepest ground beside the rim that the scree still meets without a cliff. */
const SCREE_FOOT = RISE - (SHOULDER - RIM) - 2

/** A round crater about as deep as the bowl, whose surroundings carry the rim and a short path to every side. */
export const impactCrater: Siting = relief => {
  const ring = Array.from({ length: BEARINGS }, (_, i) => {
    const angle = i / BEARINGS * Math.PI * 2
    return relief(Math.round(SHOULDER * Math.cos(angle)), Math.round(SHOULDER * Math.sin(angle)))
  }).sort((a, b) => a - b)
  const y = ring[BEARINGS / 2] - RISE
  const misfit = Math.abs(relief(0, 0) - y), tilt = ring[BEARINGS - 2] - ring[1]
  const climb = Math.max(...bearings.map(([x, z]) => Math.abs(relief(x * PATH_END, z * PATH_END) - y - RISE)))
  const cliff = ring[0] < y + SCREE_FOOT ? LAST_RESORT : 0
  if (misfit <= 4) return { y, cost: misfit + tilt + climb + cliff }
}
