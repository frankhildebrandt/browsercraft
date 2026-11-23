import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Base, 'Grundgestein', '#4e505a', Infinity, {
  drop: Block.Air, build: false, falls: false, textures: 'Bedrock',
})
