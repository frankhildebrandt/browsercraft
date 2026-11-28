import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { diagonalToe } from '../../../families/diagonal-roof'

export default new ArchitecturalBlock(Block.RussetHideToe, 'Rötelrote Zelthaut (Gratspitze)', '#bd6146', diagonalToe, Block.RussetHide, { wood: true })
