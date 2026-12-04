import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Binnacle, 'Kompasshaus', '#c59d47', {
  category: 'metal', pattern: 'polished',
  shape: [[[.3, 0, .3], [.7, .62, .7]], [[.22, .62, .22], [.78, .8, .78]], [[.32, .8, .32], [.68, .96, .68]],
    [[.04, .5, .4], [.22, .7, .6]], [[.78, .5, .4], [.96, .7, .6]]],
  ingredients: [[Item.CopperIngot, 2], [Item.Glass, 1], [Item.IronIngot, 1]],
})
