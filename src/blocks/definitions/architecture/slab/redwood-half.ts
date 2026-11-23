import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { slabForm } from './oak-half'

export default new ArchitecturalBlock(Block.RedwoodHalf, 'Mammutbaumhalbblock', '#9b563c', slabForm, Block.RedwoodBoards, {
  wood: true,
})
