import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.PoppyHem, 'Maras bestickter Rocksaum', '#804341', {
  category: 'interior', pattern: 'poppyHem', build: false, drop: Block.CanvasLinen,
})
