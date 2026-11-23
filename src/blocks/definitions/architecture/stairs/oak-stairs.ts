import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { architectureDirections, type Box } from '../../../geometry'

const stairs = architectureDirections.map(([dx, dz]): Box[] => {
  const [x0, x1] = dx ? dx > 0 ? [.5, 1] : [0, .5] : [0, 1]
  const [z0, z1] = dz ? dz > 0 ? [.5, 1] : [0, .5] : [0, 1]
  const low: Box = dx
    ? [[1 - x1, 0, 0], [1 - x0, .5, 1]]
    : [[0, 0, 1 - z1], [1, .5, 1 - z0]]
  return [low, [[x0, 0, z0], [x1, .5, z1]], [[x0, .5, z0], [x1, 1, z1]]]
})

export const stairsForm: ArchitectureForm = {
  kind: 'stairs', states: 4, output: 4, suffix: 'treppe',
  boxes: ({ direction }) => stairs[direction],
}

export default new ArchitecturalBlock(Block.OakStairs, 'Eichentreppe', '#b98553', stairsForm, Block.Boards, {
  wood: true,
})
