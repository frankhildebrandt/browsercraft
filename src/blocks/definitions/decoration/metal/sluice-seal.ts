import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SluiceSeal, 'Druckschieber', '#607383', {
  category: 'metal', pattern: 'stormRivets', useReplacement: Block.Air,
  ingredients: [[Block.StormCopper, 2], [Block.RimeveinPillar, 1]],
})
