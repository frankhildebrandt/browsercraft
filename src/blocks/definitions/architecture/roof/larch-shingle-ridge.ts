import { Block } from '../../../../world/block-ids'
import { ArchitecturalBlock } from '../../../families/architectural-block'
import { roundedRidge } from '../../../families/rounded-ridge'

export default new ArchitecturalBlock(Block.LarchShingleRidge, 'Rotbrauner Schindelfirst', '#927761',
  roundedRidge, Block.LarchShingles, { wood: true })
