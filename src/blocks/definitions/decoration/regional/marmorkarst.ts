import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.marmorkarst, 'Marmoräderung', '#b0a29d', {
  category: 'stone', pattern: 'limestoneRib', output: 4, ingredients: [[Block.Marble, 3], [Block.Travertine, 1]],
})
