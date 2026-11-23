import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ArcadePier, 'Gratpfeiler', '#7d7889', {
  category: 'stone', pattern: 'pillar', output: 4,
  ingredients: [[Block.GraveShale, 3], [Block.Quartz, 1]],
})
