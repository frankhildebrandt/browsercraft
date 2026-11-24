import { Block, Item } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Millstone, 'Mahlstein', '#a29c87', {
  category: 'rural', pattern: 'ashlar', top: 'millFurrows', station: 'mill',
  shape: [
    [[.13, 0, .13], [.87, .17, .87]],
    [[.24, .17, .06], [.76, .44, .24]],
    [[.06, .17, .24], [.94, .44, .76]],
    [[.24, .17, .76], [.76, .44, .94]],
    [[.41, .44, .41], [.59, .64, .59]],
    [[.44, .64, .44], [.79, .73, .56]],
  ],
  ingredients: [[Block.CutStone, 4], [Block.Boards, 2], [Item.Rod, 1]],
})
