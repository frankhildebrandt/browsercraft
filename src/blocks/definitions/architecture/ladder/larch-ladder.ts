import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { ladderForm } from './oak-ladder'

export default new ArchitecturalBlock(Block.LarchLadder, 'Lärchenleiter', '#bf8b56', ladderForm, Block.LarchBoards, {
  wood: true,
})
