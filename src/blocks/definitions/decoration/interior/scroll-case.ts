import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.ScrollCase, 'Sortierfach mit Rindenbriefen', '#a96e46', {
  category: 'interior', pattern: 'scrollCase', top: 'boards', build: false, drop: Block.RedwoodBoards,
})
