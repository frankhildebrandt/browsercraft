import { Block as B } from '../../../../world/block-ids'
import type { BlockType } from '../../../block-type'
import { panel } from '../../../families/depot-track-panel'
import { DecorativeBlock } from '../../../families/decorative-block'
import { enclosingBox } from '../../../geometry'

class SlewedTrack extends DecorativeBlock {
  constructor() {
    super(B.SlewedTrack, 'Versetztes Stollengleis', '#957766', {
      category: 'garden', pattern: 'stormRivets', solid: false, build: false, shape: panel(0, 0),
    })
  }
  override get stateCount() { return 8 }
  override stateAt(offset: number): BlockType {
    if (!offset) return this
    const parts = panel(offset % 4, Math.floor(offset / 4))
    return this.secondaryState(offset, {}, { render: 'furniture', parts, box: enclosingBox(parts) })
  }
}

export default new SlewedTrack()
