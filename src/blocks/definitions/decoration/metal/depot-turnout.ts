import { Block as B } from '../../../../world/block-ids'
import type { BoxParts } from '../../../block-geometry'
import type { BlockType } from '../../../block-type'
import { DecorativeBlock } from '../../../families/decorative-block'
import { panel } from '../../../families/depot-track-panel'
import { enclosingBox } from '../../../geometry'
import track from '../garden/mine-track'

function fork(facing: number): BoxParts {
  const branch = panel(facing, 0)
  return [branch[0], ...branch.slice(1), ...track.stateAt(facing % 2).parts!]
}

class DepotTurnout extends DecorativeBlock {
  constructor() {
    super(B.DepotTurnout, 'Zunge der Depotweiche', '#957766', {
      category: 'garden', pattern: 'stormRivets', solid: false, build: false, shape: fork(0),
    })
  }
  override get stateCount() { return 4 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = fork(offset)
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

export default new DepotTurnout()
