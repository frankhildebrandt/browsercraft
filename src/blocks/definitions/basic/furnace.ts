import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Furnace, 'Schmelzofen', '#796b62', .95, {
  tier: 1, use: 'furnace',
  textures: { side: 'FurnaceSide', top: 'FurnaceTop', bottom: 'FurnaceTop' },
})
