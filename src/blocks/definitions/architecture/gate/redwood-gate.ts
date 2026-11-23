import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { gateForm } from './oak-gate'

export default new ArchitecturalBlock(Block.RedwoodGate, 'Mammutbaumzauntor', '#9b563c', gateForm, Block.RedwoodBoards, {
  wood: true,
})
