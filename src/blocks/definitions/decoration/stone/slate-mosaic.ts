import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SlateMosaic, 'Schiefermosaik', '#6a7b91', {
  category: 'stone', pattern: 'mosaic', output: 4,
  ingredients: [[Block.Shale, 2], [Block.BlueSlate, 2]],
})
