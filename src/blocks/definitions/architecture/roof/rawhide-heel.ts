import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { diagonalHeel } from '../../../families/diagonal-roof'

export default new ArchitecturalBlock(Block.RawhideHeel, 'Naturfarbene Zelthaut (Gratfuß)', '#c7a574', diagonalHeel, Block.Rawhide, { wood: true })
