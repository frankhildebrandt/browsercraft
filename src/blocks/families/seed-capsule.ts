import { Block as B, Item } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType, BlockUseLink } from '../block-type'
import { architectureDirections, enclosingBox, type Box } from '../geometry'
import { DecorativeBlock } from './decorative-block'

/** Set the little pouring lip over the closed back, the oil jug or the stitched hem. */
function millHead(facing: number, position: number): BoxParts {
  const [dx, dz] = architectureDirections[(facing + [2, 1, 3][position]) % 4]
  const lip: Box = [[.38 + Math.min(0, dx * .37), .64, .38 + Math.min(0, dz * .37)],
    [.62 + Math.max(0, dx * .37), .76, .62 + Math.max(0, dz * .37)]]
  return [
    [[0, 0, .06], [1, .10, 1]], [[.40, .09, .40], [.60, .22, .60]],
    [[.27, .22, .27], [.73, .36, .73]], [[.17, .36, .17], [.83, .60, .83]],
    [[.26, .60, .26], [.74, .73, .74]], [[.41, .73, .41], [.59, .84, .59]],
    [[.12, .84, .38], [.88, .91, .62]], [[.38, .84, .12], [.62, .91, .88]], lip,
  ]
}

function drawer(position: number): BlockUseLink[] {
  return [{ offset: [0, -1, 0], from: position === 2 ? B.Air : B.SeedDrawer, to: position === 1 ? B.Air : B.SeedDrawer }]
}

export class SeedCapsule extends DecorativeBlock {
  constructor() {
    super(B.SeedCapsule, 'Drehkapsel am Sortiertisch', '#e7b961', {
      category: 'metal', pattern: 'pillar', top: 'rosette', shape: millHead(0, 0), build: false, drop: Item.CopperIngot,
      useReplacement: B.SeedCapsule + 4, useLinks: drawer(0),
      useBlockedNotice: 'Die Lade klemmt unter dem Sortiertisch.',
    })
  }

  override get stateCount() { return 12 }

  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const facing = offset % 4, position = Math.floor(offset / 4)
    const parts = millHead(facing, position)
    return this.secondaryState(offset, {
      useReplacement: this.id + facing + 4 * ((position + 1) % 3), useLinks: drawer(position),
    }, { render: 'furniture', box: enclosingBox(parts), parts })
  }
}
