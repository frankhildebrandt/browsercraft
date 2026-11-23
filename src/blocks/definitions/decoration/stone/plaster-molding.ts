import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PlasterMolding, 'Gipsstuck', '#ece3d3', {
  category: 'stone', pattern: 'rosette', output: 4, ingredients: [[Block.Gypsum, 4]],
})
