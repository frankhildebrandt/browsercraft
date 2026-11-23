import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.CarvedKeystone, 'Behauener Schlussstein', '#b79c75', {
  category: 'ornaments', pattern: 'relief', shape: [
    [[.23, 0, .23], [.77, .3, .77]], [[.16, .3, .16], [.84, .64, .84]], [[.08, .64, .08], [.92, 1, .92]],
  ], output: 2, ingredients: [[Block.LimestoneAshlar, 2]],
})
