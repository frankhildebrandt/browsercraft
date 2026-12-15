import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { COURT, ROOF } from './plan'

type Stone = readonly [x: number, z: number]
/** Bearings on the right half of the fan; the left half mirrors them. The middle pair frames the approach. */
const gate: readonly [Stone, Stone] = [[-2, 17], [2, 17]]
const fans: Record<'drei Paare' | 'vier Paare', readonly (readonly [Stone, Stone])[]> = {
  'drei Paare': [gate, [[5, 15], [7, 12]], [[-5, 15], [-7, 12]]],
  'vier Paare': [[[2, 17], [5, 15]], [[7, 13], [8, 10]], [[-2, 17], [-5, 15]], [[-7, 13], [-8, 10]]],
}
export type Bearings = keyof typeof fans

/**
 * A fan-shaped court towards the sea. From the compass in the floor a line runs out between the stones of each pair,
 * and the taller stone of a pair carries a red cap as the mark to steer by.
 */
export function bearingCourt(p: PrefabBuilder, { bearings }: { bearings: Bearings }) {
  const { radius, compass } = COURT, hub = ROOF.front
  for (let x = -radius; x <= radius; x++) for (let z = hub + 1; z <= hub + radius; z++) {
    if (Math.hypot(x, z - hub) <= radius + .4) p.post(x, 0, z, B.Limestone)
  }
  for (const [a, b] of fans[bearings]) {
    const tx = (a[0] + b[0]) / 2, tz = (a[1] + b[1]) / 2 - compass
    const length = Math.ceil(Math.hypot(tx, tz))
    for (let i = 1; i <= length; i++) p.cell(Math.round(tx * i / length), 0, compass + Math.round(tz * i / length), B.Terracotta)
    for (const [[x, z], height] of [[a, 3], [b, 4]] as const) {
      p.box(x, 1, z, x, height, z, B.Limestone)
      if (height === 4) p.cell(x, height + 1, z, B.Terracotta)
    }
  }
  p.cell(0, 0, compass, B.CompassMosaic)
  p.workspot('watch', 0, compass, [0, hub + radius], 1)
  p.workspot('sweep', 1, 0, [1, 3], 1)
  stoneApproach(p, hub + radius + 1, { tread: B.LimestoneStairs, footing: B.Limestone })
}
