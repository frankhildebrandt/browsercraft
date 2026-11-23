import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WaveCarving, 'Wellenrelief', '#8eaaa0', {
  category: 'ornaments', pattern: 'tideInlay', output: 3,
  ingredients: [[Block.WindAshlar, 2], [Block.ShellGravel, 1]],
})
