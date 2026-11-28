import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.TealHide, 'Petrolblaue Zelthaut', '#5e9c99', {
  category: 'rural', pattern: 'lacedHide', fuel: true, output: 3,
  ingredients: [[Block.Rawhide, 2], [Block.OxidizedCopper, 1]],
})
