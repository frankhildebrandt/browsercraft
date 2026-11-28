import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { diagonalHeel } from '../../../families/diagonal-roof'

export default new ArchitecturalBlock(Block.RussetHideHeel, 'Rötelrote Zelthaut (Gratfuß)', '#bd6146', diagonalHeel, Block.RussetHide, { wood: true })
