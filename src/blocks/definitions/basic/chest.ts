import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Chest, 'Kiste', '#a47447', .59, {
  render: 'furniture', occludes: false, preferredTool: 'axe', burnTicks: 22, use: 'chest', aquatic: true,
  box: [[.065, 0, .065], [.935, .84, .935]],
  textures: { side: 'ChestSide', top: 'ChestTop', bottom: 'ChestTop' },
})
