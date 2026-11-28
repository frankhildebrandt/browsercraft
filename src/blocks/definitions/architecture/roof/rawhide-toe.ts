import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { diagonalToe } from '../../../families/diagonal-roof'

export default new ArchitecturalBlock(Block.RawhideToe, 'Naturfarbene Zelthaut (Gratspitze)', '#c7a574', diagonalToe, Block.Rawhide, { wood: true })
