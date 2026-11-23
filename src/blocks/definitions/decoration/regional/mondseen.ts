import { Block } from '../../../../world/block-ids'
import { regionalBlockIds } from '../../../../world/regional-block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(regionalBlockIds.mondseen, 'Mondspiegelfliese', '#747ab2', {
  category: 'ceramic', pattern: 'tideInlay', output: 4, ingredients: [[Block.BlueSlate, 3], [Block.Travertine, 1]],
})
