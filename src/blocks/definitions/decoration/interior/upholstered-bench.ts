import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.UpholsteredBench, 'Polsterbank', '#935b72', {
  category: 'interior', pattern: 'rug', top: 'weave', fuel: true, rest: { kind: 'seat', height: .48 },
  shape: [[[.09, 0, .09], [.91, .17, .91]], [[.05, .17, .05], [.95, .48, .95]]],
  ingredients: [[Block.Boards, 2], [Block.RedCarpet, 1]],
})
