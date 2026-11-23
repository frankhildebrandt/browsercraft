import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.BronzeMedallion, 'Bronzemedaillon', '#9b7951', {
  category: 'ornaments', pattern: 'rosette', top: 'metal',
  ingredients: [[Block.BrassPanel, 1], [Block.CopperPanel, 1]],
})
