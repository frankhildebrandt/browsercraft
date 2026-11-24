import { Block, Item } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import { domeCourse } from '../../world/prefabs/island/parts/dome-roof'
import type { BlockType } from '../block-type'
import { architectureDirections } from '../geometry'
import { DecorativeBlock } from './decorative-block'

export type DomeRadius = 5 | 6 | 7
export const observatoryEaves = 4

export function domeCrankId(radius: DomeRadius, bearing: number, open = false) {
  return Block.DomeCrank + (radius - 5) * 8 + bearing + Number(open) * 4
}

/** Locate the stepped panels in one radial strip from the apex to the outer edge. */
export function* domeShutters(radius: DomeRadius, bearing: number): Iterable<Vec3> {
  const [dx, dz] = architectureDirections[bearing]
  for (let run = 0; run <= radius; run++) for (let lane = -1; lane <= 1; lane++) {
    const course = domeCourse(radius, radius - 1, lane, run)
    if (!course) continue
    const [bottom, top] = course
    for (let y = bottom; y <= top; y++) yield [dx * run - dz * lane, observatoryEaves + y, dz * run + dx * lane]
  }
}

function panels(radius: DomeRadius, bearing: number, open: boolean) {
  return Array.from(domeShutters(radius, bearing), ([x, y, z]) => ({
    offset: [x, y - 1, z] as Vec3, from: open ? Block.Air : Block.TinPlate, to: open ? Block.TinPlate : Block.Air,
  }))
}

/** Open or seal every shutter in one edit using the same offsets in each direction. */
export class DomeCrank extends DecorativeBlock {
  constructor() {
    super(Block.DomeCrank, 'Kuppelkurbel', '#9b8270', {
      category: 'metal', pattern: 'stormRivets', build: false, drop: Item.IronIngot,
      shape: [[[.18, 0, .18], [.82, .24, .82]], [[.29, .2, .29], [.71, .74, .71]],
        [[.16, .66, .39], [.84, .83, .61]], [[.66, .81, .39], [.8, .98, .61]]],
      useReplacement: domeCrankId(5, 0, true), useLinks: panels(5, 0, false),
    })
  }

  override get stateCount() { return 24 }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const bearing = offset % 4, open = offset % 8 >= 4
    const radius = (5 + Math.floor(offset / 8)) as DomeRadius
    return this.secondaryState(offset, { useReplacement: domeCrankId(radius, bearing, !open),
      useLinks: panels(radius, bearing, open),
      light: open ? { kind: 'glow', reach: 4, power: 3, height: .7, color: 0xa7cfeb,
        distant: { color: [.59, .74, .88], core: [1.2, 1.7, 2.3] } } : undefined })
  }
}
