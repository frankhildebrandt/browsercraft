import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PineDeck, 'Kalfaterte Decksplanken', '#c7a36d', {
  category: 'wood', pattern: 'deckhead', top: 'deckSeams', fuel: true, output: 4, ingredients: [[Block.Boards, 3], [Block.Coal, 1]],
})
