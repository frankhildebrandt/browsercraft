import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.SgraffitoBraid, 'Geritztes Saatband', '#ebd8b8', {
  category: 'ornaments', pattern: 'sgraffitoBraid', build: false, drop: Block.Limestone,
})
