import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { fenceForm } from './oak-fence'

export default new ArchitecturalBlock(Block.BirchFence, 'Birkenzaun', '#d8c49d', fenceForm, Block.BirchBoards, {
  wood: true,
})
