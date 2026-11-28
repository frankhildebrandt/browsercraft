import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PaintedCedar, 'Bemaltes Zedernrelief', '#ae654a', {
  category: 'wood', pattern: 'paintedCedar', fuel: true, output: 2,
  ingredients: [[Block.CedarLog, 2], [Block.TealHide, 1]],
})
