import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock, Slab, type ArchitectureForm } from '../../../families/architectural-block'
import type { Box } from '../../../geometry'

const slabs: readonly Box[][] = [
  [[[0, 0, 0], [1, .5, 1]]],
  [[[0, .5, 0], [1, 1, 1]]],
  [[[0, 0, 0], [1, 1, 1]]],
]

export const slabForm: ArchitectureForm = {
  kind: 'slab', states: 3, output: 6, suffix: 'halbblock',
  boxes: ({ direction }) => slabs[direction],
  coversFace: (direction, [, dy]) => dy !== 0 && direction === (dy > 0 ? Slab.Lower : Slab.Upper),
}

export default new ArchitecturalBlock(Block.OakHalf, 'Eichenhalbblock', '#b98553', slabForm, Block.Boards, {
  wood: true,
})
