import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { fenceForm } from './oak-fence'

export default new ArchitecturalBlock(Block.RedwoodFence, 'Mammutbaumzaun', '#9b563c', fenceForm, Block.RedwoodBoards, {
  wood: true,
})
