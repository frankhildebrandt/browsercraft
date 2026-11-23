import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Water, 'Wasser', '#55adc3', Infinity, {
  drop: Block.Air, solid: false, target: false, render: 'water', occludes: false, build: false,
  falls: false, creative: true, creativeRemoval: true, textures: 'Water',
})
