import { Block } from '../../../world/block-ids'
import { WoodenBlock } from '../../families/wooden-block'

export default new WoodenBlock(Block.Campfire, 'Lagerfeuer', '#b27343', .38, {
  solid: false, render: 'campfire', occludes: false, burnTicks: 0,
})
