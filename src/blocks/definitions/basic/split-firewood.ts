import { Block } from '../../../world/block-ids'
import type { BoxParts } from '../../block-geometry'
import { BlockType } from '../../block-type'
import { enclosingBox, transpose } from '../../geometry'

/** Flat courses let another bundle rest on the pile. Stagger the ends to expose the cuts. */
const billets: BoxParts = [
  [[.02, 0, .14], [.33, .25, .97]], [[.35, 0, .09], [.65, .25, .91]], [[.67, 0, .12], [.98, .25, .95]],
  [[.10, .25, .07], [.47, .5, .94]], [[.49, .25, .11], [.88, .5, .98]],
  [[.02, .5, .08], [.33, .75, .90]], [[.35, .5, .15], [.65, .75, .96]], [[.67, .5, .1], [.98, .75, .95]],
  [[.12, .75, .13], [.49, 1, .90]], [[.51, .75, .07], [.90, 1, .95]],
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
