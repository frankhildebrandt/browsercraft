import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { stairsForm } from './oak-stairs'

export default new ArchitecturalBlock(Block.BirchStairs, 'Birkentreppe', '#d8c49d', stairsForm, Block.BirchBoards, {
  wood: true,
})
