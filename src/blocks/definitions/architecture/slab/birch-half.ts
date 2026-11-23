import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { slabForm } from './oak-half'

export default new ArchitecturalBlock(Block.BirchHalf, 'Birkenhalbblock', '#d8c49d', slabForm, Block.BirchBoards, {
  wood: true,
})
