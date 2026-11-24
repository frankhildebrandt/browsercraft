import { Block } from '../../../../world/block-ids'
import type { BoxParts } from '../../../block-geometry'
import type { BlockType } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'
import { enclosingBox, type Box } from '../../../geometry'

const along: BoxParts = [
  [[.19, .06, 0], [.26, .12, 1]],
  [[.74, .06, 0], [.81, .12, 1]],
  [[.08, 0, .13], [.92, .065, .26]],
  [[.08, 0, .62], [.92, .065, .75]],
]
const acrossBox = ([[x0, y0, z0], [x1, y1, z1]]: Box): Box => [[z0, y0, x0], [z1, y1, x1]]
const across: BoxParts = [acrossBox(along[0]), ...along.slice(1).map(acrossBox)]

/** Keep rails walkable in both horizontal orientations. */
class MineTrack extends DecorativeBlock {
  constructor() {
    super(Block.MineTrack, 'Verlassene Stollenschiene', '#957766', {
      category: 'garden', pattern: 'stormRivets', solid: false, shape: along,
    })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }
  override stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset, {}, { render: 'furniture', parts: across, box: enclosingBox(across) })
  }
}

export default new MineTrack()
