import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.LarchShingles, 'Rotbraune Lärchenschindeln', '#927761', {
  category: 'wood', pattern: 'splitShingles', fuel: true, output: 4, ingredients: [[Block.LarchLog, 1]],
})
