import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.SolarPanel, 'Solarpaneel', '#273f73', Infinity, {
  drop: Block.Air, build: false, dock: true, occludes: false, render: 'furniture',
  box: [[0, 0, 0], [1, .16, 1]], textures: { side: 'Bedrock', top: 'SolarCells' },
})
