import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { fenceForm } from './oak-fence'

export default new ArchitecturalBlock(Block.LarchFence, 'Lärchenzaun', '#bf8b56', fenceForm, Block.LarchBoards, {
  wood: true,
})
