import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BeatenCopper, 'Getriebenes Kapselkupfer', '#c78355', {
  category: 'metal', pattern: 'beatenCopper', build: false, drop: Item.CopperIngot,
})
