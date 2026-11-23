import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RimeveinPillar, 'Reifaderpfeiler', '#8199ae', {
  category: 'stone', pattern: 'rimeveins', output: 3, ingredients: [[Block.RimeShale, 2], [Block.Quartz, 1]],
})
