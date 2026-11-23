import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.MossCobble, 'Moosiges Kopfsteinpflaster', '#757c63', {
  category: 'stone', pattern: 'mossStone', output: 4,
  ingredients: [[Block.Stone, 3], [Block.Leaves, 1]],
})
