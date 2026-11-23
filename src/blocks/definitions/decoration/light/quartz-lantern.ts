import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.QuartzLantern, 'Quarzlaterne', '#cec0a1', {
  category: 'light', pattern: 'lantern', top: 'polished', shape: 'lantern', output: 2,
  ingredients: [[Block.Quartz, 1], [Block.Glow, 1]],
})
