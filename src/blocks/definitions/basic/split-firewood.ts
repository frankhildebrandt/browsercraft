import { Block } from '../../../world/block-ids'
import type { BoxParts } from '../../block-geometry'
import { BlockType } from '../../block-type'
import { enclosingBox, transpose } from '../../geometry'

// Three courses taper upwards. The staggered ends show the cuts beneath the eave.
const billets: BoxParts = [
  [[.02, 0, .14], [.33, .22, .97]], [[.35, 0, .09], [.65, .22, .91]], [[.67, 0, .12], [.98, .22, .95]],
  [[.15, .22, .07], [.47, .44, .94]], [[.49, .22, .11], [.82, .44, .98]], [[.32, .44, .13], [.66, .64, .90]],
]
const across: BoxParts = [transpose(billets[0]), ...billets.slice(1).map(transpose)]

class SplitFirewood extends BlockType {
  constructor() {
    super(Block.SplitFirewood, 'Gestapelte Holzscheite', '#a97d52', .35, {
      render: 'furniture', parts: billets, box: enclosingBox(billets), occludes: false,
      preferredTool: 'axe', burnTicks: 23, textures: { side: 'Bark', z: 'Rings' },
    })
  }

  override get stateCount() { return 2 }
  override placementState(facing: number) { return this.id + facing % 2 }
  override stateAt(offset: number): BlockType {
    return offset === 0 ? this : this.secondaryState(offset, { textures: { side: 'Bark', x: 'Rings' } },
      { render: 'furniture', parts: across, box: enclosingBox(across) })
  }
}

export default new SplitFirewood()
