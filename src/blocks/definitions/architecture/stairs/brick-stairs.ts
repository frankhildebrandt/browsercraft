import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { stairsForm } from './oak-stairs'

export default new ArchitecturalBlock(Block.BrickStairs, 'Ziegeltreppe', '#ad604a', stairsForm, Block.Brick)
