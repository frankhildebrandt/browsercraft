import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.smaragdtal, 'Smaragdtal-Terrassenstein', '#537860', {
  category: 'stone', pattern: 'ashlar', output: 4, ingredients: [[Block.Serpentine, 3], [Block.Granite, 1]],
})
