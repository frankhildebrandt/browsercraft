import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { slabForm } from './oak-half'

export default new ArchitecturalBlock(Block.LarchHalf, 'Lärchenhalbblock', '#bf8b56', slabForm, Block.LarchBoards, {
  wood: true,
})
