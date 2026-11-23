import { glowLight } from '../../basic/glow'
import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { lanternShape } from './copper-lantern'

export default new DecorativeBlock(Block.QuartzLantern, 'Quarzlaterne', '#cec0a1', {
  category: 'light', light: glowLight, pattern: 'lantern', top: 'polished', shape: lanternShape, output: 2,
  ingredients: [[Block.Quartz, 1], [Block.Glow, 1]],
})
