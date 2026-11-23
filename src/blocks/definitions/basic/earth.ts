import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Earth, 'Erde', '#a46b46', .38, {
  preferredTool: 'shovel', textures: 'Earth', tilled: Block.TilledEarth,
})
