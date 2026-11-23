import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Sand, 'Sand', '#e4be79', .32, { preferredTool: 'shovel', textures: 'Sand' })
