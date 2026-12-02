import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roundedRidge } from '../../../families/rounded-ridge'

export default new ArchitecturalBlock(Block.ShingleRidge, 'Silberner Schindelfirst', '#928b7f',
  roundedRidge, Block.WeatheredShingles, { wood: true })
