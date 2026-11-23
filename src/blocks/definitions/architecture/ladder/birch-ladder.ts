import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { ladderForm } from './oak-ladder'

export default new ArchitecturalBlock(Block.BirchLadder, 'Birkenleiter', '#d8c49d', ladderForm, Block.BirchBoards, {
  wood: true,
})
