import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.Limewash, 'Kalkputz', '#eadbc0', {
  category: 'ornaments', pattern: 'limewash', build: false, drop: Block.Limestone,
})
