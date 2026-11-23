import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kupfercanyon, 'Canyon-Kupfereinlage', '#54887a', {
  category: 'metal', pattern: 'mosaic', output: 4, ingredients: [[Block.Ruststone, 3], [Block.OxidizedCopper, 1]],
})
