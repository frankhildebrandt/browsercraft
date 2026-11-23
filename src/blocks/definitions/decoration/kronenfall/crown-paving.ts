import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CrownPaving, 'Hofpflaster', '#797e7d', {
  category: 'stone', pattern: 'courtSetts', output: 4, ingredients: [[Block.CrownAshlar, 3], [Block.CrownMarl, 1]],
})
