import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { gateForm } from './oak-gate'

export default new ArchitecturalBlock(Block.LarchGate, 'Lärchenzauntor', '#bf8b56', gateForm, Block.LarchBoards, {
  wood: true,
})
