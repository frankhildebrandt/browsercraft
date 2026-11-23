import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.QuartzPillar, 'Quarzsäule', '#e3d7c4', {
  category: 'stone', pattern: 'pillar', output: 2, ingredients: [[Block.Quartz, 2]],
})
