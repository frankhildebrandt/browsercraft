import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Air, 'Luft', '#000000', Infinity, {
  solid: false, target: false, render: 'empty', occludes: false, build: false, falls: false,
})
