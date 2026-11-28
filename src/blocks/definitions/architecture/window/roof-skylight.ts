import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { boxFaces, type Box } from '../../../geometry'

const sash: Box[] = [
  [[0, .75, 0], [1, .85, .08]], [[0, .75, .92], [1, .85, 1]],
  [[0, .75, .08], [.08, .85, .92]], [[.92, .75, .08], [1, .85, .92]],
]
const skylight: ArchitectureForm = {
  kind: 'window', states: 2, output: 2, suffix: 'Dachverglasung',
  boxes: () => [[[0, .75, 0], [1, .85, 1]]],
  glass: {
    frame: [sash, sash], panes: [boxFaces[4], boxFaces[4]],
    point: ([x, y, z], [u, , v]) => [x + .07 + .86 * u, y + .8, z + .07 + .86 * v],
  },
}

export default new ArchitecturalBlock(Block.RoofSkylight, 'Dachglas im Kupferrahmen', '#9dd6ce', skylight,
  Block.CopperPanel, { tint: 0x97d6d0 })
