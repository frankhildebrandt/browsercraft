import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { ladderForm } from './oak-ladder'

export default new ArchitecturalBlock(Block.RedwoodLadder, 'Mammutbaumleiter', '#9b563c', ladderForm, Block.RedwoodBoards, {
  wood: true,
})
