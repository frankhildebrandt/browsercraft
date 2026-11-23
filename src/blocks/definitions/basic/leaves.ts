import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Leaves, 'Laub', '#4c954b', .24, {
  render: 'foliage', occludes: false, burnTicks: 12, tree: 'canopy', textures: 'Leaves',
})
