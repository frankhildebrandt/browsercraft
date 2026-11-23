import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ThronePlinth, 'Thronsockel', '#98988d', {
  category: 'ornaments', pattern: 'courtSetts', top: 'brambleBadge',
  shape: [[[0, 0, 0], [1, .18, 1]], [[.11, .18, .11], [.89, .73, .89]], [[.04, .73, .04], [.96, 1, .96]]],
})
