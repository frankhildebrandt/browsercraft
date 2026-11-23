import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PolishedObsidian, 'Polierter Obsidian', '#3e344a', {
  category: 'stone', pattern: 'polished', output: 4, ingredients: [[Block.Obsidian, 4]],
})
