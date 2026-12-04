import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PineDeckAthwart, 'Kalfaterte Decksplanken (quer verlegt)', '#c7a36d', {
  category: 'wood', pattern: 'deckhead', top: 'deckSeamsAcross', fuel: true, output: 1, ingredients: [[Block.PineDeck, 1]],
})
