import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.rotbruch, 'Schlackenrillenstein', '#9a5346', {
  category: 'masonry', pattern: 'riftChisel', output: 4, ingredients: [[Block.ScarRock, 3], [Block.GlassScree, 1]],
})
