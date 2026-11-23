import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.kronenfall, 'Dornkronen-Gesims', '#969481', {
  category: 'ornaments', pattern: 'brokenCrown', output: 4, ingredients: [[Block.CrownLimestone, 3], [Block.CrownMarl, 1]],
})
