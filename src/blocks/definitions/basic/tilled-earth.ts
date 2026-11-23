import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.TilledEarth, 'Ackerboden', '#74503c', .38, {
  drop: Block.Earth, build: false, preferredTool: 'shovel',
  textures: { side: 'Earth', top: 'Furrows' },
})
