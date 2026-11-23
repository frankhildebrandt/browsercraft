import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MemorialFinial, 'Steinerner Zieraufsatz', '#c4b8a7', {
  category: 'ornaments', pattern: 'relief', shape: [
    [[.12, 0, .12], [.88, .16, .88]], [[.28, .16, .28], [.72, .66, .72]], [[.36, .66, .36], [.64, .96, .64]],
  ], output: 2, ingredients: [[Block.LimestoneAshlar, 3]],
})
