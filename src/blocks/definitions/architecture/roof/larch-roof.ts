import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roofForm } from './oak-roof'

export default new ArchitecturalBlock(Block.LarchRoof, 'Lärchenschindeldach', '#bf8b56', roofForm, Block.LarchBoards, {
  wood: true,
})
