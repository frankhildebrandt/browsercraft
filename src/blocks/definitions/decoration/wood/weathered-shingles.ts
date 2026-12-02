import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.WeatheredShingles, 'Silbergraue Holzschindeln', '#928b7f', {
  category: 'wood', pattern: 'splitShingles', fuel: true, output: 4, ingredients: [[Block.LarchBoards, 3]],
})
