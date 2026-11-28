import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'
import { lanternLight } from './copper-lantern'

export default new DecorativeBlock(Block.HangingLantern, 'Hängelaterne', '#d49d62', {
  category: 'light', pattern: 'lantern', top: 'metal', light: lanternLight,
  shape: [[[.25, .08, .25], [.75, .67, .75]], [[.19, .67, .19], [.81, .76, .81]],
    [[.45, .76, .45], [.55, 1, .55]]],
  ingredients: [[Block.CopperLantern, 1], [Block.IronFence, 1]],
})
