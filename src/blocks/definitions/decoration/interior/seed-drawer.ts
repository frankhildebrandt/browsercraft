import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SeedDrawer, 'Saatlade mit Mohnsiegel', '#9c6540', {
  category: 'interior', pattern: 'seedDrawers', top: 'boards', build: false, drop: Block.CedarBoards,
})
