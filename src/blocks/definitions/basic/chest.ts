import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Chest, 'Kiste', '#a47447', .59, {
  render: 'furniture', occludes: false, preferredTool: 'axe', burnTicks: 22, use: 'chest',
  textures: { side: 'ChestSide', top: 'ChestTop', bottom: 'ChestTop' },
})
