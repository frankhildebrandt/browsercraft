import { Block } from '../../../world/block-ids'
import { BlockType } from '../../block-type'

export default new BlockType(Block.Log, 'Holzstamm', '#9e623b', .65, {
  preferredTool: 'axe', burnTicks: 26, tree: 'trunk',
  textures: { side: 'Bark', top: 'Rings', bottom: 'Rings' },
})
