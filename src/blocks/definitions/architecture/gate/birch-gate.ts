import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { gateForm } from './oak-gate'

export default new ArchitecturalBlock(Block.BirchGate, 'Birkenzauntor', '#d8c49d', gateForm, Block.BirchBoards, {
  wood: true,
})
