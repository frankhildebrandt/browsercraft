import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.koenigsgipfel, 'Gipfelrosette', '#8e889b', {
  category: 'ornaments', pattern: 'rosette', output: 4, ingredients: [[Block.Granite, 3], [Block.Quartz, 1]],
})
