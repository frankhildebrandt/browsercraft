import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.RootTotem, 'Schnitzpfahl', '#794c33', {
  category: 'wood', pattern: 'panel', top: 'relief', fuel: true,
  shape: [
    [[.17, 0, .17], [.83, .19, .83]],
    [[.30, .19, .30], [.70, .68, .70]],
    [[.20, .68, .23], [.80, .86, .77]],
    [[.31, .86, .32], [.69, 1, .68]],
  ],
  ingredients: [[Block.Log, 2], [Block.Moss, 1]],
})
