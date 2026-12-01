import { Block } from '../../../../world/block-ids'
import { DecorativeBlock } from '../../../families/decorative-block'

export default new DecorativeBlock(Block.HemSieve, 'Saumsieb mit Mohnkörnern', '#956542', {
  category: 'interior', pattern: 'poppyHem', top: 'hemSieve', build: false, drop: Block.CanvasLinen,
  shape: [[[.04, 0, .08], [.96, .14, .92]]],
})
