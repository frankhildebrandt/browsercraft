import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Linoleum, 'Linoleum im Rautenmuster', '#d9ceb3', {
  category: 'ceramic', pattern: 'deckhead', top: 'linoleum', output: 4, ingredients: [[Block.CanvasLinen, 2], [Block.RedClay, 1], [Block.Chalk, 1]],
})
