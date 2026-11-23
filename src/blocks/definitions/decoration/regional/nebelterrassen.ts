import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.nebelterrassen, 'Feuchtschimmer-Klinker', '#87945b', {
  category: 'garden', pattern: 'glaze', output: 4, ingredients: [[Block.RootLoam, 3], [Block.TideLimestone, 1]],
})
