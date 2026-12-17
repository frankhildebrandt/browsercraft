import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SurveyStone, 'Vermessungsstein', '#88877f', {
  category: 'stone', pattern: 'relief', top: 'compass',
  shape: [
    [[.14, 0, .14], [.86, .19, .86]],
    [[.27, .19, .27], [.73, .86, .73]],
    [[.24, .86, .24], [.76, 1, .76]],
  ],
})
