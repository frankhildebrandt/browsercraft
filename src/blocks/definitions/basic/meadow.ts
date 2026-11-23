import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Meadow, 'Wiesenboden', '#8cb44d', .38, {
  drop: Block.Earth, preferredTool: 'shovel', grass: 'meadow', tilled: Block.TilledEarth,
  textures: { side: 'Turf', top: 'Meadow', bottom: 'Earth' },
})
