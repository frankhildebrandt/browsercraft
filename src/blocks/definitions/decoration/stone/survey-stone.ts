import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SurveyStone, 'Vermessungsstein', '#88877f', {
  category: 'stone', pattern: 'relief', top: 'compass',
  shape: [
    [[.14, 0, .14], [.86, .19, .86]],
    [[.27, .19, .27], [.73, .73, .73]],
    [[.24, .73, .24], [.76, .84, .76]],
  ],
})
